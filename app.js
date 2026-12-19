const CATALOG_STORAGE_KEY = "commanderVaultCatalog_v1";
const MATCHES_STORAGE_KEY = "commanderVaultDecksMatches_v1";

const BASE_DECKS = [
  {
    id: "rowan-scion-of-war",
    commander: "Rowan, Scion of War",
    displayName: "Rowan, Scion of War",
    archetype: "Combos / Hechizos explosivos",
    label: "Bracket 3 · Turno ~5",
    notes: "Mazo principal, rápido y explosivo con cadenas de hechizos.",
    sleeveColor: "#c93b2b",
    isCustom: false,
    decklist: [],
    matches: []
  },
  {
    id: "alela-cunning-conqueror",
    commander: "Alela, Cunning Conqueror",
    displayName: "Alela, Cunning Conqueror",
    archetype: "Hadas · Control",
    label: "Dimir (U/B)",
    notes: "Control de mesa con hadas en azul y negro.",
    sleeveColor: "#2563eb",
    isCustom: false,
    decklist: [],
    matches: []
  },
  {
    id: "yuna-grand-summoner",
    commander: "Yuna, Grand Summoner",
    displayName: "Yuna, Grand Summoner",
    archetype: "Sinergia de contadores",
    label: "Contadores +1/+1",
    notes: "Enfocada en escalar con contadores +1/+1.",
    sleeveColor: "#16a34a",
    isCustom: false,
    decklist: [],
    matches: []
  },
  {
    id: "terra-herald-of-hope",
    commander: "Terra, Herald of Hope",
    displayName: "Terra, símbolo de esperanza",
    archetype: "En proceso de cambio",
    label: "En transición → Dihada",
    notes: "Cambiando el timón hacia Dihada.",
    sleeveColor: "#eab308",
    isCustom: false,
    decklist: [],
    matches: []
  },
  {
    id: "tchalla-black-panther",
    commander: "T'Challa, the Black Panther",
    displayName: "Precon de T'Challa (Marvel)",
    archetype: "Futuro comandante de artefactos",
    label: "En el taller",
    notes: "Ajustándolo para un comandante enfocado en artefactos.",
    sleeveColor: "#7c3aed",
    isCustom: false,
    decklist: [],
    matches: []
  },
  {
    id: "gwenom-remorseless",
    commander: "Gwenom, Remorseless",
    displayName: "Gwenom",
    archetype: "Combo rápido (Turno 1)",
    label: "Mono-Negro · Ban en el grupo",
    notes: "Puede cerrar en turno 1; prohibido por el grupo de juego.",
    sleeveColor: "#3f3f46",
    isCustom: false,
    decklist: [],
    matches: []
  }
];

let decks = [];

function leerMapaPartidasLegacy() {
  try {
    const raw = localStorage.getItem(MATCHES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    console.warn("No se pudieron leer las partidas de localStorage:", error);
    return {};
  }
}

function guardarCatalogoEnStorage() {
  try {
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(decks));

    const mapaPartidas = {};
    decks.forEach((deck) => {
      mapaPartidas[deck.id] = Array.isArray(deck.matches) ? deck.matches : [];
    });
    localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(mapaPartidas));
  } catch (error) {
    console.warn("No se pudieron guardar los decks en localStorage:", error);
  }
}

function cargarDecksDesdeStorage() {
  const mapaPartidas = leerMapaPartidasLegacy();

  try {
    const rawCatalogo = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (rawCatalogo) {
      const parsed = JSON.parse(rawCatalogo);
      if (Array.isArray(parsed) && parsed.length > 0) {
        decks = parsed.map((item) => ({
          id: item.id,
          commander: item.commander || "",
          displayName: item.displayName || item.commander || "Mazo sin nombre",
          archetype: item.archetype || "",
          label: item.label || "",
          notes: item.notes || "",
          sleeveColor: item.sleeveColor || "#4b5563",
          isCustom: Boolean(item.isCustom),
          decklist: Array.isArray(item.decklist) ? item.decklist : [],
          matches: Array.isArray(mapaPartidas[item.id])
            ? mapaPartidas[item.id]
            : (Array.isArray(item.matches) ? item.matches : [])
        }));
        return;
      }
    }
  } catch (error) {
    console.warn("No se pudo leer el catálogo de localStorage:", error);
  }

  decks = BASE_DECKS.map((base) => ({
    ...base,
    decklist: [],
    matches: Array.isArray(mapaPartidas[base.id]) ? mapaPartidas[base.id] : []
  }));
  guardarCatalogoEnStorage();
}

function generarSlugId(nombre) {
  const limpio = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const baseId = limpio || `deck-${Date.now()}`;
  if (!decks.some((d) => d.id === baseId)) {
    return baseId;
  }

  let contador = 2;
  while (decks.some((d) => d.id === `${baseId}-${contador}`)) {
    contador += 1;
  }
  return `${baseId}-${contador}`;
}

async function validarComandanteEnScryfall(nombreComandante) {
  if (typeof SCRYFALL_NAMED_URL === "string") {
    const url = SCRYFALL_NAMED_URL + encodeURIComponent(nombreComandante);
    const resp = await fetch(url);
    if (!resp.ok) {
      return false;
    }
    const data = await resp.json();
    const tieneArte = typeof obtenerArteScryfall === "function"
      ? Boolean(obtenerArteScryfall(data))
      : Boolean(data.image_uris?.art_crop || data.card_faces?.[0]?.image_uris?.art_crop);
    return tieneArte;
  }
  return true;
}

