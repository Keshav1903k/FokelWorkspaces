import { WorkspaceDetailView } from "@/components/workspaces/WorkspaceDetailView";
import { getWorkspaceByIdOrSlug } from "@/server/services/workspace.service";
import { notFound } from "next/navigation";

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
  return <WorkspaceDetailView idOrSlug={id} />;
}
