import readlineSync from "readline-sync";
import {
  addRecipe,
  deleteRecipe,
  formatRecipe,
  getRandomRecipe,
  listRecipes,
} from "./recipes.js";
import type { Ingredient } from "./types.js";

function showMenu(): void {
  console.log("\n┌──────────────────────────────────┐");
  console.log("│     🍳 CRP - Rezept Planer 🍳    │");
  console.log("├──────────────────────────────────┤");
  console.log("│  1. Zufälliges Rezept            │");
  console.log("│  2. Neues Rezept hinzufügen       │");
  console.log("│  3. Alle Rezepte anzeigen         │");
  console.log("│  4. Rezept löschen                │");
  console.log("│  5. Beenden                       │");
  console.log("└──────────────────────────────────┘");
}

function handleRandomRecipe(): void {
  const recipe = getRandomRecipe();
  if (!recipe) {
    console.log("\nKeine Rezepte vorhanden! Füge zuerst ein Rezept hinzu.");
    return;
  }
  console.log("\nDein heutiges Rezept:");
  console.log(formatRecipe(recipe));
}

function handleAddRecipe(): void {
  console.log("\n--- Neues Rezept hinzufügen ---\n");

  const title = readlineSync.question("Rezeptname: ");
  if (!title.trim()) {
    console.log("Abgebrochen - kein Name eingegeben.");
    return;
  }

  const servingsStr = readlineSync.question("Anzahl Portionen: ");
  const servings = parseInt(servingsStr, 10);
  if (isNaN(servings) || servings <= 0) {
    console.log("Ungültige Portionenanzahl.");
    return;
  }

  const ingredients: Ingredient[] = [];
  console.log('\nZutaten eingeben (leere Eingabe zum Beenden):');

  while (true) {
    const name = readlineSync.question("  Zutat: ");
    if (!name.trim()) break;

    const amountStr = readlineSync.question("  Menge: ");
    const amount = parseFloat(amountStr);
    if (isNaN(amount)) {
      console.log("  Ungültige Menge, Zutat übersprungen.");
      continue;
    }

    const unit = readlineSync.question("  Einheit (z.B. g, ml, Stk, EL): ");
    ingredients.push({ name: name.trim(), amount, unit: unit.trim() });
    console.log(`  ✓ ${amount} ${unit} ${name} hinzugefügt\n`);
  }

  if (ingredients.length === 0) {
    console.log("Abgebrochen - keine Zutaten eingegeben.");
    return;
  }

  const instructions = readlineSync.question("\nZubereitung:\n");

  const recipe = addRecipe(title.trim(), ingredients, instructions.trim(), servings);
  console.log(`\nRezept "${recipe.title}" wurde gespeichert!`);
}

function handleListRecipes(): void {
  const recipes = listRecipes();
  if (recipes.length === 0) {
    console.log("\nKeine Rezepte vorhanden.");
    return;
  }

  console.log(`\n--- Alle Rezepte (${recipes.length}) ---`);
  for (const recipe of recipes) {
    console.log(formatRecipe(recipe));
  }
}

function handleDeleteRecipe(): void {
  const recipes = listRecipes();
  if (recipes.length === 0) {
    console.log("\nKeine Rezepte vorhanden.");
    return;
  }

  console.log("\n--- Rezept löschen ---\n");
  for (let i = 0; i < recipes.length; i++) {
    console.log(`  ${i + 1}. ${recipes[i]!.title}`);
  }

  const choiceStr = readlineSync.question("\nNummer des zu löschenden Rezepts: ");
  const choice = parseInt(choiceStr, 10);

  if (isNaN(choice) || choice < 1 || choice > recipes.length) {
    console.log("Ungültige Auswahl.");
    return;
  }

  const recipe = recipes[choice - 1]!;
  const confirm = readlineSync.question(
    `"${recipe.title}" wirklich löschen? (j/n): `
  );

  if (confirm.toLowerCase() === "j") {
    deleteRecipe(recipe.id);
    console.log(`"${recipe.title}" wurde gelöscht.`);
  } else {
    console.log("Abgebrochen.");
  }
}

function main(): void {
  console.log("Willkommen beim Cooking Recipe Planner!");

  while (true) {
    showMenu();
    const choice = readlineSync.question("\nAuswahl (1-5): ");

    switch (choice) {
      case "1":
        handleRandomRecipe();
        break;
      case "2":
        handleAddRecipe();
        break;
      case "3":
        handleListRecipes();
        break;
      case "4":
        handleDeleteRecipe();
        break;
      case "5":
        console.log("\nBis zum nächsten Mal! Guten Appetit! 🍽️\n");
        process.exit(0);
        break;
      default:
        console.log("\nUngültige Auswahl. Bitte 1-5 eingeben.");
    }
  }
}

main();
