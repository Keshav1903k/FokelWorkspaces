import { db, withDbTimeout } from "../db";
import { ListingStatus, BookingStatus, CallbackStatus, Role, WorkspaceType } from "@prisma/client";
import { auth } from "@/auth";
import { promoteListingImagesToPublic, getPendingImageSignedUrl } from "./storage.service";
import {
  notifyPartnerListingApproved,
  notifyPartnerListingRejected,
  notifyBookingStatusUpdated,
} from "./notification.service";
import { revalidatePath } from "next/cache";
import {
  getEffectiveWorkspaces,
  findEffectiveWorkspace,
  upsertStoredWorkspace,
  deleteStoredWorkspace,
  mapTypeToEnum,
  StoredWorkspaceRecord,
} from "../workspace-store";
import { getStoredUsers } from "../user-store";

export interface AdminPropertyInput {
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
  amenities?: string[];
  images?: string[];
  status?: string;
}

/**
 * Server-side Admin Role Verification
 * Checked at the start of EVERY admin service function and route handler.
 */
export async function verifyAdminSession() {
  const session = await auth();
  const user = session?.user as any;
  if (!user?.id || user.role !== Role.ADMIN) {
    throw new Error("UNAUTHORIZED: Admin privileges required.");
  }
  return user as { id: string; email?: string | null; name?: string | null; role: Role };
}

function formatFallbackListingRow(ws: StoredWorkspaceRecord) {
  return {
    id: ws.id,
    slug: ws.slug,
    shortId: ws.shortId || null,
    url: ws.url || null,
    title: ws.title,
    type: ws.type,
    city: ws.city,
    location: ws.location,
    address: ws.address || null,
    state: ws.state || null,
    pincode: ws.pincode || null,
    capacity: ws.capacity || 50,
    priceDisplay: ws.priceDisplay,
    priceMonthly: ws.priceMonthly ?? null,
    rating: ws.rating ?? 4.8,
    description: ws.description || "",
    status: ws.status || "PUBLISHED",
    reviewNotes: ws.reviewNotes || null,
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
    partner: {
      id: "partner-officera",
      name: ws.partnerName || "Officera Curation",
      email: ws.partnerEmail || "officera.spaces@gmail.com",
    },
    reviewedBy: null,
    images: (ws.images && ws.images.length > 0
      ? ws.images
      : ["https://images.unsplash.com/photo-1497215728101-856f4ea42174"]
    ).map((url, idx) => ({
      id: `img-${idx}`,
      url,
      previewUrl: url,
      isPrimary: idx === 0,
      order: idx,
    })),
    amenities: (ws.amenities || []).map((name, idx) => ({
      amenityId: `am-${idx}`,
      amenity: { id: `am-${idx}`, name },
    })),
    bookings: [],
    callbacks: [],
  };
}

/**
 * 1. Overview Statistics for /admin
 */
export async function getAdminOverviewStats() {
  await verifyAdminSession();

  try {
    const [
      totalAllWorkspaces,
      activeListingsCount,
      pendingListingsCount,
      registeredUsersCount,
      upcomingToursCount,
      newCallbacksCount,
      recentAudits,
    ] = await withDbTimeout(
      Promise.all([
        db.workspace.count(),
        db.workspace.count({
          where: {
            status: { in: [ListingStatus.PUBLISHED, ListingStatus.APPROVED] },
          },
        }),
        db.workspace.count({
          where: {
            status: { in: [ListingStatus.PENDING_REVIEW, ListingStatus.PENDING_APPROVAL] },
          },
        }),
        db.user.count(),
        db.tourBooking.count({
          where: {
            status: { in: [BookingStatus.REQUESTED, BookingStatus.CONFIRMED, BookingStatus.RESCHEDULED] },
            visitDate: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
          },
        }),
        db.callbackRequest.count({
          where: { status: CallbackStatus.NEW },
        }),
        db.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            user: { select: { name: true, email: true } },
          },
        }),
      ]),
      4000
    );

    if (totalAllWorkspaces === 0) {
      throw new Error("Database unseeded");
    }

    return {
      activeListingsCount,
      pendingListingsCount,
      registeredUsersCount,
      upcomingToursCount,
      newCallbacksCount,
      recentAudits,
    };
  } catch (err) {
    console.warn("[Admin Overview] Database offline, using local catalog stats");
    const allWorkspaces = getEffectiveWorkspaces(true);
    const activeListingsCount = allWorkspaces.filter(
      (w) => w.status === "PUBLISHED" || w.status === "APPROVED"
    ).length;
    const pendingListingsCount = allWorkspaces.filter(
      (w) => w.status === "PENDING_REVIEW" || w.status === "PENDING_APPROVAL"
    ).length;
    const storedUsers = getStoredUsers();

    return {
      activeListingsCount,
      pendingListingsCount,
      registeredUsersCount: storedUsers.length,
      upcomingToursCount: 0,
      newCallbacksCount: 0,
      recentAudits: [] as any[],
    };
  }
}

