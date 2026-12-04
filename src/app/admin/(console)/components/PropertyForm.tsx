"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Tag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Image as ImageIcon,
  Save,
  ArrowLeft,
} from "lucide-react";

const SPACE_TYPES = [
  { value: "COWORKING", label: "Coworking Space" },
  { value: "MANAGED_OFFICE", label: "Managed Office" },
  { value: "COMMERCIAL_OFFICE", label: "Commercial / Office Space" },
  { value: "VIRTUAL_OFFICE", label: "Virtual Office" },
] as const;

const CITIES = [
  "Delhi NCR",
  "Gurugram",
  "Noida",
  "Bangalore",
  "Mumbai",
  "Hyderabad",
  "Pune",
];

const PRESET_AMENITIES = [
  "High-Speed WiFi",
  "Meeting Rooms",
  "24/7 Access",
  "Power Backup",
  "Parking",
  "Cafeteria & Coffee",
  "Reception Desk",
  "Biometric Security",
  "GST Registration Support",
  "Mail & Courier Handling",
  "Printer & Scanner",
  "Air Conditioning",
];

const CURATED_IMAGES = [
  "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200",
  "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=1200",
  "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&q=80&w=1200",
  "https://images.unsplash.com/photo-1527192491265-7e15c55b1ed2?auto=format&fit=crop&q=80&w=1200",
];

export interface PropertyFormInitialData {
  id?: string;
  title: string;
  type: "COWORKING" | "MANAGED_OFFICE" | "COMMERCIAL_OFFICE" | "VIRTUAL_OFFICE";
  city: string;
  location: string;
  address?: string;
  state?: string;
  pincode?: string;
  capacity?: number;
  priceDisplay: string;
  priceMonthly?: number | null;
  description?: string;
  amenities: string[];
  images: string[];
  status: string;
}

interface PropertyFormProps {
  mode: "create" | "edit";
  initialData?: PropertyFormInitialData;
}

