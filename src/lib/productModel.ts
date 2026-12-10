import { type Product } from "@/lib/types";

// Generic words some products list as their "model" – not useful as a label
const GENERIC_MODEL_VALUES = new Set(["mouse", "keyboard", "monitor", "laptop", "camera", "cable", "n/a", "na", "-"]);

/**
 * Model number from a "Model:" line in the specs
 * (e.g. "General - Model: IT-TVSD1800", "Model Name: CORONAA S (IT-KB333)").
 */
export const getSpecModel = (p: Pick<Product, "specs">): string | null => {
  const specs = Array.isArray(p.specs) ? p.specs : [];
  for (const spec of specs) {
    if (typeof spec !== "string") continue;
    const match = spec.match(/\bmodel(?:\s*(?:name|number|no\.?))?\s*:\s*(.+)$/i);
    const value = match?.[1]?.trim();
    if (value && !GENERIC_MODEL_VALUES.has(value.toLowerCase())) return value;
  }
  return null;
};

/**
 * Best label for a product's model. `product.type` holds the category name
 * (e.g. "Network IP Cameras"), so it is not used. Falls back to a code before
 * " - " at the start of the name (e.g. "IPS3 R3-7320U - Lenovo ..."), then the name.
 */
export const getModelCode = (p: Pick<Product, "specs" | "name">): string => {
  const fromSpecs = getSpecModel(p);
  if (fromSpecs) return fromSpecs;
  const name = (p.name || "").trim();
  const dash = name.indexOf(" - ");
  if (dash > 0 && dash <= 30) return name.slice(0, dash).trim();
  return name;
};
