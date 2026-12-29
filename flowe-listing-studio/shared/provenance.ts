import {
  NEVER_ESTIMATE,
  type FieldKey,
  type GarmentFields,
  type ProvenancedField,
  type Provenance,
} from "./types.ts";

export function normalizeProvenance(value: unknown): Provenance {
  if (value === "VERIFIED" || value === "ESTIMATE" || value === "UNKNOWN") {
    return value;
  }
  return "UNKNOWN";
}

export function cleanValue(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Enforce studio rules:
 * - empty value => UNKNOWN
 * - brand, fabric %, original name, MSRP cannot be ESTIMATE
 */
export function sanitizeField(
  key: FieldKey,
  field: Partial<ProvenancedField> | undefined,
): ProvenancedField {
  const value = cleanValue(field?.value ?? "");
  let provenance = normalizeProvenance(field?.provenance);
  if (!value) {
    return { value: "", provenance: "UNKNOWN", source: field?.source };
  }
  if (NEVER_ESTIMATE.includes(key) && provenance === "ESTIMATE") {
    return { value: "", provenance: "UNKNOWN", source: field?.source };
  }
  if (provenance === "UNKNOWN") {
    provenance = "ESTIMATE";
  }
  return { value, provenance, source: field?.source };
}

export function sanitizeFields(fields: GarmentFields): GarmentFields {
  const next = { ...fields };
  (Object.keys(next) as FieldKey[]).forEach((key) => {
    next[key] = sanitizeField(key, fields[key]);
  });
  return next;
}

export function verifiedValue(field: ProvenancedField | undefined): string {
  if (!field || field.provenance !== "VERIFIED") return "";
  return cleanValue(field.value);
}

export function usableValue(field: ProvenancedField | undefined): string {
  if (!field || field.provenance === "UNKNOWN") return "";
  return cleanValue(field.value);
}

export function isEstimate(field: ProvenancedField | undefined): boolean {
  return Boolean(field && field.provenance === "ESTIMATE" && cleanValue(field.value));
}
