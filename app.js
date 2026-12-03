/* PaintLab Studio — Sprint 5: Cloud Sync Supabase, Export PDF Preventivi, IndexedDB HD & Vision AI */

(function () {
  'use strict';

  const state = {
    activeTab: 'sampler',
    sampleSize: 1,
    panMode: false,
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    isTouchSampling: false,
    dragStartX: 0,
    dragStartY: 0,
    targetHex: '#253D7B',
    shadowHex: '#141E46',
    highlightHex: '#6C8CD5',
    maxColors: 0,
    scaleMultiplier: 1,
    dilutionMode: 'base',
    simulateDry: false,
    excludeMetallics: true,
    onlyAvailable: true,
    activeProjectId: '',
    pins: [],
    activePinId: null,
    lastRecipe: null,
    visionRealBase64: '',
    fixMixCurrentHex: '#3B5998',
    fixMixBatchDrops: 4,
    fixMixWhiteBalanceMode: false,
    fixMixWbGain: { r: 1, g: 1, b: 1 },
    workbenchSeconds: 0,
    workbenchInterval: null,
    deferredInstallPrompt: null
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function showToast(msg, type = 'info') {
    const container = $('#toastContainer');
    if (!container) return;
    const colors = {
      info: 'bg-slate-900/95 border-sky-500/40 text-sky-200',
      success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200',
      warn: 'bg-amber-950/95 border-amber-500/50 text-amber-200',
      error: 'bg-rose-950/95 border-rose-500/50 text-rose-200'
    };
    const toast = document.createElement('div');
    toast.className = `px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-xl backdrop-blur-md transition-all duration-300 ${colors[type] || colors.info}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  /* =========================================================
     ACCOUNT CLOUD SUPABASE (LOGIN / REGISTRAZIONE / SYNC)
     ========================================================= */
  function updateCloudAuthUI() {
    const user = window.PaintLabStorage.getCurrentUser ? window.PaintLabStorage.getCurrentUser() : null;
    const dot = $('#cloudStatusDot');
    const label = $('#cloudAuthBtnLabel');
    const btn = $('#cloudAuthBtn');
    if (!dot || !label || !btn) return;

    if (user) {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
      label.textContent = user.email.split('@')[0];
      btn.className = 'px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition flex items-center gap-1.5';
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-slate-500';
      label.textContent = 'Accedi / Cloud';
      btn.className = 'px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35 transition flex items-center gap-1.5';
    }
  }

  function openCloudAuthModal() {
    const user = window.PaintLabStorage.getCurrentUser ? window.PaintLabStorage.getCurrentUser() : null;

    if (user) {
      openModal(`
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 class="text-lg font-extrabold text-white flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              Account Cloud Sincronizzato
            </h3>
            <p class="text-xs text-slate-400">I tuoi dati e le foto HD si sincronizzano automaticamente tra PC, telefono e tablet</p>
          </div>
          <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
        </div>

        <div class="p-4 rounded-2xl bg-slate-950/85 border border-emerald-500/30 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] uppercase text-slate-400">Account connesso</p>
              <p class="text-sm font-mono font-bold text-white">${user.email}</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
              ● Sync Attivo
            </span>
          </div>
          <p class="text-xs text-slate-400 leading-relaxed">
            Accedi con la stessa email e password su smartphone o tablet per ritrovare istantaneamente boccette, preventivi, pin e immagini di riferimento.
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <button id="forceCloudSyncBtn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950">
            ↻ Sincronizza Adesso
          </button>
          <button id="cloudSignOutBtn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/40">
            Esci dall'Account
          </button>
        </div>
      `);

      $('#forceCloudSyncBtn')?.addEventListener('click', async () => {
        const btn = $('#forceCloudSyncBtn');
        btn.textContent = 'Sincronizzazione...';
        btn.disabled = true;
        await window.PaintLabStorage.syncNow();
        renderInventory();
        renderProjects();
        renderRecipes();
        refreshProjectMapSelector();
        updateColorCalculation();
        await updateStorageBadge();
        showToast('Dati aggiornati dal Cloud Supabase!', 'success');
        closeModal();
      });

      $('#cloudSignOutBtn')?.addEventListener('click', async () => {
        await window.PaintLabStorage.signOut();
        updateCloudAuthUI();
        showToast('Disconnesso dal Cloud (modalità locale attiva)', 'info');
        closeModal();
      });
      return;
    }

    let authMode = 'login';
    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white">Accedi o Crea un Account Cloud</h3>
          <p class="text-xs text-slate-400">Sincronizza boccette, preventivi e foto HD su tutti i tuoi dispositivi</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800">
        <button id="authTabLogin" type="button" class="py-2 rounded-xl text-xs font-extrabold bg-sky-500 text-slate-950">
          Accedi (Login)
        </button>
        <button id="authTabSignup" type="button" class="py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white">
          Registrati (Nuovo)
        </button>
      </div>

      <form id="cloudAuthForm" class="space-y-4">
        <div>
          <label class="block text-xs text-slate-300 mb-1">Email *</label>
          <input id="authEmailInput" type="email" required placeholder="es. daniele@email.it" class="w-full rounded-xl px-3.5 py-2.5 text-xs" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 mb-1">Password * (minimo 6 caratteri)</label>
          <input id="authPasswordInput" type="password" required minlength="6" placeholder="••••••••" class="w-full rounded-xl px-3.5 py-2.5 text-xs" />
        </div>

        <p id="authModeHint" class="text-[11px] text-slate-400">
          Inserisci le credenziali del tuo account PaintLab Studio per scaricare i tuoi dati su questo dispositivo.
        </p>

        <div id="authErrorBox" class="hidden p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200"></div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="cancelModalBtn" class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200">
            Continua senza account
          </button>
          <button id="authSubmitBtn" type="submit" class="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20">
            Accedi Ora
          </button>
        </div>
      </form>
    `);

    const tabLogin = $('#authTabLogin');
    const tabSignup = $('#authTabSignup');
    const submitBtn = $('#authSubmitBtn');
    const hint = $('#authModeHint');

    tabLogin?.addEventListener('click', () => {
      authMode = 'login';
      tabLogin.className = 'py-2 rounded-xl text-xs font-extrabold bg-sky-500 text-slate-950';
      tabSignup.className = 'py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white';
      submitBtn.textContent = 'Accedi Ora';
      hint.textContent = 'Inserisci le credenziali del tuo account PaintLab Studio per scaricare i tuoi dati su questo dispositivo.';
    });

    tabSignup?.addEventListener('click', () => {
      authMode = 'signup';
      tabSignup.className = 'py-2 rounded-xl text-xs font-extrabold bg-emerald-400 text-slate-950';
      tabLogin.className = 'py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white';
      submitBtn.textContent = 'Crea Account e Sincronizza';
      hint.textContent = 'Creando un nuovo account, tutti i colori, progetti e foto già presenti su questo dispositivo verranno caricati sul Cloud.';
    });

    $('#cloudAuthForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#authEmailInput').value.trim();
      const password = $('#authPasswordInput').value;
      const errBox = $('#authErrorBox');
      errBox.classList.add('hidden');

      submitBtn.disabled = true;
      submitBtn.textContent = authMode === 'login' ? 'Accesso in corso...' : 'Creazione account...';

      try {
        if (authMode === 'login') {
          await window.PaintLabStorage.signIn(email, password);
          showToast('Accesso effettuato! Dati sincronizzati.', 'success');
        } else {
          await window.PaintLabStorage.signUp(email, password);
          showToast('Account creato e dati caricati sul Cloud!', 'success');
        }
        updateCloudAuthUI();
        renderInventory();
        renderProjects();
        renderRecipes();
        refreshProjectMapSelector();
        updateColorCalculation();
        await updateStorageBadge();
        closeModal();
      } catch (err) {
        errBox.textContent = err.message || 'Errore durante l\'autenticazione.';
        errBox.classList.remove('hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = authMode === 'login' ? 'Accedi Ora' : 'Crea Account e Sincronizza';
      }
    });
  }

  /* =========================================================
     GENERATORE BOCCETTA SVG VETTORIALE
     ========================================================= */
  function renderPaintBottleSVG(paint) {
    const hex = paint.hex || '#38BDF8';
    const brand = (paint.brand || '').toLowerCase();
    const isCitadel = brand.includes('citadel') || brand.includes('contrast') || brand.includes('shade');
    const isMetallic = Boolean(paint.metallic);
    const isWash = (paint.type || '').toLowerCase().includes('wash') || (paint.type || '').toLowerCase().includes('shade');

    const metallicBadge = isMetallic
      ? `<polygon points="14,42 38,24 38,31 14,49" fill="rgba(255,255,255,0.38)" />`
      : '';

    const washRing = isWash
      ? `<rect x="13" y="23" width="26" height="28" rx="3" fill="none" stroke="rgba(255,255,255,0.45)" stroke-dasharray="3 2" stroke-width="1.2"/>`
      : '';

    if (isCitadel) {
      return `
        <svg class="bottle-svg-wrap w-12 h-14 shrink-0" viewBox="0 0 52 60" fill="none" xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)">
          <path d="M18 6 H34 L36 11 H16 Z" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
          <rect x="12" y="11" width="28" height="8" rx="2.5" fill="#0f172a" stroke="#475569" stroke-width="1.3"/>
          <path d="M11 19 H41 L39 52 C39 54.2 37.2 56 35 56 H17 C14.8 56 13 54.2 13 52 L11 19 Z" fill="${hex}" stroke="rgba(255,255,255,0.28)" stroke-width="1.4"/>
          ${metallicBadge}
          ${washRing}
          <rect x="13" y="51" width="26" height="4" rx="1.5" fill="rgba(15,23,42,0.35)"/>
        </svg>
      `;
    }

    return `
      <svg class="bottle-svg-wrap w-12 h-14 shrink-0" viewBox="0 0 52 60" fill="none" xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)">
        <path d="M23 3 H29 L31 12 H21 L23 3 Z" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
        <rect x="17" y="12" width="18" height="7" rx="2" fill="#0f172a" stroke="#475569" stroke-width="1.3"/>
        <path d="M17 19 L12 24 H40 L35 19 H17 Z" fill="${hex}" stroke="rgba(255,255,255,0.25)" stroke-width="1.2"/>
        <rect x="12" y="24" width="28" height="30" rx="4" fill="${hex}" stroke="rgba(255,255,255,0.28)" stroke-width="1.4"/>
        ${metallicBadge}
        ${washRing}
        <line x1="15" y1="50" x2="37" y2="50" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    `;
  }

  /* =========================================================
     FIX LOOKUP CATALOGO MULTI-MARCA
     ========================================================= */
  function getFullCatalogList() {
    const db = window.PaintLabDatabase || window.PaintDatabase || window.PAINT_DATABASE || {};
    if (Array.isArray(db)) return db;
    if (Array.isArray(db.PAINT_DATABASE)) return db.PAINT_DATABASE;
    if (Array.isArray(db.ALL_PAINTS)) return db.ALL_PAINTS;
    if (Array.isArray(db.PAINTS)) return db.PAINTS;
    if (Array.isArray(db.catalog)) return db.catalog;

    const merged = [];
    Object.values(db).forEach((val) => {
      if (Array.isArray(val)) merged.push(...val);
    });
    if (merged.length) return merged;

    if (window.PaintLabDefaults && Array.isArray(window.PaintLabDefaults.VALLEJO_CATALOG)) {
      return window.PaintLabDefaults.VALLEJO_CATALOG;
    }
    if (window.PaintLabDefaults && Array.isArray(window.PaintLabDefaults.DEFAULT_PAINTS)) {
      return window.PaintLabDefaults.DEFAULT_PAINTS;
    }
    return [];
  }

  /* =========================================================
     NAVIGAZIONE TAB
     ========================================================= */
  function switchTab(tabName) {
    state.activeTab = tabName;
    $$('.tab-section').forEach((sec) => sec.classList.add('hidden'));
    const target = $(`#tab-${tabName}`);
    if (target) target.classList.remove('hidden');

    $$('[data-tab-btn]').forEach((btn) => {
      const isMatch = btn.dataset.tabBtn === tabName;
      btn.classList.toggle('active', isMatch);
    });

    if (tabName === 'inventory') renderInventory();
    if (tabName === 'projects') renderProjects();
    if (tabName === 'recipes') renderRecipes();
  }

  /* =========================================================
     CALCOLATORE DILUIZIONE & SCALA GOCCE
     ========================================================= */
  function updateDilutionAdvice(totalPaintDrops) {
    const el = $('#dilutionAdviceText');
    if (!el) return;

    const drops = Math.max(1, totalPaintDrops);
    const mode = state.dilutionMode;

    const rules = {
      base: () => {
        const water = Math.max(1, Math.round(drops * 0.5));
        return `Su ${drops} gocce colore: aggiungi ${water} ${water === 1 ? 'goccia' : 'gocce'} d'acqua (rapporto ~2:1) — consistenza latte scremato.`;
      },
      layer: () => {
        const water = drops;
        return `Su ${drops} gocce colore: aggiungi ${water} ${water === 1 ? 'goccia' : 'gocce'} d'acqua (rapporto 1:1) — transizioni morbide.`;
      },
      glaze: () => {
        const med = drops * 3;
        return `Su ${drops} gocce colore: aggiungi ${med} gocce Glaze Medium/acqua (1:3) — scarica il pennello su carta prima di stendere.`;
      },
      airbrush: () => {
        const thin = drops * 2;
        return `Su ${drops} gocce colore: aggiungi ${thin} gocce Airbrush Thinner (1:2) + 1 goccia Flow Improver (pressione ~1.5 bar).`;
      },
      drybrush: () => {
        return `0 gocce d'acqua: usa il colore puro e scaricalo quasi completamente su un panno asciutto prima di spazzolare.`;
      }
    };

    el.textContent = (rules[mode] || rules.base)();
  }

  /* =========================================================
     CAMPIONATORE, ARMONIE LUCI/OMBRE & MOTORE CIEDE2000
     ========================================================= */
  function getAvailablePaintPool() {
    const allPaints = window.PaintLabStorage.getPaints();
    let pool = allPaints.filter((p) => {
      if (state.onlyAvailable && p.status === 'wishlist') return false;
      if (state.excludeMetallics && p.metallic) return false;
      return true;
    });

    if (!pool.length && allPaints.length) {
      pool = allPaints.filter((p) => !state.excludeMetallics || !p.metallic);
    }
    if (!pool.length) {
      pool = allPaints;
    }
    return pool;
  }

  function updateColorCalculation() {
    const hex = state.targetHex;
    if (!window.ColorEngine) return;

    const rgb = window.ColorEngine.hexToRgb(hex);
    $('#targetColorSwatch').style.backgroundColor = hex;
    $('#targetHexLabel').textContent = hex.toUpperCase();
    $('#targetRgbLabel').textContent = `RGB(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    $('#manualHexInput').value = hex.toUpperCase();
    $('#manualColorPicker').value = hex;

    const pool = getAvailablePaintPool();

    if (!pool.length) {
      $('#recipeFormulaBanner').textContent = 'Nessuna boccetta presente. Aggiungi colori in Inventario Boccette.';
      $('#recipeDropsBreakdown').innerHTML = '';
      return;
    }

    const result = window.ColorEngine.findBestMix(hex, pool, {
      maxColors: state.maxColors > 0 ? state.maxColors : 3,
      exactCount: state.maxColors > 0 ? state.maxColors : null
    });

    state.lastRecipe = result;

    let displayHex = result.mixedHex;
    if (state.simulateDry && window.ColorEngine.simulateDryAcrylic) {
      displayHex = window.ColorEngine.simulateDryAcrylic(result.mixedHex);
      $('#mixedSwatchTitle').textContent = 'Mix (Dry)';
    } else {
      $('#mixedSwatchTitle').textContent = 'Mix (Wet)';
    }

    const mixRgb = window.ColorEngine.hexToRgb(displayHex);
    $('#mixedColorSwatch').style.backgroundColor = displayHex;
    $('#mixedHexLabel').textContent = displayHex.toUpperCase();
    $('#mixedRgbLabel').textContent = `RGB(${mixRgb.r}, ${mixRgb.g}, ${mixRgb.b})`;

    const dE = result.deltaE || 0;
    $('#deltaEBadge').textContent = `ΔE00: ${dE.toFixed(2)}`;

    const accuracy = Math.max(0, Math.min(100, 100 - dE * 2.5));
    $('#matchAccuracyLabel').textContent = `${accuracy.toFixed(1)}%`;
    $('#matchAccuracyBar').style.width = `${accuracy}%`;

    let quality = 'Match eccellente (ΔE < 2.5)';
    if (dE > 6) quality = 'Approssimazione tonale';
    else if (dE > 2.5) quality = 'Buona corrispondenza';
    $('#matchQualityText').textContent = quality;

    const mult = state.scaleMultiplier || 1;
    const scaledComponents = result.components.map((c) => ({
      ...c,
      scaledDrops: c.drops * mult
    }));

    const totalDrops = scaledComponents.reduce((sum, c) => sum + c.scaledDrops, 0);
    state.fixMixBatchDrops = totalDrops;

    const formulaText = scaledComponents
      .map((c) => `${c.scaledDrops} ${c.scaledDrops === 1 ? 'goccia' : 'gocce'} ${c.paint.name}`)
      .join(' + ');

    $('#recipeFormulaBanner').textContent = mult > 1 ? `[Scala ×${mult} · ${totalDrops}g tot] ${formulaText}` : formulaText;

    $('#recipeDropsBreakdown').innerHTML = scaledComponents
      .map(
        (c) => `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/90">
          <div class="flex items-center gap-3">
            <span class="w-7 h-7 rounded-lg border border-white/20 shadow-inner shrink-0" style="background:${c.paint.hex}"></span>
            <div>
              <p class="text-xs font-bold text-slate-100">${c.paint.name}</p>
              <p class="text-[10px] font-mono text-slate-400">${c.paint.brand} · ${c.paint.code || 'N/D'}</p>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300 font-mono text-xs font-bold">
            ${c.scaledDrops} ${c.scaledDrops === 1 ? 'goccia' : 'gocce'}
          </span>
        </div>
      `
      )
      .join('');

    updateDilutionAdvice(totalDrops);

    if (window.ColorEngine.generateShadeAndHighlight) {
      const harmonies = window.ColorEngine.generateShadeAndHighlight(hex);
      state.shadowHex = harmonies.shadowHex;
      state.highlightHex = harmonies.highlightHex;

      $('#shadowHarmonySwatch').style.backgroundColor = harmonies.shadowHex;
      $('#highlightHarmonySwatch').style.backgroundColor = harmonies.highlightHex;

      const shadowMix = window.ColorEngine.findBestMix(harmonies.shadowHex, pool, { maxColors: 2 });
      const highlightMix = window.ColorEngine.findBestMix(harmonies.highlightHex, pool, { maxColors: 2 });

      $('#shadowHarmonyFormula').textContent = shadowMix.components
        .map((c) => `${c.drops * mult}g ${c.paint.name}`)
        .join(' + ');
      $('#highlightHarmonyFormula').textContent = highlightMix.components
        .map((c) => `${c.drops * mult}g ${c.paint.name}`)
        .join(' + ');
    }
  }

  /* =========================================================
     LENTE D'INGRANDIMENTO LOUPE 4X (MOBILE & DESKTOP)
     ========================================================= */
  function readSampledHexAt(canvas, x, y) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const half = Math.floor(state.sampleSize / 2);
    let r = 0, g = 0, b = 0, count = 0;

    for (let dx = -half; dx <= half; dx++) {
      for (let dy = -half; dy <= half; dy++) {
        const sx = Math.min(canvas.width - 1, Math.max(0, x + dx));
        const sy = Math.min(canvas.height - 1, Math.max(0, y + dy));
        const data = ctx.getImageData(sx, sy, 1, 1).data;
        r += data[0];
        g += data[1];
        b += data[2];
        count++;
      }
    }

    return window.ColorEngine.rgbToHex(
      Math.round(r / count),
      Math.round(g / count),
      Math.round(b / count)
    );
  }

  function updateLoupeAtClientPos(clientX, clientY, isTouch = false) {
    const viewport = $('#canvasViewport');
    const canvas = $('#samplerCanvas');
    const loupe = $('#loupeOverlay');
    const loupeCanvas = $('#loupeCanvas');
    if (!viewport || !canvas || !loupe || !loupeCanvas || !canvas.width || !canvas.height || state.panMode) {
      hideLoupe();
      return;
    }

    const canvasRect = canvas.getBoundingClientRect();
    const vpRect = viewport.getBoundingClientRect();

    if (
      clientX < canvasRect.left ||
      clientX > canvasRect.right ||
      clientY < canvasRect.top ||
      clientY > canvasRect.bottom
    ) {
      hideLoupe();
      return;
    }

    const x = Math.floor(((clientX - canvasRect.left) / canvasRect.width) * canvas.width);
    const y = Math.floor(((clientY - canvasRect.top) / canvasRect.height) * canvas.height);

    try {
      const hex = readSampledHexAt(canvas, x, y);

      const lCtx = loupeCanvas.getContext('2d');
      const patchSize = 28;
      const halfPatch = Math.floor(patchSize / 2);
      lCtx.clearRect(0, 0, 112, 112);
      lCtx.fillStyle = '#050811';
      lCtx.fillRect(0, 0, 112, 112);
      lCtx.imageSmoothingEnabled = false;
      lCtx.drawImage(
        canvas,
        x - halfPatch,
        y - halfPatch,
        patchSize,
        patchSize,
        0,
        0,
        112,
        112
      );

      $('#loupeColorDot').style.backgroundColor = hex;
      $('#loupeHexText').textContent = hex;

      const relX = Math.max(64, Math.min(vpRect.width - 64, clientX - vpRect.left));
      const verticalOffset = isTouch ? 28 : 14;
      const relY = Math.max(145, clientY - vpRect.top - verticalOffset);

      loupe.style.left = `${relX}px`;
      loupe.style.top = `${relY}px`;
      loupe.classList.remove('hidden');
    } catch (e) {
      hideLoupe();
    }
  }

  function hideLoupe() {
    $('#loupeOverlay')?.classList.add('hidden');
  }

  /* =========================================================
     MODALE "CORREGGI IL MIX" (TAVOLOZZA DAL VIVO)
     ========================================================= */
  function openFixMixModal() {
    const targetHex = state.targetHex;
    const initialGuessHex = state.lastRecipe?.mixedHex || '#3B5998';
    state.fixMixCurrentHex = initialGuessHex;
    state.fixMixWhiteBalanceMode = false;
    state.fixMixWbGain = { r: 1, g: 1, b: 1 };

    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            Correggi il Mix sulla Tavolozza (CIEDE2000)
          </h3>
          <p class="text-xs text-slate-400">Carica o incolla (Ctrl+V) una foto della goccia sulla tavolozza e cliccala per sapere cosa aggiungere</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-7 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer">
              + Foto Tavolozza
              <input id="fixMixPhotoInput" type="file" accept="image/*" capture="environment" class="hidden" />
            </label>
            <button id="fixMixWbToggleBtn" type="button" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/35">
              ⚪ Calibra Bianco Luce
            </button>
          </div>

          <div id="fixMixCanvasBox" class="relative h-60 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center cursor-crosshair">
            <canvas id="fixMixCanvas" class="max-w-full max-h-full hidden"></canvas>
            <p id="fixMixEmptyHint" class="text-xs text-slate-400 text-center px-6">
              Scatta o incolla (Ctrl+V) una foto della prova colore sulla tavolozza.<br/>
              <span class="text-[11px] text-slate-500">Consiglio: inquadra anche un pezzetto di carta bianca per calibrare la lampada.</span>
            </p>
          </div>
          <p id="fixMixWbStatus" class="text-[11px] font-mono text-slate-400">
            Bilanciamento bianco: Standard (clicca su "Calibra Bianco Luce" e poi su un foglio bianco nella foto per correggere lampade calde/fredde).
          </p>
        </div>

        <div class="md:col-span-5 space-y-3">
          <div class="p-3 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-3">
            <div class="grid grid-cols-3 gap-2 text-center">
              <div>
                <div id="fixMixCurrentSwatch" class="w-11 h-11 mx-auto rounded-xl border border-white/25" style="background:${initialGuessHex}"></div>
                <p class="text-[10px] font-bold text-slate-300 mt-1">In Tavolozza</p>
                <p id="fixMixCurrentHexLabel" class="text-[10px] font-mono text-amber-300">${initialGuessHex}</p>
              </div>
              <div>
                <div id="fixMixResultSwatch" class="w-11 h-11 mx-auto rounded-xl border border-emerald-400/50" style="background:${targetHex}"></div>
                <p class="text-[10px] font-bold text-emerald-300 mt-1">Dopo Correzione</p>
                <p id="fixMixResultHexLabel" class="text-[10px] font-mono text-emerald-400">${targetHex}</p>
              </div>
              <div>
                <div class="w-11 h-11 mx-auto rounded-xl border border-white/25" style="background:${targetHex}"></div>
                <p class="text-[10px] font-bold text-slate-300 mt-1">Obiettivo</p>
                <p class="text-[10px] font-mono text-sky-400">${targetHex}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
              <div>
                <label class="block text-[10px] text-slate-400 mb-1">HEX Tavolozza</label>
                <input id="fixMixManualPicker" type="color" value="${initialGuessHex}" class="w-full h-8 rounded-lg bg-transparent border border-slate-700 cursor-pointer" />
              </div>
              <div>
                <label class="block text-[10px] text-slate-400 mb-1">Gocce già in tavolozza</label>
                <input id="fixMixBatchInput" type="number" min="1" max="40" value="${state.fixMixBatchDrops}" class="w-full rounded-lg px-2.5 py-1.5 text-xs font-mono" />
              </div>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-extrabold uppercase text-emerald-300">Azione Consigliata</span>
              <span id="fixMixDeltaLabel" class="text-[10px] font-mono text-emerald-200">ΔE00: --</span>
            </div>
            <div id="fixMixAdviceBox" class="text-xs font-mono text-white space-y-1.5">
              Campiona la goccia sulla foto oppure scegli il colore in tavolozza.
            </div>
          </div>
        </div>
      </div>
    `);

    function recomputeCorrection() {
      const pool = getAvailablePaintPool();
      if (!pool.length) return;

      const currentHex = state.fixMixCurrentHex;
      const batchDrops = Math.max(1, Number($('#fixMixBatchInput')?.value) || 4);

      $('#fixMixCurrentSwatch').style.backgroundColor = currentHex;
      $('#fixMixCurrentHexLabel').textContent = currentHex;
      $('#fixMixManualPicker').value = currentHex;

      const corr = window.ColorEngine.suggestMixCorrection(currentHex, targetHex, pool, batchDrops);

      $('#fixMixResultSwatch').style.backgroundColor = corr.resultingHex;
      $('#fixMixResultHexLabel').textContent = corr.resultingHex;
      $('#fixMixDeltaLabel').textContent = `ΔE00: ${corr.initialDeltaE.toFixed(1)} → ${corr.newDeltaE.toFixed(1)}`;

      if (!corr.additions.length || corr.initialDeltaE < 1.8) {
        $('#fixMixAdviceBox').innerHTML = `<p class="text-emerald-300 font-bold">✓ Il mix in tavolozza è già centrato (ΔE00 ${corr.initialDeltaE.toFixed(2)})! Non serve aggiungere nulla.</p>`;
        return;
      }

      $('#fixMixAdviceBox').innerHTML =
        corr.additions
          .map(
            (a) => `
          <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950/80 border border-emerald-500/30">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-5 h-5 rounded-md border border-white/25 shrink-0" style="background:${a.paint.hex}"></span>
              <span class="truncate font-bold text-slate-100">${a.paint.name}</span>
            </div>
            <span class="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-extrabold shrink-0">
              +${a.drops} ${a.drops === 1 ? 'goccia' : 'gocce'}
            </span>
          </div>
        `
          )
          .join('') +
        `<p class="text-[10px] text-slate-300 pt-1">Mescola bene e verifica: scarto stimato ridotto a <strong>ΔE00 ${corr.newDeltaE.toFixed(2)}</strong>.</p>`;
    }

    function loadFixMixImage(dataUrl) {
      const img = new Image();
      img.onload = () => {
        const canvas = $('#fixMixCanvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const maxDim = 900;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.classList.remove('hidden');
        $('#fixMixEmptyHint').classList.add('hidden');
      };
      img.src = dataUrl;
    }

    $('#fixMixPhotoInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => loadFixMixImage(ev.target.result);
      reader.readAsDataURL(file);
    });

    const handleFixMixPaste = (e) => {
      if ($('#modalBackdrop')?.classList.contains('hidden') || !$('#fixMixCanvas')) {
        window.removeEventListener('paste', handleFixMixPaste);
        return;
      }
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          const reader = new FileReader();
          reader.onload = (ev) => {
            loadFixMixImage(ev.target.result);
            showToast('Foto tavolozza incollata!', 'success');
          };
          reader.readAsDataURL(blob);
          break;
        }
      }
    };
    window.addEventListener('paste', handleFixMixPaste);

    $('#fixMixWbToggleBtn')?.addEventListener('click', () => {
      state.fixMixWhiteBalanceMode = !state.fixMixWhiteBalanceMode;
      const btn = $('#fixMixWbToggleBtn');
      btn.classList.toggle('bg-sky-400', state.fixMixWhiteBalanceMode);
      btn.classList.toggle('text-slate-950', state.fixMixWhiteBalanceMode);
      if (state.fixMixWhiteBalanceMode) {
        showToast('Clicca ora su un punto bianco/carta nella foto per calibrare la luce', 'info');
      }
    });

    $('#fixMixCanvas')?.addEventListener('click', (e) => {
      const canvas = $('#fixMixCanvas');
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      let r = 0, g = 0, b = 0, count = 0;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const sx = Math.min(canvas.width - 1, Math.max(0, x + dx));
          const sy = Math.min(canvas.height - 1, Math.max(0, y + dy));
          const d = ctx.getImageData(sx, sy, 1, 1).data;
          r += d[0];
          g += d[1];
          b += d[2];
          count++;
        }
      }
      r /= count;
      g /= count;
      b /= count;

      if (state.fixMixWhiteBalanceMode) {
        const lum = (r + g + b) / 3 || 240;
        const targetWhite = Math.max(220, lum);
        state.fixMixWbGain = {
          r: targetWhite / Math.max(40, r),
          g: targetWhite / Math.max(40, g),
          b: targetWhite / Math.max(40, b)
        };
        state.fixMixWhiteBalanceMode = false;
        const btn = $('#fixMixWbToggleBtn');
        btn.classList.remove('bg-sky-400', 'text-slate-950');
        $('#fixMixWbStatus').innerHTML = `<span class="text-emerald-400">● Punto Bianco calibrato (gain R:${state.fixMixWbGain.r.toFixed(2)} G:${state.fixMixWbGain.g.toFixed(2)} B:${state.fixMixWbGain.b.toFixed(2)}). Ora clicca sulla goccia di colore!</span>`;
        showToast('Luce calibrata! Ora clicca sul colore dipinto.', 'success');
        return;
      }

      const calR = Math.min(255, Math.round(r * state.fixMixWbGain.r));
      const calG = Math.min(255, Math.round(g * state.fixMixWbGain.g));
      const calB = Math.min(255, Math.round(b * state.fixMixWbGain.b));

      state.fixMixCurrentHex = window.ColorEngine.rgbToHex(calR, calG, calB);
      recomputeCorrection();
    });

    $('#fixMixManualPicker')?.addEventListener('input', (e) => {
      state.fixMixCurrentHex = e.target.value.toUpperCase();
      recomputeCorrection();
    });

    $('#fixMixBatchInput')?.addEventListener('input', recomputeCorrection);
    recomputeCorrection();
  }

  /* =========================================================
     MAPPA ZONE, INDEXEDDB HD IMAGES, CHECKLIST 4 STEP & D&D
     ========================================================= */
  function normalizePinSteps(pin) {
    if (pin.steps && typeof pin.steps === 'object') {
      return {
        primer: Boolean(pin.steps.primer),
        base: Boolean(pin.steps.base),
        shade: Boolean(pin.steps.shade),
        highlight: Boolean(pin.steps.highlight)
      };
    }
    const legacy = pin.stepStatus || 'todo';
    if (legacy === 'done') return { primer: true, base: true, shade: true, highlight: true };
    if (legacy === 'base') return { primer: true, base: true, shade: false, highlight: false };
    return { primer: false, base: false, shade: false, highlight: false };
  }

  function getPinCompletedStepsCount(pin) {
    const s = normalizePinSteps(pin);
    return Number(s.primer) + Number(s.base) + Number(s.shade) + Number(s.highlight);
  }

  function refreshProjectMapSelector() {
    const sel = $('#activeProjectMapSelect');
    if (!sel) return;
    const projects = window.PaintLabStorage.getProjects();
    sel.innerHTML =
      `<option value="">Sessione libera (non salvata)</option>` +
      projects
        .map(
          (p) =>
            `<option value="${p.id}" ${p.id === state.activeProjectId ? 'selected' : ''}>Progetto: ${p.name}</option>`
        )
        .join('');
  }

  function syncPinsWithProject() {
    if (!state.activeProjectId) return;
    const projects = window.PaintLabStorage.getProjects();
    const updated = projects.map((p) => {
      if (p.id !== state.activeProjectId) return p;
      return { ...p, zonePins: state.pins };
    });
    window.PaintLabStorage.saveProjects(updated);
    updateStorageBadge();
  }

  async function loadProjectMap(projectId) {
    state.activeProjectId = projectId;
    if (!projectId) {
      state.pins = [];
      state.activePinId = null;
      renderPins();
      return;
    }
    const proj = window.PaintLabStorage.getProjects().find((p) => p.id === projectId);
    state.pins = Array.isArray(proj?.zonePins)
      ? proj.zonePins.map((p) => ({ ...p, steps: normalizePinSteps(p) }))
      : [];
    state.activePinId = state.pins[0]?.id || null;

    const hdImage = await window.PaintLabStorage.getProjectImage(projectId);
    if (hdImage) {
      loadImageOntoCanvas(hdImage, false);
    }

    renderPins();
    showToast(`Mappa zone caricata per "${proj?.name}"`, 'info');
  }

  function fitImageToViewport() {
  const viewport = $('#canvasViewport');
  const canvas = $('#samplerCanvas');
  const layer = $('#canvasTransformLayer');
  if (!viewport || !canvas || !layer || !canvas.width || !canvas.height) return;

  const vw = viewport.clientWidth || 640;
  const vh = viewport.clientHeight || 540;

  const fitScale = Math.min(vw / canvas.width, vh / canvas.height, 1);
  const displayW = Math.max(120, Math.round(canvas.width * fitScale));
  const displayH = Math.max(120, Math.round(canvas.height * fitScale));

  layer.style.width = `${displayW}px`;
  layer.style.height = `${displayH}px`;
  layer.style.margin = 'auto';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  applyCanvasTransform();
}

  function loadImageOntoCanvas(src, saveToProject = false, allowCorsRetry = true) {
    const canvas = $('#samplerCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = new Image();

    if (allowCorsRetry && /^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = async () => {
      const maxDim = 2200;
      const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      $('#canvasEmptyHint').classList.add('hidden');

      fitImageToViewport();

      if (saveToProject && state.activeProjectId) {
        try {
          const hdDataUrl = canvas.toDataURL('image/jpeg', 0.92);
          await window.PaintLabStorage.saveProjectImage(state.activeProjectId, hdDataUrl);
          const projects = window.PaintLabStorage.getProjects().map((p) =>
            p.id === state.activeProjectId ? { ...p, hasHdImage: true } : p
          );
          window.PaintLabStorage.saveProjects(projects);
          await updateStorageBadge();
          const isCloud = Boolean(window.PaintLabStorage.getCurrentUser());
          showToast(isCloud ? 'Immagine HD salvata in IndexedDB + Cloud!' : 'Immagine HD salvata in IndexedDB!', 'success');
        } catch (err) {}
      }
    };

    img.onerror = () => {
      if (allowCorsRetry && /^https?:\/\//i.test(src)) {
        const cleanUrl = src.replace(/^https?:\/\//i, '');
        const proxied = `[https://images.weserv.nl/?url=$](https://images.weserv.nl/?url=$){encodeURIComponent(cleanUrl)}`;
        loadImageOntoCanvas(proxied, saveToProject, false);
      } else {
        showToast('Immagine web protetta: usa tasto destro "Copia immagine" e premi Ctrl+V qui!', 'warn');
      }
    };

    img.src = src;
  }

  function setupDragAndDropAndPaste() {
    const viewport = $('#canvasViewport');
    if (!viewport) return;

    ['dragenter', 'dragover'].forEach((evtName) => {
      viewport.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        viewport.classList.add('ring-2', 'ring-sky-400', 'bg-sky-500/10');
      });
    });

    ['dragleave', 'drop'].forEach((evtName) => {
      viewport.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        viewport.classList.remove('ring-2', 'ring-sky-400', 'bg-sky-500/10');
      });
    });

    viewport.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      if (!dt) return;

      if (dt.files && dt.files.length > 0) {
        const file = dt.files[0];
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            loadImageOntoCanvas(ev.target.result, true);
            showToast('Immagine caricata nel riquadro!', 'success');
          };
          reader.readAsDataURL(file);
          return;
        }
      }

      const htmlData = dt.getData('text/html');
      if (htmlData) {
        const match = htmlData.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match && match[1]) {
          loadImageOntoCanvas(match[1], true, true);
          showToast('Immagine importata dalla scheda!', 'success');
          return;
        }
      }

      const uriList = dt.getData('text/uri-list') || dt.getData('text/plain');
      if (uriList && (/^https?:\/\//i.test(uriList.trim()) || /^data:image\//i.test(uriList.trim()))) {
        loadImageOntoCanvas(uriList.trim(), true, true);
        showToast('Immagine importata!', 'success');
      }
    });

    window.addEventListener('paste', (e) => {
      if (!$('#modalBackdrop')?.classList.contains('hidden')) return;
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          const reader = new FileReader();
          reader.onload = (ev) => {
            loadImageOntoCanvas(ev.target.result, true);
            showToast('Immagine incollata nel campionatore!', 'success');
          };
          reader.readAsDataURL(blob);
          break;
        }
      }
    });

    window.addEventListener('resize', () => {
      const canvas = $('#samplerCanvas');
      if (canvas && canvas.width > 0) fitImageToViewport();
    });
  }

  function generateDemoImage() {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 900;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 1200, 900);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 900);

    ctx.fillStyle = '#253D7B';
    ctx.beginPath();
    ctx.roundRect(390, 345, 420, 360, 40);
    ctx.fill();

    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.roundRect(455, 420, 290, 180, 24);
    ctx.fill();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(600, 140);
    ctx.lineTo(470, 248);
    ctx.lineTo(730, 248);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(600, 285, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(532, 268, 136, 30);

    loadImageOntoCanvas(c.toDataURL(), true);
    showToast('Immagine demo HD adattata al riquadro', 'info');
  }

  function applyCanvasTransform() {
    const layer = $('#canvasTransformLayer');
    if (layer) {
      layer.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
    }
    const label = $('#zoomLevelLabel');
    if (label) label.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function sampleAtClientPos(clientX, clientY) {
    if (state.panMode) return;
    const canvas = $('#samplerCanvas');
    if (!canvas || !canvas.width || !canvas.height) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * canvas.height);

    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;

    try {
      const sampledHex = readSampledHexAt(canvas, x, y);
      state.targetHex = sampledHex;
      updateColorCalculation();

      const formulaText = $('#recipeFormulaBanner').textContent;
      const pin = {
        id: Date.now(),
        number: state.pins.length + 1,
        xPct: (x / canvas.width) * 100,
        yPct: (y / canvas.height) * 100,
        hex: sampledHex,
        label: $('#zoneLabelInput').value.trim() || `Zona ${state.pins.length + 1}`,
        formula: formulaText,
        steps: { primer: false, base: false, shade: false, highlight: false }
      };
      state.pins.push(pin);
      state.activePinId = pin.id;

      renderPins();
      syncPinsWithProject();
    } catch (err) {
      showToast('Immagine protetta dal sito web: usa tasto destro "Copia immagine" e premi Ctrl+V qui!', 'warn');
    }
  }

  function handleCanvasClick(e) {
    sampleAtClientPos(e.clientX, e.clientY);
  }

  function renderPins() {
    const overlay = $('#pinsOverlay');
    const strip = $('#savedPinsList');
    const summary = $('#pinsProgressSummary');
    if (!overlay || !strip) return;

    const totalSteps = state.pins.length * 4;
    const completedSteps = state.pins.reduce((sum, p) => sum + getPinCompletedStepsCount(p), 0);
    const doneZones = state.pins.filter((p) => getPinCompletedStepsCount(p) === 4).length;

    if (summary) {
      summary.textContent = state.pins.length
        ? `${doneZones}/${state.pins.length} zone complete (${completedSteps}/${totalSteps} step)`
        : '0 zone mappate';
    }

    overlay.innerHTML = state.pins
      .map((p) => {
        const doneCount = getPinCompletedStepsCount(p);
        const isComplete = doneCount === 4;
        const ringColor = isComplete ? '#34d399' : doneCount > 0 ? '#fbbf24' : '#ffffff';
        return `
          <button data-select-pin="${p.id}" style="left:${p.xPct}%; top:${p.yPct}%; background:${p.hex}; border-color:${ringColor}; pointer-events:auto;" class="sample-pin ${p.id === state.activePinId ? 'active' : ''}">
            ${isComplete ? '✓' : p.number}
          </button>
        `;
      })
      .join('');

    if (!state.pins.length) {
      strip.innerHTML = `<p class="col-span-full text-[11px] text-slate-500 italic">Trascina un'immagine qui sopra e tocca/clicca un punto (con lente 4x) per creare il piano di pittura a 4 step.</p>`;
      return;
    }

    const stepDefs = [
      { key: 'primer', label: 'Primer' },
      { key: 'base', label: 'Base' },
      { key: 'shade', label: 'Ombra' },
      { key: 'highlight', label: 'Luce' }
    ];

    strip.innerHTML = state.pins
      .map((p) => {
        const steps = normalizePinSteps(p);
        const doneCount = getPinCompletedStepsCount(p);
        return `
          <div data-select-pin="${p.id}" class="p-3 rounded-xl border cursor-pointer transition space-y-2.5 ${
            p.id === state.activePinId
              ? 'bg-sky-500/15 border-sky-400/60'
              : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
          }">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-6 h-6 rounded-lg border border-white/25 flex items-center justify-center text-[10px] font-extrabold text-white shrink-0" style="background:${p.hex}">
                  #${p.number}
                </span>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-white truncate">${p.label}</p>
                  <p class="text-[10px] font-mono text-amber-300/90 truncate">${p.formula || p.hex}</p>
                </div>
              </div>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-800 ${doneCount === 4 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">
                ${doneCount}/4
              </span>
            </div>

            <div class="grid grid-cols-4 gap-1">
              ${stepDefs
                .map((st) => {
                  const checked = steps[st.key];
                  return `
                    <button
                      type="button"
                      data-toggle-pin-step="${p.id}:${st.key}"
                      class="py-1 px-1 rounded-lg text-[10px] font-bold border transition text-center truncate ${
                        checked
                          ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50'
                          : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:border-slate-600'
                      }"
                    >
                      ${checked ? '✓ ' : ''}${st.label}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* =========================================================
     VISION AI & CONFRONTO MODELLO DAL VIVO
     ========================================================= */
  function getReferenceCanvasBase64() {
    const emptyHint = $('#canvasEmptyHint');
    if (emptyHint && !emptyHint.classList.contains('hidden')) return '';
    const canvas = $('#samplerCanvas');
    if (!canvas || !canvas.width || !canvas.height) return '';
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      return dataUrl.split(',')[1] || '';
    } catch (e) {
      return '';
    }
  }

  function openVisionCompareModal() {
    const refBase64 = getReferenceCanvasBase64();
    const refDataUrl = refBase64 ? `data:image/jpeg;base64,${refBase64}` : '';

    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
            Confronto Vision AI — Riferimento vs Modello Dal Vivo
          </h3>
          <p class="text-xs text-slate-400">Carica uno scatto del tuo modello dipinto per ottenere correzioni su luci, ombre e toni</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase text-sky-400">1. Immagine Riferimento</span>
            <span class="text-[10px] font-mono text-slate-400">${refDataUrl ? 'Pronta ✓' : 'Assente'}</span>
          </div>
          <div class="h-44 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center">
            ${
              refDataUrl
                ? `<img src="${refDataUrl}" class="w-full h-full object-contain" />`
                : `<p class="text-xs text-slate-500 text-center px-4">Carica prima una foto nel Campionatore principale</p>`
            }
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase text-emerald-400">2. Foto Modello Dal Vivo</span>
            <label class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer">
              + Scatta / Carica
              <input id="visionRealPhotoInput" type="file" accept="image/*" capture="environment" class="hidden" />
            </label>
          </div>
          <div id="visionRealPreviewBox" class="h-44 rounded-xl bg-slate-900 border border-dashed border-slate-700 overflow-hidden flex items-center justify-center">
            ${
              state.visionRealBase64
                ? `<img src="data:image/jpeg;base64,${state.visionRealBase64}" class="w-full h-full object-contain" />`
                : `<p class="text-xs text-slate-400 text-center px-4">Carica la foto del modello dipinto (o premi Ctrl+V)</p>`
            }
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[11px] text-slate-400 mb-1">Modello Vision Ollama (localhost:11434)</label>
          <select id="visionModelSelect" class="w-full rounded-xl px-3 py-2 text-xs font-mono">
            <option value="qwen2.5vl:7b">qwen2.5vl:7b</option>
            <option value="llava">llava (Vision)</option>
          </select>
        </div>
        <div>
          <label class="block text-[11px] text-slate-400 mb-1">Focus Analisi Critica</label>
          <select id="visionFocusSelect" class="w-full rounded-xl px-3 py-2 text-xs">
            <option value="Completo (Tonalità, Contrasto Luci/Ombre e Correzioni)">Completo (Tonalità, Contrasto e Correzioni)</option>
            <option value="Solo Fedeltà Cromatica e Bilanciamento Colore">Solo Fedeltà Cromatica e Bilanciamento</option>
            <option value="Profondità Ombre e Lumeggiature (Highlights)">Profondità Ombre e Lumeggiature</option>
          </select>
        </div>
      </div>

      <div class="flex items-center justify-between">
        <span id="visionOllamaStatus" class="text-xs font-mono text-slate-400">Controllo modelli Vision...</span>
        <button id="runVisionCompareBtn" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/20">
          Avvia Confronto Vision AI
        </button>
      </div>

      <div id="visionCompareOutput" class="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
        Carica la foto del modello reale e premi "Avvia Confronto Vision AI".
      </div>
    `);

    function setRealPhotoFromDataUrl(dataUrl) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const maxDim = 900;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const compressed = c.toDataURL('image/jpeg', 0.8);
        state.visionRealBase64 = compressed.split(',')[1] || '';
        $('#visionRealPreviewBox').innerHTML = `<img src="${compressed}" class="w-full h-full object-contain" />`;
      };
      img.src = dataUrl;
    }

    $('#visionRealPhotoInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => setRealPhotoFromDataUrl(ev.target.result);
      reader.readAsDataURL(file);
    });

    const handleModalPaste = (e) => {
      if ($('#modalBackdrop')?.classList.contains('hidden')) {
        window.removeEventListener('paste', handleModalPaste);
        return;
      }
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          const reader = new FileReader();
          reader.onload = (ev) => {
            setRealPhotoFromDataUrl(ev.target.result);
            showToast('Foto modello incollata!', 'success');
          };
          reader.readAsDataURL(blob);
          break;
        }
      }
    };
    window.addEventListener('paste', handleModalPaste);

    fetch('http://localhost:11434/api/tags')
      .then((r) => r.json())
      .then((data) => {
        const models = data.models || [];
        const visionModels = models.filter((m) => /llava|vision|vl|minicpm|bakllava|moondream/i.test(m.name));
        const sel = $('#visionModelSelect');
        if (visionModels.length) {
          sel.innerHTML = visionModels.map((m) => `<option value="${m.name}">${m.name}</option>`).join('');
          $('#visionOllamaStatus').innerHTML = `<span class="text-emerald-400">● ${visionModels.length} modelli Vision pronti</span>`;
        } else if (models.length) {
          sel.innerHTML = models.map((m) => `<option value="${m.name}">${m.name} (solo testo)</option>`).join('');
          $('#visionOllamaStatus').innerHTML = `<span class="text-amber-400">● Nessun modello Vision (installa: ollama pull llava)</span>`;
        }
      })
      .catch(() => {
        $('#visionOllamaStatus').innerHTML = `<span class="text-rose-400">● Ollama non attivo su localhost:11434</span>`;
      });

    $('#runVisionCompareBtn')?.addEventListener('click', async () => {
      if (!state.visionRealBase64) {
        showToast('Carica prima la foto del modello dipinto dal vivo!', 'warn');
        return;
      }

      const out = $('#visionCompareOutput');
      out.textContent = 'Analisi visiva in corso con Ollama (10-20 secondi su GPU)...';

      const availPaints = window.PaintLabStorage
        .getPaints()
        .filter((p) => p.status !== 'wishlist')
        .map((p) => `${p.name} (${p.brand})`)
        .join(', ');

      const imagesPayload = refBase64 ? [refBase64, state.visionRealBase64] : [state.visionRealBase64];
      const prompt = refBase64
        ? `Sei un maestro pittore di miniature e statue anime. Ti mostro 2 immagini: la PRIMA è l'immagine di riferimento originale, la SECONDA è il modello dipinto dal vivo dall'utente. Focus richiesto: ${$('#visionFocusSelect').value}. Confronta tonalità, saturazione, profondità delle ombre e punti luce tra il riferimento e il lavoro reale. Indica 3 correzioni pratiche usando esclusivamente questi colori in inventario: ${availPaints}. Rispondi in italiano in modo chiaro e diretto.`
        : `Sei un maestro pittore di miniature e statue anime. Analizza questa foto del modello dipinto dal vivo (${$('#visionFocusSelect').value}) e suggerisci 3 miglioramenti su contrasto, ombre e lumeggiature usando questi colori in inventario: ${availPaints}. Rispondi in italiano.`;

      try {
        const res = await fetch('http://localhost:11434/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: $('#visionModelSelect').value,
            prompt,
            images: imagesPayload,
            stream: false
          })
        });
        const data = await res.json();
        out.textContent = data.error ? `Errore Ollama: ${data.error}` : data.response || 'Nessuna analisi generata.';
      } catch (err) {
        out.textContent = 'Impossibile contattare Ollama su http://localhost:11434. Assicurati che Ollama sia avviato.';
      }
    });
  }

  /* =========================================================
     PROGETTI, PREVENTIVI COMMISSIONI & ESPORTAZIONE PDF
     ========================================================= */
  function calculateProjectEconomics(proj) {
    const filamentCost = ((Number(proj.filamentGrams) || 0) / 1000) * (Number(proj.filamentPricePerKg) || 18);
    const powerCost = (Number(proj.printHours) || 0) * 0.12 * 0.21;
    const consumablesCost = Number(proj.consumablesCost) || 2.5;
    const rawMaterialCost = filamentCost + powerCost + consumablesCost;

    const laborHours = Number(proj.paintHours) || 0;
    const hourlyRate = Number(proj.hourlyRate) || 12;
    const laborCost = laborHours * hourlyRate;

    const baseCost = rawMaterialCost + laborCost;
    const marginPct = Number(proj.marginPct) || 25;
    const feePct = Number(proj.platformFeePct) || 0;

    const priceBeforeFees = baseCost * (1 + marginPct / 100);
    const recommendedPrice = feePct < 95 ? priceBeforeFees / (1 - feePct / 100) : priceBeforeFees;
    const netProfit = recommendedPrice * (1 - feePct / 100) - rawMaterialCost;

    return {
      filamentCost,
      powerCost,
      rawMaterialCost,
      laborCost,
      recommendedPrice,
      netProfit
    };
  }

  function ensurePdfPrintContainer() {
    let container = $('#pdfPrintArea');
    if (!container) {
      container = document.createElement('div');
      container.id = 'pdfPrintArea';
      document.body.appendChild(container);
    }
    return container;
  }

  async function openProjectPdfPreviewModal(projectId) {
    const proj = window.PaintLabStorage.getProjects().find((p) => p.id === projectId);
    if (!proj) return;

    const eco = calculateProjectEconomics(proj);
    const hdImage = await window.PaintLabStorage.getProjectImage(proj.id);
    const todayStr = new Date().toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    const quoteCode = `PRV-${String(proj.id).slice(-5).toUpperCase()}`;
    const pins = Array.isArray(proj.zonePins) ? proj.zonePins : [];

    const printableHtml = `
      <div class="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl space-y-6 border border-slate-200 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="inline-block w-3 h-3 rounded-sm bg-sky-600"></span>
              <h2 class="text-xl font-black tracking-tight text-slate-900 uppercase">LayerByLayer 3D Studio</h2>
            </div>
            <p class="text-xs text-slate-600 mt-0.5">Stampa 3D FDM Alta Definizione · Assemblaggio · Pittura Artigianale</p>
            <p class="text-[11px] font-mono text-slate-500 mt-1">Instagram: @layerbylayer_3dstudio · PaintLab Studio</p>
          </div>
          <div class="text-right">
            <span class="inline-block px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-mono font-bold">
              PREVENTIVO ${quoteCode}
            </span>
            <p class="text-xs text-slate-600 mt-1.5">Data: <strong>${todayStr}</strong></p>
            <p class="text-[11px] text-slate-500">Validità offerta: 15 giorni</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Committente / Cliente</p>
            <p class="text-sm font-bold text-slate-900 mt-0.5">${proj.clientName || 'Cliente Privato / Commissione Custom'}</p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Modello / Opera Commissionata</p>
            <p class="text-sm font-bold text-slate-900 mt-0.5">${proj.name}</p>
            <p class="text-[11px] text-slate-500">Stato attuale: ${proj.status || 'In lavorazione'}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 ${hdImage ? 'sm:grid-cols-12' : ''} gap-5 items-start">
          ${
            hdImage
              ? `
            <div class="sm:col-span-5 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 p-2">
              <img src="${hdImage}" alt="${proj.name}" class="w-full max-h-52 object-contain mx-auto rounded-lg" />
              <p class="text-[10px] text-center text-slate-500 mt-1.5 font-mono">Riferimento cromatico approvato</p>
            </div>
          `
              : ''
          }
          <div class="${hdImage ? 'sm:col-span-7' : ''} space-y-3">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              Specifiche Tecniche & Lavorazioni Incluse
            </h3>
            <ul class="text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <li>• <strong>Stampa 3D FDM di precisione:</strong> ${proj.filamentGrams || 0}g filamento PLA+ ad alta resistenza (${proj.printHours || 0} ore macchina).</li>
              <li>• <strong>Post-produzione & Preparazione:</strong> Rimozione supporti, carteggiatura superfici e stesura primer aggrappante.</li>
              <li>• <strong>Pittura & Finitura Protettiva:</strong> Decorazione manuale stratificata (${proj.paintHours || 0} ore lavorazione) con colori acrilici modellistici e trasparente protettivo.</li>
              ${proj.notes ? `<li>• <strong>Note tecniche:</strong> ${proj.notes}</li>` : ''}
            </ul>
          </div>
        </div>

        ${
          pins.length
            ? `
          <div class="space-y-2">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              Schema Cromatico & Zone Mappate (${pins.length})
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${pins
                .map(
                  (pin) => `
                <div class="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 bg-slate-50/70 text-xs">
                  <span class="w-5 h-5 rounded border border-slate-400 shrink-0" style="background:${pin.hex}"></span>
                  <div class="min-w-0">
                    <p class="font-bold text-slate-900 truncate">#${pin.number} ${pin.label}</p>
                    <p class="text-[10px] font-mono text-slate-600 truncate">${pin.formula || pin.hex}</p>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="overflow-hidden rounded-xl border border-slate-300">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-900 text-white uppercase text-[10px]">
              <tr>
                <th class="py-2.5 px-3.5">Voce di Lavorazione</th>
                <th class="py-2.5 px-3.5">Dettaglio</th>
                <th class="py-2.5 px-3.5 text-right">Importo</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr>
                <td class="py-2.5 px-3.5 font-semibold text-slate-800">Stampa 3D, Materiali & Primer</td>
                <td class="py-2.5 px-3.5 text-slate-600">${proj.filamentGrams || 0}g PLA+ · ${proj.printHours || 0}h stampa · Primer e pigmenti</td>
                <td class="py-2.5 px-3.5 text-right font-mono text-slate-800">€ ${eco.rawMaterialCost.toFixed(2)}</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3.5 font-semibold text-slate-800">Pittura Artigianale & Finitura</td>
                <td class="py-2.5 px-3.5 text-slate-600">${proj.paintHours || 0}h lavorazione manuale + margine studio</td>
                <td class="py-2.5 px-3.5 text-right font-mono text-slate-800">€ ${(eco.recommendedPrice - eco.rawMaterialCost).toFixed(2)}</td>
              </tr>
              <tr class="bg-slate-100 font-extrabold text-slate-950">
                <td colspan="2" class="py-3 px-3.5 text-sm uppercase">Totale Preventivo Commissionato</td>
                <td class="py-3 px-3.5 text-right font-mono text-base text-sky-700">€ ${eco.recommendedPrice.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="text-[10px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
          <span>Trattandosi di realizzazione artigianale su misura, piccole variazioni cromatiche sono segno di unicità.</span>
          <span class="font-mono font-semibold text-slate-700">Generato con PaintLab Studio</span>
        </div>
      </div>
    `;

    openModal(`
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white">Anteprima Preventivo PDF</h3>
          <p class="text-xs text-slate-400">Nella finestra di stampa scegli <strong>"Salva come PDF"</strong> per esportare il file</p>
        </div>
        <div class="flex items-center gap-2">
          <button id="triggerPrintPdfBtn" class="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 flex items-center gap-1.5">
            📄 Salva PDF / Stampa
          </button>
          <button id="closeModalBtn" class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
        </div>
      </div>

      <div class="max-h-[70vh] overflow-y-auto rounded-2xl">
        ${printableHtml}
      </div>
    `);

    $('#triggerPrintPdfBtn')?.addEventListener('click', () => {
      const printArea = ensurePdfPrintContainer();
      printArea.innerHTML = printableHtml;
      const oldTitle = document.title;
      document.title = `Preventivo_${proj.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_${quoteCode}`;
      window.print();
      setTimeout(() => {
        document.title = oldTitle;
      }, 500);
    });
  }

  function renderProjects() {
    const grid = $('#projectsGrid');
    if (!grid) return;
    const projects = window.PaintLabStorage.getProjects();

    if (!projects.length) {
      grid.innerHTML = `<div class="col-span-full lab-panel rounded-2xl p-8 text-center text-xs text-slate-400">Nessun progetto creato. Premi "+ Nuovo Progetto / Preventivo" per iniziare.</div>`;
      return;
    }

    grid.innerHTML = projects
      .map((proj) => {
        const eco = calculateProjectEconomics(proj);
        const pinCount = Array.isArray(proj.zonePins) ? proj.zonePins.length : 0;
        const hdBadge = proj.hasHdImage
          ? `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" title="Immagine HD salvata">HD</span>`
          : '';
        return `
          <div class="lab-panel rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    ${proj.status || 'In corso'}
                  </span>
                  ${hdBadge}
                </div>
                <div class="flex items-center gap-1">
                  <button data-pdf-project="${proj.id}" title="Esporta Preventivo PDF" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40">
                    📄 PDF
                  </button>
                  <button data-open-project-map="${proj.id}" title="Apri Mappa Zone" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-500/40">
                    Mappa (${pinCount})
                  </button>
                  <button data-edit-project="${proj.id}" title="Modifica Progetto" class="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px]">
                    ✎
                  </button>
                  <button data-delete-project="${proj.id}" title="Elimina Progetto" class="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-[10px]">
                    ✕
                  </button>
                </div>
              </div>

              <div>
                <h3 class="text-base font-extrabold text-white">${proj.name}</h3>
                ${proj.clientName ? `<p class="text-[11px] font-semibold text-sky-300 mt-0.5">Cliente: ${proj.clientName}</p>` : ''}
                <p class="text-xs text-slate-400 mt-0.5">${proj.notes || 'Nessuna nota'}</p>
              </div>

              <div class="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-950/75 border border-slate-800/90 text-[11px] font-mono">
                <div>
                  <span class="text-slate-500 block text-[10px]">Costo Vivo (3D+Mat)</span>
                  <span class="text-slate-200 font-bold">€ ${eco.rawMaterialCost.toFixed(2)}</span>
                </div>
                <div>
                  <span class="text-slate-500 block text-[10px]">Manodopera (${proj.paintHours || 0}h)</span>
                  <span class="text-slate-200 font-bold">€ ${eco.laborCost.toFixed(2)}</span>
                </div>
                <div>
                  <span class="text-slate-500 block text-[10px]">Prezzo Vendita</span>
                  <span class="text-amber-300 font-extrabold text-sm">€ ${eco.recommendedPrice.toFixed(2)}</span>
                </div>
                <div>
                  <span class="text-slate-500 block text-[10px]">Guadagno Netto</span>
                  <span class="text-emerald-400 font-extrabold text-sm">+€ ${eco.netProfit.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
              <span>${proj.filamentGrams || 0}g PLA+ · ${proj.printHours || 0}h stampa</span>
              <span>Margine ${proj.marginPct || 25}%</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openProjectFormModal(existingProj = null) {
    const isEdit = Boolean(existingProj);
    const p = existingProj || {
      name: '',
      clientName: '',
      status: 'In stampa 3D',
      filamentGrams: 220,
      filamentPricePerKg: 18,
      printHours: 14,
      paintHours: 5,
      hourlyRate: 12,
      consumablesCost: 3.5,
      marginPct: 25,
      platformFeePct: 5,
      notes: ''
    };

    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white">${isEdit ? 'Modifica Progetto & Preventivo' : 'Nuovo Progetto & Preventivo'}</h3>
          <p class="text-xs text-slate-400">Calcola costi reali (energia €0,21/kWh) e prezzo consigliato al cliente</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>

      <form id="projectForm" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs text-slate-300 mb-1">Nome Modello / Statua *</label>
            <input id="projNameInput" type="text" required value="${p.name}" placeholder="es. Gogeta SSJ4 1/6" class="w-full rounded-xl px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs text-slate-300 mb-1">Nome Cliente (per PDF)</label>
            <input id="projClientInput" type="text" value="${p.clientName || ''}" placeholder="es. Marco Rossi" class="w-full rounded-xl px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs text-slate-300 mb-1">Stato Avanzamento</label>
            <select id="projStatusInput" class="w-full rounded-xl px-3 py-2 text-xs">
              <option value="Preventivo" ${p.status === 'Preventivo' ? 'selected' : ''}>Preventivo</option>
              <option value="In stampa 3D" ${p.status === 'In stampa 3D' ? 'selected' : ''}>In stampa 3D</option>
              <option value="Carteggiatura & Primer" ${p.status === 'Carteggiatura & Primer' ? 'selected' : ''}>Carteggiatura & Primer</option>
              <option value="In pittura" ${p.status === 'In pittura' ? 'selected' : ''}>In pittura</option>
              <option value="Completato" ${p.status === 'Completato' ? 'selected' : ''}>Completato</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Filamento (g)</label>
            <input id="projGramsInput" type="number" value="${p.filamentGrams}" min="0" step="1" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Costo Bobina (€/kg)</label>
            <input id="projKgPriceInput" type="number" value="${p.filamentPricePerKg}" min="1" step="0.5" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Ore Stampa</label>
            <input id="projPrintHoursInput" type="number" value="${p.printHours}" min="0" step="0.5" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Ore Pittura/Post</label>
            <input id="projPaintHoursInput" type="number" value="${p.paintHours}" min="0" step="0.5" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Tariffa (€/ora)</label>
            <input id="projHourlyRateInput" type="number" value="${p.hourlyRate}" min="0" step="1" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Primer/Colori (€)</label>
            <input id="projConsumablesInput" type="number" value="${p.consumablesCost}" min="0" step="0.5" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Margine Extra (%)</label>
            <input id="projMarginInput" type="number" value="${p.marginPct}" min="0" max="300" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Commissioni Piattaforma (%)</label>
            <input id="projFeeInput" type="number" value="${p.platformFeePct}" min="0" max="50" class="w-full rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
        </div>

        <div id="liveQuotePreview" class="p-3.5 rounded-2xl bg-slate-950/85 border border-sky-500/30 flex items-center justify-between"></div>

        <div>
          <label class="block text-xs text-slate-300 mb-1">Note tecniche (incluse nel preventivo PDF)</label>
          <input id="projNotesInput" type="text" value="${p.notes || ''}" placeholder="Layer 0.08mm, primer Vallejo nero, trasparente opaco..." class="w-full rounded-xl px-3 py-2 text-xs" />
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="cancelModalBtn" class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200">Annulla</button>
          <button type="submit" class="px-5 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950">
            ${isEdit ? 'Aggiorna Progetto' : 'Salva Progetto'}
          </button>
        </div>
      </form>
    `);

    function updateQuotePreview() {
      const eco = calculateProjectEconomics({
        filamentGrams: $('#projGramsInput').value,
        filamentPricePerKg: $('#projKgPriceInput').value,
        printHours: $('#projPrintHoursInput').value,
        paintHours: $('#projPaintHoursInput').value,
        hourlyRate: $('#projHourlyRateInput').value,
        consumablesCost: $('#projConsumablesInput').value,
        marginPct: $('#projMarginInput').value,
        platformFeePct: $('#projFeeInput').value
      });

      $('#liveQuotePreview').innerHTML = `
        <div>
          <p class="text-[10px] uppercase text-slate-400">Costo Vivo Totale</p>
          <p class="text-sm font-mono font-bold text-slate-200">€ ${eco.rawMaterialCost.toFixed(2)}</p>
        </div>
        <div class="text-center">
          <p class="text-[10px] uppercase text-slate-400">Guadagno Netto</p>
          <p class="text-sm font-mono font-bold text-emerald-400">+€ ${eco.netProfit.toFixed(2)}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] uppercase text-amber-300">Prezzo Consigliato</p>
          <p class="text-lg font-mono font-extrabold text-amber-300">€ ${eco.recommendedPrice.toFixed(2)}</p>
        </div>
      `;
    }

    ['#projGramsInput', '#projKgPriceInput', '#projPrintHoursInput', '#projPaintHoursInput', '#projHourlyRateInput', '#projConsumablesInput', '#projMarginInput', '#projFeeInput'].forEach((id) => {
      $(id)?.addEventListener('input', updateQuotePreview);
    });
    updateQuotePreview();

    $('#projectForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const formValues = {
        name: $('#projNameInput').value.trim(),
        clientName: $('#projClientInput').value.trim(),
        status: $('#projStatusInput').value,
        filamentGrams: Number($('#projGramsInput').value),
        filamentPricePerKg: Number($('#projKgPriceInput').value),
        printHours: Number($('#projPrintHoursInput').value),
        paintHours: Number($('#projPaintHoursInput').value),
        hourlyRate: Number($('#projHourlyRateInput').value),
        consumablesCost: Number($('#projConsumablesInput').value),
        marginPct: Number($('#projMarginInput').value),
        platformFeePct: Number($('#projFeeInput').value),
        notes: $('#projNotesInput').value.trim()
      };

      const projects = window.PaintLabStorage.getProjects();
      if (isEdit) {
        const updated = projects.map((item) =>
          item.id === existingProj.id ? { ...item, ...formValues } : item
        );
        window.PaintLabStorage.saveProjects(updated);
        showToast(`Progetto "${formValues.name}" aggiornato!`, 'success');
      } else {
        const newProj = {
          id: 'proj_' + Date.now(),
          ...formValues,
          zonePins: []
        };
        projects.unshift(newProj);
        window.PaintLabStorage.saveProjects(projects);
        showToast(`Progetto "${newProj.name}" creato!`, 'success');
      }

      closeModal();
      renderProjects();
      refreshProjectMapSelector();
      updateStorageBadge();
    });
  }

  /* =========================================================
     RICETTARIO
     ========================================================= */
  function renderRecipes() {
    const grid = $('#recipesGrid');
    if (!grid) return;
    const recipes = window.PaintLabStorage.getRecipes();
    const q = ($('#recipeSearchInput')?.value || '').trim().toLowerCase();
    const filtered = recipes.filter((r) => !q || `${r.name} ${r.zone} ${r.formula}`.toLowerCase().includes(q));

    if (!filtered.length) {
      grid.innerHTML = `<div class="col-span-full lab-panel rounded-2xl p-8 text-center text-xs text-slate-400">Nessuna ricetta salvata.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (r) => `
        <div class="lab-panel rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl border border-white/20 shrink-0" style="background:${r.targetHex}"></span>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-white truncate">${r.name || r.zone}</h3>
                <p class="text-[11px] font-mono text-sky-400">${r.targetHex} · ΔE00 ${Number(r.deltaE || 0).toFixed(2)}</p>
              </div>
            </div>
            <button data-delete-recipe="${r.id}" class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs">✕</button>
          </div>
          <p class="text-xs font-mono text-amber-200 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">${r.formula}</p>
        </div>
      `
      )
      .join('');
  }

  /* =========================================================
     INVENTARIO BOCCETTE & CATALOGO MULTI-MARCA
     ========================================================= */
  function renderInventory() {
    const grid = $('#inventoryGrid');
    if (!grid) return;

    const paints = window.PaintLabStorage.getPaints();
    const q = ($('#inventorySearchInput')?.value || '').trim().toLowerCase();
    const brandFilter = $('#inventoryBrandFilter')?.value || 'ALL';
    const statusFilter = $('#inventoryStatusFilter')?.value || 'ALL';

    const filtered = paints.filter((p) => {
      if (brandFilter !== 'ALL' && p.brand !== brandFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (q && !`${p.name} ${p.code} ${p.brand}`.toLowerCase().includes(q)) return false;
      return true;
    });

    $('#inventoryStatsSummary').textContent = `${filtered.length} di ${paints.length} boccette`;

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="col-span-full lab-panel rounded-2xl p-8 text-center space-y-2">
          <p class="text-sm font-bold text-slate-200">Nessuna boccetta trovata</p>
          <p class="text-xs text-slate-400">Modifica i filtri o aggiungi un nuovo colore dal pulsante "+ Aggiungi Boccetta".</p>
        </div>
      `;
      return;
    }

    const statusBadges = {
      available: '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Disponibile</span>',
      low: '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">In esaurimento</span>',
      wishlist: '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-violet-500/15 text-violet-300 border border-violet-500/30">Wishlist</span>'
    };

    grid.innerHTML = filtered
      .map(
        (p) => `
        <div class="paint-card rounded-2xl p-4 flex items-center gap-3.5 relative group">
          ${renderPaintBottleSVG(p)}
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[10px] font-mono text-slate-400 truncate">${p.brand}</span>
              ${statusBadges[p.status] || statusBadges.available}
            </div>
            <h3 class="text-sm font-bold text-white truncate" title="${p.name}">${p.name}</h3>
            <div class="flex items-center gap-2 text-[11px] font-mono">
              <span class="text-sky-400 font-semibold">${p.code || '—'}</span>
              <span class="text-slate-600">•</span>
              <span class="text-slate-300">${p.hex.toUpperCase()}</span>
              ${p.metallic ? '<span class="text-[9px] px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300">MET</span>' : ''}
            </div>
          </div>
          <div class="flex flex-col gap-1 opacity-80 group-hover:opacity-100">
            <button data-cycle-paint="${p.id}" title="Cambia stato disponibilità" class="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 text-[10px]">
              ↻
            </button>
            <button data-delete-paint="${p.id}" title="Elimina boccetta" class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-[10px]">
              ✕
            </button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function openCatalogBrowserModal() {
    const catalog = getFullCatalogList();
    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white">Catalogo Multi-Marca (${catalog.length} tinte)</h3>
          <p class="text-xs text-slate-400">Aggiungi con un clic le boccette al tuo scaffale</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>
      <input id="catalogBrowserSearch" type="search" placeholder="Filtra per nome, codice o marca (es. Citadel, 72.010)..." class="w-full rounded-xl px-3.5 py-2.5 text-xs" />
      <div id="catalogBrowserList" class="max-h-80 overflow-y-auto divide-y divide-slate-800/80 rounded-2xl bg-slate-950/70 border border-slate-800"></div>
    `);

    function renderCatalogItems(filterText = '') {
      const q = filterText.trim().toLowerCase();
      const items = catalog
        .filter((c) => !q || `${c.name} ${c.code} ${c.brand}`.toLowerCase().includes(q))
        .slice(0, 60);

      $('#catalogBrowserList').innerHTML = items
        .map(
          (item, i) => `
          <div class="p-3 flex items-center justify-between gap-3 hover:bg-slate-900/70">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-7 h-7 rounded-lg border border-white/20 shrink-0" style="background:${item.hex}"></span>
              <div class="min-w-0">
                <p class="text-xs font-bold text-white truncate">${item.name}</p>
                <p class="text-[10px] font-mono text-slate-400">${item.brand} · ${item.code || ''} · ${item.hex}</p>
              </div>
            </div>
            <button data-add-cat-idx="${i}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40 shrink-0">
              + Aggiungi
            </button>
          </div>
        `
        )
        .join('');

      $$('[data-add-cat-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = items[Number(btn.dataset.addCatIdx)];
          if (!item) return;
          const paints = window.PaintLabStorage.getPaints();
          paints.unshift({
            ...item,
            id: 'paint_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            metallic: Boolean(item.metallic ?? item.isMetallic),
            status: 'available'
          });
          window.PaintLabStorage.savePaints(paints);
          renderInventory();
          updateColorCalculation();
          updateStorageBadge();
          btn.textContent = 'Aggiunto ✓';
          btn.disabled = true;
          showToast(`"${item.name}" aggiunto all'inventario!`, 'success');
        });
      });
    }

    renderCatalogItems();
    $('#catalogBrowserSearch').addEventListener('input', (e) => renderCatalogItems(e.target.value));
  }

  function openAddPaintModal() {
    const catalog = getFullCatalogList();

    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-white">Aggiungi Colore all'Inventario</h3>
          <p class="text-xs text-slate-400">Scrivi codice o nome per calcolare automaticamente il colore HEX</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>

      <form id="addPaintForm" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-300 mb-1">Brand</label>
            <select id="paintBrandInput" class="w-full rounded-xl px-3 py-2.5 text-xs">
              <option value="Vallejo Game Color">Vallejo Game Color</option>
              <option value="Vallejo Model Color">Vallejo Model Color</option>
              <option value="Vallejo Game Wash">Vallejo Game Wash</option>
              <option value="Vallejo Xpress Color">Vallejo Xpress Color</option>
              <option value="Citadel Base">Citadel Base</option>
              <option value="Citadel Layer">Citadel Layer</option>
              <option value="Citadel Shade">Citadel Shade</option>
              <option value="Army Painter Fanatic">Army Painter Fanatic</option>
              <option value="AK 3rd Gen">AK 3rd Gen</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-slate-300 mb-1">Codice (es. 72.010)</label>
            <input id="paintCodeInput" type="text" placeholder="es. 72.010" class="w-full rounded-xl px-3 py-2.5 text-xs font-mono" />
          </div>
        </div>

        <div class="relative">
          <label class="block text-xs text-slate-300 mb-1">Nome Colore *</label>
          <input id="paintNameInput" type="text" required placeholder="es. Bloody Red, Mephiston Red..." autocomplete="off" class="w-full rounded-xl px-3 py-2.5 text-xs" />
          <div id="catalogMatchDropdown" class="hidden mt-1.5 max-h-40 overflow-y-auto rounded-xl bg-slate-950 border border-sky-500/40 divide-y divide-slate-800/90 shadow-2xl"></div>
        </div>

        <div class="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center gap-4">
          <div id="liveBottlePreview">
            ${renderPaintBottleSVG({ brand: 'Vallejo Game Color', hex: '#38BDF8', metallic: false, type: 'Base' })}
          </div>
          <div class="flex-1 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-slate-300">Colore HEX Calcolato</span>
              <button type="button" id="aiDetectHexBtn" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-violet-500/20 hover:bg-violet-500/35 text-violet-200 border border-violet-500/40 transition">
                ✨ Rileva HEX con AI
              </button>
            </div>
            <div class="flex items-center gap-2">
              <input id="paintHexPicker" type="color" value="#38BDF8" class="w-10 h-9 rounded-xl bg-transparent border border-slate-700 cursor-pointer" />
              <input id="paintHexInput" type="text" value="#38BDF8" maxlength="7" class="w-full rounded-xl px-3 py-2 text-xs font-mono uppercase" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-300 mb-1">Tipo</label>
            <select id="paintTypeInput" class="w-full rounded-xl px-3 py-2.5 text-xs">
              <option value="Base">Base</option>
              <option value="Layer">Layer</option>
              <option value="Wash">Wash / Shade</option>
              <option value="Contrast">Contrast / Xpress</option>
              <option value="Primer">Primer</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-slate-300 mb-1">Stato</label>
            <select id="paintStatusInput" class="w-full rounded-xl px-3 py-2.5 text-xs">
              <option value="available">Disponibile</option>
              <option value="low">In esaurimento</option>
              <option value="wishlist">Lista desideri</option>
            </select>
          </div>
        </div>

        <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input id="paintMetallicInput" type="checkbox" class="rounded accent-amber-400" />
          <span>Pigmento Metallico (escluso dai mix opachi quando attivo il filtro)</span>
        </label>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="cancelModalBtn" class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200">
            Annulla
          </button>
          <button type="submit" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/20">
            Salva Colore
          </button>
        </div>
      </form>
    `);

    const brandEl = $('#paintBrandInput');
    const codeEl = $('#paintCodeInput');
    const nameEl = $('#paintNameInput');
    const hexPicker = $('#paintHexPicker');
    const hexInput = $('#paintHexInput');
    const typeEl = $('#paintTypeInput');
    const metEl = $('#paintMetallicInput');
    const dropdown = $('#catalogMatchDropdown');

    function refreshLiveBottle() {
      $('#liveBottlePreview').innerHTML = renderPaintBottleSVG({
        brand: brandEl.value,
        hex: hexInput.value,
        metallic: metEl.checked,
        type: typeEl.value
      });
    }

    function applyCatalogItem(item) {
      brandEl.value = item.brand || brandEl.value;
      codeEl.value = item.code || '';
      nameEl.value = item.name || '';
      hexInput.value = (item.hex || '#38BDF8').toUpperCase();
      hexPicker.value = item.hex || '#38BDF8';
      if (item.type) typeEl.value = item.type;
      metEl.checked = Boolean(item.metallic ?? item.isMetallic);
      dropdown.classList.add('hidden');
      refreshLiveBottle();
      showToast(`Colore "${item.name}" compilato dal catalogo!`, 'success');
    }

    function searchCatalogMatches() {
      const codeQuery = codeEl.value.trim().toLowerCase();
      const nameQuery = nameEl.value.trim().toLowerCase();

      if (!codeQuery && nameQuery.length < 2) {
        dropdown.classList.add('hidden');
        return;
      }

      if (codeQuery.length >= 4) {
        const exact = catalog.find((item) => (item.code || '').toLowerCase() === codeQuery);
        if (exact) {
          applyCatalogItem(exact);
          return;
        }
      }

      const matches = catalog
        .filter((item) => {
          const matchCode = codeQuery && (item.code || '').toLowerCase().includes(codeQuery);
          const matchName = nameQuery && (item.name || '').toLowerCase().includes(nameQuery);
          return matchCode || matchName;
        })
        .slice(0, 6);

      if (!matches.length) {
        dropdown.classList.add('hidden');
        return;
      }

      dropdown.innerHTML = matches
        .map(
          (m, idx) => `
          <button type="button" data-match-idx="${idx}" class="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-900 transition">
            <div class="flex items-center gap-2.5">
              <span class="w-5 h-5 rounded-md border border-white/25" style="background:${m.hex}"></span>
              <div>
                <p class="text-xs font-bold text-white">${m.name}</p>
                <p class="text-[10px] font-mono text-slate-400">${m.brand} · ${m.code || ''}</p>
              </div>
            </div>
            <span class="text-[11px] font-mono text-sky-400">${m.hex}</span>
          </button>
        `
        )
        .join('');

      dropdown.classList.remove('hidden');
      dropdown.querySelectorAll('[data-match-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = matches[Number(btn.dataset.matchIdx)];
          if (item) applyCatalogItem(item);
        });
      });
    }

    codeEl.addEventListener('input', searchCatalogMatches);
    nameEl.addEventListener('input', searchCatalogMatches);
    brandEl.addEventListener('change', refreshLiveBottle);
    typeEl.addEventListener('change', refreshLiveBottle);
    metEl.addEventListener('change', refreshLiveBottle);

    hexPicker.addEventListener('input', () => {
      hexInput.value = hexPicker.value.toUpperCase();
      refreshLiveBottle();
    });

    hexInput.addEventListener('input', () => {
      if (/^#[0-9A-Fa-f]{6}$/.test(hexInput.value)) {
        hexPicker.value = hexInput.value;
        refreshLiveBottle();
      }
    });

    $('#aiDetectHexBtn').addEventListener('click', async () => {
      const name = nameEl.value.trim();
      const code = codeEl.value.trim();
      const brand = brandEl.value;
      if (!name && !code) {
        showToast('Inserisci almeno il nome o il codice del colore', 'warn');
        return;
      }

      const btn = $('#aiDetectHexBtn');
      btn.textContent = 'Calcolo AI...';
      btn.disabled = true;

      try {
        const prompt = `Sei un esperto di colori acrilici per modellismo (${brand}). Restituisci SOLO un oggetto JSON valido con le chiavi "hex" (es. "#9A1C20"), "metallic" (boolean) e "type" ("Base", "Layer" o "Wash") per la vernice: Brand="${brand}", Codice="${code}", Nome="${name}". Nessun altro testo.`;

        const res = await fetch('http://localhost:11434/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'qwen2.5-coder:7b',
            prompt,
            stream: false
          })
        });

        const data = await res.json();
        const jsonMatch = (data.response || '').match(/\{[\s\S]*?\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.hex && /^#[0-9A-Fa-f]{6}$/.test(parsed.hex)) {
            hexInput.value = parsed.hex.toUpperCase();
            hexPicker.value = parsed.hex;
          }
          if (typeof parsed.metallic === 'boolean') metEl.checked = parsed.metallic;
          if (parsed.type && ['Base', 'Layer', 'Wash'].includes(parsed.type)) typeEl.value = parsed.type;
          refreshLiveBottle();
          showToast(`HEX ${hexInput.value} stimato da Ollama!`, 'success');
        } else {
          showToast('Risposta AI non valida, inserisci HEX manuale', 'warn');
        }
      } catch (err) {
        showToast('Ollama non raggiungibile per la stima automatica', 'error');
      } finally {
        btn.textContent = '✨ Rileva HEX con AI';
        btn.disabled = false;
      }
    });

    $('#addPaintForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const newPaint = {
        id: 'paint_' + Date.now(),
        brand: brandEl.value,
        code: codeEl.value.trim(),
        name: nameEl.value.trim(),
        hex: hexInput.value.toUpperCase(),
        type: typeEl.value,
        status: $('#paintStatusInput').value,
        metallic: metEl.checked
      };
      const paints = window.PaintLabStorage.getPaints();
      paints.unshift(newPaint);
      window.PaintLabStorage.savePaints(paints);
      closeModal();
      renderInventory();
      updateColorCalculation();
      updateStorageBadge();
      showToast(`"${newPaint.name}" aggiunto allo scaffale!`, 'success');
    });
  }

  /* =========================================================
     MODALI, BACKUP COMPLETO (CON FOTO HD) & AI COACH
     ========================================================= */
  function openModal(html) {
    const backdrop = $('#modalBackdrop');
    const content = $('#modalContent');
    content.innerHTML = html;
    backdrop.classList.remove('hidden');
    $('#closeModalBtn')?.addEventListener('click', closeModal);
    $('#cancelModalBtn')?.addEventListener('click', closeModal);
  }

  function closeModal() {
    $('#modalBackdrop')?.classList.add('hidden');
  }

  function openAiCoachModal() {
    const zone = $('#zoneLabelInput')?.value || 'Armatura';
    const hex = state.targetHex;
    openModal(`
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-base font-extrabold text-white">AI Color Coach (Ollama Locale)</h3>
          <p class="text-xs text-slate-400">Strategie di pittura basate sulle tue boccette disponibili</p>
        </div>
        <button id="closeModalBtn" class="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300">✕</button>
      </div>
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Modello Locale</label>
            <select id="aiModelSelect" class="w-full rounded-xl px-3 py-2 text-xs font-mono">
              <option value="qwen2.5-coder:7b">qwen2.5-coder:7b</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Stile Pittura</label>
            <select id="aiStyleSelect" class="w-full rounded-xl px-3 py-2 text-xs">
              <option value="Layering & Velature">Layering & Velature</option>
              <option value="Zenithal & Contrast">Zenithal & Contrast</option>
              <option value="Drybrush & Grimdark">Drybrush & Grimdark</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[11px] text-slate-400 mb-1">Richiesta al Coach</label>
          <textarea id="aiPromptInput" rows="3" class="w-full rounded-xl p-3 text-xs">Suggerisci una sequenza completa (Primer, Base, Ombra, Luce 1 e Luce massima) per dipingere "${zone}" (${hex}) indicando diluizioni e passaggi usando solo i colori del mio inventario.</textarea>
        </div>
        <div class="flex items-center justify-between">
          <span id="ollamaStatusText" class="text-xs font-mono text-slate-400">Verifica Ollama...</span>
          <button id="runAiCoachBtn" class="px-4 py-2 rounded-xl text-xs font-bold bg-violet-500 hover:bg-violet-400 text-white shadow-lg shadow-violet-500/25">
            Genera Piano Pittura
          </button>
        </div>
        <div id="aiCoachOutput" class="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
          Premi "Genera Piano Pittura" per interrogare Ollama.
        </div>
      </div>
    `);

    fetch('http://localhost:11434/api/tags')
      .then((r) => r.json())
      .then((data) => {
        const models = data.models || [];
        $('#ollamaStatusText').innerHTML = `<span class="text-emerald-400">● Ollama online</span> · ${models.length} modelli`;
        const sel = $('#aiModelSelect');
        if (models.length) {
          sel.innerHTML = models
            .map((m) => `<option value="${m.name}" ${m.name.includes('coder') ? 'selected' : ''}>${m.name}</option>`)
            .join('');
        }
      })
      .catch(() => {
        $('#ollamaStatusText').innerHTML = `<span class="text-rose-400">● Ollama offline</span>`;
      });

    $('#runAiCoachBtn').addEventListener('click', async () => {
      const avail = window.PaintLabStorage
        .getPaints()
        .filter((p) => p.status !== 'wishlist')
        .map((p) => `${p.name} (${p.brand}, ${p.hex})`)
        .join(', ');

      const prompt = `${$('#aiPromptInput').value}\nStile: ${$('#aiStyleSelect').value}.\nColori disponibili nell'inventario: ${avail}. Rispondi in italiano in modo pratico e sintetico.`;
      const out = $('#aiCoachOutput');
      out.textContent = 'Elaborazione con Ollama in corso...';

      try {
        const res = await fetch('http://localhost:11434/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: $('#aiModelSelect').value,
            prompt,
            stream: false
          })
        });
        const data = await res.json();
        out.textContent = data.response || 'Nessuna risposta ricevuta.';
      } catch (e) {
        out.textContent = 'Errore di connessione con Ollama su localhost:11434.';
      }
    });
  }

  async function updateStorageBadge() {
    const usageText = window.PaintLabStorage.getStorageUsageText
      ? await window.PaintLabStorage.getStorageUsageText()
      : '0 KB';
    const badge = $('#storageSizeBadge');
    const mobileBadge = $('#mobileStorageSizeBadge');
    if (badge) badge.textContent = usageText;
    if (mobileBadge) mobileBadge.textContent = usageText;
  }

  async function exportBackupJson() {
    const data = await window.PaintLabStorage.buildFullBackupObject();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `paintlab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Backup completo (incluso foto HD) esportato!', 'success');
  }

  function importBackupFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        await window.PaintLabStorage.restoreFullBackupObject(parsed);
        renderInventory();
        renderProjects();
        renderRecipes();
        refreshProjectMapSelector();
        updateColorCalculation();
        await updateStorageBadge();
        showToast('Backup importato con successo!', 'success');
      } catch (err) {
        showToast('File JSON non valido', 'error');
      }
    };
    reader.readAsText(file);
  }

  /* =========================================================
     INIZIALIZZAZIONE EVENTI
     ========================================================= */
  async function init() {
    if (window.PaintLabStorage && window.PaintLabStorage.initStorage) {
      await window.PaintLabStorage.initStorage();
    } else if (window.PaintLabStorage && window.PaintLabStorage.ensureDefaults) {
      window.PaintLabStorage.ensureDefaults();
    }

    updateCloudAuthUI();
    $('#cloudAuthBtn')?.addEventListener('click', openCloudAuthModal);

    ensurePdfPrintContainer();

    $$('[data-tab-btn]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tabBtn));
    });

    setupDragAndDropAndPaste();

    refreshProjectMapSelector();
    $('#activeProjectMapSelect')?.addEventListener('change', (e) => loadProjectMap(e.target.value));

    $('#loadDemoImageBtn')?.addEventListener('click', generateDemoImage);

    $('#referenceImageInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => loadImageOntoCanvas(ev.target.result, true);
      reader.readAsDataURL(file);
    });

    // Campionamento & Loupe 4x Desktop (Mouse)
    const samplerCanvas = $('#samplerCanvas');
    samplerCanvas?.addEventListener('click', handleCanvasClick);
    samplerCanvas?.addEventListener('mousemove', (e) => {
      if (state.panMode || state.isDragging) {
        hideLoupe();
        return;
      }
      updateLoupeAtClientPos(e.clientX, e.clientY, false);
    });
    samplerCanvas?.addEventListener('mouseleave', hideLoupe);

    // Campionamento, Pan & Loupe 4x Mobile (Touch)
    const viewport = $('#canvasViewport');
    viewport?.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches.length) return;
      const t = e.touches[0];
      if (state.panMode) {
        state.isDragging = true;
        state.dragStartX = t.clientX - state.panX;
        state.dragStartY = t.clientY - state.panY;
        return;
      }
      if (e.target === samplerCanvas) {
        state.isTouchSampling = true;
        updateLoupeAtClientPos(t.clientX, t.clientY, true);
      }
    }, { passive: true });

    viewport?.addEventListener('touchmove', (e) => {
      if (!e.touches || !e.touches.length) return;
      const t = e.touches[0];
      if (state.panMode && state.isDragging) {
        state.panX = t.clientX - state.dragStartX;
        state.panY = t.clientY - state.dragStartY;
        applyCanvasTransform();
        return;
      }
      if (state.isTouchSampling) {
        updateLoupeAtClientPos(t.clientX, t.clientY, true);
      }
    }, { passive: true });

    viewport?.addEventListener('touchend', (e) => {
      if (state.panMode) {
        state.isDragging = false;
        return;
      }
      if (state.isTouchSampling) {
        state.isTouchSampling = false;
        hideLoupe();
        const t = e.changedTouches?.[0];
        if (t) sampleAtClientPos(t.clientX, t.clientY);
      }
    });

    // Pan Desktop (Mouse)
    viewport?.addEventListener('mousedown', (e) => {
      if (!state.panMode) return;
      state.isDragging = true;
      state.dragStartX = e.clientX - state.panX;
      state.dragStartY = e.clientY - state.panY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!state.isDragging) return;
      state.panX = e.clientX - state.dragStartX;
      state.panY = e.clientY - state.dragStartY;
      applyCanvasTransform();
    });

    window.addEventListener('mouseup', () => {
      state.isDragging = false;
    });

    $('#togglePanModeBtn')?.addEventListener('click', () => {
      state.panMode = !state.panMode;
      if (state.panMode) hideLoupe();
      const btn = $('#togglePanModeBtn');
      btn.classList.toggle('bg-amber-400', state.panMode);
      btn.classList.toggle('text-slate-950', state.panMode);
      viewport.style.cursor = state.panMode ? 'grab' : 'crosshair';
    });

    // Interazione Pin Mappa & Checklist 4 Step
    document.addEventListener('click', (e) => {
      const stepBtn = e.target.closest('[data-toggle-pin-step]');
      if (stepBtn) {
        e.stopPropagation();
        const [rawId, stepKey] = stepBtn.dataset.togglePinStep.split(':');
        const pinId = Number(rawId);
        state.pins = state.pins.map((p) => {
          if (p.id !== pinId) return p;
          const currentSteps = normalizePinSteps(p);
          return {
            ...p,
            steps: {
              ...currentSteps,
              [stepKey]: !currentSteps[stepKey]
            }
          };
        });
        renderPins();
        syncPinsWithProject();
        return;
      }

      const selPin = e.target.closest('[data-select-pin]');
      if (selPin) {
        const pinId = Number(selPin.dataset.selectPin);
        const pin = state.pins.find((p) => p.id === pinId);
        if (pin) {
          state.activePinId = pin.id;
          state.targetHex = pin.hex;
          $('#zoneLabelInput').value = pin.label;
          renderPins();
          updateColorCalculation();
        }
      }
    });

    $('#applyShadowHarmonyBtn')?.addEventListener('click', () => {
      state.targetHex = state.shadowHex;
      $('#zoneLabelInput').value = `${$('#zoneLabelInput').value.replace(/ \((Ombra|Luce)\)/g, '')} (Ombra)`;
      updateColorCalculation();
      showToast('Caricata ricetta Ombra Profonda!', 'info');
    });

    $('#applyHighlightHarmonyBtn')?.addEventListener('click', () => {
      state.targetHex = state.highlightHex;
      $('#zoneLabelInput').value = `${$('#zoneLabelInput').value.replace(/ \((Ombra|Luce)\)/g, '')} (Luce)`;
      updateColorCalculation();
      showToast('Caricata ricetta Luce Massima!', 'info');
    });

    $$('.sample-size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sampleSize = Number(btn.dataset.sampleSize);
        $$('.sample-size-btn').forEach((b) => {
          b.className = 'sample-size-btn px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300';
        });
        btn.className = 'sample-size-btn px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold';
      });
    });

    $('#zoomInBtn')?.addEventListener('click', () => {
      state.zoom = Math.min(4, state.zoom + 0.25);
      applyCanvasTransform();
    });

    $('#zoomOutBtn')?.addEventListener('click', () => {
      state.zoom = Math.max(0.5, state.zoom - 0.25);
      applyCanvasTransform();
    });

    $('#clearPinsBtn')?.addEventListener('click', () => {
      state.pins = [];
      state.activePinId = null;
      renderPins();
      syncPinsWithProject();
    });

    $$('.zone-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('#zoneLabelInput').value = btn.dataset.zonePreset;
      });
    });

    $('#manualColorPicker')?.addEventListener('input', (e) => {
      state.targetHex = e.target.value.toUpperCase();
      updateColorCalculation();
    });

    $('#manualHexInput')?.addEventListener('input', (e) => {
      if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
        state.targetHex = e.target.value.toUpperCase();
        updateColorCalculation();
      }
    });

    $('#excludeMetallicsCheck')?.addEventListener('change', (e) => {
      state.excludeMetallics = e.target.checked;
      updateColorCalculation();
    });

    $('#onlyAvailableCheck')?.addEventListener('change', (e) => {
      state.onlyAvailable = e.target.checked;
      updateColorCalculation();
    });

    $('#simulateDryCheck')?.addEventListener('change', (e) => {
      state.simulateDry = e.target.checked;
      updateColorCalculation();
    });

    $$('.scale-mult-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.scaleMultiplier = Number(btn.dataset.scaleMult) || 1;
        $$('.scale-mult-btn').forEach((b) => {
          b.className = 'scale-mult-btn px-2 py-0.5 rounded-lg text-slate-400 hover:text-slate-200';
        });
        btn.className = 'scale-mult-btn px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold';
        updateColorCalculation();
      });
    });

    $('#dilutionModeSelect')?.addEventListener('change', (e) => {
      state.dilutionMode = e.target.value;
      updateColorCalculation();
    });

    $$('.max-colors-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.maxColors = Number(btn.dataset.maxColors);
        $$('.max-colors-btn').forEach((b) => {
          b.className = 'max-colors-btn px-2 py-0.5 rounded-lg text-slate-400';
        });
        btn.className = 'max-colors-btn px-2 py-0.5 rounded-lg bg-sky-500 text-slate-950 font-bold';
        updateColorCalculation();
      });
    });

    $('#openFixMixBtn')?.addEventListener('click', openFixMixModal);

    $('#saveRecipeFromSamplerBtn')?.addEventListener('click', () => {
      if (!state.lastRecipe) return;
      const recipes = window.PaintLabStorage.getRecipes();
      recipes.unshift({
        id: 'rec_' + Date.now(),
        name: $('#zoneLabelInput').value.trim() || 'Mix Custom',
        zone: $('#zoneLabelInput').value.trim() || 'Generale',
        targetHex: state.targetHex,
        mixedHex: state.lastRecipe.mixedHex,
        deltaE: state.lastRecipe.deltaE,
        formula: $('#recipeFormulaBanner').textContent
      });
      window.PaintLabStorage.saveRecipes(recipes);
      updateStorageBadge();
      showToast('Ricetta salvata nel Ricettario!', 'success');
    });

    $('#newProjectBtn')?.addEventListener('click', () => openProjectFormModal(null));
    $('#projectsGrid')?.addEventListener('click', async (e) => {
      const pdfBtn = e.target.closest('[data-pdf-project]');
      if (pdfBtn) {
        await openProjectPdfPreviewModal(pdfBtn.dataset.pdfProject);
        return;
      }

      const editBtn = e.target.closest('[data-edit-project]');
      if (editBtn) {
        const proj = window.PaintLabStorage.getProjects().find((p) => p.id === editBtn.dataset.editProject);
        if (proj) openProjectFormModal(proj);
        return;
      }

      const mapBtn = e.target.closest('[data-open-project-map]');
      if (mapBtn) {
        const id = mapBtn.dataset.openProjectMap;
        switchTab('sampler');
        $('#activeProjectMapSelect').value = id;
        await loadProjectMap(id);
        return;
      }

      const delBtn = e.target.closest('[data-delete-project]');
      if (delBtn) {
        const id = delBtn.dataset.deleteProject;
        const projects = window.PaintLabStorage.getProjects().filter((p) => p.id !== id);
        window.PaintLabStorage.saveProjects(projects);
        await window.PaintLabStorage.saveProjectImage(id, null);
        renderProjects();
        refreshProjectMapSelector();
        await updateStorageBadge();
        showToast('Progetto eliminato', 'info');
      }
    });

    $('#recipeSearchInput')?.addEventListener('input', renderRecipes);
    $('#recipesGrid')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-recipe]');
      if (delBtn) {
        const id = delBtn.dataset.deleteRecipe;
        const recipes = window.PaintLabStorage.getRecipes().filter((r) => r.id !== id);
        window.PaintLabStorage.saveRecipes(recipes);
        renderRecipes();
        updateStorageBadge();
      }
    });

    $('#addPaintBtn')?.addEventListener('click', openAddPaintModal);
    $('#openCatalogBrowserBtn')?.addEventListener('click', openCatalogBrowserModal);
    $('#inventorySearchInput')?.addEventListener('input', renderInventory);
    $('#inventoryBrandFilter')?.addEventListener('change', renderInventory);
    $('#inventoryStatusFilter')?.addEventListener('change', renderInventory);

    $('#inventoryGrid')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-paint]');
      if (delBtn) {
        const id = delBtn.dataset.deletePaint;
        const paints = window.PaintLabStorage.getPaints().filter((p) => p.id !== id);
        window.PaintLabStorage.savePaints(paints);
        renderInventory();
        updateColorCalculation();
        showToast('Boccetta rimossa', 'info');
        return;
      }

      const cycBtn = e.target.closest('[data-cycle-paint]');
      if (cycBtn) {
        const id = cycBtn.dataset.cyclePaint;
        const order = ['available', 'low', 'wishlist'];
        const paints = window.PaintLabStorage.getPaints().map((p) => {
          if (p.id !== id) return p;
          const next = order[(order.indexOf(p.status) + 1) % order.length];
          return { ...p, status: next };
        });
        window.PaintLabStorage.savePaints(paints);
        renderInventory();
        updateColorCalculation();
      }
    });

    $('#openVisionCompareBtn')?.addEventListener('click', openVisionCompareModal);
    $('#openAiCoachBtn')?.addEventListener('click', openAiCoachModal);
    $('#askAiForSampleBtn')?.addEventListener('click', openAiCoachModal);

    $('#openWorkbenchBtn')?.addEventListener('click', () => {
      $('#workbenchOverlay')?.classList.remove('hidden');
    });
    $('#closeWorkbenchBtn')?.addEventListener('click', () => {
      $('#workbenchOverlay')?.classList.add('hidden');
    });

    $('#workbenchStartPauseBtn')?.addEventListener('click', () => {
      if (state.workbenchInterval) {
        clearInterval(state.workbenchInterval);
        state.workbenchInterval = null;
        $('#workbenchStartPauseBtn').textContent = 'Riprendi';
      } else {
        $('#workbenchStartPauseBtn').textContent = 'Pausa';
        state.workbenchInterval = setInterval(() => {
          state.workbenchSeconds++;
          const hrs = String(Math.floor(state.workbenchSeconds / 3600)).padStart(2, '0');
          const mins = String(Math.floor((state.workbenchSeconds % 3600) / 60)).padStart(2, '0');
          const secs = String(state.workbenchSeconds % 60).padStart(2, '0');
          $('#workbenchTimerDisplay').textContent = `${hrs}:${mins}:${secs}`;
        }, 1000);
      }
    });

    $('#workbenchResetBtn')?.addEventListener('click', () => {
      clearInterval(state.workbenchInterval);
      state.workbenchInterval = null;
      state.workbenchSeconds = 0;
      $('#workbenchTimerDisplay').textContent = '00:00:00';
      $('#workbenchStartPauseBtn').textContent = 'Avvia Timer';
    });

    const mobileMenuBtn = $('#mobileUtilityMenuBtn');
    const mobileDropdown = $('#mobileUtilityDropdown');
    mobileMenuBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileDropdown?.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (mobileDropdown && !mobileDropdown.contains(e.target) && e.target !== mobileMenuBtn) {
        mobileDropdown.classList.add('hidden');
      }
    });

    $('#exportBackupBtn')?.addEventListener('click', exportBackupJson);
    $('#mobileExportBackupBtn')?.addEventListener('click', () => {
      mobileDropdown?.classList.add('hidden');
      exportBackupJson();
    });

    $('#importBackupInput')?.addEventListener('change', (e) => importBackupFile(e.target.files?.[0]));
    $('#mobileImportBackupInput')?.addEventListener('change', (e) => {
      mobileDropdown?.classList.add('hidden');
      importBackupFile(e.target.files?.[0]);
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      $('#installPwaBtn')?.classList.remove('hidden');
      $('#mobileInstallPwaBtn')?.classList.remove('hidden');
    });

    const triggerPwaInstall = async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      $('#installPwaBtn')?.classList.add('hidden');
      $('#mobileInstallPwaBtn')?.classList.add('hidden');
      mobileDropdown?.classList.add('hidden');
    };

    $('#installPwaBtn')?.addEventListener('click', triggerPwaInstall);
    $('#mobileInstallPwaBtn')?.addEventListener('click', triggerPwaInstall);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    updateColorCalculation();
    renderInventory();
    renderPins();
    await updateStorageBadge();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
(function attachDrawerAndRemovePhoto() {
  const openDrawerBtn = document.getElementById('openSideDrawerBtn');
  const closeDrawerBtn = document.getElementById('closeSideDrawerBtn');
  const drawer = document.getElementById('sideDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const drawerCloudBtn = document.getElementById('drawerCloudBtn');
  const cloudAuthBtn = document.getElementById('cloudAuthBtn');
  const removeImgBtn = document.getElementById('removeReferenceImageBtn');

  function openDrawer() {
    drawer?.classList.remove('hidden');
    backdrop?.classList.remove('hidden');
  }

  function closeDrawer() {
    drawer?.classList.add('hidden');
    backdrop?.classList.add('hidden');
  }

  openDrawerBtn?.addEventListener('click', openDrawer);
  closeDrawerBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  drawerCloudBtn?.addEventListener('click', () => {
    closeDrawer();
    cloudAuthBtn?.click();
  });

  ['openVisionCompareBtn', 'openAiCoachBtn', 'openWorkbenchBtn', 'installPwaBtn', 'mobileInstallPwaBtn'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', closeDrawer);
  });

  removeImgBtn?.addEventListener('click', () => {
    const canvas = document.getElementById('samplerCanvas');
    const hint = document.getElementById('canvasEmptyHint');
    const fileInput = document.getElementById('referenceImageInput');
    const pinsOverlay = document.getElementById('pinsOverlay');
    const pinsList = document.getElementById('savedPinsList');
    const layer = document.getElementById('canvasTransformLayer');

    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 0;
      canvas.height = 0;
    }
    if (layer) {
      layer.style.width = '';
      layer.style.height = '';
      layer.style.margin = '';
      layer.style.transform = '';
    }
    if (fileInput) fileInput.value = '';
    if (pinsOverlay) pinsOverlay.innerHTML = '';
    if (pinsList) pinsList.innerHTML = '';
    hint?.classList.remove('hidden');
    removeImgBtn.classList.add('hidden');
  });

  // Mostra il tasto Rimuovi foto quando un'immagine viene caricata sul canvas
  const samplerCanvas = document.getElementById('samplerCanvas');
  if (samplerCanvas && removeImgBtn) {
    const observer = new MutationObserver(() => {
      if (samplerCanvas.width > 0 && samplerCanvas.height > 0) {
        removeImgBtn.classList.remove('hidden');
        document.getElementById('canvasEmptyHint')?.classList.add('hidden');
      }
    });
    observer.observe(samplerCanvas, { attributes: true, attributeFilter: ['width', 'height'] });
  }
})();