/**
 * 2. Listings Queue for /admin/listings
 */
export async function getAdminListingsQueue(params: {
  status?: string;
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  await verifyAdminSession();

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(params.limit) || 15));
  const skip = (page - 1) * limit;

  try {
    const where: any = {};

    if (params.status && params.status !== "ALL") {
      where.status = params.status as ListingStatus;
    }

    if (params.city && params.city !== "ALL") {
      where.city = { contains: params.city, mode: "insensitive" };
    }

    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { location: { contains: params.search, mode: "insensitive" } },
        { city: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [unfilteredTotal, total, listings] = await withDbTimeout(
      Promise.all([
        db.workspace.count(),
        db.workspace.count({ where }),
        db.workspace.findMany({
          where,
          skip,
          take: limit,
          orderBy: [{ updatedAt: "desc" }],
          include: {
            partner: {
              select: { id: true, name: true, email: true },
            },
            images: {
              where: { isPrimary: true },
              take: 1,
            },
          },
        }),
      ]),
      4000
    );

    if (unfilteredTotal === 0) {
      throw new Error("Database unseeded");
    }

    return {
      listings,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
    };
  } catch (err) {
    console.warn("[Admin Listings] Database offline, serving local catalog & overrides");
    let items = getEffectiveWorkspaces(true);

    if (params.status && params.status !== "ALL") {
      items = items.filter((w) => w.status === params.status);
    }

    if (params.city && params.city !== "ALL") {
      const targetCity = params.city.toLowerCase();
      items = items.filter((w) => w.city.toLowerCase().includes(targetCity));
    }

    if (params.search && params.search.trim() !== "") {
      const q = params.search.trim().toLowerCase();
      items = items.filter(
        (w) =>
          w.title.toLowerCase().includes(q) ||
          w.location.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q)
      );
    }

    const total = items.length;
    const paginated = items.slice(skip, skip + limit).map(formatFallbackListingRow);

    return {
      listings: paginated,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
    };
  }
}

/**
 * 3. Full Listing Detail for /admin/listings/[id] and Edit view
 */
