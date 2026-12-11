import type { Metadata } from "next";
import { cache } from "react";
import { getWorkspaceByIdOrSlug } from "@/server/services/workspace.service";
import { getWorkspaceUrl } from "@/lib/workspace-url";
import { formatWorkspaceTypeLabel } from "@/lib/workspace-type";

export const getCachedWorkspaceByIdOrSlug = cache(async (idOrSlug: string) => {
  return getWorkspaceByIdOrSlug(idOrSlug);
});

export async function buildWorkspaceDetailMetadata(idOrSlug: string): Promise<Metadata> {
  const workspace = await getCachedWorkspaceByIdOrSlug(idOrSlug);
  if (!workspace) {
    return {
      title: "Workspace Not Found | Officera",
      robots: { index: false, follow: false },
    };
  }

  const typeLabel = formatWorkspaceTypeLabel((workspace as any).type);
  const title = `${workspace.title} - ${typeLabel} in ${workspace.location} | Officera`;
  const description =
    workspace.description?.slice(0, 158) ||
    `Explore ${workspace.title} in ${workspace.location}, ${workspace.city}. Book a tour or request pricing on Officera.`;
  const canonicalUrl = getWorkspaceUrl({
    id: String(workspace.id),
    slug: (workspace as any).slug,
    shortId: (workspace as any).shortId,
    url: (workspace as any).url,
    type: (workspace as any).type,
  });

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
    },
  };
}
