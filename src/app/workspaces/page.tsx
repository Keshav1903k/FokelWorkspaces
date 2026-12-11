import type { Metadata } from "next";
import { cache } from "react";
import { getWorkspaces } from "@/server/services/workspace.service";
import {
  WorkspacesDirectoryClient,
  WorkspaceDirectoryCard,
} from "@/components/workspaces/WorkspacesDirectoryClient";
import {
  formatWorkspaceTypeLabel,
  normalizeWorkspaceType,
  WorkspaceEnumType,
} from "@/lib/workspace-type";

export const dynamic = "force-dynamic";

const getCachedWorkspaces = cache(
  async (city?: string, type?: WorkspaceEnumType, search?: string) => {
    return getWorkspaces({
      city,
      type,
      search,
      page: 1,
      limit: 200,
      sortBy: "newest",
    });
  }
);

interface WorkspacesPageProps {
  searchParams: Promise<{
    city?: string;
    type?: string;
    search?: string;
    scroll?: string;
  }>;
}

function serializeDirectoryCard(item: any): WorkspaceDirectoryCard {
  return {
    id: String(item.id),
    slug: String(item.slug || item.id),
    shortId: item.shortId || undefined,
    url: item.url || undefined,
    title: String(item.title),
    city: String(item.city),
    locality: item.location || undefined,
    location: String(item.location || item.city || ""),
    type: formatWorkspaceTypeLabel(item.type),
    price:
      item.priceDisplay ||
      item.price ||
      (item.priceMonthly ? `₹${item.priceMonthly}/mo` : "Contact for pricing"),
    rating: Number(item.rating || 4.8),
    image:
      item.primaryImage ||
      item.images?.[0]?.url ||
      (typeof item.images?.[0] === "string" ? item.images[0] : "") ||
      item.image ||
      "https://images.unsplash.com/photo-1497215728101-856f4ea42174",
  };
}

export async function generateMetadata({ searchParams }: WorkspacesPageProps): Promise<Metadata> {
  const params = await searchParams;
  const cityParam = params.city?.trim() || "";
  const typeParam = params.type?.trim() || "";
  const searchParam = params.search?.trim() || "";
  const canonicalType = normalizeWorkspaceType(typeParam);

  const result = await getCachedWorkspaces(
    cityParam && cityParam !== "All" ? cityParam : undefined,
    canonicalType,
    searchParam || undefined
  );

  const hasFilters = Boolean(
    (cityParam && cityParam !== "All") || canonicalType || searchParam
  );
  const total = result?.pagination?.total ?? result?.items?.length ?? 0;

  const typeLabel = canonicalType ? formatWorkspaceTypeLabel(canonicalType) : "Workspaces";
  const locationParts = [searchParam, cityParam && cityParam !== "All" ? cityParam : ""]
    .filter(Boolean)
    .join(", ");

  const title = locationParts
    ? `${typeLabel} in ${locationParts} | Officera`
    : canonicalType
    ? `${typeLabel} Across India | Officera`
    : "Explore Verified Workspaces Across India | Officera";

  const description = locationParts
    ? `Compare verified ${typeLabel.toLowerCase()} listings in ${locationParts}. Explore flexible desks, private cabins, and managed office suites on Officera.`
    : "Compare verified coworking desks, private office suites, managed corporate floors, and virtual office addresses across India.";

  const canonicalParams = new URLSearchParams();
  if (cityParam && cityParam !== "All") canonicalParams.set("city", cityParam);
  if (searchParam) canonicalParams.set("search", searchParam);
  if (canonicalType) canonicalParams.set("type", canonicalType);
  const canonicalQuery = canonicalParams.toString();
  const canonicalPath =
    hasFilters && total > 0 && canonicalQuery
      ? `/workspaces?${canonicalQuery}`
      : "/workspaces";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
    },
    robots:
      hasFilters && total === 0
        ? { index: false, follow: true }
        : { index: true, follow: true },
  };
}

export default async function WorkspacesPage({ searchParams }: WorkspacesPageProps) {
  const params = await searchParams;
  const cityParam = params.city?.trim() || "";
  const typeParam = params.type?.trim() || "";
  const searchParam = params.search?.trim() || "";
  const scrollParam = params.scroll?.trim() || "";

  const selectedCity = cityParam || "All";
  const selectedType = typeParam || "All";
  const canonicalType = normalizeWorkspaceType(typeParam);

  const data = await getCachedWorkspaces(
    selectedCity !== "All" ? selectedCity : undefined,
    canonicalType,
    searchParam || undefined
  );

  const initialWorkspaces = (data?.items || []).map(serializeDirectoryCard);

  return (
    <WorkspacesDirectoryClient
      initialWorkspaces={initialWorkspaces}
      selectedCity={selectedCity}
      selectedType={selectedType}
      searchParam={searchParam}
      shouldScroll={Boolean(cityParam || typeParam || searchParam || scrollParam)}
    />
  );
}
