// Categorías base del bestiario
const BASE_CATEGORIES = [
  { id: "Todas", label: "Todas", icon: "⊞" },
  { id: "Aberración", label: "Aberración", icon: "🦑" },
  { id: "Animal", label: "Animal", icon: "🐺" },
  { id: "Astral", label: "Astral", icon: "🌌" },
  { id: "Bestia", label: "Bestia", icon: "🐾" },
  { id: "Celestial", label: "Celestial", icon: "👼" },
  { id: "Cieno", label: "Cieno", icon: "🦠" },
  { id: "Constructo", label: "Constructo", icon: "⚙️" },
  { id: "Dragón", label: "Dragón", icon: "🐉" },
  { id: "Elemental", label: "Elemental", icon: "🔥" },
  { id: "Espíritu", label: "Espíritu", icon: "👻" },
  { id: "Etéreo", label: "Etéreo", icon: "🌫️" },
  { id: "Fey", label: "Fey", icon: "✨" },
  { id: "Gigante", label: "Gigante", icon: "🗿" },
  { id: "Hongo", label: "Hongo", icon: "🍄" },
  { id: "Humanoide", label: "Humanoide", icon: "👤" },
  { id: "Infernal / Demonio", label: "Infernal / Demonio", icon: "😈" },
  { id: "Monitor", label: "Monitor", icon: "⚖️" },
  { id: "Nindoru", label: "Nindoru", icon: "🌑" },
  { id: "No muerto", label: "No muerto", icon: "💀" },
  { id: "Pesadilla", label: "Pesadilla", icon: "👁️‍🗨️" },
  { id: "Planta", label: "Planta", icon: "🌿" },
  { id: "Sombra", label: "Sombra", icon: "👤" },
  { id: "Sueño", label: "Sueño", icon: "🌙" },
  { id: "Tiempo", label: "Tiempo", icon: "⏳" },
  { id: "Vacío", label: "Vacío", icon: "🕳️" },
  { id: "Vitalidad", label: "Vitalidad", icon: "💚" },
  { id: "Calamidades", label: "Calamidades", icon: "☄️" }
];

// Diccionario para traducir automáticamente JSONs exportados de Foundry VTT (PF2e / D&D 5e)
const VTT_TYPE_MAP = {
  aberration: "Aberración",
  animal: "Animal",
  astral: "Astral",
  beast: "Bestia",
  celestial: "Celestial",
  ooze: "Cieno",
  construct: "Constructo",
  dragon: "Dragón",
  elemental: "Elemental",
  spirit: "Espíritu",
  ethereal: "Etéreo",
  fey: "Fey",
  giant: "Gigante",
  fungus: "Hongo",
  humanoid: "Humanoide",
  fiend: "Infernal / Demonio",
  demon: "Infernal / Demonio",
  devil: "Infernal / Demonio",
  monitor: "Monitor",
  nindoru: "Nindoru",
  undead: "No muerto",
  nightmare: "Pesadilla",
  plant: "Planta",
  shade: "Sombra",
  shadow: "Sombra",
  dream: "Sueño",
  time: "Tiempo",
  void: "Vacío",
  vitality: "Vitalidad",
  calamity: "Calamidades",
  calamidad: "Calamidades"
};

const VTT_SIZE_MAP = {
  tiny: "DIMINUTO",
  sm: "PEQUEÑO", small: "PEQUEÑO",
  med: "MEDIANO", medium: "MEDIANO",
  lg: "GRANDE", large: "GRANDE",
  huge: "ENORME",
  grg: "GARGANTUESCO", gargantuan: "GARGANTUESCO"
};

const state = {
  activeTab: "bestiario",
  activeCategory: "Todas",
  search: "",
  sort: "name-asc",
  selectedId: null,
  data: {
    bestiario: [],
    deidades: [],
    lugares: [],
    personajes: [],
    historia: [],
    party: [],
    grimorio: []
  }
};

// Convierte VD numérico (ej. 0.25) a texto ("1/4")
function formatVD(val) {
  if (val === undefined || val === null || val === "") return "";
  const str = String(val).trim();
  if (str === "0.125") return "1/8";
  if (str === "0.25") return "1/4";
  if (str === "0.5") return "1/2";
  return str;
}

