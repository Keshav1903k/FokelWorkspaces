import { getAdminListingDetail } from "@/server/services/admin.service";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Pencil } from "lucide-react";
import PropertyForm from "../../../components/PropertyForm";

export const dynamic = "force-dynamic";

interface EditListingPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditListingPage({ params }: EditListingPageProps) {
  const { id } = await params;
  const listing = await getAdminListingDetail(id);

  if (!listing) {
    notFound();
  }

  const initialData = {
    id: listing.id,
    title: listing.title,
    type: listing.type as "COWORKING" | "MANAGED_OFFICE" | "COMMERCIAL_OFFICE" | "VIRTUAL_OFFICE",
    city: listing.city,
    location: listing.location,
    address: listing.address || "",
    state: listing.state || "",
    pincode: listing.pincode || "",
    capacity: listing.capacity || 50,
    priceDisplay: listing.priceDisplay,
    priceMonthly: listing.priceMonthly ? Number(listing.priceMonthly) : null,
    description: listing.description || "",
    amenities: (listing.amenities || []).map((a: any) => a.amenity?.name || a.name).filter(Boolean),
    images: (listing.images || []).map((img: any) => img.url || img.previewUrl).filter(Boolean),
    status: listing.status || "PUBLISHED",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
        <Link
          href="/admin/listings"
          className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Pencil className="w-5 h-5 text-orange-500" />
            Edit Property: {listing.title}
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Modify property details, pricing, amenities, photos, or publication status
          </p>
        </div>
      </div>

      <PropertyForm mode="edit" initialData={initialData} />
    </div>
  );
}