export async function getAdminListingDetail(id: string) {
  await verifyAdminSession();

  try {
    const listing = await withDbTimeout(
      db.workspace.findFirst({
        where: {
          OR: [{ id }, { slug: id }, { slug: id.toLowerCase() }],
        },
        include: {
          partner: {
            select: { id: true, name: true, email: true },
          },
          reviewedBy: {
            select: { id: true, name: true, email: true },
          },
          images: {
            orderBy: { order: "asc" },
          },
          amenities: {
            include: { amenity: true },
          },
          bookings: {
            orderBy: { createdAt: "desc" },
            take: 10,
          },
          callbacks: {
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      }),
      6000
    );

    if (listing) {
      const resolvedImages = await Promise.all(
        listing.images.map(async (img) => {
          let previewUrl = img.url;
          if (!img.url.startsWith("http://") && !img.url.startsWith("https://") && !img.url.startsWith("/")) {
            previewUrl = await getPendingImageSignedUrl(img.url);
          }
          return {
            ...img,
            previewUrl,
          };
        })
      );

      return {
        ...listing,
        priceMonthly: listing.priceMonthly ? Number(listing.priceMonthly) : null,
        images: resolvedImages,
      };
    }
  } catch (err) {
    console.warn("[Admin Detail] Database offline, looking up in local store");
  }

  const fallback = findEffectiveWorkspace(id);
  if (!fallback) return null;
  return formatFallbackListingRow(fallback);
}

/**
 * 3b. Admin Create New Property (List Space in Admin Console)
 */
export async function adminCreateListing(adminUserId: string, data: AdminPropertyInput) {
  await verifyAdminSession();

  const id = `ws-${Date.now()}`;
  const baseSlug = (data.title || "workspace")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  const mappedType = mapTypeToEnum(data.type);
  const statusStr = data.status || "PUBLISHED";
  const imageUrls = (data.images || []).filter((u) => u && u.trim() !== "");
  const finalImages =
    imageUrls.length > 0
      ? imageUrls
      : ["https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=1200"];
  const amenitiesList = (data.amenities || []).filter((a) => a && a.trim() !== "");

  let dbRecordId = id;
  let dbCreated: any = null;

  try {
    dbCreated = await withDbTimeout(
      db.workspace.create({
        data: {
          slug,
          title: data.title.trim(),
          type: mappedType as WorkspaceType,
          city: data.city.trim(),
          location: data.location.trim(),
          address: data.address?.trim() || `${data.location.trim()}, ${data.city.trim()}`,
          state: data.state?.trim() || null,
          pincode: data.pincode?.trim() || null,
          capacity: data.capacity ? Number(data.capacity) : 50,
          priceDisplay: data.priceDisplay.trim(),
          priceMonthly: data.priceMonthly ? Number(data.priceMonthly) : null,
          description: data.description?.trim() || "",
          status: statusStr as ListingStatus,
          publishedAt: statusStr === "PUBLISHED" || statusStr === "APPROVED" ? new Date() : null,
          reviewedById: adminUserId.startsWith("admin-") ? null : adminUserId,
          reviewedAt: new Date(),
        },
      }),
      6000
    );

    if (dbCreated) {
      dbRecordId = dbCreated.id;

      if (finalImages.length > 0) {
        await withDbTimeout(
          db.workspaceImage.createMany({
            data: finalImages.map((url, idx) => ({
              workspaceId: dbCreated.id,
              url,
              order: idx,
              isPrimary: idx === 0,
            })),
          }),
          6000
        );
      }

      if (amenitiesList.length > 0) {
        const amenityRows = await withDbTimeout(
          Promise.all(
            amenitiesList.map((name) =>
              db.amenity.upsert({
                where: { name },
                update: {},
                create: { name, category: "General" },
              })
            )
          ),
          6000
        );
        await withDbTimeout(
          db.workspaceAmenity.createMany({
            data: amenityRows.map((a) => ({
              workspaceId: dbCreated.id,
              amenityId: a.id,
            })),
            skipDuplicates: true,
          }),
          6000
        );
      }

      if (!adminUserId.startsWith("admin-")) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            actorId: adminUserId,
            action: "LISTING_CREATE",
            entityType: "WORKSPACE",
            entityId: dbCreated.id,
            metadata: { status: statusStr, title: data.title },
            details: `Admin listed new property "${data.title}" (${data.city})`,
          },
        });
      }
    }
  } catch (err: any) {
    console.warn("[Admin Create Listing] Database error:", err);
    if (process.env.VERCEL) {
      throw new Error(err?.message || "Failed to persist new property to database.");
    }
  }

  const nowIso = new Date().toISOString();
  const stored = upsertStoredWorkspace({
    id: dbRecordId,
    slug: dbCreated?.slug || slug,
    title: data.title.trim(),
    type: mappedType,
    city: data.city.trim(),
    location: data.location.trim(),
    address: data.address?.trim() || `${data.location.trim()}, ${data.city.trim()}`,
    state: data.state?.trim() || "",
    pincode: data.pincode?.trim() || "",
    capacity: data.capacity ? Number(data.capacity) : 50,
    priceDisplay: data.priceDisplay.trim(),
    priceMonthly: data.priceMonthly ? Number(data.priceMonthly) : null,
    rating: 4.8,
    description: data.description?.trim() || "",
    amenities: amenitiesList,
    images: finalImages,
    status: statusStr,
    partnerName: "Officera Admin",
    partnerEmail: "officera.spaces@gmail.com",
    createdAt: nowIso,
    updatedAt: nowIso,
    isCustom: true,
  });

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/listings");
    revalidatePath("/workspaces");
    revalidatePath("/");
  } catch {}

  return dbCreated || formatFallbackListingRow(stored);
}

/**
 * 3c. Admin Edit / Update Existing Property
 */