// Convierte VD texto ("1/4") a número para ordenar correctamente
function parseVDNumber(vdStr) {
  if (!vdStr) return -1;
  if (String(vdStr).includes("/")) {
    const [a, b] = String(vdStr).split("/").map(Number);
    return b ? a / b : 0;
  }
  const num = Number(vdStr);
  return isNaN(num) ? -1 : num;
}

// Normaliza tanto una ficha simple como un JSON crudo exportado desde Foundry VTT
function normalizeEntry(raw, index) {
  // 1. Nombre
  const nombre = raw.nombre || raw.name || `Entrada ${index + 1}`;

  // 2. Descubierto (si no se especifica, por defecto es true)
  const descubierto = raw.descubierto !== undefined ? Boolean(raw.descubierto) : true;

  // 3. Imagen (soporta campo propio "imagen" o "img" de Foundry)
  const imagen = raw.imagen || raw.img || "";

  // 4. Tipo de criatura (soporta D&D 5e y PF2e)
  let tipo = raw.tipo || "";
  if (!tipo && raw.system) {
    // D&D 5e
    const raw5eType = raw.system?.details?.type?.value;
    if (raw5eType) {
      tipo = VTT_TYPE_MAP[raw5eType.toLowerCase()] || raw5eType;
    }
    // PF2e (busca dentro de traits.value)
    else if (Array.isArray(raw.system?.traits?.value)) {
      const found = raw.system.traits.value.find(t => VTT_TYPE_MAP[t.toLowerCase()]);
      if (found) tipo = VTT_TYPE_MAP[found.toLowerCase()];
    }
  }
  if (!tipo) tipo = "Otros";

  // 5. Tamaño
  let rawSize = raw.tamano || raw.system?.traits?.size?.value || raw.system?.traits?.size || "";
  const tamano = VTT_SIZE_MAP[String(rawSize).toLowerCase()] || String(rawSize).toUpperCase();

  // 6. VD / Nivel
  let rawVD = raw.vd;
  if (rawVD === undefined && raw.system) {
    rawVD = raw.system?.details?.cr ?? raw.system?.details?.level?.value;
  }
  const vd = formatVD(rawVD);

  // 7. Descripción / Lore (limpia etiquetas script por seguridad)
  let descripcion =
    raw.descripcion ||
    raw.system?.details?.biography?.value ||
    raw.system?.details?.publicNotes ||
    raw.system?.details?.blurb ||
    "Sin registros en el códice.";
  descripcion = String(descripcion).replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");

  return {
    id: raw.id || raw._id || `item-${index}`,
    nombre,
    tipo,
    tamano,
    vd,
    vdNum: parseVDNumber(vd),
    imagen,
    descubierto,
    descripcion,
    imagen,
  simbolo: raw.simbolo || "",
    casters: Array.isArray(raw.casters) ? raw.casters : []
  };
}

// Carga los JSON de la carpeta /datos
async function loadAllData() {
  const tabs = ["bestiario", "deidades", "lugares", "personajes", "historia", "party", "grimorio"];

  await Promise.all(
    tabs.map(async (tab) => {
      try {
        const res = await fetch(`datos/${tab}.json`);
        if (!res.ok) return;
        const json = await res.json();
        const arr = Array.isArray(json) ? json : [json];
        state.data[tab] = arr.map(normalizeEntry);
      } catch {
        state.data[tab] = [];
      }
      const badge = document.getElementById(`count-${tab}`);
      if (badge) badge.textContent = state.data[tab].length;
    })
  );

  renderAll();
}

function getCurrentList() {
  return state.data[state.activeTab] || [];
}

function renderHeaderCounter() {
  const list = getCurrentList();
  const discovered = list.filter(i => i.descubierto).length;
  document.getElementById("discovered-counter").textContent =
    `Descubiertas: ${discovered} / ${list.length}`;
}

