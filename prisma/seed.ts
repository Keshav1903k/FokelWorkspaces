import { PrismaClient, WorkspaceType, ListingStatus, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { WORKSPACES } from "../src/constants/data";

const prisma = new PrismaClient();

function mapWorkspaceType(rawType?: string): WorkspaceType {
  const upper = (rawType || "").toUpperCase().replace(/\s+/g, "_");
  if (upper.includes("VIRTUAL")) return WorkspaceType.VIRTUAL_OFFICE;
  if (upper.includes("MANAGED")) return WorkspaceType.MANAGED_OFFICE;
  if (upper.includes("COMMERCIAL") || upper.includes("OFFICE_SPACE")) return WorkspaceType.COMMERCIAL_OFFICE;
  return WorkspaceType.COWORKING;
}

async function main() {
  console.log("Starting officera-production database seeding...");

  const adminEmail = (process.env.ADMIN_EMAIL || "officera.spaces@gmail.com").toLowerCase().trim();
  const rawAdminPassword = process.env.ADMIN_PASSWORD || "admin123";
  const passwordHash = await bcrypt.hash(rawAdminPassword, 12);

  // 1. Seed Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.ADMIN,
      passwordHash,
    },
    create: {
      name: "Officera Admin",
      email: adminEmail,
      role: Role.ADMIN,
      passwordHash,
    },
  });
  console.log(`Admin user ready: ${adminUser.email}`);

  // 2. Extract & Seed All Unique Amenities from real catalog
  const allAmenities = new Set<string>();
  WORKSPACES.forEach((ws) => {
    (ws.amenities || []).forEach((a) => {
      if (a && a.trim()) allAmenities.add(a.trim());
    });
  });

  const amenityMap = new Map<string, string>();
  for (const name of allAmenities) {
    const amenity = await prisma.amenity.upsert({
      where: { name },
      update: {},
      create: { name, category: "General" },
    });
    amenityMap.set(name, amenity.id);
  }
  console.log(`Seeded ${amenityMap.size} unique amenities.`);

  // 3. Seed All Real Officera Workspaces, Images & Amenities
  for (const item of WORKSPACES) {
    const slug = (item.shortId?.toLowerCase() || item.slug || item.id).trim();
    const wsType = mapWorkspaceType(item.prismaType || item.type);
    const numericCapacity =
      typeof item.capacity === "number"
        ? item.capacity
        : parseInt(String(item.capacity || "50"), 10) || 50;
    const imgs =
      item.images && item.images.length > 0
        ? item.images
        : [item.image || "https://images.unsplash.com/photo-1497215728101-856f4ea42174"];

    const workspace = await prisma.workspace.upsert({
      where: { slug },
      update: {
        title: item.title,
        location: item.locality || item.location || item.city,
        city: item.city,
        state: item.stateCode || null,
        address: item.address || null,
        pincode: item.pincode || null,
        capacity: numericCapacity,
        priceDisplay: item.price || "Contact for pricing",
        priceMonthly: item.priceMonthly || null,
        type: wsType,
        rating: item.rating || 4.8,
        description: item.description || "",
        status: ListingStatus.PUBLISHED,
        publishedAt: new Date(),
        isFeatured: true,
      },
      create: {
        id: item.id,
        slug,
        title: item.title,
        location: item.locality || item.location || item.city,
        city: item.city,
        state: item.stateCode || null,
        address: item.address || null,
        pincode: item.pincode || null,
        capacity: numericCapacity,
        priceDisplay: item.price || "Contact for pricing",
        priceMonthly: item.priceMonthly || null,
        type: wsType,
        rating: item.rating || 4.8,
        description: item.description || "",
        status: ListingStatus.PUBLISHED,
        publishedAt: new Date(),
        isFeatured: true,
        partnerId: adminUser.id,
      },
    });

    // Sync Workspace Images
    await prisma.workspaceImage.deleteMany({
      where: { workspaceId: workspace.id },
    });
    for (let i = 0; i < imgs.length; i++) {
      await prisma.workspaceImage.create({
        data: {
          workspaceId: workspace.id,
          url: imgs[i],
          altText: item.title,
          isPrimary: i === 0,
          order: i,
        },
      });
    }

    // Link Amenities
    await prisma.workspaceAmenity.deleteMany({
      where: { workspaceId: workspace.id },
    });
    for (const amName of item.amenities || []) {
      const amId = amenityMap.get(amName.trim());
      if (amId) {
        await prisma.workspaceAmenity.create({
          data: {
            workspaceId: workspace.id,
            amenityId: amId,
          },
        });
      }
    }
  }

  console.log(`Seeded ${WORKSPACES.length} verified workspaces successfully.`);
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