export async function adminUpdateListing(
  listingId: string,
  adminUserId: string,
  data: Partial<AdminPropertyInput>
) {
  await verifyAdminSession();

  const existingFallback = findEffectiveWorkspace(listingId);
  const mappedType = data.type ? mapTypeToEnum(data.type) : existingFallback?.type || "COWORKING";
  const imageUrls = data.images ? data.images.filter((u) => u && u.trim() !== "") : undefined;
  const amenitiesList = data.amenities ? data.amenities.filter((a) => a && a.trim() !== "") : undefined;

  let dbUpdated: any = null;
  try {
    const existingDb = await withDbTimeout(
      db.workspace.findFirst({
        where: { OR: [{ id: listingId }, { slug: listingId }, { slug: listingId.toLowerCase() }] },
      }),
      6000
    );

    if (existingDb) {
      dbUpdated = await withDbTimeout(
        db.workspace.update({
          where: { id: existingDb.id },
          data: {
            ...(data.title !== undefined && { title: data.title.trim() }),
            ...(data.type !== undefined && { type: mappedType as WorkspaceType }),
            ...(data.city !== undefined && { city: data.city.trim() }),
            ...(data.location !== undefined && { location: data.location.trim() }),
            ...(data.address !== undefined && { address: data.address.trim() }),
            ...(data.state !== undefined && { state: data.state.trim() }),
            ...(data.pincode !== undefined && { pincode: data.pincode.trim() }),
            ...(data.capacity !== undefined && { capacity: Number(data.capacity) }),
            ...(data.priceDisplay !== undefined && { priceDisplay: data.priceDisplay.trim() }),
            ...(data.priceMonthly !== undefined && {
              priceMonthly: data.priceMonthly ? Number(data.priceMonthly) : null,
            }),
            ...(data.description !== undefined && { description: data.description.trim() }),
            ...(data.status !== undefined && { status: data.status as ListingStatus }),
          },
        }),
        6000
      );

      if (imageUrls !== undefined) {
        await withDbTimeout(
          db.workspaceImage.deleteMany({ where: { workspaceId: existingDb.id } }),
          6000
        );
        if (imageUrls.length > 0) {
          await withDbTimeout(
            db.workspaceImage.createMany({
              data: imageUrls.map((url, idx) => ({
                workspaceId: existingDb.id,
                url,
                order: idx,
                isPrimary: idx === 0,
              })),
            }),
            6000
          );
        }
      }

      if (amenitiesList !== undefined) {
        await withDbTimeout(
          db.workspaceAmenity.deleteMany({ where: { workspaceId: existingDb.id } }),
          6000
        );
        if (amenitiesList.length > 0) {
          const amenityRows = await withDbTimeout(
            Promise.all(
              amenitiesList.map((name) =>
                db.amenity.upsert({
                  where: { name },
                  update: {},
                  create: { name, category: "General" },
                })
              )
            ),
            6000
          );
          await withDbTimeout(
            db.workspaceAmenity.createMany({
              data: amenityRows.map((a) => ({
                workspaceId: existingDb.id,
                amenityId: a.id,
              })),
              skipDuplicates: true,
            }),
            6000
          );
        }
      }

      if (!adminUserId.startsWith("admin-")) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            actorId: adminUserId,
            action: "LISTING_UPDATE",
            entityType: "WORKSPACE",
            entityId: existingDb.id,
            metadata: { title: data.title || existingDb.title },
            details: `Admin updated property "${data.title || existingDb.title}"`,
          },
        });
      }
    }
  } catch (err: any) {
    console.warn("[Admin Update Listing] Database error:", err);
    if (process.env.VERCEL) {
      throw new Error(err?.message || "Failed to persist property update to database.");
    }
  }

  const mergedRecord: StoredWorkspaceRecord = {
    id: listingId,
    slug: dbUpdated?.slug || existingFallback?.slug || listingId,
    shortId: existingFallback?.shortId,
    url: existingFallback?.url,
    title: data.title?.trim() || dbUpdated?.title || existingFallback?.title || "Workspace",
    type: mappedType,
    city: data.city?.trim() || dbUpdated?.city || existingFallback?.city || "Delhi NCR",
    location: data.location?.trim() || dbUpdated?.location || existingFallback?.location || "",
    address: data.address?.trim() ?? existingFallback?.address ?? "",
    state: data.state?.trim() ?? existingFallback?.state ?? "",
    pincode: data.pincode?.trim() ?? existingFallback?.pincode ?? "",
    capacity: data.capacity !== undefined ? Number(data.capacity) : existingFallback?.capacity || 50,
    priceDisplay: data.priceDisplay?.trim() || dbUpdated?.priceDisplay || existingFallback?.priceDisplay || "Contact for pricing",
    priceMonthly:
      data.priceMonthly !== undefined
        ? data.priceMonthly
        : existingFallback?.priceMonthly ?? null,
    rating: existingFallback?.rating ?? 4.8,
    description: data.description?.trim() ?? existingFallback?.description ?? "",
    amenities: amenitiesList ?? existingFallback?.amenities ?? [],
    images:
      imageUrls && imageUrls.length > 0
        ? imageUrls
        : existingFallback?.images ?? ["https://images.unsplash.com/photo-1497215728101-856f4ea42174"],
    status: data.status || dbUpdated?.status || existingFallback?.status || "PUBLISHED",
    partnerName: existingFallback?.partnerName || "Officera Curation",
    partnerEmail: existingFallback?.partnerEmail || "officera.spaces@gmail.com",
    createdAt: existingFallback?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isCustom: existingFallback?.isCustom,
  };

  upsertStoredWorkspace(mergedRecord);

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/listings");
    revalidatePath(`/admin/listings/${listingId}`);
    revalidatePath("/workspaces");
    revalidatePath("/", "layout");
  } catch {}

  return dbUpdated || formatFallbackListingRow(mergedRecord);
}

