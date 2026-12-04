import { NextResponse } from "next/server";
import {
  verifyAdminSession,
  getAdminListingDetail,
  adminUpdateListing,
  adminDeleteListing,
  approveListing,
  rejectListing,
} from "@/server/services/admin.service";
import { z } from "zod";

export const dynamic = "force-dynamic";

const listingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPROVE"),
  }),
  z.object({
    action: z.literal("REJECT"),
    reviewNotes: z.string().min(5, "Rejection notes must be at least 5 characters"),
  }),
]);

const updatePropertySchema = z.object({
  title: z.string().min(3, "Property title must be at least 3 characters").optional(),
  type: z.enum(["COWORKING", "MANAGED_OFFICE", "COMMERCIAL_OFFICE", "VIRTUAL_OFFICE"]).optional(),
  city: z.string().min(2).optional(),
  location: z.string().min(2).optional(),
  address: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  capacity: z.coerce.number().optional(),
  priceDisplay: z.string().min(1).optional(),
  priceMonthly: z.coerce.number().nullable().optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  status: z
    .enum(["PUBLISHED", "APPROVED", "PENDING_REVIEW", "PENDING_APPROVAL", "DRAFT", "REJECTED", "ARCHIVED"])
    .optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await verifyAdminSession();
    const { id } = await params;
    const listing = await getAdminListingDetail(id);
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    return NextResponse.json({ listing });
  } catch (error: any) {
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json({ error: error.message || "Failed to fetch listing" }, { status });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminSession();
    const { id } = await params;
    const body = await req.json();

    const parsed = listingActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.action === "APPROVE") {
      const updated = await approveListing(id, admin.id);
      return NextResponse.json({
        success: true,
        message: "Listing approved and published successfully",
        data: updated,
      });
    } else {
      const updated = await rejectListing(id, admin.id, parsed.data.reviewNotes);
      return NextResponse.json({
        success: true,
        message: "Listing rejected and feedback sent to partner",
        data: updated,
      });
    }
  } catch (error: any) {
    console.error("[Admin Listing Action Error]:", error);
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json(
      { error: error.message || "Action failed" },
      { status }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminSession();
    const { id } = await params;
    const body = await req.json();

    const parsed = updatePropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await adminUpdateListing(id, admin.id, parsed.data);
    return NextResponse.json({
      success: true,
      message: "Property updated successfully",
      data: updated,
    });
  } catch (error: any) {
    console.error("[Admin Update Listing Error]:", error);
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json(
      { error: error.message || "Failed to update property" },
      { status }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminSession();
    const { id } = await params;
    const result = await adminDeleteListing(id, admin.id);
    return NextResponse.json({
      success: true,
      message: "Property deleted successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("[Admin Delete Listing Error]:", error);
    const status = error.message?.includes("UNAUTHORIZED") ? 403 : 500;
    return NextResponse.json(
      { error: error.message || "Failed to delete property" },
      { status }
    );
  }
}
