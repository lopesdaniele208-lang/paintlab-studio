/**
 * PaintLab Studio - Dati Iniziali e Collegamento Catalogo Multi-Marca
 */
(function (global) {
  'use strict';

  const DEFAULT_PAINTS = [
    // Bianchi, Neri & Grigi
    { id: 'vgc-72001', brand: 'Vallejo Game Color', name: 'Dead White', code: '72.001', hex: '#F7F7F5', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72051', brand: 'Vallejo Game Color', name: 'Black', code: '72.051', hex: '#18191C', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72049', brand: 'Vallejo Game Color', name: 'Stonewall Grey', code: '72.049', hex: '#8F969A', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72048', brand: 'Vallejo Game Color', name: 'Sombre Grey', code: '72.048', hex: '#4B5766', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Rossi & Arancioni
    { id: 'vgc-72010', brand: 'Vallejo Game Color', name: 'Bloody Red', code: '72.010', hex: '#C62127', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72012', brand: 'Vallejo Game Color', name: 'Scarlet Red', code: '72.012', hex: '#8E1B24', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72009', brand: 'Vallejo Game Color', name: 'Hot Orange', code: '72.009', hex: '#EB5E22', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Gialli
    { id: 'vgc-72006', brand: 'Vallejo Game Color', name: 'Sun Yellow', code: '72.006', hex: '#F5CE1B', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72005', brand: 'Vallejo Game Color', name: 'Moon Yellow', code: '72.005', hex: '#FCE468', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Blu & Viola
    { id: 'vgc-72022', brand: 'Vallejo Game Color', name: 'Ultramarine Blue', code: '72.022', hex: '#253D7B', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72021', brand: 'Vallejo Game Color', name: 'Magic Blue', code: '72.021', hex: '#1462AE', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72023', brand: 'Vallejo Game Color', name: 'Electric Blue', code: '72.023', hex: '#3FA4DE', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72015', brand: 'Vallejo Game Color', name: 'Hexed Lichen', code: '72.015', hex: '#4D2B63', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Verdi
    { id: 'vgc-72030', brand: 'Vallejo Game Color', name: 'Goblin Green', code: '72.030', hex: '#48823B', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72029', brand: 'Vallejo Game Color', name: 'Sick Green', code: '72.029', hex: '#2D5F35', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Tonalità Pelle
    { id: 'vgc-72003', brand: 'Vallejo Game Color', name: 'Pale Flesh', code: '72.003', hex: '#F4CAB6', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72004', brand: 'Vallejo Game Color', name: 'Elf Skin Tone', code: '72.004', hex: '#E6A484', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72041', brand: 'Vallejo Game Color', name: 'Dwarf Skin', code: '72.041', hex: '#C77A58', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72066', brand: 'Vallejo Game Color', name: 'Tan', code: '72.066', hex: '#A8694F', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Marroni & Ossa
    { id: 'vgc-72034', brand: 'Vallejo Game Color', name: 'Bonewhite', code: '72.034', hex: '#E5D5B0', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72040', brand: 'Vallejo Game Color', name: 'Leather Brown', code: '72.040', hex: '#70452A', status: 'Disponibile', type: 'Base', isMetallic: false },
    { id: 'vgc-72043', brand: 'Vallejo Game Color', name: 'Beasty Brown', code: '72.043', hex: '#4D3222', status: 'Disponibile', type: 'Base', isMetallic: false },

    // Metallici (Oro, Argento, Acciaio)
    { id: 'vgc-72056', brand: 'Vallejo Game Color', name: 'Glorious Gold', code: '72.056', hex: '#D4A135', status: 'Disponibile', type: 'Metallico', isMetallic: true },
    { id: 'vgc-72055', brand: 'Vallejo Game Color', name: 'Polished Gold', code: '72.055', hex: '#E6C255', status: 'Disponibile', type: 'Metallico', isMetallic: true },
    { id: 'vgc-72052', brand: 'Vallejo Game Color', name: 'Silver', code: '72.052', hex: '#CBD1D6', status: 'Disponibile', type: 'Metallico', isMetallic: true },
    { id: 'vgc-72053', brand: 'Vallejo Game Color', name: 'Chainmail Silver', code: '72.053', hex: '#8C939A', status: 'Disponibile', type: 'Metallico', isMetallic: true },
    { id: 'vgc-72054', brand: 'Vallejo Game Color', name: 'Gunmetal', code: '72.054', hex: '#4B5259', status: 'Disponibile', type: 'Metallico', isMetallic: true },

    // Lavaggi (Washes)
    { id: 'vgc-73201', brand: 'Vallejo Game Wash', name: 'Black Wash', code: '73.201', hex: '#1F2022', status: 'Disponibile', type: 'Wash', isMetallic: false },
    { id: 'vgc-73200', brand: 'Vallejo Game Wash', name: 'Sepia Wash', code: '73.200', hex: '#5D3E24', status: 'Disponibile', type: 'Wash', isMetallic: false },
    { id: 'vgc-73204', brand: 'Vallejo Game Wash', name: 'Flesh Wash', code: '73.204', hex: '#7E3D2D', status: 'Disponibile', type: 'Wash', isMetallic: false }
  ];

  // Collega l'intero database multi-marca (Vallejo Game Color, Wash, Xpress, Citadel Base & Layer)
  const VALLEJO_CATALOG = (global.PaintLabDatabase && Array.isArray(global.PaintLabDatabase.PAINT_DATABASE))
    ? global.PaintLabDatabase.PAINT_DATABASE
    : DEFAULT_PAINTS.map(p => ({ ...p, category: 'Base' }));

  const DEFAULT_CONSUMABLES = [
    { id: 'cons-filament', name: 'Filamento PLA+ / PETG', unit: 'kg', price: 22.00, category: 'Stampa 3D' },
    { id: 'cons-sandpaper', name: 'Carta vetrata ad acqua', unit: 'foglio', price: 0.90, category: 'Carteggiatura' },
    { id: 'cons-putty', name: 'Stucco poliestere bicomponente', unit: 'dose (10g)', price: 0.85, category: 'Stuccatura' },
    { id: 'cons-primer', name: 'Bomboletta Primer riempitivo (400ml)', unit: 'bomboletta', price: 9.50, category: 'Primer' },
    { id: 'cons-paint', name: 'Colori acrilici / Vernice (consumo)', unit: 'ml', price: 0.19, category: 'Pittura' },
    { id: 'cons-clearcoat', name: 'Trasparente protettivo (opaco/lucido)', unit: 'bomboletta', price: 10.00, category: 'Finitura' },
    { id: 'cons-magnets', name: 'Magneti al neodimio', unit: 'pz', price: 0.35, category: 'Assemblaggio' },
    { id: 'cons-glue', name: 'Colla cianoacrilica / Epossidica', unit: 'applicazione', price: 0.45, category: 'Assemblaggio' }
  ];

  const DEFAULT_CHECKLIST_TEMPLATE = [
    'Carteggiatura (120 -> 400 -> 800 ad acqua)',
    'Stuccatura (stucco poliestere bicomponente)',
    'Primer riempitivo e carteggiatura fine',
    'Base coat / Primer finale',
    'Pittura dettagli e sfumature (Wet Palette)',
    'Trasparente protettivo'
  ];

  function generateDemoArtworkDataUrl() {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      const bg = ctx.createLinearGradient(0, 0, 640, 480);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 640, 480);

      ctx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= 640; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 480); ctx.stroke();
      }
      for (let y = 0; y <= 480; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
      }

      const glow = ctx.createRadialGradient(320, 230, 20, 320, 230, 200);
      glow.addColorStop(0, 'rgba(6, 182, 212, 0.30)');
      glow.addColorStop(0.6, 'rgba(245, 158, 11, 0.12)');
      glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 640, 480);

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(210, 390, 220, 45, 8);
      ctx.fill();
      ctx.fillStyle = '#4B5259';
      ctx.fillRect(230, 380, 180, 16);

      ctx.fillStyle = '#253D7B';
      ctx.beginPath();
      ctx.moveTo(155, 360);
      ctx.lineTo(195, 235);
      ctx.lineTo(275, 225);
      ctx.lineTo(260, 380);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(485, 360);
      ctx.lineTo(445, 235);
      ctx.lineTo(365, 225);
      ctx.lineTo(380, 380);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3FA4DE';
      ctx.beginPath();
      ctx.moveTo(175, 280);
      ctx.lineTo(205, 240);
      ctx.lineTo(255, 235);
      ctx.lineTo(240, 275);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#A82026';
      ctx.beginPath();
      ctx.moveTo(245, 245);
      ctx.lineTo(395, 245);
      ctx.lineTo(375, 380);
      ctx.lineTo(265, 380);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#D4A135';
      ctx.beginPath();
      ctx.moveTo(270, 265);
      ctx.lineTo(320, 290);
      ctx.lineTo(370, 265);
      ctx.lineTo(355, 305);
      ctx.lineTo(320, 322);
      ctx.lineTo(285, 305);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#C77A58';
      ctx.fillRect(298, 195, 44, 52);

      ctx.fillStyle = '#E6A484';
      ctx.beginPath();
      ctx.arc(320, 165, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#C77A58';
      ctx.beginPath();
      ctx.arc(320, 178, 46, 0.2, Math.PI - 0.2);
      ctx.fill();

      ctx.fillStyle = '#EAECEF';
      ctx.beginPath();
      ctx.arc(320, 148, 56, Math.PI, 2 * Math.PI);
      ctx.lineTo(376, 175);
      ctx.lineTo(352, 150);
      ctx.lineTo(288, 150);
      ctx.lineTo(264, 175);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(284, 152, 72, 13);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(292, 155, 22, 4);

      ctx.fillStyle = '#E6C255';
      ctx.beginPath();
      ctx.moveTo(320, 128);
      ctx.lineTo(235, 78);
      ctx.lineTo(260, 112);
      ctx.lineTo(320, 140);
      ctx.lineTo(380, 112);
      ctx.lineTo(405, 78);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#EB5E22';
      ctx.beginPath();
      ctx.roundRect(312, 122, 16, 20, 3);
      ctx.fill();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(16, 434, 250, 30);
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('SAMPLE REF // CYBER RONIN MK-IV', 26, 453);

      return canvas.toDataURL('image/jpeg', 0.82);
    } catch (e) {
      return '';
    }
  }

  function createInitialState() {
    const demoImage = generateDemoArtworkDataUrl();
    const projectId = 'proj-demo-1';

    const demoProject = {
      id: projectId,
      name: 'Cyber Ronin MK-IV (Busto 1/6)',
      category: 'Action Figure',
      startDate: '2026-11-20',
      photo: demoImage,
      notes: 'Stampa FDM alta definizione (ugello 0.2mm su testa, 0.4mm su busto). Finitura satinata su armatura blu e metallico caldo sui fregi.',
      printData: {
        filament: 'eSUN PLA+ Grigio Opaco',
        grams: 340,
        hours: 18.5
      },
      checklist: DEFAULT_CHECKLIST_TEMPLATE.map((label, idx) => ({
        id: `chk-demo-${idx}`,
        label,
        done: idx < 3
      })),
      costs: {
        filamentGrams: 340,
        sandpaperSheets: 4,
        puttyDoses: 2,
        primerCans: 0.35,
        paintMl: 12,
        clearcoatCans: 0.25,
        magnetsCount: 4,
        glueApps: 3,
        extraCost: 0
      },
      pricing: {
        sellingPrice: 95.00
      },
      timer: {
        presetMinutes: 15,
        remainingSeconds: 15 * 60,
        running: false
      }
    };

    const demoRecipes = [
      {
        id: 'rec-demo-1',
        label: 'Armatura Blu Cobalto',
        tag: 'Armatura',
        projectId: projectId,
        targetHex: '#235197',
        mixedHex: '#215095',
        fidelity: 97.8,
        deltaE: 0.9,
        ingredients: [
          { paintId: 'vgc-72021', brand: 'Vallejo Game Color', name: 'Magic Blue', code: '72.021', hex: '#1462AE', drops: 3 },
          { paintId: 'vgc-72022', brand: 'Vallejo Game Color', name: 'Ultramarine Blue', code: '72.022', hex: '#253D7B', drops: 2 }
        ],
        dilution: 'Acqua demineralizzata 2:1',
        technique: 'Velatura / Layering',
        shadeHex: '#152B57',
        highlightHex: '#4E8FE0',
        notes: 'Stendere 2 mani sottili su primer grigio medio. Profilare gli spigoli con Electric Blue puro.',
        photo: demoImage,
        createdAt: '2026-11-21T16:30:00Z'
      },
      {
        id: 'rec-demo-2',
        label: 'Pelle Viso Calda',
        tag: 'Pelle',
        projectId: projectId,
        targetHex: '#E09B7A',
        mixedHex: '#DF9B7B',
        fidelity: 98.4,
        deltaE: 0.65,
        ingredients: [
          { paintId: 'vgc-72004', brand: 'Vallejo Game Color', name: 'Elf Skin Tone', code: '72.004', hex: '#E6A484', drops: 4 },
          { paintId: 'vgc-72041', brand: 'Vallejo Game Color', name: 'Dwarf Skin', code: '72.041', hex: '#C77A58', drops: 1 }
        ],
        dilution: 'Thinner acrilico + Wet Palette 1:1',
        technique: 'Sfumatura (Wet Blending)',
        shadeHex: '#A65D44',
        highlightHex: '#F4CAB6',
        notes: 'Lavaggio leggero Flesh Wash negli incavi sotto gli zigomi, poi riprendere i volumi con Pale Flesh.',
        photo: demoImage,
        createdAt: '2026-11-22T18:10:00Z'
      },
      {
        id: 'rec-demo-3',
        label: 'Oro Imperiale V-Fin',
        tag: 'Metallo',
        projectId: projectId,
        targetHex: '#DDB446',
        mixedHex: '#DCB144',
        fidelity: 96.5,
        deltaE: 1.4,
        ingredients: [
          { paintId: 'vgc-72056', brand: 'Vallejo Game Color', name: 'Glorious Gold', code: '72.056', hex: '#D4A135', drops: 2 },
          { paintId: 'vgc-72055', brand: 'Vallejo Game Color', name: 'Polished Gold', code: '72.055', hex: '#E6C255', drops: 2 }
        ],
        dilution: 'Puro / 1 goccia Flow Improver',
        technique: 'Drybrush + Edge Highlight',
        shadeHex: '#8E6420',
        highlightHex: '#F5DF90',
        notes: 'Base marrone scuro sotto l\'oro per aumentare la copertura. Rifinire gli spigoli con punta di Silver.',
        photo: demoImage,
        createdAt: '2026-11-23T10:15:00Z'
      }
    ];

    return {
      version: 1,
      activeTab: 'sampler',
      sampler: {
        imageDataUrl: demoImage,
        pins: [
          { id: 'pin-demo-1', xPct: 33, yPct: 54, hex: '#253D7B', label: 'Armatura' }
        ],
        onlyAvailablePaints: false,
        excludeMetallics: true,
        simulateDry: false,
        sampleSize: 1
      },
      projects: [demoProject],
      selectedProjectId: projectId,
      recipes: demoRecipes,
      paints: DEFAULT_PAINTS.map(p => ({ ...p })),
      consumables: DEFAULT_CONSUMABLES.map(c => ({ ...c }))
    };
  }

  global.PaintLabDefaults = {
    DEFAULT_PAINTS,
    VALLEJO_CATALOG,
    DEFAULT_CONSUMABLES,
    DEFAULT_CHECKLIST_TEMPLATE,
    generateDemoArtworkDataUrl,
    createInitialState
  };
})(window);