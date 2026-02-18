import * as cheerio from "cheerio";
import type { Ingredient } from "./types.js";

// ============================================
// Schema.org JSON-LD Recipe Importer
// Supports: Chefkoch, AllRecipes, BBC Good Food,
// WordPress recipe plugins, and any site with
// Schema.org Recipe structured data.
// ============================================

interface RawRecipeData {
  name?: string;
  image?: unknown;
  description?: string;
  prepTime?: string;
  cookTime?: string;
  totalTime?: string;
  recipeYield?: string | string[];
  recipeIngredient?: string[];
  recipeInstructions?: unknown;
}

export interface ImportedRecipe {
  title: string;
  ingredients: Ingredient[];
  instructions: string;
  servings: number;
}

// --- Known units (German + English) ---

const KNOWN_UNITS = new Set([
  "g", "kg", "mg", "ml", "cl", "dl", "l",
  "EL", "TL", "Prise", "Prisen", "Pck.", "Stk.", "Msp.", "Bund",
  "Becher", "Scheibe", "Scheiben", "Dose", "Dosen", "Glas",
  "Flasche", "Stück", "Zehe", "Zehen", "Blatt", "Blätter",
  "cup", "cups", "tbsp", "tsp", "oz", "lb", "lbs",
  "pound", "pounds", "ounce", "ounces",
  "tablespoon", "tablespoons", "teaspoon", "teaspoons",
  "pinch", "handful", "bunch", "can", "cans",
  "slice", "slices", "piece", "pieces", "clove", "cloves",
]);

// --- Find Recipe JSON-LD in HTML ---

function findRecipeInJsonLd(data: unknown): RawRecipeData | null {
  if (!data || typeof data !== "object") return null;

  if (!Array.isArray(data)) {
    const obj = data as Record<string, unknown>;

    // Direct Recipe object
    if (obj["@type"] === "Recipe") return obj as unknown as RawRecipeData;

    // @type can be an array like ["Recipe", "Thing"]
    if (Array.isArray(obj["@type"]) && (obj["@type"] as string[]).includes("Recipe")) {
      return obj as unknown as RawRecipeData;
    }

    // @graph wrapper
    if (Array.isArray(obj["@graph"])) {
      for (const item of obj["@graph"] as unknown[]) {
        const found = findRecipeInJsonLd(item);
        if (found) return found;
      }
    }
  }

  // Array of objects
  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findRecipeInJsonLd(item);
      if (found) return found;
    }
  }

  return null;
}

function extractRecipeJsonLd(html: string): RawRecipeData | null {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]');

  for (let i = 0; i < scripts.length; i++) {
    try {
      const raw = $(scripts[i]).html();
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      const recipe = findRecipeInJsonLd(parsed);
      if (recipe) return recipe;
    } catch {
      continue;
    }
  }

  return null;
}

// --- Parse fractions ---

function parseFraction(s: string): number {
  const unicodeFractions: Record<string, number> = {
    "\u00BD": 0.5, "\u2153": 1 / 3, "\u2154": 2 / 3,
    "\u00BC": 0.25, "\u00BE": 0.75,
    "\u2155": 0.2, "\u2156": 0.4, "\u2157": 0.6, "\u2158": 0.8,
  };

  for (const [char, val] of Object.entries(unicodeFractions)) {
    if (s.includes(char)) {
      const prefix = s.replace(char, "").trim();
      return (prefix ? parseFloat(prefix) : 0) + val;
    }
  }

  if (s.includes("/")) {
    const parts = s.split("/");
    const num = parseFloat(parts[0]!);
    const den = parseFloat(parts[1]!);
    return den !== 0 ? num / den : 0;
  }

  return parseFloat(s);
}

// --- Parse ingredient string ---

function parseIngredientString(raw: string): Ingredient {
  const trimmed = raw.trim();

  // Try to match a leading number (with optional fractions)
  const match = trimmed.match(
    /^([\d\s/.,\u00BC-\u00BE\u2150-\u215E]+)\s+(.*)/
  );

  if (!match || !match[1]) {
    return { amount: 0, unit: "", name: trimmed };
  }

  const amountStr = match[1].trim();
  const rest = match[2]?.trim() ?? "";

  // Parse amount (handle mixed numbers like "1 1/2")
  let amount: number;
  const mixedMatch = amountStr.match(/^(\d+)\s+(\d+\/\d+)$/);
  if (mixedMatch) {
    amount = parseInt(mixedMatch[1]!) + parseFraction(mixedMatch[2]!);
  } else {
    // Handle comma as decimal separator (German: "1,5")
    amount = parseFraction(amountStr.replace(",", "."));
  }

  if (isNaN(amount)) {
    return { amount: 0, unit: "", name: trimmed };
  }

  // Check if first word of rest is a known unit
  const firstWord = rest.split(/\s+/)[0] ?? "";
  if (KNOWN_UNITS.has(firstWord)) {
    const name = rest.slice(firstWord.length).trim();
    return { amount, unit: firstWord, name };
  }

  return { amount, unit: "", name: rest };
}

// --- Parse instructions ---

function parseInstructions(raw: unknown): string {
  if (!raw) return "";

  if (typeof raw === "string") {
    return raw.trim();
  }

  if (!Array.isArray(raw)) return "";

  const steps: string[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      steps.push(item.trim());
    } else if (item?.["@type"] === "HowToStep") {
      steps.push((item.text || item.name || "").trim());
    } else if (item?.["@type"] === "HowToSection") {
      const sectionName = item.name ? `${item.name}:` : "";
      if (sectionName) steps.push(sectionName);
      if (Array.isArray(item.itemListElement)) {
        for (const step of item.itemListElement) {
          if (step?.["@type"] === "HowToStep") {
            steps.push((step.text || step.name || "").trim());
          }
        }
      }
    }
  }

  return steps.filter(Boolean).join("\n\n");
}

// --- Parse servings ---

function parseServings(raw: string | string[] | undefined): number {
  if (!raw) return 4; // default
  const str = Array.isArray(raw) ? raw[0] : raw;
  const match = str?.match(/(\d+)/);
  return match ? parseInt(match[1]!, 10) : 4;
}

// --- Main export ---

export async function importRecipeFromUrl(url: string): Promise<ImportedRecipe> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
  } catch {
    throw new Error(
      "Die Seite konnte nicht erreicht werden. Bitte überprüfe die URL."
    );
  }

  if (!res.ok) {
    throw new Error(`Seite konnte nicht geladen werden (HTTP ${res.status})`);
  }

  const html = await res.text();
  const data = extractRecipeJsonLd(html);

  if (!data) {
    throw new Error(
      "Kein Rezept auf dieser Seite gefunden. Die Seite muss Schema.org Recipe-Daten enthalten."
    );
  }

  const title = data.name?.trim() || "Unbenanntes Rezept";
  const servings = parseServings(data.recipeYield);
  const instructions = parseInstructions(data.recipeInstructions);
  const ingredients = (data.recipeIngredient ?? []).map(parseIngredientString);

  if (ingredients.length === 0) {
    throw new Error("Keine Zutaten im Rezept gefunden.");
  }

  return { title, ingredients, instructions, servings };
}
