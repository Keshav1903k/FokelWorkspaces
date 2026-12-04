import { NextResponse } from "next/server";
import {
  verifyAdminSession,
  getAdminListingsQueue,
  adminCreateListing,
} from "@/server/services/admin.service";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createPropertySchema = z.object({
  title: z.string().min(3, "Property title must be at least 3 characters"),
  type: z.enum(["COWORKING", "MANAGED_OFFICE", "COMMERCIAL_OFFICE", "VIRTUAL_OFFICE"]),
  city: z.string().min(2, "City is required"),
  location: z.string().min(2, "Locality / area is required"),
  address: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  capacity: z.coerce.number().optional(),
  priceDisplay: z.string().min(1, "Display price is required (e.g. ₹8,500/seat)"),
  priceMonthly: z.coerce.number().nullable().optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).default([]),
  images: z.array(z.string()).default([]),
  status: z
    .enum(["PUBLISHED", "APPROVED", "PENDING_REVIEW", "PENDING_APPROVAL", "DRAFT", "REJECTED"])
    .default("PUBLISHED"),
});

export async function GET(req: Request) {
  try {
    await verifyAdminSession();
    const { searchParams } = new URL(req.url);
    const data = await getAdminListingsQueue({
      status: searchParams.get("status") || "ALL",
      city: searchParams.get("city") || "ALL",
      search: searchParams.get("search") || "",
      page: Number(searchParams.get("page")) || 1,
      limit: Number(searchParams.get("limit")) || 20,
    });
    return NextResponse.json(data);
  } catch (error: any) {
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json({ error: error.message || "Failed to fetch listings" }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await verifyAdminSession();
    const body = await req.json();

    const parsed = createPropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await adminCreateListing(admin.id, parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: "Property created and added to catalog successfully",
        data: created,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[Admin Create Listing API Error]:", error);
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json(
      { error: error.message || "Failed to create property" },
      { status }
    );
  }
}
