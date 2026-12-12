export type JurisdictionCategory = "all" | "high_court" | "district" | "revenue" | "land_registry" | "tribunals" | "special";

export interface JurisdictionItem {
  id: string;
  category: JurisdictionCategory;
  categoryLabel: string;
  title: string;
  city: string;
  benches: string;
  hierarchy: string;
  activeForums: string[];
  status: "active" | "inactive";
  notes?: string;
}
