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

const TIERRAS_BASICAS_NOMBRES = new Set([
  "plains",
  "island",
  "swamp",
  "mountain",
  "forest",
  "wastes",
  "snow-covered plains",
  "snow-covered island",
  "snow-covered swamp",
  "snow-covered mountain",
  "snow-covered forest",
  "snow-covered wastes",
  "llanura",
  "isla",
  "pantano",
  "montana",
  "montaña",
  "bosque",
  "paramo",
  "páramo"
]);

function esTierraBasicaPorNombre(nombre) {
  return TIERRAS_BASICAS_NOMBRES.has(nombre.trim().toLowerCase());
}

function leerMapaPartidas() {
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

function leerCatalogoDecks() {
  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn("No se pudo leer el catálogo de localStorage:", error);
  }
  return BASE_DECKS;
}

function guardarPartidasDeDeck(deckId, matches) {
  try {
    const mapa = leerMapaPartidas();
    mapa[deckId] = Array.isArray(matches) ? matches : [];
    localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(mapa));

    const catalogo = leerCatalogoDecks();
    const actualizado = catalogo.map((d) =>
      d.id === deckId ? { ...d, matches: mapa[deckId] } : d
    );
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(actualizado));
  } catch (error) {
    console.warn("No se pudieron guardar las partidas en localStorage:", error);
  }
}

function guardarDecklistDeDeck(deckId, decklist) {
  try {
    const catalogo = leerCatalogoDecks();
    const actualizado = catalogo.map((d) =>
      d.id === deckId ? { ...d, decklist } : d
    );
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(actualizado));
  } catch (error) {
    console.warn("No se pudo guardar la lista del mazo en localStorage:", error);
  }
}

function obtenerDeckActual() {
  const params = new URLSearchParams(window.location.search);
  const deckId = params.get("id");
  const catalogo = leerCatalogoDecks();
  const base = catalogo.find((item) => item.id === deckId) || catalogo[0] || BASE_DECKS[0];
  const mapa = leerMapaPartidas();
  const matches = Array.isArray(mapa[base.id])
    ? mapa[base.id]
    : (Array.isArray(base.matches) ? base.matches : []);

  return {
    ...base,
    decklist: Array.isArray(base.decklist) ? base.decklist : [],
    matches
  };
}

function parsearTextoDecklist(texto) {
  const lineas = texto.split(/\r?\n/);
  const entradas = [];
  const indicePorNombre = new Map();

  lineas.forEach((lineaOriginal) => {
    let linea = lineaOriginal.trim();
    if (!linea) return;

    let qty = 1;
    let name = linea;

    const match = linea.match(/^(\d+)\s*[xX]?\s+(.+)$/);
    if (match) {
      qty = parseInt(match[1], 10);
      name = match[2].trim();
      if (!Number.isFinite(qty) || qty <= 0) qty = 1;
    }

    // Quita notas aclaratorias entre paréntesis al final, ej. "Sol Ring (nota)"
    name = name.replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (!name) return;

    const clave = name.toLowerCase();
    const esBasica = esTierraBasicaPorNombre(name);

    if (indicePorNombre.has(clave)) {
      const existente = entradas[indicePorNombre.get(clave)];
      if (esBasica) {
        existente.qty += qty;
      } else {
        existente.duplicateWarning = true;
      }
      return;
    }

    const duplicateWarning = !esBasica && qty > 1;
    const finalQty = esBasica ? qty : 1;

    indicePorNombre.set(clave, entradas.length);
    entradas.push({
      name,
      qty: finalQty,
      isBasicLand: esBasica,
      duplicateWarning
    });
  });

  return entradas;
}

function formatearDecklistATexto(decklist) {
  if (!Array.isArray(decklist) || decklist.length === 0) return "";
  return decklist.map((c) => `${c.qty} ${c.name}`).join("\n");
}

function contarTotalCartas(decklist, commanderName) {
  const cartasLista = Array.isArray(decklist)
    ? decklist.reduce((total, c) => total + (Number(c.qty) || 0), 0)
    : 0;
  const tieneComandante = commanderName && commanderName.trim().length > 0 ? 1 : 0;
  return cartasLista + tieneComandante;
}

const cacheDatosCarta = new Map();

