"use client";

import { useEffect, useState } from "react";
import { Building2, MapPin } from "lucide-react";
import { AdvancedSearch } from "@/components/search/AdvancedSearch";
import { getWorkspaceUrl } from "@/lib/workspace-url";
import { formatWorkspaceTypeLabel, normalizeWorkspaceType } from "@/lib/workspace-type";
import Link from "next/link";

export interface WorkspaceDirectoryCard {
  id: string;
  slug: string;
  shortId?: string;
  url?: string;
  title: string;
  city: string;
  locality?: string;
  location: string;
  type: string;
  price: string;
  rating: number;
  image: string;
}

interface WorkspacesDirectoryClientProps {
  initialWorkspaces: WorkspaceDirectoryCard[];
  selectedCity: string;
  selectedType: string;
  searchParam: string;
  shouldScroll?: boolean;
}

function getListingsHeading(selectedCity: string, selectedType: string, searchParam: string): string {
  const typeLabel = selectedType !== "All" ? formatWorkspaceTypeLabel(selectedType) : "Workspaces";
  if (selectedCity === "All" && selectedType === "All" && !searchParam) {
    return "All verified workspaces";
  }
  if (searchParam && selectedCity !== "All") {
    return `${typeLabel} in ${searchParam}, ${selectedCity}`;
  }
  if (selectedCity !== "All") {
    return `${typeLabel} in ${selectedCity}`;
  }
  if (searchParam) {
    return `${typeLabel} matching "${searchParam}"`;
  }
  return typeLabel;
}

export function WorkspacesDirectoryClient({
  initialWorkspaces,
  selectedCity,
  selectedType,
  searchParam,
  shouldScroll = false,
}: WorkspacesDirectoryClientProps) {
  const [workspaces, setWorkspaces] = useState<WorkspaceDirectoryCard[]>(initialWorkspaces);

  useEffect(() => {
    setWorkspaces(initialWorkspaces);
  }, [initialWorkspaces]);

  useEffect(() => {
    if (shouldScroll) {
      const el = document.getElementById("listings");
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth" });
        }, 120);
      }
    }
  }, [shouldScroll, selectedCity, selectedType, searchParam]);

  useEffect(() => {
    let isMounted = true;
    async function refreshListings() {
      try {
        const params = new URLSearchParams();
        if (selectedCity !== "All") params.set("city", selectedCity);
        const canonicalType = normalizeWorkspaceType(selectedType);
        if (canonicalType) params.set("type", canonicalType);
        if (searchParam) params.set("search", searchParam);
        params.set("limit", "200");

        const res = await fetch(`/api/workspaces?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!isMounted || !Array.isArray(data.items)) return;

        setWorkspaces(
          data.items.map((item: any) => ({
            id: item.id,
            slug: item.slug || item.id,
            shortId: item.shortId,
            url: item.url,
            title: item.title,
            city: item.city,
            locality: item.location,
            location: item.location,
            type: formatWorkspaceTypeLabel(item.type),
            price: item.priceDisplay || (item.priceMonthly ? `₹${item.priceMonthly}/mo` : "Contact for pricing"),
            rating: item.rating || 4.8,
            image:
              item.primaryImage ||
              item.images?.[0]?.url ||
              "https://images.unsplash.com/photo-1497215728101-856f4ea42174",
          }))
        );
      } catch (err) {
        console.warn("Could not refresh workspace listings:", err);
      }
    }

    refreshListings();
    return () => {
      isMounted = false;
    };
  }, [selectedCity, selectedType, searchParam]);

  const heading = getListingsHeading(selectedCity, selectedType, searchParam);

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      {/* Hero */}
      <section className="relative bg-[#121316] text-white pt-28 pb-16 border-b border-[#2E2F34] overflow-hidden">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-6 h-px bg-primary" />
              <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                Workspace Directory
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight tracking-tight mb-3">
              Explore workspaces across India
            </h1>
            <p className="text-base text-[#9E9EA5] leading-relaxed">
              Compare verified coworking desks, private office suites, managed corporate floors, and virtual office addresses across top business districts.
            </p>
          </div>

          <div className="mt-8">
            <AdvancedSearch initialCity={selectedCity} initialType={selectedType} />
          </div>
        </div>
      </section>

      {/* Workspace Listings */}
      <section id="listings" className="py-16 bg-[#FAF8F5]">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="mb-8 pb-4 border-b border-[#E3DDD3]">
            <h2 className="text-2xl font-bold text-[#18191C] tracking-tight mb-1">
              {heading}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#5C5D61]">
              <span className="font-semibold text-[#18191C]">{workspaces.length}</span> workspace listings available
            </p>
          </div>

          {workspaces.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workspaces.map((space) => (
                <div
                  key={space.id}
                  className="bg-white border border-[#E3DDD3] rounded-sm overflow-hidden flex flex-col justify-between group hover:border-primary transition-all shadow-sm"
                >
                  <Link href={getWorkspaceUrl(space)} className="relative aspect-[16/10] overflow-hidden bg-[#F3EFEA] block">
                    <img
                      src={space.image}
                      alt={space.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>

                  <div className="p-4 sm:p-5 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h3 className="text-base sm:text-lg font-bold text-[#18191C] group-hover:text-primary transition-colors tracking-tight line-clamp-1">
                          <Link href={getWorkspaceUrl(space)}>
                            {space.title}
                          </Link>
                        </h3>
                        <div className="flex items-center gap-0.5 text-xs font-bold text-[#18191C] shrink-0 pt-0.5">
                          ★ {space.rating}
                        </div>
                      </div>

                      <p className="text-xs text-[#5C5D61] flex items-center gap-1.5 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" /> {space.location}
                      </p>
                    </div>

                    <div className="pt-3.5 mt-4 border-t border-[#E3DDD3] flex items-center justify-between">
                      <span className="text-sm sm:text-base font-bold text-[#18191C]">
                        {space.price}
                      </span>
                      <Link
                        href={getWorkspaceUrl(space)}
                        className="bg-primary hover:bg-[#A93E1B] text-white px-3.5 py-1.5 rounded-sm font-semibold text-xs transition-colors"
                      >
                        View details →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-20 text-center bg-white border border-[#E3DDD3] rounded-sm p-8">
              <Building2 className="w-12 h-12 text-[#5C5D61] mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold text-[#18191C] mb-2">No matching workspaces found</h3>
              <p className="text-xs text-[#5C5D61] mb-6">
                Use the search bar above to explore another city or workspace format.
              </p>
              <Link
                href="/workspaces"
                className="inline-block bg-primary hover:bg-[#A93E1B] text-white px-6 py-2.5 rounded-sm text-xs font-semibold transition-colors"
              >
                View all workspaces
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
