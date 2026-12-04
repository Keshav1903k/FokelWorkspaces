import { WorkspaceDetailView } from '@/components/workspaces/WorkspaceDetailView';
import { getWorkspaceByIdOrSlug } from '@/server/services/workspace.service';
import { notFound } from 'next/navigation';

export const dynamic = "force-dynamic";

export default async function DetailPage({
  params,
}: {
  params: Promise<{ slug: string[] | string }>;
}) {
  const { slug } = await params;
  const slugParam = Array.isArray(slug) ? slug[slug.length - 1] : slug;
  const workspace = await getWorkspaceByIdOrSlug(slugParam);
  if (!workspace) {
    notFound();
  }
  const initialSpace = JSON.parse(JSON.stringify(workspace));
  return <WorkspaceDetailView idOrSlug={slugParam} initialSpace={initialSpace} />;
}