function renderSidebar() {
  const sidebarEl = document.getElementById("category-list");
  const list = getCurrentList();

  // Construye categorías: en Bestiario usa las base + cualquier extra que venga en tus JSON
  let categories = [];
  if (state.activeTab === "bestiario") {
    categories = [...BASE_CATEGORIES];
    const baseIds = new Set(BASE_CATEGORIES.map(c => c.id));
    const extras = [...new Set(list.map(i => i.tipo))].filter(t => t && !baseIds.has(t));
    extras.forEach(extra => categories.push({ id: extra, label: extra, icon: "🩸" }));
  } else {
    categories = [{ id: "Todas", label: "Todas", icon: "⊞" }];
    const uniqueTypes = [...new Set(list.map(i => i.tipo))].filter(Boolean);
    uniqueTypes.forEach(t => categories.push({ id: t, label: t, icon: "🩸" }));
  }

  sidebarEl.innerHTML = categories.map(cat => {
    const count = cat.id === "Todas"
      ? list.length
      : list.filter(i => i.tipo === cat.id).length;

    const activeClass = state.activeCategory === cat.id ? "active" : "";
    return `
      <li class="category-item ${activeClass}" data-category="${cat.id}">
        <span>${cat.icon} &nbsp;${cat.label}</span>
        <span class="cat-count">${count}</span>
      </li>
    `;
  }).join("");

  sidebarEl.querySelectorAll(".category-item").forEach(el => {
    el.addEventListener("click", () => {
      state.activeCategory = el.dataset.category;
      renderSidebar();
      renderGrid();
    });
  });
}
const CASTER_ICONS = {
  "Aelar": "🧙‍♂️",
  "Ulrich": "⚡",
  "Daemon": "🔥",
  "Lucio": "🛡️"
};
function renderGrid() {
  const grid = document.getElementById("cards-grid");
  let list = getCurrentList();

  // Filtro categoría
  if (state.activeCategory !== "Todas") {
    list = list.filter(i => i.tipo === state.activeCategory);
  }

  // Filtro búsqueda (no revela nombres de criaturas bloqueadas)
  if (state.search.trim() !== "") {
    const q = state.search.toLowerCase();
    list = list.filter(i => i.descubierto && i.nombre.toLowerCase().includes(q));
  }

  // Ordenamiento (las bloqueadas quedan al final)
  list = [...list].sort((a, b) => {
    if (a.descubierto !== b.descubierto) return a.descubierto ? -1 : 1;
    if (state.sort === "name-asc") return a.nombre.localeCompare(b.nombre, "es");
    if (state.sort === "name-desc") return b.nombre.localeCompare(a.nombre, "es");
    if (state.sort === "vd-asc") return a.vdNum - b.vdNum;
    if (state.sort === "vd-desc") return b.vdNum - a.vdNum;
    return 0;
  });

  document.getElementById("grid-count").textContent = `${list.length} fichas`;

  if (list.length === 0) {
    grid.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem;">No hay registros en esta sección.</p>`;
    return;
  }

  grid.innerHTML = list.map(item => {
    const isSelected = state.selectedId === item.id ? "selected" : "";

    if (!item.descubierto) {
      return `
        <article class="card locked ${isSelected}" data-id="${item.id}">
          <div class="card-img-wrap">
            <span class="card-lock-icon">🔒</span>
          </div>
          <div class="card-name">???</div>
        </article>
      `;
    }

    const vdBadge = item.vd ? `<span class="card-vd">CR ${item.vd}</span>` : "";
    const symbolBadge = item.simbolo
      ? `<img class="card-symbol" src="${item.simbolo}" alt="Símbolo de ${item.nombre}" />`
      : "";
    const castersBadge = item.casters && item.casters.length
      ? `<div class="card-casters">${item.casters.map(c => `<span class="caster-badge" title="${c}">${CASTER_ICONS[c] || c[0].toUpperCase()}</span>`).join("")}</div>`
      : "";
    const imgHtml = item.imagen
      ? `<img src="${item.imagen}" alt="${item.nombre}" loading="lazy" />`
      : `<span style="font-size:2rem; opacity:0.35;">🐺</span>`;

    return `
      <article class="card ${isSelected}" data-id="${item.id}">
       <div class="card-img-wrap">
          ${imgHtml}
          ${vdBadge}
          ${symbolBadge}
          ${castersBadge}
        </div>
        <div class="card-name">${item.nombre}</div>
      </article>
    `;
  }).join("");

  grid.querySelectorAll(".card").forEach(card => {
    card.addEventListener("click", () => {
      state.selectedId = card.dataset.id;
      renderGrid();
      renderDetail();
    });
  });
}