/**
 * 3d. Admin Delete Property
 */
export async function adminDeleteListing(listingId: string, adminUserId: string) {
  await verifyAdminSession();

  const existingFallback = findEffectiveWorkspace(listingId);

  try {
    const existingDb = await withDbTimeout(
      db.workspace.findFirst({
        where: { OR: [{ id: listingId }, { slug: listingId }, { slug: listingId.toLowerCase() }] },
        select: { id: true, title: true },
      }),
      6000
    );
    if (existingDb) {
      await withDbTimeout(
        db.workspace.delete({ where: { id: existingDb.id } }),
        6000
      );
      if (!adminUserId.startsWith("admin-")) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            actorId: adminUserId,
            action: "LISTING_DELETE",
            entityType: "WORKSPACE",
            entityId: existingDb.id,
            metadata: { title: existingDb.title },
            details: `Admin deleted property "${existingDb.title}"`,
          },
        });
      }
    }
  } catch (err: any) {
    console.warn("[Admin Delete Listing] Database error:", err);
    if (process.env.VERCEL) {
      throw new Error(err?.message || "Failed to delete property from database.");
    }
  }

  deleteStoredWorkspace(listingId);

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/listings");
    revalidatePath("/workspaces");
    revalidatePath("/", "layout");
  } catch {}

  return { deleted: true, id: listingId, title: existingFallback?.title || listingId };
}

/**
 * 4. Listing Approval Action
 */
export async function approveListing(listingId: string, adminUserId: string) {
  await verifyAdminSession();

  try {
    const workspace = await withDbTimeout(
      db.workspace.findUnique({
        where: { id: listingId },
        include: {
          images: true,
          partner: { select: { email: true, name: true } },
        },
      }),
      6000
    );

    if (workspace) {
      const now = new Date();
      const pendingPaths = workspace.images
        .map((img) => img.url)
        .filter((url) => !url.startsWith("http") && !url.startsWith("/"));

      if (pendingPaths.length > 0) {
        const promoted = await promoteListingImagesToPublic(pendingPaths);
        for (const item of promoted) {
          await db.workspaceImage.updateMany({
            where: { workspaceId: listingId, url: item.path },
            data: { url: item.publicUrl },
          });
        }
      }

      const updated = await db.workspace.update({
        where: { id: listingId },
        data: {
          status: ListingStatus.PUBLISHED,
          publishedAt: now,
          reviewedById: adminUserId.startsWith("admin-") ? null : adminUserId,
          reviewedAt: now,
          reviewNotes: null,
        },
      });

      if (!adminUserId.startsWith("admin-")) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            actorId: adminUserId,
            action: "LISTING_APPROVE",
            entityType: "WORKSPACE",
            entityId: listingId,
            metadata: {
              status: ListingStatus.PUBLISHED,
              publishedAt: now.toISOString(),
            },
            details: `Listing "${workspace.title}" approved and published by admin`,
          },
        });
      }

      try {
        revalidatePath("/workspaces");
        revalidatePath(`/workspaces/${workspace.slug}`);
        revalidatePath("/");
      } catch {}

      if (workspace.partner?.email) {
        notifyPartnerListingApproved({
          partnerEmail: workspace.partner.email,
          title: workspace.title,
          slug: workspace.slug,
        });
      }

      await adminUpdateListing(listingId, adminUserId, { status: "PUBLISHED" });
      return updated;
    }
  } catch (err) {
    console.warn("[Admin Approve] Database offline, approving in local store");
  }

  return adminUpdateListing(listingId, adminUserId, { status: "PUBLISHED" });
}