async function obtenerDatosCartaScryfall(nombre) {
  const clave = nombre.toLowerCase();
  if (cacheDatosCarta.has(clave)) {
    return cacheDatosCarta.get(clave);
  }

  try {
    const baseUrl = typeof SCRYFALL_NAMED_URL === "string"
      ? SCRYFALL_NAMED_URL
      : "https://api.scryfall.com/cards/named?exact=";
    const resp = await fetch(baseUrl + encodeURIComponent(nombre));
    if (!resp.ok) {
      cacheDatosCarta.set(clave, null);
      return null;
    }
    const data = await resp.json();
    const imgUrl =
      data.image_uris?.normal ||
      data.card_faces?.[0]?.image_uris?.normal ||
      data.image_uris?.art_crop ||
      data.card_faces?.[0]?.image_uris?.art_crop ||
      null;
    const typeLine = data.type_line || data.card_faces?.[0]?.type_line || "";
    const isLand = typeLine.toLowerCase().includes("land") || esTierraBasicaPorNombre(nombre);

    const resultado = { imgUrl, isLand };
    cacheDatosCarta.set(clave, resultado);
    return resultado;
  } catch (error) {
    console.warn("Error consultando carta en Scryfall:", nombre, error);
    return null;
  }
}

function crearTarjetaDecklistElemento(cardData, opciones = {}) {
  const cardEl = document.createElement("div");
  cardEl.className = "decklist-card";
  if (cardData.duplicateWarning) {
    cardEl.classList.add("is-duplicate");
  }

  if (cardData.qty > 1) {
    const badge = document.createElement("span");
    badge.className = "decklist-qty-badge";
    badge.textContent = `${cardData.qty}x`;
    cardEl.appendChild(badge);
  }

  obtenerDatosCartaScryfall(cardData.name).then((datos) => {
    if (!cardEl.isConnected) return;

    if (datos && datos.imgUrl) {
      const img = document.createElement("img");
      img.src = datos.imgUrl;
      img.alt = cardData.name;
      img.loading = "lazy";
      cardEl.appendChild(img);
    } else {
      const fallback = document.createElement("div");
      fallback.className = "decklist-card-fallback";
      fallback.innerHTML = `
        <span>${cardData.name}</span>
        <small>No encontrada en Scryfall</small>
      `;
      cardEl.appendChild(fallback);
    }

    if (cardData.duplicateWarning) {
      const dup = document.createElement("span");
      dup.className = "decklist-dup-warning";
      dup.textContent = "Repetida en mazo";
      cardEl.appendChild(dup);
    }

    if (typeof opciones.onResolved === "function") {
      opciones.onResolved(Boolean(datos && datos.isLand));
    }
  });

  return cardEl;
}

function crearSeccionDecklist(titulo, cards, commanderDeck) {
  const section = document.createElement("div");
  section.className = "decklist-section";

  const heading = document.createElement("h4");
  heading.className = "decklist-section-title";
  heading.textContent = titulo;
  section.appendChild(heading);

  const grid = document.createElement("div");
  grid.className = "decklist-grid";
  section.appendChild(grid);

  if (commanderDeck) {
    const cmdCard = crearTarjetaDecklistElemento({
      name: commanderDeck.commander,
      qty: 1,
      duplicateWarning: false
    });
    grid.appendChild(cmdCard);
    return { section, grid };
  }

  cards.forEach((cardData) => {
    const cardEl = crearTarjetaDecklistElemento(cardData);
    grid.appendChild(cardEl);
  });

  return { section, grid };
}