export default function PropertyForm({ mode, initialData }: PropertyFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [title, setTitle] = useState(initialData?.title || "");
  const [type, setType] = useState<PropertyFormInitialData["type"]>(
    initialData?.type || "COWORKING"
  );
  const [city, setCity] = useState(initialData?.city || "Delhi NCR");
  const [location, setLocation] = useState(initialData?.location || "");
  const [address, setAddress] = useState(initialData?.address || "");
  const [state, setState] = useState(initialData?.state || "");
  const [pincode, setPincode] = useState(initialData?.pincode || "");
  const [capacity, setCapacity] = useState<string>(
    initialData?.capacity !== undefined ? String(initialData.capacity) : "50"
  );
  const [priceDisplay, setPriceDisplay] = useState(initialData?.priceDisplay || "");
  const [priceMonthly, setPriceMonthly] = useState<string>(
    initialData?.priceMonthly ? String(initialData.priceMonthly) : ""
  );
  const [description, setDescription] = useState(initialData?.description || "");
  const [status, setStatus] = useState(initialData?.status || "PUBLISHED");

  const [amenities, setAmenities] = useState<string[]>(initialData?.amenities || []);
  const [customAmenity, setCustomAmenity] = useState("");

  const [images, setImages] = useState<string[]>(
    initialData?.images && initialData.images.length > 0
      ? initialData.images
      : [CURATED_IMAGES[0]]
  );
  const [newImageUrl, setNewImageUrl] = useState("");

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleAddCustomAmenity = () => {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    if (!amenities.includes(trimmed)) {
      setAmenities((prev) => [...prev, trimmed]);
    }
    setCustomAmenity("");
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setNewImageUrl("");
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload = {
        title: title.trim(),
        type,
        city: city.trim(),
        location: location.trim(),
        address: address.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        capacity: Number(capacity) || 50,
        priceDisplay: priceDisplay.trim(),
        priceMonthly: priceMonthly ? Number(priceMonthly) : null,
        description: description.trim(),
        amenities,
        images,
        status,
      };

      const url =
        mode === "create"
          ? "/api/admin/listings"
          : `/api/admin/listings/${initialData?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save property details.");
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(
        mode === "create"
          ? "New space listed successfully! Redirecting to properties list..."
          : "Property updated successfully! Redirecting..."
      );

      setTimeout(() => {
        router.push("/admin/listings");
        router.refresh();
      }, 900);
    } catch (err: any) {
      setErrorMsg(err.message || "Unexpected error while saving property.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
      {/* Status Feedback */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Section 1: Basic Info */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <Building2 className="w-5 h-5 text-orange-400" />
          <h2 className="text-base font-bold text-white">Property Identity & Status</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Property / Space Title*
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Officera Executive Suites — Connaught Place"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Workspace Type*
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-orange-500 transition-colors"
            >
              {SPACE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Listing Status*
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-orange-500 transition-colors"
            >
              <option value="PUBLISHED">Published (Live on Website)</option>
              <option value="APPROVED">Approved (Live on Website)</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="DRAFT">Draft (Hidden)</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 2: Location & Pricing */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <MapPin className="w-5 h-5 text-blue-400" />
          <h2 className="text-base font-bold text-white">Location, Capacity & Pricing</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              City*
            </label>
            <select
              value={CITIES.includes(city) ? city : "OTHER"}
              onChange={(e) => {
                if (e.target.value !== "OTHER") setCity(e.target.value);
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-orange-500 transition-colors"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Locality / Micro-Market*
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Connaught Place, Sector 62, BKC"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Seat Capacity
            </label>
            <input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="e.g. 120"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Full Street Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Building name, block/floor, landmark"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Pincode
            </label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="e.g. 110001"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Display Price Label*
            </label>
            <input
              type="text"
              required
              value={priceDisplay}
              onChange={(e) => setPriceDisplay(e.target.value)}
              placeholder="e.g. ₹8,500/seat or ₹1,499/month"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Monthly Numeric Rate (INR)
            </label>
            <input
              type="number"
              min={0}
              value={priceMonthly}
              onChange={(e) => setPriceMonthly(e.target.value)}
              placeholder="e.g. 8500"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              State Code / Name
            </label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="e.g. Delhi, Haryana, Karnataka"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
            Property Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe workspace highlights, metro proximity, infrastructure, and floor amenities..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors"
          />
        </div>
      </div>

      {/* Section 3: Amenities */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <Tag className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold text-white">Amenities & Facilities</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_AMENITIES.map((item) => {
            const active = amenities.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleAmenity(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                  active
                    ? "bg-orange-500/20 text-orange-300 border-orange-500/50"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {active ? "✓ " : "+ "}
                {item}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 pt-2">
          <input
            type="text"
            value={customAmenity}
            onChange={(e) => setCustomAmenity(e.target.value)}
            placeholder="Add custom amenity (e.g. Terrace Lounge)..."
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500"
          />
          <button
            type="button"
            onClick={handleAddCustomAmenity}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {amenities.map((a) => (
              <span
                key={a}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-200 text-xs"
              >
                {a}
                <button
                  type="button"
                  onClick={() => toggleAmenity(a)}
                  className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Section 4: Property Images */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <ImageIcon className="w-5 h-5 text-purple-400" />
          <h2 className="text-base font-bold text-white">Property Photos</h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Paste image URL (https://... or /images/properties/...)"
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Photo URL
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span>Quick stock presets:</span>
          {CURATED_IMAGES.map((imgUrl, idx) => (
            <button
              key={imgUrl}
              type="button"
              onClick={() => {
                if (!images.includes(imgUrl)) setImages((prev) => [...prev, imgUrl]);
              }}
              className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] cursor-pointer"
            >
              + Office Photo {idx + 1}
            </button>
          ))}
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative group aspect-video rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800"
              >
                <img
                  src={url}
                  alt={`Property preview ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-orange-600 text-white text-[10px] font-bold">
                    Primary
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                  title="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Controls */}
      <div className="flex items-center justify-between pt-2">
        <Link
          href="/admin/listings"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Cancel
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm shadow-lg shadow-orange-600/20 transition-all cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              {mode === "create" ? "Publish Property Listing" : "Save Property Changes"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
