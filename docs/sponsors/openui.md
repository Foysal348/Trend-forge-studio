# OpenUI: build notes

Repo: https://github.com/thesysdev/openui (24.4k★, MIT) · Docs: https://www.openui.com/docs · Read Dec 18, 2026

## Packages (for a Next.js app)
| Package | Purpose |
|---|---|
| `@openuidev/react-lang` | `defineComponent`, `createLibrary`, `Renderer` (client) |
| `@openuidev/react-ui` | Prebuilt chat layouts + `openuiLibrary`, `openuiChatLibrary` |
| `@openuidev/lang-core` | Parser + `generateSystemPrompt` (server) |
| `@openuidev/react-headless` | Headless chat state / streaming adapters |
| `@openuidev/cli` | `create`, `generate`, `generate-api-key`, `deploy` |

## Setup
```bash
npx @openuidev/cli@latest create --name <app>   # Node 20+ (Monid recipe needs 22.13+)
npx @openuidev/cli@latest generate-api-key      # writes THESYS_API_KEY to .env (server-side only)
npm run dev
```
LLM: the OpenUI Gateway is OpenAI-compatible (`baseURL: https://api.thesys.dev/v1`), or use any provider.

## Custom component library
```tsx
const StatCard = defineComponent({
  name: "StatCard",
  description: "Displays a metric label and value.",
  props: z.object({ label: z.string(), value: z.string() }), // key order = positional args
  component: ({ props }) => <div>…</div>,
});
export const library = createLibrary({ root: "StatCard", components: [StatCard] });
```
Export the spec: `npx @openuidev/cli@latest generate src/lib/openui.tsx --spec --out src/lib/openui.spec.json`.
Keep the library small and the schemas flat; use `componentGroups`.

## Query / Mutation: clicks without the LLM ⭐
```
$days = "7"
data = Query("analytics", {days: $days}, {rows: []}, 30)   // 4th arg = refresh interval in seconds
res  = Mutation("save_watch", {id: $id})
Button("Save", Action([@Run(res), @Run(data)]))
```
"The runtime calls your tools directly, without the model."
`toolProvider` runs **in the browser**, so its functions must call our `/api/*` routes, which hold the Monid key.

## Known open bugs to work around (see research/synthesis/problems.md)
#1978 a bad character wipes the reply · #1869 Slider/RadioGroup defaultValue · #1898 form sends the whole store · #1866/#1768 media dropped · #959 plausible-data rule · #514 empty reply when credits run out