function renderPestanaDecklist(deck) {
  const panel = document.querySelector('.detail-panel[data-panel="decklist"]');
  if (!panel) return;

  const decklist = Array.isArray(deck.decklist) ? deck.decklist : [];
  const totalCartas = contarTotalCartas(decklist, deck.commander);

  panel.innerHTML = `
    <div class="decklist-toolbar">
      <button type="button" class="decklist-paste-btn">Pegar lista</button>
      <span class="decklist-count">Total: ${totalCartas} cartas</span>
    </div>

    <form class="decklist-form" hidden>
      <label for="decklist-textarea">Pega tu lista (una carta por línea; sin repetidas salvo tierras básicas):</label>
      <textarea
        id="decklist-textarea"
        class="decklist-textarea"
        placeholder="1 Sol Ring&#10;1 Arcane Signet&#10;Command Tower&#10;3 Swamp"
      ></textarea>
      <div class="decklist-form-actions">
        <button type="submit" class="decklist-save-btn">Guardar lista</button>
        <button type="button" class="decklist-cancel-btn">Cancelar</button>
      </div>
    </form>

    <div class="decklist-content"></div>
  `;

  const pasteBtn = panel.querySelector(".decklist-paste-btn");
  const form = panel.querySelector(".decklist-form");
  const textarea = panel.querySelector("#decklist-textarea");
  const cancelBtn = panel.querySelector(".decklist-cancel-btn");
  const content = panel.querySelector(".decklist-content");

  if (pasteBtn && form && textarea) {
    pasteBtn.addEventListener("click", () => {
      form.hidden = !form.hidden;
      if (!form.hidden) {
        textarea.value = formatearDecklistATexto(deck.decklist);
        textarea.focus();
      }
    });
  }

  if (cancelBtn && form) {
    cancelBtn.addEventListener("click", () => {
      form.hidden = true;
    });
  }

  if (form && textarea) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const nuevaLista = parsearTextoDecklist(textarea.value);
      deck.decklist = nuevaLista;
      guardarDecklistDeDeck(deck.id, nuevaLista);
      renderPestanaDecklist(deck);
    });
  }

  if (!content) return;

  if (deck.commander) {
    const cmdSec = crearSeccionDecklist("Comandante", [], deck);
    content.appendChild(cmdSec.section);
  }

  if (decklist.length === 0) {
    const msg = document.createElement("p");
    msg.className = "detail-empty-msg";
    msg.textContent = "Lista pendiente";
    content.appendChild(msg);
    return;
  }

  const spellsSec = crearSeccionDecklist("Cartas normales", [], null);
  const landsSec = crearSeccionDecklist("Tierras", [], null);
  landsSec.section.hidden = true;

  content.appendChild(spellsSec.section);
  content.appendChild(landsSec.section);

  decklist.forEach((cardData) => {
    if (cardData.isBasicLand) {
      landsSec.section.hidden = false;
      landsSec.grid.appendChild(crearTarjetaDecklistElemento(cardData));
      return;
    }

    const cardEl = crearTarjetaDecklistElemento(cardData, {
      onResolved: (isLand) => {
        if (!cardEl.isConnected) return;
        if (isLand) {
          landsSec.section.hidden = false;
          if (cardEl.parentElement !== landsSec.grid) {
            landsSec.grid.appendChild(cardEl);
          }
        } else if (cardEl.parentElement !== spellsSec.grid) {
          spellsSec.grid.appendChild(cardEl);
        }
      }
    });

    spellsSec.grid.appendChild(cardEl);
  });
}

function calcularWinRate(matches) {
  if (!Array.isArray(matches) || matches.length === 0) {
    return "—";
  }

  const victorias = matches.filter((m) => m.result === "win").length;
  const porcentaje = (victorias / matches.length) * 100;
  return `${porcentaje.toFixed(1)}%`;
}

function textoResultado(result) {
  if (result === "win") return "Victoria";
  if (result === "loss") return "Derrota";
  if (result === "draw") return "Empate";
  return result;
}

function renderPestanaMatches(deck) {
  const panel = document.querySelector('.detail-panel[data-panel="matches"]');
  if (!panel) return;

  const matches = Array.isArray(deck.matches) ? deck.matches : [];
  const winRateTexto = calcularWinRate(matches);

  const winrateEl = panel.querySelector(".detail-winrate-value");
  const countEl = panel.querySelector(".detail-matches-count");
  const historyEl = panel.querySelector(".match-history");

  if (winrateEl) {
    winrateEl.textContent = `Win rate: ${winRateTexto}`;
  }

  if (countEl) {
    countEl.textContent = matches.length === 0
      ? "Sin partidas todavía"
      : `Partidas registradas: ${matches.length}`;
  }

  if (!historyEl) return;
  historyEl.innerHTML = "";

  if (matches.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "detail-empty-msg";
    emptyMsg.textContent = "Sin partidas todavía";
    historyEl.appendChild(emptyMsg);
    return;
  }

  matches.forEach((match) => {
    const card = document.createElement("article");
    card.className = "match-card";

    const rivalesTexto = Array.isArray(match.opponents) && match.opponents.length > 0
      ? match.opponents.join(", ")
      : "No especificados";

    card.innerHTML = `
      <div class="match-card-header">
        <strong>${textoResultado(match.result)} · ${match.duration} min</strong>
        <button type="button" class="match-delete-btn" data-match-id="${match.id}">Borrar</button>
      </div>
      <p class="match-card-meta">Rivales: ${rivalesTexto}</p>
      ${match.notes ? `<p class="match-card-notes">Notas: ${match.notes}</p>` : ""}
    `;

    historyEl.appendChild(card);
  });
}

