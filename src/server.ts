import express from "express";
import * as path from "node:path";
import {
  addRecipe,
  deleteRecipe,
  getRandomRecipe,
  listRecipes,
} from "./recipes.js";
import { importRecipeFromUrl } from "./importer.js";
import type { Ingredient } from "./types.js";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(import.meta.dirname, "..", "public")));

// GET all recipes
app.get("/api/recipes", (_req, res) => {
  const recipes = listRecipes();
  res.json(recipes);
});

// GET random recipe
app.get("/api/recipes/random", (_req, res) => {
  const recipe = getRandomRecipe();
  if (!recipe) {
    res.status(404).json({ error: "Keine Rezepte vorhanden" });
    return;
  }
  res.json(recipe);
});

// POST new recipe
app.post("/api/recipes", (req, res) => {
  const { title, ingredients, instructions, servings } = req.body as {
    title: string;
    ingredients: Ingredient[];
    instructions: string;
    servings: number;
  };

  if (!title || !ingredients || !instructions || !servings) {
    res.status(400).json({ error: "Alle Felder sind erforderlich" });
    return;
  }

  const recipe = addRecipe(title, ingredients, instructions, servings);
  res.status(201).json(recipe);
});

// POST import recipe from URL (preview only, does not save)
app.post("/api/recipes/import", async (req, res) => {
  const { url } = req.body as { url: string };

  if (!url) {
    res.status(400).json({ error: "URL ist erforderlich" });
    return;
  }

  try {
    const imported = await importRecipeFromUrl(url);
    res.json(imported);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Import fehlgeschlagen";
    res.status(422).json({ error: message });
  }
});

// DELETE recipe
app.delete("/api/recipes/:id", (req, res) => {
  const deleted = deleteRecipe(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Rezept nicht gefunden" });
    return;
  }
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`CRP Server läuft auf http://localhost:${PORT}`);
});
