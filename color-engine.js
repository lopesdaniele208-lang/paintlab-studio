/* PaintLab Studio — Motore Colorimetrico CIEDE2000 (ΔE00) & Miscelazione Combinatoria fino a 10 Gocce */

(function (global) {
  'use strict';

  function hexToRgb(hex) {
    const clean = String(hex || '#000000').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function rgbToLinear(c) {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function linearToRgb(c) {
    const clamped = Math.max(0, Math.min(1, c));
    const s = clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(s * 255);
  }

  function rgbToLab(rgb) {
    const r = rgbToLinear(rgb.r);
    const g = rgbToLinear(rgb.g);
    const b = rgbToLinear(rgb.b);

    // D65 Illuminant
    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000;
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;

    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(x);
    const fy = f(y);
    const fz = f(z);

    return {
      L: 116 * fy - 16,
      a: 500 * (fx - fy),
      b: 200 * (fy - fz)
    };
  }

  function labToRgb(lab) {
    const y = (lab.L + 16) / 116;
    const x = lab.a / 500 + y;
    const z = y - lab.b / 200;

    const inv = (t) => {
      const t3 = t * t * t;
      return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
    };

    const X = inv(x) * 0.95047;
    const Y = inv(y) * 1.00000;
    const Z = inv(z) * 1.08883;

    const rLin = X * 3.2404542 - Y * 1.5371385 - Z * 0.4985314;
    const gLin = -X * 0.9692660 + Y * 1.8760108 + Z * 0.0415560;
    const bLin = X * 0.0556434 - Y * 0.2040259 + Z * 1.0572252;

    return {
      r: linearToRgb(rLin),
      g: linearToRgb(gLin),
      b: linearToRgb(bLin)
    };
  }

  /* =========================================================
     VERO ALGORITMO CIEDE2000 (ΔE00 — Sharma, Wu, Dalal)
     ========================================================= */
  function deltaE2000(lab1, lab2) {
    const { L: L1, a: a1, b: b1 } = lab1;
    const { L: L2, a: a2, b: b2 } = lab2;

    const deg2rad = (deg) => (deg * Math.PI) / 180;
    const rad2deg = (rad) => (rad * 180) / Math.PI;

    const C1 = Math.sqrt(a1 * a1 + b1 * b1);
    const C2 = Math.sqrt(a2 * a2 + b2 * b2);
    const Cbar = (C1 + C2) / 2;

    const Cbar7 = Math.pow(Cbar, 7);
    const pow25_7 = Math.pow(25, 7);
    const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + pow25_7)));

    const a1p = (1 + G) * a1;
    const a2p = (1 + G) * a2;

    const C1p = Math.sqrt(a1p * a1p + b1 * b1);
    const C2p = Math.sqrt(a2p * a2p + b2 * b2);

    const h1p = b1 === 0 && a1p === 0 ? 0 : (rad2deg(Math.atan2(b1, a1p)) + 360) % 360;
    const h2p = b2 === 0 && a2p === 0 ? 0 : (rad2deg(Math.atan2(b2, a2p)) + 360) % 360;

    const dLp = L2 - L1;
    const dCp = C2p - C1p;

    let dhp = 0;
    if (C1p * C2p !== 0) {
      if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p;
      else if (h2p - h1p > 180) dhp = h2p - h1p - 360;
      else dhp = h2p - h1p + 360;
    }

    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(deg2rad(dhp / 2));

    const Lbarp = (L1 + L2) / 2;
    const Cbarp = (C1p + C2p) / 2;

    let hbarp = h1p + h2p;
    if (C1p * C2p !== 0) {
      if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2;
      else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2;
      else hbarp = (h1p + h2p - 360) / 2;
    }

    const T =
      1 -
      0.17 * Math.cos(deg2rad(hbarp - 30)) +
      0.24 * Math.cos(deg2rad(2 * hbarp)) +
      0.32 * Math.cos(deg2rad(3 * hbarp + 6)) -
      0.20 * Math.cos(deg2rad(4 * hbarp - 63));

    const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
    const Cbarp7 = Math.pow(Cbarp, 7);
    const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + pow25_7));

    const Lbarp50_2 = Math.pow(Lbarp - 50, 2);
    const SL = 1 + (0.015 * Lbarp50_2) / Math.sqrt(20 + Lbarp50_2);
    const SC = 1 + 0.045 * Cbarp;
    const SH = 1 + 0.015 * Cbarp * T;
    const RT = -Math.sin(deg2rad(2 * dTheta)) * RC;

    const termL = dLp / SL;
    const termC = dCp / SC;
    const termH = dHp / SH;

    return Math.sqrt(termL * termL + termC * termC + termH * termH + RT * termC * termH);
  }

  /* =========================================================
     MISCELAZIONE PIGMENTI (MEDIA GEOMETRICA + LINEARE)
     Simula il comportamento sottrattivo reale degli acrilici
     ========================================================= */
  function mixWeightedPaints(entries) {
    let totalDrops = 0;
    for (const e of entries) totalDrops += e.drops;
    if (totalDrops <= 0) return { r: 0, g: 0, b: 0 };

    let linR = 0, linG = 0, linB = 0;
    let logR = 0, logG = 0, logB = 0;
    const eps = 0.004;

    for (const e of entries) {
      const w = e.drops / totalDrops;
      const lr = Math.max(eps, e.lin.r);
      const lg = Math.max(eps, e.lin.g);
      const lb = Math.max(eps, e.lin.b);

      linR += w * lr;
      linG += w * lg;
      linB += w * lb;

      logR += w * Math.log(lr);
      logG += w * Math.log(lg);
      logB += w * Math.log(lb);
    }

    // Blend 65% sottrattivo (Beer-Lambert) + 35% diffusivo ( Kubelka-Munk approx )
    const subR = Math.exp(logR);
    const subG = Math.exp(logG);
    const subB = Math.exp(logB);

    const mixR = 0.65 * subR + 0.35 * linR;
    const mixG = 0.65 * subG + 0.35 * linG;
    const mixB = 0.65 * subB + 0.35 * linB;

    return {
      r: linearToRgb(mixR),
      g: linearToRgb(mixG),
      b: linearToRgb(mixB)
    };
  }

  function isTransparentMedium(paint) {
    const type = String(paint.type || '').toLowerCase();
    const brand = String(paint.brand || '').toLowerCase();
    const name = String(paint.name || '').toLowerCase();
    return (
      type.includes('wash') ||
      type.includes('shade') ||
      type.includes('ink') ||
      type.includes('contrast') ||
      type.includes('xpress') ||
      brand.includes('shade') ||
      brand.includes('contrast') ||
      name.includes('wash') ||
      name.includes('shade') ||
      name.includes('ink')
    );
  }

  function isRealMetallic(paint) {
    if (paint.metallic === true) return true;
    const name = String(paint.name || '').toLowerCase();
    // Esclude falsi positivi come "Steel Grey" o "Wolf Grey"
    if (name.includes('steel grey') || name.includes('wolf grey')) return false;
    return /\b(silver|gold|brass|copper|bronze|mithril|tinny|gunmetal|chainmail|platemail|chrome|aluminium|aluminum)\b/i.test(name);
  }

  /* =========================================================
     RICERCA MIGLIOR MIX FINO A 10 GOCCE TOTALI
     ========================================================= */
  function findBestMix(targetHex, paintsList, options = {}) {
    const maxColors = options.maxColors || 3;
    const exactCount = options.exactCount || null;
    const targetRgb = hexToRgb(targetHex);
    const targetLab = rgbToLab(targetRgb);

    // Esclude Wash/Ink/Contrast se ci sono colori coprenti disponibili
    const opaquePool = paintsList.filter((p) => !isTransparentMedium(p));
    const workingPool = opaquePool.length >= 2 ? opaquePool : paintsList;

    const prepared = workingPool.map((p) => {
      const rgb = hexToRgb(p.hex);
      const lab = rgbToLab(rgb);
      return {
        paint: p,
        rgb,
        lab,
        lin: {
          r: rgbToLinear(rgb.r),
          g: rgbToLinear(rgb.g),
          b: rgbToLinear(rgb.b)
        },
        singleDist: deltaE2000(targetLab, lab)
      };
    });

    // Pre-selezione dei 16 pigmenti più rilevanti (vicini + estremi di luminanza/croma)
    const byDist = [...prepared].sort((a, b) => a.singleDist - b.singleDist);
    const candidateMap = new Map();
    byDist.slice(0, 12).forEach((item) => candidateMap.set(item.paint.id || item.paint.name, item));
    prepared.forEach((item) => {
      if (item.lab.L > 88 || item.lab.L < 16 || Math.hypot(item.lab.a, item.lab.b) > 55) {
        candidateMap.set(item.paint.id || item.paint.name, item);
      }
    });
    const candidates = Array.from(candidateMap.values()).slice(0, 18);

    let best = {
      components: [{ paint: candidates[0].paint, drops: 1 }],
      mixedRgb: candidates[0].rgb,
      mixedHex: rgbToHex(candidates[0].rgb.r, candidates[0].rgb.g, candidates[0].rgb.b),
      deltaE: candidates[0].singleDist,
      score: candidates[0].singleDist
    };

    const consider = (entries) => {
      const mixedRgb = mixWeightedPaints(entries);
      const mixedLab = rgbToLab(mixedRgb);
      const dE = deltaE2000(targetLab, mixedLab);
      // Leggera penalità (0.12 ΔE per colore extra) per preferire ricette semplici a parità di resa
      const penalty = (entries.length - 1) * 0.12;
      const score = dE + penalty;

      if (score < best.score) {
        best = {
          components: entries.map((e) => ({ paint: e.paint, drops: e.drops })),
          mixedRgb,
          mixedHex: rgbToHex(mixedRgb.r, mixedRgb.g, mixedRgb.b),
          deltaE: dE,
          score
        };
      }
    };

    // 1. Ricette a 1 colore
    if (!exactCount || exactCount === 1) {
      for (const c1 of candidates) {
        consider([{ ...c1, drops: 1 }]);
      }
    }

    // 2. Ricette a 2 colori (tutte le coppie a+b <= 10 gocce, coprime)
    if ((!exactCount && maxColors >= 2) || exactCount === 2) {
      const ratios2 = [];
      for (let d1 = 1; d1 <= 9; d1++) {
        for (let d2 = 1; d2 <= 10 - d1; d2++) {
          const gcd = (x, y) => (!y ? x : gcd(y, x % y));
          if (gcd(d1, d2) === 1) ratios2.push([d1, d2]);
        }
      }

      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          for (const [d1, d2] of ratios2) {
            consider([
              { ...candidates[i], drops: d1 },
              { ...candidates[j], drops: d2 }
            ]);
          }
        }
      }
    }

    // 3. Ricette a 3 colori (tutte le terne d1+d2+d3 <= 10 gocce)
    if ((!exactCount && maxColors >= 3) || exactCount === 3) {
      const top3Pool = candidates.slice(0, 12);
      const ratios3 = [];
      for (let d1 = 1; d1 <= 8; d1++) {
        for (let d2 = 1; d2 <= 9 - d1; d2++) {
          for (let d3 = 1; d3 <= 10 - d1 - d2; d3++) {
            ratios3.push([d1, d2, d3]);
          }
        }
      }

      for (let i = 0; i < top3Pool.length; i++) {
        for (let j = i + 1; j < top3Pool.length; j++) {
          for (let k = j + 1; k < top3Pool.length; k++) {
            for (const [d1, d2, d3] of ratios3) {
              consider([
                { ...top3Pool[i], drops: d1 },
                { ...top3Pool[j], drops: d2 },
                { ...top3Pool[k], drops: d3 }
              ]);
            }
          }
        }
      }
    }

    best.components.sort((a, b) => b.drops - a.drops);
    return best;
  }

  /* =========================================================
     CORREGGI IL MIX (CALCOLO AGGIUNTA GOCCE SU TAVOLOZZA)
     Dato il colore attuale sulla tavolozza e il colore target,
     trova quali gocce aggiungere per correggere la miscela.
     ========================================================= */
  function suggestMixCorrection(currentHex, targetHex, paintsList, currentBatchDrops = 4) {
    const currentRgb = hexToRgb(currentHex);
    const targetRgb = hexToRgb(targetHex);
    const currentLab = rgbToLab(currentRgb);
    const targetLab = rgbToLab(targetRgb);
    const initialDeltaE = deltaE2000(currentLab, targetLab);

    const opaquePool = paintsList.filter((p) => !isTransparentMedium(p));
    const pool = (opaquePool.length ? opaquePool : paintsList).map((p) => {
      const rgb = hexToRgb(p.hex);
      return {
        paint: p,
        lin: {
          r: rgbToLinear(rgb.r),
          g: rgbToLinear(rgb.g),
          b: rgbToLinear(rgb.b)
        }
      };
    });

    const baseEntry = {
      lin: {
        r: rgbToLinear(currentRgb.r),
        g: rgbToLinear(currentRgb.g),
        b: rgbToLinear(currentRgb.b)
      },
      drops: Math.max(2, currentBatchDrops)
    };

    let bestCorrection = {
      additions: [],
      resultingHex: currentHex,
      newDeltaE: initialDeltaE,
      improvement: 0
    };

    const evaluateAddition = (addList) => {
      const mixedRgb = mixWeightedPaints([baseEntry, ...addList]);
      const mixedLab = rgbToLab(mixedRgb);
      const newDE = deltaE2000(targetLab, mixedLab);
      const totalAdded = addList.reduce((s, a) => s + a.drops, 0);
      // Leggera preferenza per correzioni con meno gocce extra
      if (newDE + totalAdded * 0.08 < bestCorrection.newDeltaE) {
        bestCorrection = {
          additions: addList.map((a) => ({ paint: a.paint, drops: a.drops })),
          resultingHex: rgbToHex(mixedRgb.r, mixedRgb.g, mixedRgb.b),
          newDeltaE: newDE,
          improvement: Math.max(0, initialDeltaE - newDE)
        };
      }
    };

    // Aggiunta di 1 colore (1..5 gocce)
    for (const p1 of pool) {
      for (let d1 = 1; d1 <= 5; d1++) {
        evaluateAddition([{ ...p1, drops: d1 }]);
      }
    }

    // Aggiunta combinata di 2 colori (es. +1 White +1 Blue)
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        for (let d1 = 1; d1 <= 3; d1++) {
          for (let d2 = 1; d2 <= 3; d2++) {
            evaluateAddition([
              { ...pool[i], drops: d1 },
              { ...pool[j], drops: d2 }
            ]);
          }
        }
      }
    }

    return {
      initialDeltaE,
      ...bestCorrection
    };
  }

  function simulateDryAcrylic(hex) {
    const lab = rgbToLab(hexToRgb(hex));
    // L'acrilico asciugando perde leggermente luminanza (-3 L*) e diventa più opaco
    const dryRgb = labToRgb({
      L: Math.max(0, lab.L - 3.2),
      a: lab.a * 0.96,
      b: lab.b * 0.96
    });
    return rgbToHex(dryRgb.r, dryRgb.g, dryRgb.b);
  }

  function generateShadeAndHighlight(hex) {
    const lab = rgbToLab(hexToRgb(hex));
    // Ombra: scurisce e sposta leggermente verso il freddo (-b)
    const shadowRgb = labToRgb({
      L: Math.max(6, lab.L * 0.56),
      a: lab.a * 0.92 + 2,
      b: lab.b * 0.88 - 5
    });
    // Luce: alza la luminanza e scalda leggermente (+b)
    const highlightRgb = labToRgb({
      L: Math.min(96, lab.L + (100 - lab.L) * 0.44),
      a: lab.a * 0.85,
      b: lab.b * 0.85 + 5
    });

    return {
      shadowHex: rgbToHex(shadowRgb.r, shadowRgb.g, shadowRgb.b),
      highlightHex: rgbToHex(highlightRgb.r, highlightRgb.g, highlightRgb.b)
    };
  }

  global.ColorEngine = {
    hexToRgb,
    rgbToHex,
    rgbToLab,
    labToRgb,
    deltaE2000,
    findBestMix,
    suggestMixCorrection,
    simulateDryAcrylic,
    generateShadeAndHighlight,
    isTransparentMedium,
    isRealMetallic
  };
})(window);