function crearTarjetaDeck(deck) {
  const sleeveColor = deck.sleeveColor || "#4b5563";
  const commanderName = deck.commander || "";
  const titleText = deck.displayName || commanderName || "Mazo sin nombre";

  const article = document.createElement("article");
  article.className = "deck-card";
  article.dataset.deckId = deck.id;
  article.style.setProperty("--sleeve-color", sleeveColor);

  const borrarBtnHtml = deck.isCustom
    ? `<button type="button" class="deck-delete-btn" data-delete-deck-id="${deck.id}">Borrar deck</button>`
    : "";

  article.innerHTML = `
    <div class="deck-stack">
      <div class="sleeve-layer layer-2"></div>
      <div class="sleeve-layer layer-1"></div>
      <div class="commander-face" data-commander="${commanderName}">
        <img class="commander-art" alt="Arte de ${titleText}" />
        <div class="commander-overlay">
          <h2>${titleText}</h2>
        </div>
      </div>
    </div>
    <p class="deck-notes">${deck.notes || ""}</p>
    ${borrarBtnHtml}
  `;

  return article;
}

function renderDecks() {
  const grid = document.querySelector(".deck-grid");
  if (!grid) return;

  grid.innerHTML = "";

  decks.forEach((deck) => {
    const card = crearTarjetaDeck(deck);
    grid.appendChild(card);
  });

  if (typeof cargarComandanteEnTarjeta === "function") {
    const faces = grid.querySelectorAll(".commander-face");
    faces.forEach((face) => cargarComandanteEnTarjeta(face));
  }
}

function inicializarEventosPortada() {
  const gridSection = document.querySelector(".deck-grid");
  const openBtn = document.querySelector(".add-deck-btn");
  const form = document.querySelector(".add-deck-form");
  const cancelBtn = document.querySelector(".deck-cancel-btn");
  const errorEl = document.querySelector(".add-deck-error");

  if (openBtn && form) {
    openBtn.addEventListener("click", () => {
      form.hidden = !form.hidden;
      if (!form.hidden) {
        const cmdInput = form.querySelector("#new-deck-commander");
        if (cmdInput) cmdInput.focus();
      }
    });
  }

  if (cancelBtn && form) {
    cancelBtn.addEventListener("click", () => {
      form.hidden = true;
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const cmdInput = form.querySelector("#new-deck-commander");
      const archInput = form.querySelector("#new-deck-archetype");
      const labelInput = form.querySelector("#new-deck-label");
      const sleeveInput = form.querySelector("#new-deck-sleeve");
      const submitBtn = form.querySelector('button[type="submit"]');

      const commander = cmdInput ? cmdInput.value.trim() : "";
      const archetype = archInput ? archInput.value.trim() : "";
      const label = labelInput ? labelInput.value.trim() : "";
      const sleeveColor = sleeveInput ? sleeveInput.value : "#c93b2b";

      const mostrarError = (msg) => {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.hidden = false;
      };

      if (!commander) {
        mostrarError("Escribe el nombre exacto del comandante en inglés.");
        return;
      }

      if (!archetype) {
        mostrarError("Escribe el arquetipo del mazo.");
        return;
      }

      if (!label) {
        mostrarError("Escribe una etiqueta (bracket o colores).");
        return;
      }

      if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }

      if (submitBtn) submitBtn.disabled = true;

      try {
        const existeEnScryfall = await validarComandanteEnScryfall(commander);
        if (!existeEnScryfall) {
          mostrarError("No se encontró ese comandante en Scryfall. Revisa el nombre exacto en inglés.");
          return;
        }
      } catch (err) {
        mostrarError("No se pudo comprobar el comandante en Scryfall ahora mismo. Inténtalo de nuevo.");
        return;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }

      const nuevoDeck = {
        id: generarSlugId(commander),
        commander,
        displayName: commander,
        archetype,
        label,
        notes: "",
        sleeveColor,
        isCustom: true,
        decklist: [],
        matches: []
      };

      decks.push(nuevoDeck);
      guardarCatalogoEnStorage();
      renderDecks();

      if (cmdInput) cmdInput.value = "";
      if (archInput) archInput.value = "";
      if (labelInput) labelInput.value = "";
      if (sleeveInput) sleeveInput.value = "#c93b2b";
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
      form.hidden = true;
    });
  }

  if (gridSection) {
    gridSection.addEventListener("click", (event) => {
      const deleteBtn = event.target.closest(".deck-delete-btn");
      if (deleteBtn) {
        event.stopPropagation();
        const deckIdToDelete = deleteBtn.dataset.deleteDeckId;
        const targetDeck = decks.find((d) => d.id === deckIdToDelete);
        if (!targetDeck || !targetDeck.isCustom) return;

        const confirmado = window.confirm(
          `¿Seguro que quieres borrar el deck "${targetDeck.displayName || targetDeck.commander}"?`
        );
        if (!confirmado) return;

        decks = decks.filter((d) => d.id !== deckIdToDelete);
        guardarCatalogoEnStorage();
        renderDecks();
        return;
      }

      const card = event.target.closest(".deck-card");
      if (!card) return;

      const deckId = card.dataset.deckId;
      if (deckId) {
        const url = `detalle.html?id=${encodeURIComponent(deckId)}`;
        window.open(url, "_blank", "noopener");
      }
    });
  }
}

cargarDecksDesdeStorage();
renderDecks();
inicializarEventosPortada();