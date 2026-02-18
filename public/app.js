// ============================================
// CRP - Cooking Recipe Planner (Frontend)
// ============================================

const API = "/api/recipes";

// Color palette for card accent bars
const CARD_COLORS = [
  "#E86A33", "#2D6A4F", "#F4A261", "#E76F51",
  "#264653", "#D4A373", "#6C9E4F", "#C0392B",
];

// DOM Elements
const recipeGrid = document.getElementById("recipe-grid");
const emptyState = document.getElementById("empty-state");
const recipeCount = document.getElementById("recipe-count");
const modalOverlay = document.getElementById("modal-overlay");
const detailOverlay = document.getElementById("detail-overlay");
const confirmOverlay = document.getElementById("confirm-overlay");
const importOverlay = document.getElementById("import-overlay");
const randomResult = document.getElementById("random-result");
const randomDetail = document.getElementById("random-detail");

// ============================================
// API Functions
// ============================================

async function fetchRecipes() {
  const res = await fetch(API);
  return res.json();
}

async function fetchRandomRecipe() {
  const res = await fetch(`${API}/random`);
  if (!res.ok) return null;
  return res.json();
}

async function createRecipe(data) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

async function removeRecipe(id) {
  const res = await fetch(`${API}/${id}`, { method: "DELETE" });
  return res.json();
}

