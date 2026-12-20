import { NextResponse } from "next/server";
import { readBoundedJson, checkPassword, configured, createDemoSession, createSession, sameOrigin, SESSION_COOKIE } from "@/lib/security/workspace.mjs";
import { reserve, settle } from "@/lib/security/quota.mjs";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!configured()) return NextResponse.json({error:"Access and storage configuration required."},{status:503});
  if (!sameOrigin(req)) return NextResponse.json({error:"Cross-origin request rejected."},{status:403});
  try {
    const attempt = await reserve("global", "login", 0, 60);
    if (!attempt.allowed) return NextResponse.json({error:attempt.message},{status:429});
    await settle(attempt,0,true);
    let body;
    try { body=await readBoundedJson(req,4096); } catch(error) {return NextResponse.json({error:"Invalid request."},{status:error instanceof RangeError?413:400});}
    const isSecure = new URL(req.url).protocol==="https:" || process.env.TRENDFORGE_ORIGIN?.startsWith("https://") === true;
    if (body?.mode === "demo") {
      const response=NextResponse.json({authenticated:true,mode:"demo"});
      response.cookies.set(SESSION_COOKIE,createDemoSession(),{httpOnly:true,sameSite:"lax",secure:isSecure,path:"/",maxAge:86400});
      return response;
    }
    const account=typeof body?.account==="string"?body.account.trim():"owner";
    if(!/^[a-zA-Z0-9_-]{1,64}$/.test(account)||!checkPassword(body?.password,account))return NextResponse.json({error:"Invalid access passcode."},{status:401});
    const response=NextResponse.json({authenticated:true,mode:"owner"});
    response.cookies.set(SESSION_COOKIE,createSession(account),{httpOnly:true,sameSite:"lax",secure:isSecure,path:"/",maxAge:604800});
    return response;
  } catch { return NextResponse.json({error:"Sign-in unavailable."},{status:503}); }
}
export async function DELETE(req:Request) { if(!sameOrigin(req))return NextResponse.json({error:"Cross-origin request rejected."},{status:403});const res=NextResponse.json({authenticated:false});res.cookies.delete(SESSION_COOKIE);return res; }
