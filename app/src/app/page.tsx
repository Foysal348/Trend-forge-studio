import TrendForgeWorkspace from "@/components/TrendForgeWorkspace";
import AccessGate from "@/components/AccessGate";
import { cookies } from "next/headers";
import { configured, isDemoWorkspace, verifySession, SESSION_COOKIE } from "@/lib/security/workspace.mjs";
export default async function HomePage() {
  const jar = await cookies();
  const id = verifySession(jar.get(SESSION_COOKIE)?.value);
  return id ? <TrendForgeWorkspace workspaceId={id} isDemo={isDemoWorkspace(id)} /> : <AccessGate configured={configured()} />;
}
