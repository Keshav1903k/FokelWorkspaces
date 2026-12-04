import { WorkspaceDetailView } from "@/components/workspaces/WorkspaceDetailView";
import { getWorkspaceByIdOrSlug } from "@/server/services/workspace.service";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (id === "list-space") {
    notFound();
  }
  const workspace = await getWorkspaceByIdOrSlug(id);
  if (!workspace) {
    notFound();
  }
  const initialSpace = JSON.parse(JSON.stringify(workspace));
  return <WorkspaceDetailView idOrSlug={id} initialSpace={initialSpace} />;
}
