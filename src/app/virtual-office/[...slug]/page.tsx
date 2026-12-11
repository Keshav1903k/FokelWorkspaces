import type { Metadata } from 'next';
import { WorkspaceDetailView } from '@/components/workspaces/WorkspaceDetailView';
import {
  buildWorkspaceDetailMetadata,
  getCachedWorkspaceByIdOrSlug,
} from '@/lib/workspace-metadata';
import { notFound } from 'next/navigation';

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] | string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const slugParam = Array.isArray(slug) ? slug[slug.length - 1] : slug;
  return buildWorkspaceDetailMetadata(slugParam);
}

export default async function DetailPage({
  params,
}: {
  params: Promise<{ slug: string[] | string }>;
}) {
  const { slug } = await params;
  const slugParam = Array.isArray(slug) ? slug[slug.length - 1] : slug;
  const workspace = await getCachedWorkspaceByIdOrSlug(slugParam);
  if (!workspace) {
    notFound();
  }
  const initialSpace = JSON.parse(JSON.stringify(workspace));
  return <WorkspaceDetailView idOrSlug={slugParam} initialSpace={initialSpace} />;
}