/**
 * 5. Listing Rejection Action
 */
export async function rejectListing(
  listingId: string,
  adminUserId: string,
  reviewNotes: string
) {
  await verifyAdminSession();

  if (!reviewNotes || reviewNotes.trim().length < 5) {
    throw new Error("Rejection feedback notes are required (minimum 5 characters).");
  }

  try {
    const workspace = await withDbTimeout(
      db.workspace.findUnique({
        where: { id: listingId },
        include: {
          partner: { select: { email: true, name: true } },
        },
      }),
      6000
    );

    if (workspace) {
      const now = new Date();
      const updated = await db.workspace.update({
        where: { id: listingId },
        data: {
          status: ListingStatus.REJECTED,
          reviewNotes: reviewNotes.trim(),
          reviewedById: adminUserId.startsWith("admin-") ? null : adminUserId,
          reviewedAt: now,
        },
      });

      if (!adminUserId.startsWith("admin-")) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            actorId: adminUserId,
            action: "LISTING_REJECT",
            entityType: "WORKSPACE",
            entityId: listingId,
            metadata: {
              status: ListingStatus.REJECTED,
              reason: reviewNotes.trim(),
            },
            details: `Listing "${workspace.title}" rejected with notes: ${reviewNotes.trim()}`,
          },
        });
      }

      if (workspace.partner?.email) {
        notifyPartnerListingRejected({
          partnerEmail: workspace.partner.email,
          title: workspace.title,
          reason: reviewNotes.trim(),
          listingId: workspace.id,
        });
      }

      await adminUpdateListing(listingId, adminUserId, { status: "REJECTED" });
      return updated;
    }
  } catch (err) {
    console.warn("[Admin Reject] Database offline, rejecting in local store");
  }

  const fb = findEffectiveWorkspace(listingId);
  if (!fb) throw new Error("Listing not found");
  upsertStoredWorkspace({
    ...fb,
    status: "REJECTED",
    reviewNotes: reviewNotes.trim(),
    updatedAt: new Date().toISOString(),
  });
  return { ...fb, status: "REJECTED", reviewNotes: reviewNotes.trim() };
}

/**
 * 6. Tour Bookings Management for /admin/bookings
 */
export async function getAdminBookings(params: {
  status?: string;
  city?: string;
  date?: string;
  page?: number;
  limit?: number;
}) {
  await verifyAdminSession();

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(params.limit) || 20));
  const skip = (page - 1) * limit;

  try {
    const where: any = {};

    if (params.status && params.status !== "ALL") {
      where.status = params.status as BookingStatus;
    }

    if (params.city && params.city !== "ALL") {
      where.workspace = {
        city: { contains: params.city, mode: "insensitive" },
      };
    }

    if (params.date) {
      const targetDate = new Date(params.date);
      const nextDay = new Date(targetDate);
      nextDay.setDate(targetDate.getDate() + 1);

      where.visitDate = {
        gte: targetDate,
        lt: nextDay,
      };
    }

    const [total, bookings] = await withDbTimeout(
      Promise.all([
        db.tourBooking.count({ where }),
        db.tourBooking.findMany({
          where,
          skip,
          take: limit,
          orderBy: [{ visitDate: "asc" }, { createdAt: "desc" }],
          include: {
            workspace: {
              select: { id: true, title: true, city: true, location: true },
            },
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        }),
      ]),
      6000
    );

    return {
      bookings,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
    };
  } catch (err) {
    console.warn("[Admin Bookings] Database offline, returning empty queue");
    return {
      bookings: [] as any[],
      total: 0,
      totalPages: 1,
      currentPage: page,
    };
  }
}

