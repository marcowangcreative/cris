export type Provenance = "VERIFIED" | "ESTIMATE" | "UNKNOWN";

export type GarmentStatus = "draft" | "ready" | "listed";

export type PhotoSlot = "front" | "back" | "label" | "detail";

export interface ProvenancedField {
  value: string;
  provenance: Provenance;
  source?: "label" | "user" | "vision" | "seed" | "manual";
}

export interface GarmentFields {
  category: ProvenancedField;
  brand: ProvenancedField;
  size: ProvenancedField;
  fabricComposition: ProvenancedField;
  colors: ProvenancedField;
  pattern: ProvenancedField;
  silhouette: ProvenancedField;
  neckline: ProvenancedField;
  sleeve: ProvenancedField;
  fit: ProvenancedField;
  conditionNotes: ProvenancedField;
  aestheticKeywords: ProvenancedField;
  originalProductName: ProvenancedField;
  msrp: ProvenancedField;
  department: ProvenancedField;
  measurements: ProvenancedField;
}

export const FIELD_KEYS = [
  "category",
  "brand",
  "size",
  "fabricComposition",
  "colors",
  "pattern",
  "silhouette",
  "neckline",
  "sleeve",
  "fit",
  "conditionNotes",
  "aestheticKeywords",
  "originalProductName",
  "msrp",
  "department",
  "measurements",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];

/** Fields that must never be filled from a visual guess. */
export const NEVER_ESTIMATE: FieldKey[] = [
  "brand",
  "fabricComposition",
  "originalProductName",
  "msrp",
];

export interface PhotoRecord {
  id: string;
  slot: PhotoSlot;
  filename: string;
  originalName: string;
  mimeType: string;
  createdAt: string;
}

export interface CompRecord {
  id: string;
  platform: string;
  price: number;
  condition: string;
  link: string;
  notes: string;
  createdAt: string;
}

export interface GarmentRecord {
  id: string;
  titleHint: string;
  status: GarmentStatus;
  isExample: boolean;
  fields: GarmentFields;
  photos: PhotoRecord[];
  comps: CompRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceListing {
  marketplaceId: string;
  marketplaceName: string;
  title: string;
  description: string;
  tags: string[];
  titleMax: number;
  descriptionMax: number;
  tagsMax: number;
  titleLimitNote: string;
  usedEstimatedFields: string[];
  omittedUnverifiedFields: string[];
}

export interface FeeConfigNone {
  type: "none";
}

export interface FeeConfigPercentPlusFixed {
  type: "percent_plus_fixed";
  percent: number;
  fixed: number;
}

export interface FeeConfigPoshmark {
  type: "poshmark";
  flatUnder: number;
  flatFee: number;
  percentAtOrAbove: number;
}

export interface FeeConfigEbay {
  type: "ebay";
  percent: number;
  perOrderOver10: number;
  perOrderAtOrUnder10: number;
  threshold: number;
}

export type FeeConfig =
  | FeeConfigNone
  | FeeConfigPercentPlusFixed
  | FeeConfigPoshmark
  | FeeConfigEbay;

export interface MarketplaceConfig {
  id: string;
  name: string;
  titleMax: number;
  titleMin: number;
  descriptionMax: number;
  descriptionMin: number;
  tagsMax: number;
  tagMaxLength: number;
  hashtagPrefix?: boolean;
  titleIsFirstLine?: boolean;
  titleLimitNote: string;
  feeNote: string;
  fee: FeeConfig;
}

export interface MarketplacesFile {
  note: string;
  checkedOn: string;
  marketplaces: Record<string, MarketplaceConfig>;
}

export interface TerminologyTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
  aliases?: string[];
}

export function emptyField(): ProvenancedField {
  return { value: "", provenance: "UNKNOWN" };
}

export function emptyFields(): GarmentFields {
  return {
    category: emptyField(),
    brand: emptyField(),
    size: emptyField(),
    fabricComposition: emptyField(),
    colors: emptyField(),
    pattern: emptyField(),
    silhouette: emptyField(),
    neckline: emptyField(),
    sleeve: emptyField(),
    fit: emptyField(),
    conditionNotes: emptyField(),
    aestheticKeywords: emptyField(),
    originalProductName: emptyField(),
    msrp: emptyField(),
    department: emptyField(),
    measurements: emptyField(),
  };
}

export const FIELD_LABELS: Record<FieldKey, string> = {
  category: "Category",
  brand: "Brand",
  size: "Size",
  fabricComposition: "Fabric composition",
  colors: "Colors",
  pattern: "Pattern",
  silhouette: "Silhouette",
  neckline: "Neckline",
  sleeve: "Sleeve",
  fit: "Fit",
  conditionNotes: "Condition notes",
  aestheticKeywords: "Aesthetic keywords",
  originalProductName: "Original product name",
  msrp: "MSRP",
  department: "Department",
  measurements: "Measurements",
};
