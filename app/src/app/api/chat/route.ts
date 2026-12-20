import { protectedApi } from "@/lib/security/api-access";
import librarySpec from "@/generated/spec.json";
import { createOpenAI } from "@ai-sdk/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  generateText,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type ModelMessage,
  type UIMessage,
} from "ai";

import { storeTurn } from "@/lib/history";
import { DEFAULT_MODEL, resolveRequestedModel } from "@/lib/models";
import { ownsThread } from "@/lib/openui";
import { validateGrounding } from "@/lib/openui-server/grounding";
import { redactSecretText } from "@/lib/safe-url.mjs";
import { sanitizeOpenUILang } from "@/lib/openui-server/sanitizer";
import { appTools } from "@/lib/tools";

const { promptOptions, ...library } = librarySpec;

export const runtime = "nodejs";

const FALLBACK_MODEL = "google/gemini-4-neon-free";
const THESYS_BASE_URL = "https://api.thesys.dev/v1";

const TRENDFORGE_SYSTEM_RULES = `
You are TrendForge Studio's AI Ecommerce Arbitrage Strategist.

STRICT DATA INTEGRITY & ANTI-HALLUCINATION RULES:
1. NEVER invent, guess, or extrapolate prices, sold counts, profit margins, ROAS, MOQs, review counts, ratings, or URLs.
2. ONLY cite numbers, product names, buyer complaints, and URLs explicitly present in the user's message, attached workspace context, or tool results.
3. If a price or metric is missing, null, stale, or unavailable, explicitly label it "Unknown" or "Unavailable" — NEVER default missing values to $0 or treat stale data as "no change".
4. NEVER describe lifetime sold counts (e.g. TikTok sold_info) as weekly or monthly growth.
5. NEVER perform final landed-cost or margin arithmetic from memory when the deterministic Margin Engine (/api/margin) provides the ground truth.
6. NEVER output Markdown tables or inline numeric [1]/[2] citations. Use concise structured prose or the provided UI components.
7. Be concise, direct, and grounded in observed evidence. Highlight risks (pack-size mismatches, thin downside margins, high return rates) clearly.
`.trim();

function isLocalSessionThread(threadId: unknown): boolean {
  if (typeof threadId !== "string" || !threadId.trim()) return true;
  const normalized = threadId.trim().toLowerCase();
  return normalized === "local-session" || normalized.startsWith("local-");
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const errObj =
    error && typeof error === "object"
      ? (error as { statusCode?: unknown; status?: unknown })
      : null;
  const statusCode =
    typeof errObj?.statusCode === "number"
      ? errObj.statusCode
      : typeof errObj?.status === "number"
        ? errObj.status
        : null;

  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unknown error";
  const lower = raw.toLowerCase();

  if (
    statusCode === 429 ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  ) {
    return {
      status: 429,
      message:
        "The AI gateway is temporarily rate-limited (429). Please retry in a few seconds or switch to a free model.",
    };
  }
  if (
    statusCode === 402 ||
    lower.includes("402") ||
    lower.includes("credit") ||
    lower.includes("insufficient") ||
    lower.includes("payment")
  ) {
    return {
      status: 402,
      message:
        "Insufficient gateway credits (402) for the selected model. Switch to an included free model such as Gemini 4 Hydrogen or Gemini 4 Neon.",
    };
  }
  if (
    statusCode === 401 ||
    lower.includes("401") ||
    lower.includes("unauthorized") ||
    lower.includes("api key")
  ) {
    return {
      status: 401,
      message:
        "AI gateway authentication failed. Please verify the server's THESYS_API_KEY configuration.",
    };
  }
  return {
    status: 500,
    message: "The AI strategist encountered an upstream error. Please try again.",
  };
}

function buildSystemPrompt(context?: unknown): string {
  const openUiPrompt = generateSystemPrompt({
    cloud: true,
    library,
    promptOptions,
  });

  let contextBlock = "";
  if (context !== undefined && context !== null) {
    const serialized =
      typeof context === "string" ? context : JSON.stringify(context);
    const capped = serialized.slice(0, 12_000);
    contextBlock = `\n\nOBSERVED WORKSPACE CONTEXT (ONLY CITE FACTS FROM HERE OR USER MESSAGES):\n${capped}`;
  }

  return `${openUiPrompt}\n\n${TRENDFORGE_SYSTEM_RULES}${contextBlock}`;
}