/**
 * 7. Tour Booking Status Transition Action
 */
export async function updateAdminBookingStatus(params: {
  bookingId: string;
  status: BookingStatus;
  rescheduledTo?: Date | null;
  adminUserId: string;
}) {
  await verifyAdminSession();

  const booking = await db.tourBooking.findUnique({
    where: { id: params.bookingId },
    include: {
      workspace: { select: { title: true } },
    },
  });

  if (!booking) {
    throw new Error("Tour booking not found");
  }

  const updated = await db.tourBooking.update({
    where: { id: params.bookingId },
    data: {
      status: params.status,
      rescheduledTo: params.rescheduledTo || null,
    },
  });

  if (!params.adminUserId.startsWith("admin-")) {
    await db.auditLog.create({
      data: {
        userId: params.adminUserId,
        actorId: params.adminUserId,
        action: `BOOKING_${params.status}`,
        entityType: "TOUR_BOOKING",
        entityId: params.bookingId,
        metadata: {
          status: params.status,
          rescheduledTo: params.rescheduledTo?.toISOString() || null,
        },
        details: `Admin changed booking status to ${params.status}`,
      },
    });
  }

  notifyBookingStatusUpdated({
    userEmail: booking.guestEmail,
    userName: booking.guestName,
    workspaceTitle: booking.workspace.title,
    status: params.status,
    rescheduledTo: params.rescheduledTo,
  });

  return updated;
}

/**
 * 8. Callback Requests Management for /admin/callbacks
 */
export async function getAdminCallbacks(params: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  await verifyAdminSession();

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(params.limit) || 20));
  const skip = (page - 1) * limit;

  try {
    const where: any = {};

    if (params.status && params.status !== "ALL") {
      where.status = params.status as CallbackStatus;
    }

    const [total, callbacks] = await withDbTimeout(
      Promise.all([
        db.callbackRequest.count({ where }),
        db.callbackRequest.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            workspace: {
              select: { id: true, title: true, city: true },
            },
          },
        }),
      ]),
      6000
    );

    return {
      callbacks,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
    };
  } catch (err) {
    console.warn("[Admin Callbacks] Database offline, returning empty queue");
    return {
      callbacks: [] as any[],
      total: 0,
      totalPages: 1,
      currentPage: page,
    };
  }
}

/**
 * 9. Update Callback Request Status & Notes
 */
export async function updateAdminCallbackStatus(params: {
  callbackId: string;
  status: CallbackStatus;
  notes?: string;
  adminUserId: string;
}) {
  await verifyAdminSession();

  const updated = await db.callbackRequest.update({
    where: { id: params.callbackId },
    data: {
      status: params.status,
      notes: params.notes,
    },
  });

  if (!params.adminUserId.startsWith("admin-")) {
    await db.auditLog.create({
      data: {
        userId: params.adminUserId,
        actorId: params.adminUserId,
        action: `CALLBACK_${params.status}`,
        entityType: "CALLBACK_REQUEST",
        entityId: params.callbackId,
        metadata: { status: params.status, notes: params.notes },
        details: `Callback request marked as ${params.status}`,
      },
    });
  }

  return updated;
}

/**
 * 10. Chronological Audit Logs for /admin/audit
 */
export async function getAdminAuditLogs(params: {
  actorId?: string;
  action?: string;
  page?: number;
  limit?: number;
}) {
  await verifyAdminSession();

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(params.limit) || 25));
  const skip = (page - 1) * limit;

  try {
    const where: any = {};

    if (params.actorId) {
      where.actorId = params.actorId;
    }

    if (params.action && params.action !== "ALL") {
      where.action = { contains: params.action, mode: "insensitive" };
    }

    const [total, logs] = await withDbTimeout(
      Promise.all([
        db.auditLog.count({ where }),
        db.auditLog.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        }),
      ]),
      6000
    );

    return {
      logs,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
    };
  } catch (err) {
    console.warn("[Admin Audit] Database offline, returning empty logs");
    return {
      logs: [] as any[],
      total: 0,
      totalPages: 1,
      currentPage: page,
    };
  }
}
