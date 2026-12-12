import {
  Building2,
  Gavel,
  Landmark,
  ScrollText,
  Shield,
  ShieldCheck
} from "lucide-react";
import type { JurisdictionCategory, JurisdictionItem } from "../types";

export const DEFAULT_JURISDICTIONS: JurisdictionItem[] = [
  {
    id: "juris_hc_bombay",
    category: "high_court",
    categoryLabel: "High Court & Benches",
    title: "Bombay High Court",
    city: "Mumbai & Benches",
    benches: "Principal Seat (Mumbai), Benches at Nagpur, Aurangabad, Panaji (Goa)",
    hierarchy: "District Courts / Tribunals ➔ Bombay High Court ➔ Supreme Court of India",
    activeForums: ["Appellate Side (Civil)", "Original Side (Mumbai)", "Criminal Appellate", "Writ Jurisdiction (Art. 226/227)"],
    status: "active",
    notes: "Principal constitutional and appellate seat for Maharashtra & Goa. E-filing active on eCourts HC portal."
  },
  {
    id: "juris_dist_pune",
    category: "district",
    categoryLabel: "District Judiciary",
    title: "Pune District & Sessions Court",
    city: "Pune",
    benches: "Shivajinagar Main Court Complex, Cantonment Court, Baramati, Khed, Vadgaon Maval",
    hierarchy: "JMFC / CJJD ➔ CJSD / Additional Sessions Judge ➔ Principal District & Sessions Judge ➔ Bombay High Court",
    activeForums: ["Court Hall 1 (Principal District Judge)", "Court Hall 3 (CJSD Special Commercial)", "Court Hall 7 (Addl. Sessions / Bail)", "Court Hall 12 (JMFC Remand)"],
    status: "active",
    notes: "Main district trial court. Physical filing and daily cause list scrutiny at Shivajinagar bar counter."
  },
  {
    id: "juris_rev_maha",
    category: "revenue",
    categoryLabel: "Revenue Authorities",
    title: "Maharashtra Revenue Hierarchy",
    city: "Pune Division & State",
    benches: "Pune Divisional Commissioner Office, Collectorate Pune, Haveli Tehsil, Circle Offices",
    hierarchy: "Talathi (Saja) ➔ Tahsildar (Disputed Mutation) ➔ SDO / SDM (RTS Appeal Sec 247) ➔ Collector (Sec 257) ➔ Divisional Commissioner ➔ MRT / High Court",
    activeForums: ["Talathi Office (Kothrud/Haveli)", "Tahsildar Court (Haveli)", "SDO Haveli Sub-Division", "Additional Collector (Revenue)"],
    status: "active",
    notes: "Statutory land revenue proceedings governed by Maharashtra Land Revenue Code, 1966 (MLRC)."
  },
  {
    id: "juris_reg_haveli",
    category: "land_registry",
    categoryLabel: "Land & Property Registry",
    title: "Haveli / Pune City Registration",
    city: "Pune & Haveli",
    benches: "Sub-Registrar Offices Haveli 1 to 24, City Survey Offices (Shivajinagar, Kasba, Kothrud)",
    hierarchy: "Sub-Registrar (Deed Registration) ➔ District Registrar (Sec 72 Registration Act) ➔ Inspector General of Registration (IGR Maharashtra)",
    activeForums: ["Sub-Registrar Haveli No. 1 (Camp)", "Sub-Registrar Haveli No. 17 (Kothrud)", "City Survey Office Pune (CTS Card extraction)", "IGR e-Stepin Online Token"],
    status: "active",
    notes: "Handles conveyance deed registration, search reports, 30-year index II verification, and title investigation."
  },
  {
    id: "juris_trib_maharera",
    category: "tribunals",
    categoryLabel: "Tribunals & Commissions",
    title: "MahaRERA & Real Estate Appellate",
    city: "Mumbai & Pune Bench",
    benches: "Bandra Kurla Complex (Mumbai Head Office), Pune Camp Bench",
    hierarchy: "MahaRERA Adjudicating Officer / Authority ➔ MahaRERA Appellate Tribunal (REAT) ➔ Bombay High Court",
    activeForums: ["Adjudicating Officer (Compensation)", "Authority Bench 1 (Complaints & Non-possession)", "MahaRERA Conciliation Forum (Pune)", "REAT Appellate Tribunal"],
    status: "active",
    notes: "Statutory real estate dispute redressal under RERA Act 2016 for builder delays, refund of consideration, and OC violations."
  }
];

export const getJurisdictionCategoryIcon = (cat: JurisdictionCategory) => {
  switch (cat) {
    case "high_court": return Landmark;
    case "district": return Gavel;
    case "revenue": return Building2;
    case "land_registry": return ScrollText;
    case "tribunals": return Shield;
    case "special": return ShieldCheck;
    default: return Landmark;
  }
};

export const CATEGORY_LABEL_MAP: Record<JurisdictionCategory, string> = {
  all: "All Jurisdictions",
  high_court: "High Court & Benches",
  district: "District Judiciary",
  revenue: "Revenue Authorities",
  land_registry: "Land & Property Registry",
  tribunals: "Tribunals & Commissions",
  special: "Special & Consumer Courts"
};
