import type { Metadata } from "next";
import { WorkspaceDetailView } from "@/components/workspaces/WorkspaceDetailView";
import {
  buildWorkspaceDetailMetadata,
  getCachedWorkspaceByIdOrSlug,
} from "@/lib/workspace-metadata";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (id === "list-space") {
    return { title: "Workspace Not Found | Officera", robots: { index: false, follow: false } };
  }
  return buildWorkspaceDetailMetadata(id);
}

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (id === "list-space") {
    notFound();
  }
  const workspace = await getCachedWorkspaceByIdOrSlug(id);
  if (!workspace) {
    notFound();
  }
  const initialSpace = JSON.parse(JSON.stringify(workspace));
  return <WorkspaceDetailView idOrSlug={id} initialSpace={initialSpace} />;
}
