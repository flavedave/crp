import * as crypto from "node:crypto";
import { loadRecipes, saveRecipes } from "./storage.js";
import type { Ingredient, Recipe } from "./types.js";

export function addRecipe(
  title: string,
  ingredients: Ingredient[],
  instructions: string,
  servings: number
): Recipe {
  const store = loadRecipes();

  const recipe: Recipe = {
    id: crypto.randomUUID(),
    title,
    ingredients,
    instructions,
    servings,
    createdAt: new Date().toISOString(),
  };

  store.recipes.push(recipe);
  saveRecipes(store);
  return recipe;
}

export function getRandomRecipe(): Recipe | null {
  const store = loadRecipes();
  if (store.recipes.length === 0) {
    return null;
  }
  const index = Math.floor(Math.random() * store.recipes.length);
  return store.recipes[index]!;
}

export function listRecipes(): Recipe[] {
  const store = loadRecipes();
  return store.recipes;
}

export function deleteRecipe(id: string): boolean {
  const store = loadRecipes();
  const index = store.recipes.findIndex((r) => r.id === id);
  if (index === -1) {
    return false;
  }
  store.recipes.splice(index, 1);
  saveRecipes(store);
  return true;
}

export function formatRecipe(recipe: Recipe): string {
  const lines: string[] = [];
  lines.push(`\n========================================`);
  lines.push(`  ${recipe.title}`);
  lines.push(`========================================`);
  lines.push(`  Portionen: ${recipe.servings}`);
  lines.push(`----------------------------------------`);
  lines.push(`  Zutaten:`);
  for (const ing of recipe.ingredients) {
    lines.push(`    - ${ing.amount} ${ing.unit} ${ing.name}`);
  }
  lines.push(`----------------------------------------`);
  lines.push(`  Zubereitung:`);
  lines.push(`  ${recipe.instructions}`);
  lines.push(`========================================\n`);
  return lines.join("\n");
}
