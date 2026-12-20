import TrendForgeWorkspace from "@/components/TrendForgeWorkspace";
import AccessGate from "@/components/AccessGate";
import { cookies } from "next/headers";
import { configured, demoWorkspaceId, isDemoWorkspace, verifySession, SESSION_COOKIE } from "@/lib/security/workspace.mjs";
export default async function HomePage() {
  if (!configured()) return <AccessGate configured={false} />;
  const jar = await cookies();
  const verified = verifySession(jar.get(SESSION_COOKIE)?.value);
  const id = verified ?? demoWorkspaceId();
  return <TrendForgeWorkspace workspaceId={id} isDemo={isDemoWorkspace(id)} />;
}