function renderDetail() {
  const panel = document.getElementById("detail-panel");
  const item = getCurrentList().find(i => i.id === state.selectedId);

  if (!item) {
    panel.innerHTML = `
      <div class="detail-empty">
        <span class="detail-empty-icon">🐺</span>
        <p>Selecciona una ficha del códice para inspeccionar sus registros.</p>
      </div>`;
    return;
  }

  if (!item.descubierto) {
    panel.innerHTML = `
      <div class="detail-empty">
        <span class="detail-empty-icon">🔒</span>
        <h2 class="detail-title" style="font-size:1.3rem;">???</h2>
        <p style="margin-top:8px;">Oaken Blades aún no ha descubierto suficiente información sobre este registro.</p>
      </div>`;
    return;
  }

  // Convierte saltos de línea a párrafos si no trae HTML
  const formattedDesc = item.descripcion.includes("<p>")
    ? item.descripcion
    : item.descripcion.split("\n").filter(Boolean).map(p => `<p>${p}</p>`).join("");
const castersDetail = item.casters && item.casters.length
    ? `<div class="detail-casters">${item.casters.map(c => `<span class="caster-pill">${CASTER_ICONS[c] || c[0].toUpperCase()} ${c}</span>`).join("")}</div>`
    : "";
  panel.innerHTML = `
    <div class="detail-hero">
      ${item.imagen ? `<img src="${item.imagen}" alt="${item.nombre}" />` : ""}
    </div>
    <div class="detail-body">
      <div class="detail-header-row">
        ${item.simbolo ? `<img class="detail-symbol" src="${item.simbolo}" alt="Símbolo de ${item.nombre}" />` : ""}
        <div>
          <h2 class="detail-title">${item.nombre}</h2>
          ${item.tamano ? `<div class="detail-size">${item.tamano}</div>` : ""}
        </div>
      </div>
      <div class="detail-tags">
        <span class="tag-pill">${item.tipo}</span>
        ${item.vd ? `<span class="tag-pill">CR ${item.vd}</span>` : ""}
      </div>
      ${castersDetail}
      <div class="detail-desc">${formattedDesc}</div>
    </div>
  `;
}

function renderAll() {
  renderHeaderCounter();
  renderSidebar();
  renderGrid();
  renderDetail();
}

// EVENTOS DE CONTROLES
document.getElementById("search-input").addEventListener("input", (e) => {
  state.search = e.target.value;
  renderGrid();
});

document.getElementById("sort-select").addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderGrid();
});

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeTab = btn.dataset.tab;
    state.activeCategory = "Todas";
    state.selectedId = null;
    renderAll();
  });
});

// INICIAR
loadAllData();

// === ZOOM / LIGHTBOX DE IMÁGENES ===
(() => {
  const overlay = document.createElement("div");
  overlay.id = "img-lightbox";
  overlay.innerHTML = `<img id="img-lightbox-pic" src="" alt="Vista ampliada" />`;
  document.body.appendChild(overlay);

  const pic = document.getElementById("img-lightbox-pic");

  // Abrir al hacer clic en la imagen principal o el símbolo del panel derecho
  document.addEventListener("click", (e) => {
    if (e.target.matches(".detail-hero img, .detail-symbol")) {
      pic.src = e.target.src;
      overlay.classList.add("active");
    }
  });

  // Cerrar al hacer clic en cualquier parte
  overlay.addEventListener("click", () => {
    overlay.classList.remove("active");
  });

  // Cerrar con la tecla Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") overlay.classList.remove("active");
  });
})();
