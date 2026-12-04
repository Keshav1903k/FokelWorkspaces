import fs from "fs";
import path from "path";
import { WORKSPACES } from "@/constants/data";

export interface StoredWorkspaceRecord {
  id: string;
  slug: string;
  shortId?: string;
  url?: string;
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
  rating?: number;
  description?: string;
  amenities: string[];
  images: string[];
  status: string;
  partnerName?: string;
  partnerEmail?: string;
  reviewNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  isCustom?: boolean;
}

interface WorkspaceOverridesState {
  custom: StoredWorkspaceRecord[];
  overrides: Record<string, Partial<StoredWorkspaceRecord>>;
  deletedIds: string[];
}

const OVERRIDES_FILE = path.join(process.cwd(), "data", "workspace_overrides.json");

function ensureDir(filePath: string) {
  const dirname = path.dirname(filePath);
  if (!fs.existsSync(dirname)) {
    fs.mkdirSync(dirname, { recursive: true });
  }
}

export function loadWorkspaceOverrides(): WorkspaceOverridesState {
  try {
    if (!fs.existsSync(OVERRIDES_FILE)) {
      return { custom: [], overrides: {}, deletedIds: [] };
    }
    const raw = fs.readFileSync(OVERRIDES_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      custom: Array.isArray(parsed.custom) ? parsed.custom : [],
      overrides: parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
    };
  } catch (e) {
    console.warn("[WorkspaceStore] Could not read workspace_overrides.json:", e);
    return { custom: [], overrides: {}, deletedIds: [] };
  }
}

function saveWorkspaceOverrides(state: WorkspaceOverridesState): void {
  try {
    ensureDir(OVERRIDES_FILE);
    fs.writeFileSync(OVERRIDES_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (e) {
    console.error("[WorkspaceStore] Failed to save workspace_overrides.json:", e);
  }
}

export function mapTypeToEnum(rawType?: string): StoredWorkspaceRecord["type"] {
  const upper = (rawType || "").toUpperCase().replace(/\s+/g, "_");
  if (upper.includes("VIRTUAL")) return "VIRTUAL_OFFICE";
  if (upper.includes("MANAGED")) return "MANAGED_OFFICE";
  if (upper.includes("COMMERCIAL") || upper.includes("OFFICE_SPACE")) return "COMMERCIAL_OFFICE";
  return "COWORKING";
}

function normalizeBaseWorkspace(ws: any): StoredWorkspaceRecord {
  const imgList =
    ws.images && ws.images.length > 0
      ? ws.images
      : [ws.image || "https://images.unsplash.com/photo-1497215728101-856f4ea42174"];

  const numericCapacity =
    typeof ws.capacity === "number"
      ? ws.capacity
      : parseInt(String(ws.totalCapacity || ws.capacity || "50"), 10) || 50;

  return {
    id: ws.id,
    slug: ws.slug || ws.shortId?.toLowerCase() || ws.id,
    shortId: ws.shortId,
    url: ws.url,
    title: ws.title || ws.name,
    type: mapTypeToEnum(ws.prismaType || ws.type),
    city: ws.city,
    location: ws.locality || ws.location || ws.city,
    address: ws.address || `${ws.locality || ws.location || ""}, ${ws.city}`,
    state: ws.state || ws.stateCode || "",
    pincode: ws.pincode || "",
    capacity: numericCapacity,
    priceDisplay: ws.price || (ws.priceMonthly ? `₹${ws.priceMonthly.toLocaleString("en-IN")}/mo` : "Contact for pricing"),
    priceMonthly: ws.priceMonthly || ws.startingPrice || null,
    rating: ws.rating || 4.8,
    description: ws.description || "",
    amenities: Array.isArray(ws.amenities) ? ws.amenities : [],
    images: imgList,
    status: "PUBLISHED",
    partnerName: "Officera Workspace Partner",
    partnerEmail: "partner@officera.in",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    isCustom: false,
  };
}

export function getEffectiveWorkspaces(includeUnpublished = false): StoredWorkspaceRecord[] {
  const state = loadWorkspaceOverrides();
  const deletedSet = new Set(state.deletedIds);

  const baseList = WORKSPACES.filter((w) => !deletedSet.has(w.id)).map((w) => {
    const normalized = normalizeBaseWorkspace(w);
    const override = state.overrides[w.id];
    return override ? { ...normalized, ...override, id: w.id } : normalized;
  });

  const customList = state.custom.filter((c) => !deletedSet.has(c.id));

  // Put custom listings first so newly added spaces show at top
  const merged = [...customList, ...baseList];

  if (includeUnpublished) {
    return merged;
  }

  return merged.filter((w) => w.status === "PUBLISHED" || w.status === "APPROVED");
}

export function findEffectiveWorkspace(idOrSlug: string): StoredWorkspaceRecord | null {
  const target = (idOrSlug || "").toLowerCase().trim();
  const all = getEffectiveWorkspaces(true);

  return (
    all.find(
      (w) =>
        w.id.toLowerCase() === target ||
        w.slug.toLowerCase() === target ||
        w.shortId?.toLowerCase() === target ||
        w.url?.toLowerCase() === target ||
        w.url?.toLowerCase().endsWith(`/${target}`)
    ) || null
  );
}

export function upsertStoredWorkspace(record: StoredWorkspaceRecord): StoredWorkspaceRecord {
  const state = loadWorkspaceOverrides();

  // Remove from deletedIds if re-saved
  state.deletedIds = state.deletedIds.filter((d) => d !== record.id);

  const isBase = WORKSPACES.some((w) => w.id === record.id);
  const customIdx = state.custom.findIndex((c) => c.id === record.id);

  if (customIdx >= 0) {
    state.custom[customIdx] = {
      ...state.custom[customIdx],
      ...record,
      updatedAt: new Date().toISOString(),
      isCustom: true,
    };
  } else if (isBase) {
    state.overrides[record.id] = {
      ...state.overrides[record.id],
      ...record,
      updatedAt: new Date().toISOString(),
    };
  } else {
    state.custom.unshift({
      ...record,
      isCustom: true,
    });
  }

  saveWorkspaceOverrides(state);
  return record;
}

export function deleteStoredWorkspace(id: string): void {
  const state = loadWorkspaceOverrides();
  state.custom = state.custom.filter((c) => c.id !== id);
  delete state.overrides[id];
  if (!state.deletedIds.includes(id)) {
    state.deletedIds.push(id);
  }
  saveWorkspaceOverrides(state);
}