function activarPestanaDetalle(tabName) {
  const buttons = document.querySelectorAll(".detail-tab-btn");
  const panels = document.querySelectorAll(".detail-panel");

  buttons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === tabName);
  });

  panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== tabName;
  });
}

function pintarDetalle(deck) {
  const sleeveColor = deck.sleeveColor || "#4b5563";
  const commanderName = deck.commander || "";
  const titleText = deck.displayName || commanderName || "Mazo sin nombre";

  document.title = `${titleText} — Commander Vault`;

  const detailStack = document.querySelector(".detail-stack");
  const detailFace = document.querySelector(".detail-commander-face");
  const detailImg = document.querySelector(".commander-art");
  const detailOverlayName = document.querySelector(".detail-commander-name");
  const detailLabel = document.querySelector(".detail-label");
  const detailTitle = document.querySelector(".detail-title");
  const detailArchetype = document.querySelector(".detail-archetype");
  const detailSleeveInfo = document.querySelector(".detail-sleeve-info");

  if (detailStack) {
    detailStack.style.setProperty("--sleeve-color", sleeveColor);
  }

  if (detailFace) {
    detailFace.dataset.commander = commanderName;
    detailFace.classList.remove("has-art");
  }

  if (detailImg) {
    detailImg.removeAttribute("src");
    detailImg.alt = `Arte de ${titleText}`;
  }

  if (detailOverlayName) detailOverlayName.textContent = titleText;
  if (detailLabel) detailLabel.textContent = deck.label || "Sin etiqueta";
  if (detailTitle) detailTitle.textContent = titleText;
  if (detailArchetype) detailArchetype.textContent = deck.archetype || "";
  if (detailSleeveInfo) detailSleeveInfo.textContent = `Funda: ${sleeveColor}`;

  renderPestanaDecklist(deck);
  renderPestanaMatches(deck);
  activarPestanaDetalle("decklist");

  if (detailFace && typeof cargarComandanteEnTarjeta === "function") {
    cargarComandanteEnTarjeta(detailFace);
  }
}

function inicializarEventosDetalle(deck) {
  const tabButtons = document.querySelectorAll(".detail-tab-btn");
  const matchForm = document.querySelector(".match-form");
  const historyEl = document.querySelector(".match-history");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activarPestanaDetalle(btn.dataset.tab);
    });
  });

  if (matchForm) {
    matchForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const resultInput = matchForm.querySelector("#match-result");
      const durationInput = matchForm.querySelector("#match-duration");
      const opponentsInput = matchForm.querySelector("#match-opponents");
      const notesInput = matchForm.querySelector("#match-notes");
      const errorEl = matchForm.querySelector(".match-form-error");

      const result = resultInput ? resultInput.value.trim() : "";
      const duration = durationInput ? Number(durationInput.value) : 0;

      if (!result) {
        if (errorEl) {
          errorEl.textContent = "Selecciona un resultado (victoria, derrota o empate).";
          errorEl.hidden = false;
        }
        return;
      }

      if (!Number.isFinite(duration) || duration <= 0) {
        if (errorEl) {
          errorEl.textContent = "Indica una duración en minutos mayor que cero.";
          errorEl.hidden = false;
        }
        return;
      }

      if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }

      const opponents = opponentsInput && opponentsInput.value.trim()
        ? opponentsInput.value.split(",").map((name) => name.trim()).filter(Boolean)
        : [];

      const notes = notesInput ? notesInput.value.trim() : "";

      const nuevaPartida = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        result,
        duration,
        opponents,
        notes
      };

      deck.matches.unshift(nuevaPartida);
      guardarPartidasDeDeck(deck.id, deck.matches);
      renderPestanaMatches(deck);

      if (resultInput) resultInput.value = "";
      if (durationInput) durationInput.value = "";
      if (opponentsInput) opponentsInput.value = "";
      if (notesInput) notesInput.value = "";
    });
  }

  if (historyEl) {
    historyEl.addEventListener("click", (event) => {
      const deleteBtn = event.target.closest(".match-delete-btn");
      if (!deleteBtn) return;

      const matchId = deleteBtn.dataset.matchId;
      deck.matches = deck.matches.filter((m) => m.id !== matchId);
      guardarPartidasDeDeck(deck.id, deck.matches);
      renderPestanaMatches(deck);
    });
  }
}

const deckActual = obtenerDeckActual();
pintarDetalle(deckActual);
inicializarEventosDetalle(deckActual);