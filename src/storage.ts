import * as fs from "node:fs";
import * as path from "node:path";
import type { RecipeStore } from "./types.js";

const DATA_PATH = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
  "..",
  "data",
  "recipes.json"
);

export function loadRecipes(): RecipeStore {
  if (!fs.existsSync(DATA_PATH)) {
    const empty: RecipeStore = { recipes: [] };
    saveRecipes(empty);
    return empty;
  }
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw) as RecipeStore;
}

export function saveRecipes(store: RecipeStore): void {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DATA_PATH, JSON.stringify(store, null, 2), "utf-8");
}
