import { NextResponse } from "next/server";
import { z } from "zod";
import { protectedApi } from "@/lib/security/api-access";
import { readLedger } from "@/lib/security/quota.mjs";
import { recoverCreativeAsset } from "@/lib/creative/generator";
const schema=z.object({runId:z.string().regex(/^[a-zA-Z0-9_-]{10,80}$/),modality:z.enum(["image","voice","video"])});
async function recover(req:Request) {
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:{message:"Invalid recovery request."}},{status:400});
  const {runId,modality}=parsed.data;const source={image:"minimax",voice:"elevenlabs",video:"heygen"}[modality];
  const receipts=await readLedger();const original=receipts.findLast((item:{runId:string;source:string})=>item.runId===runId&&item.source===source);
  if(!original)return NextResponse.json({error:{message:"Run not found in your workspace."}},{status:404});
  try{return NextResponse.json(await recoverCreativeAsset(original,modality));}catch{return NextResponse.json({error:{message:"Retained media is not ready or downloadable yet. No new paid run was started."}},{status:409});}
}
export const POST=protectedApi(recover,{route:"creative_recover",requests:40,receiptResponse:true});