async function importRecipeFromUrl(url) {
  const res = await fetch(`${API}/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Import fehlgeschlagen");
  return data;
}

// ============================================
// Rendering
// ============================================

function getCardColor(index) {
  return CARD_COLORS[index % CARD_COLORS.length];
}

function renderRecipeCard(recipe, index) {
  const ingredientPreview = recipe.ingredients
    .slice(0, 3)
    .map((i) => i.name)
    .join(", ");
  const more = recipe.ingredients.length > 3
    ? ` +${recipe.ingredients.length - 3} mehr`
    : "";

  const card = document.createElement("div");
  card.className = "recipe-card";
  card.innerHTML = `
    <div class="recipe-card__color-bar" style="background: ${getCardColor(index)}"></div>
    <div class="recipe-card__body">
      <h3 class="recipe-card__title">${escapeHtml(recipe.title)}</h3>
      <div class="recipe-card__meta">
        <span>&#127860; ${recipe.servings} Portionen</span>
        <span>&#129476; ${recipe.ingredients.length} Zutaten</span>
      </div>
      <p class="recipe-card__preview">${escapeHtml(ingredientPreview)}${more}</p>
    </div>
    <div class="recipe-card__actions">
      <button class="btn-icon btn-delete" data-id="${recipe.id}" data-title="${escapeHtml(recipe.title)}" title="Löschen">&#128465;</button>
    </div>
  `;

  // Click on card body opens detail
  card.querySelector(".recipe-card__body").addEventListener("click", () => {
    showDetail(recipe);
  });

  // Delete button
  card.querySelector(".btn-delete").addEventListener("click", (e) => {
    e.stopPropagation();
    showConfirmDelete(recipe.id, recipe.title);
  });

  return card;
}

function renderRecipeDetail(recipe) {
  return `
    <div class="recipe-detail__meta">
      <span>&#127860; ${recipe.servings} Portionen</span>
      <span>&#129476; ${recipe.ingredients.length} Zutaten</span>
    </div>
    <div class="recipe-detail__section">
      <h3>Zutaten</h3>
      <ul class="recipe-detail__ingredients">
        ${recipe.ingredients
          .map((i) => `<li>${i.amount} ${escapeHtml(i.unit)} ${escapeHtml(i.name)}</li>`)
          .join("")}
      </ul>
    </div>
    <div class="recipe-detail__section">
      <h3>Zubereitung</h3>
      <div class="recipe-detail__instructions">${escapeHtml(recipe.instructions)}</div>
    </div>
  `;
}

async function loadAndRenderRecipes() {
  const recipes = await fetchRecipes();
  recipeGrid.innerHTML = "";

  if (recipes.length === 0) {
    recipeGrid.classList.add("hidden");
    emptyState.classList.remove("hidden");
    recipeCount.textContent = "Alle Rezepte";
  } else {
    recipeGrid.classList.remove("hidden");
    emptyState.classList.add("hidden");
    recipeCount.textContent = `Alle Rezepte (${recipes.length})`;
    recipes.forEach((recipe, i) => {
      recipeGrid.appendChild(renderRecipeCard(recipe, i));
    });
  }
}

// ============================================
// Modals
// ============================================

function openModal(overlay) {
  overlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(overlay) {
  overlay.classList.add("hidden");
  document.body.style.overflow = "";
}

function showDetail(recipe) {
  document.getElementById("detail-title").textContent = recipe.title;
  document.getElementById("detail-content").innerHTML = renderRecipeDetail(recipe);
  openModal(detailOverlay);
}

let deleteTargetId = null;

function showConfirmDelete(id, title) {
  deleteTargetId = id;
  document.getElementById("confirm-text").textContent =
    `Möchtest du "${title}" wirklich löschen? Das kann nicht rückgängig gemacht werden.`;
  openModal(confirmOverlay);
}

// ============================================
// Ingredients (dynamic rows)
// ============================================

function createIngredientRow() {
  const row = document.createElement("div");
  row.className = "ingredient-row";
  row.innerHTML = `
    <input type="number" placeholder="Menge" class="ing-amount" step="any" required>
    <input type="text" placeholder="Einheit" class="ing-unit" required>
    <input type="text" placeholder="Zutat" class="ing-name" required>
    <button type="button" class="btn-icon btn-remove-ing" title="Entfernen">&times;</button>
  `;
  row.querySelector(".btn-remove-ing").addEventListener("click", () => {
    const list = document.getElementById("ingredients-list");
    if (list.children.length > 1) row.remove();
  });
  return row;
}

// ============================================
// Utilities
// ============================================

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ============================================
// Event Listeners
// ============================================

// Random recipe
document.getElementById("btn-random").addEventListener("click", async () => {
  const recipe = await fetchRandomRecipe();
  if (!recipe) {
    randomResult.classList.add("hidden");
    alert("Keine Rezepte vorhanden! Füge zuerst ein Rezept hinzu.");
    return;
  }
  randomDetail.innerHTML = `
    <h2 style="font-family: var(--font-heading); margin-bottom: 1rem; font-weight: 400;">${escapeHtml(recipe.title)}</h2>
    ${renderRecipeDetail(recipe)}
  `;
  randomResult.classList.remove("hidden");
  randomResult.scrollIntoView({ behavior: "smooth" });
});

// Open add modal
document.getElementById("btn-add").addEventListener("click", () => {
  document.getElementById("recipe-form").reset();
  const list = document.getElementById("ingredients-list");
  list.innerHTML = "";
  list.appendChild(createIngredientRow());
  openModal(modalOverlay);
});

// Close modals
document.getElementById("btn-modal-close").addEventListener("click", () => closeModal(modalOverlay));
document.getElementById("btn-cancel").addEventListener("click", () => closeModal(modalOverlay));
document.getElementById("btn-detail-close").addEventListener("click", () => closeModal(detailOverlay));
document.getElementById("btn-confirm-cancel").addEventListener("click", () => closeModal(confirmOverlay));
document.getElementById("btn-import-close").addEventListener("click", () => closeModal(importOverlay));
document.getElementById("btn-import-cancel").addEventListener("click", () => closeModal(importOverlay));

// Close modal on overlay click
[modalOverlay, detailOverlay, confirmOverlay, importOverlay].forEach((overlay) => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal(overlay);
  });
});

// Add ingredient row
document.getElementById("btn-add-ingredient").addEventListener("click", () => {
  document.getElementById("ingredients-list").appendChild(createIngredientRow());
});

// Remove ingredient row (for initial row)
document.querySelector(".btn-remove-ing").addEventListener("click", () => {
  const list = document.getElementById("ingredients-list");
  if (list.children.length > 1) list.lastElementChild.remove();
});

// Submit form
document.getElementById("recipe-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("recipe-title").value.trim();
  const servings = parseInt(document.getElementById("recipe-servings").value, 10);
  const instructions = document.getElementById("recipe-instructions").value.trim();

  const rows = document.querySelectorAll(".ingredient-row");
  const ingredients = [];
  for (const row of rows) {
    const amount = parseFloat(row.querySelector(".ing-amount").value);
    const unit = row.querySelector(".ing-unit").value.trim();
    const name = row.querySelector(".ing-name").value.trim();
    if (name && !isNaN(amount) && unit) {
      ingredients.push({ name, amount, unit });
    }
  }

  if (!title || !instructions || ingredients.length === 0) {
    alert("Bitte alle Felder ausfüllen und mindestens eine Zutat hinzufügen.");
    return;
  }

  await createRecipe({ title, servings, instructions, ingredients });
  closeModal(modalOverlay);
  await loadAndRenderRecipes();
});

// Confirm delete
document.getElementById("btn-confirm-delete").addEventListener("click", async () => {
  if (deleteTargetId) {
    await removeRecipe(deleteTargetId);
    deleteTargetId = null;
    closeModal(confirmOverlay);
    await loadAndRenderRecipes();
  }
});

// ============================================
// Import Flow
// ============================================

let importedRecipeData = null;

function showImportStep(step) {
  ["import-step-url", "import-step-preview", "import-loading", "import-error"].forEach((id) => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(step).classList.remove("hidden");
}

// Open import modal
document.getElementById("btn-import").addEventListener("click", () => {
  document.getElementById("import-url").value = "";
  importedRecipeData = null;
  showImportStep("import-step-url");
  openModal(importOverlay);
  document.getElementById("import-url").focus();
});

// Fetch recipe from URL
document.getElementById("btn-import-fetch").addEventListener("click", async () => {
  const url = document.getElementById("import-url").value.trim();
  if (!url) return;

  showImportStep("import-loading");

  try {
    const data = await importRecipeFromUrl(url);
    importedRecipeData = data;

    // Render preview
    const preview = document.getElementById("import-preview");
    preview.innerHTML = `
      <span class="import-preview__badge">Importiert</span>
      <h3 class="import-preview__title">${escapeHtml(data.title)}</h3>
      <div class="recipe-detail__meta">
        <span>&#127860; ${data.servings} Portionen</span>
        <span>&#129476; ${data.ingredients.length} Zutaten</span>
      </div>
      <div class="recipe-detail__section">
        <h3>Zutaten</h3>
        <ul class="recipe-detail__ingredients">
          ${data.ingredients
            .map((i) => `<li>${i.amount ? i.amount : ""} ${escapeHtml(i.unit)} ${escapeHtml(i.name)}</li>`)
            .join("")}
        </ul>
      </div>
      <div class="recipe-detail__section">
        <h3>Zubereitung</h3>
        <div class="recipe-detail__instructions">${escapeHtml(data.instructions)}</div>
      </div>
    `;
    showImportStep("import-step-preview");
  } catch (err) {
    document.getElementById("import-error-text").textContent = err.message;
    showImportStep("import-error");
  }
});

// Back to URL step
document.getElementById("btn-import-back").addEventListener("click", () => {
  showImportStep("import-step-url");
});

// Retry after error
document.getElementById("btn-import-retry").addEventListener("click", () => {
  showImportStep("import-step-url");
});

// Save imported recipe
document.getElementById("btn-import-save").addEventListener("click", async () => {
  if (!importedRecipeData) return;

  await createRecipe(importedRecipeData);
  importedRecipeData = null;
  closeModal(importOverlay);
  await loadAndRenderRecipes();
});

// Allow Enter key in URL input to trigger fetch
document.getElementById("import-url").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("btn-import-fetch").click();
  }
});

// Keyboard: Escape to close modals
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    [modalOverlay, detailOverlay, confirmOverlay, importOverlay].forEach((o) => {
      if (!o.classList.contains("hidden")) closeModal(o);
    });
  }
});

// ============================================
// Init
// ============================================
loadAndRenderRecipes();
