import Link from "next/link";
import { PlusCircle, ChevronLeft } from "lucide-react";
import PropertyForm from "../../components/PropertyForm";

export const metadata = {
  title: "List New Space | Officera Admin",
};

export default function AdminNewListingPage() {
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
            <PlusCircle className="w-6 h-6 text-orange-500" />
            List a New Workspace Property
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Add a verified coworking, managed office, commercial space, or virtual office directly to Officera
          </p>
        </div>
      </div>

      <PropertyForm mode="create" />
    </div>
  );
}
