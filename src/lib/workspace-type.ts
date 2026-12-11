export type WorkspaceEnumType =
  | "COWORKING"
  | "MANAGED_OFFICE"
  | "COMMERCIAL_OFFICE"
  | "VIRTUAL_OFFICE";

/**
 * Normalizes UI labels, enum strings, and legacy filter values into canonical DB enum types.
 */
export function normalizeWorkspaceType(typeStr?: string | null): WorkspaceEnumType | undefined {
  if (!typeStr || typeStr.trim() === "" || typeStr.trim().toLowerCase() === "all") {
    return undefined;
  }

  const normalized = typeStr
    .trim()
    .toUpperCase()
    .replace(/[\/\-]+/g, "_")
    .replace(/\s+/g, "_");

  if (normalized.includes("COWORK")) return "COWORKING";
  if (normalized.includes("VIRTUAL")) return "VIRTUAL_OFFICE";
  if (normalized.includes("MANAGED") || normalized.includes("PRIVATE")) return "MANAGED_OFFICE";
  if (normalized.includes("COMMERCIAL") || normalized.includes("OFFICE_SPACE")) {
    return "COMMERCIAL_OFFICE";
  }

  return undefined;
}

/**
 * Maps canonical DB enum or raw type strings to clean display labels for cards/details.
 */
export function formatWorkspaceTypeLabel(typeStr?: string | null): string {
  const canonical = normalizeWorkspaceType(typeStr);
  switch (canonical) {
    case "COWORKING":
      return "Coworking Space";
    case "VIRTUAL_OFFICE":
      return "Virtual Office";
    case "MANAGED_OFFICE":
      return "Managed Office";
    case "COMMERCIAL_OFFICE":
      return "Commercial / Office Space";
    default:
      return typeStr || "Workspace";
  }
}

/**
 * Maps canonical DB enum or raw type strings to matching WORKSPACE_TYPES options in AdvancedSearch.
 */
export function formatSearchTypeOption(typeStr?: string | null): string {
  const canonical = normalizeWorkspaceType(typeStr);
  switch (canonical) {
    case "COWORKING":
      return "Coworking Space";
    case "VIRTUAL_OFFICE":
      return "Virtual Office";
    case "MANAGED_OFFICE":
      return "Managed Office";
    case "COMMERCIAL_OFFICE":
      return "Office/Commercial Spaces";
    default:
      return typeStr || "Coworking Space";
  }
}