async function normalizeMessages(
  rawMessages: unknown[],
): Promise<ModelMessage[]> {
  const first = rawMessages[0] as Record<string, unknown> | undefined;
  const looksLikeUIMessage =
    first && ("parts" in first || "id" in first);

  if (looksLikeUIMessage) {
    return convertToModelMessages(rawMessages as UIMessage[]);
  }

  return rawMessages
    .filter(
      (m): m is { role: "user" | "assistant" | "system"; content: string } => {
        if (!m || typeof m !== "object") return false;
        const rec = m as Record<string, unknown>;
        return (
          (rec.role === "user" ||
            rec.role === "assistant" ||
            rec.role === "system") &&
          typeof rec.content === "string"
        );
      },
    )
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));
}

async function handlePOST(req: Request) {
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error: {
          message:
            "AI strategist is not configured (missing THESYS_API_KEY on server).",
        },
      },
      { status: 500 },
    );
  }

  let body: {
    messages?: unknown[];
    threadId?: string;
    model?: unknown;
    context?: unknown;
    mode?: "stream" | "json" | "strategist-stream";
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return badRequest("Request body must be valid JSON");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return badRequest("Request body must be a JSON object");
  }

  const {
    messages,
    threadId,
    model: requestedModel,
    context,
    mode,
  } = body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return badRequest("messages must be a non-empty array");
  }

  const localMode = isLocalSessionThread(threadId);
  const resolvedThreadId = localMode
    ? (typeof threadId === "string" && threadId.trim() ? threadId.trim() : "local-session")
    : (threadId as string).trim();

  if (!localMode) {
    try {
      const owned = await ownsThread(resolvedThreadId, req.signal);
      if (!owned) {
        return Response.json(
          { error: { message: "Thread not found" } },
          { status: 404 },
        );
      }
    } catch (error) {
      const friendly = getFriendlyError(error);
      return Response.json(
        { error: { message: friendly.message } },
        { status: friendly.status },
      );
    }
  }

  const model = resolveRequestedModel(requestedModel) ?? DEFAULT_MODEL;
  if (requestedModel !== undefined && requestedModel !== null && requestedModel !== "" && !resolveRequestedModel(requestedModel)) {
    return badRequest("model is not available in this agent");
  }

  let modelMessages: ModelMessage[];
  try {
    modelMessages = await normalizeMessages(messages);
  } catch {
    return badRequest("Invalid messages format");
  }

  if (modelMessages.some((message) => message.role === "system")) return badRequest("Client system messages are not accepted");
  const question = modelMessages.at(-1);
  if (question?.role !== "user") {
    return badRequest("messages must end with a user message");
  }

  const openai = createOpenAI({ baseURL: THESYS_BASE_URL, apiKey });
  const system = buildSystemPrompt(context);

  const wantsJson =
    mode === "json" ||
    (mode !== "stream" &&
      Boolean(req.headers.get("accept")?.includes("application/json")));

  if (wantsJson || mode === "strategist-stream") {
    const strategistSystem = `${TRENDFORGE_SYSTEM_RULES}
Return OpenUI Lang using exactly these components (positional parameters):
StrategistBoard(title, subtitle, [children]) as root; DecisionBanner(verdict, headline, summary, confidence); MetricTile(label, value, note, tone); InsightBullet(category, text, sourceUrl optional); WorkspaceAction(label, action, status optional) only for deliberate workspace action. All scalar arguments are quoted strings. Use line-oriented named assignments and only declared references.
Lead with one decision and its main risk. Prefer up to three MetricTiles for observed numbers and two short InsightBullets for evidence or actions. Avoid repeated figures, technical introductions and paragraphs. Keep material warnings and missing data explicit.
Observed workspace context: ${JSON.stringify(context ?? null).slice(0, 12000)}`;
    if (mode === "strategist-stream") {
      const encoder = new TextEncoder();
      const result = streamText({ model:openai.chat(model),system:strategistSystem,messages:modelMessages,maxRetries:0,maxOutputTokens:2048,abortSignal:req.signal });
      const stream = new ReadableStream<Uint8Array>({async start(controller){
        const emit=(value:unknown)=>controller.enqueue(encoder.encode(JSON.stringify(value)+"\n"));
        let raw="",lastPreview="";
        try {
          for await (const delta of result.textStream) {
            raw+=delta;
            if(raw.length>32000)break;
            const boundary=raw.lastIndexOf("\n");
            if(boundary<0)continue;
            const preview=sanitizeOpenUILang(redactSecretText(raw.slice(0,boundary),[apiKey,process.env.MONID_API_KEY]));
            if(preview!==lastPreview&&preview.startsWith("root =")&&validateGrounding(preview,{context,userQuestion:question.content}).grounded){lastPreview=preview;emit({type:"preview",text:preview});}
          }
          const text=sanitizeOpenUILang(redactSecretText(raw,[apiKey,process.env.MONID_API_KEY]));
          const finishReason=await result.finishReason;const usage=await result.usage;
          emit({type:"final",text,sanitized:text,grounding:validateGrounding(text,{context,userQuestion:question.content}),finishReason,truncated:raw.length>32000||finishReason!=="stop",usage});
        } catch(error){emit({type:"final",error:{message:getFriendlyError(error).message}});} finally {controller.close();}
      }});
      return new Response(stream,{headers:{"Content-Type":"application/x-ndjson; charset=utf-8","Cache-Control":"no-store"}});
    }
    const modelsToTry =
      model === FALLBACK_MODEL ? [model] : [model, FALLBACK_MODEL];

    let lastError: unknown;
    for (const candidateModel of modelsToTry) {
      try {
        const result = await generateText({
          model: openai.chat(candidateModel),
          system: strategistSystem,
          messages: modelMessages,
          maxRetries: 0,
          maxOutputTokens: 2048,
          abortSignal: req.signal,
        });

        const sanitizedText = sanitizeOpenUILang(redactSecretText(result.text, [apiKey, process.env.MONID_API_KEY]));
        const grounding = validateGrounding(sanitizedText, { context, userQuestion: question.content });

        // openui#1078 + #1312: surface token usage, finishReason, and truncation flag
        const usage = result.usage
          ? {
              inputTokens: result.usage.inputTokens ?? null,
              outputTokens: result.usage.outputTokens ?? null,
              totalTokens: result.usage.totalTokens ?? null,
            }
          : null;
        const finishReason = result.finishReason ?? null;
        const truncated = Boolean(finishReason && finishReason !== "stop") || result.text.length > 32000;

        return Response.json(
          {
            text: sanitizedText,
            sanitized: sanitizedText,
            grounding,
            usage,
            finishReason,
            truncated,
            model: candidateModel,
            threadId: resolvedThreadId,
            localMode,
          },
          { status: 200 },
        );
      } catch (error) {
        lastError = error;
        if (req.signal.aborted || getFriendlyError(error).status === 401) {
          break;
        }
      }
    }

    const friendly = getFriendlyError(lastError);
    return Response.json(
      { error: { message: friendly.message } },
      { status: friendly.status },
    );
  }

  try {
    const result = streamText({
      model: openai.chat(model),
      system,
      messages: modelMessages,
      tools: localMode ? undefined : appTools,
      stopWhen: stepCountIs(5),
      maxRetries: 0,
      maxOutputTokens: 2048,
      reasoning: "low",
      abortSignal: req.signal,
      onEnd: async ({ responseMessages }) => {
        if (localMode) return;
        try {
          await storeTurn(resolvedThreadId, [question, ...responseMessages]);
        } catch {
          console.error("Failed to save the turn to OpenUI Cloud");
        }
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        onError: (error) => getFriendlyError(error).message,
      }),
    });
  } catch (error) {
    const friendly = getFriendlyError(error);
    return Response.json(
      { error: { message: friendly.message } },
      { status: friendly.status },
    );
  }
}

function badRequest(message: string): Response {
  return Response.json({ error: { message } }, { status: 400 });
}

export const POST = protectedApi(handlePOST, {route:"chat",requests:20});
