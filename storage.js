/* PaintLab Studio — Storage Manager (Sprint 5: IndexedDB HD + Cloud Sync Supabase) */

(function () {
  'use strict';

  const SUPABASE_URL = 'https://mbnveipqrxkbhzkwydhr.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_iUAdbeVkGjvs-njWC0F7Yw_gQhL5EjM';
  const STORAGE_BUCKET = 'paintlab-images';

  const KEYS = {
    PAINTS: 'paintlab_paints_v1',
    PROJECTS: 'paintlab_projects_v1',
    RECIPES: 'paintlab_recipes_v1',
    MIGRATED_IDB: 'paintlab_idb_migrated_v1'
  };

  const DB_NAME = 'PaintLabDB';
  const DB_VERSION = 1;
  const STORE_IMAGES = 'project_images';

  let dbPromise = null;
  let supabaseClient = null;
  let currentUser = null;
  let syncDebounceTimer = null;
  let onAuthStateChangeCallback = null;

  function initSupabaseClient() {
    if (supabaseClient) return supabaseClient;
    try {
      const cleanUrl = String(SUPABASE_URL || '').trim();
      const cleanKey = String(SUPABASE_ANON_KEY || '').trim();
      if (!/^https?:\/\//i.test(cleanUrl) || !cleanKey) {
        return null;
      }
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        supabaseClient = window.supabase.createClient(cleanUrl, cleanKey);
      }
    } catch (e) {
      console.warn('Inizializzazione Supabase saltata:', e);
      supabaseClient = null;
    }
    return supabaseClient;
  }

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB non supportato'));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_IMAGES)) {
          db.createObjectStore(STORE_IMAGES, { keyPath: 'projectId' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
    return dbPromise;
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('Errore salvataggio localStorage:', e);
    }
  }

  /* =========================================================
     OPERAZIONI IMMAGINI HD SU INDEXEDDB
     ========================================================= */
  async function saveLocalProjectImage(projectId, dataUrl) {
    if (!projectId) return;
    try {
      const db = await openDatabase();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_IMAGES, 'readwrite');
        const store = tx.objectStore(STORE_IMAGES);
        if (!dataUrl) {
          store.delete(projectId);
        } else {
          store.put({ projectId, dataUrl, updatedAt: Date.now() });
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      console.warn('Errore salvataggio immagine IndexedDB:', e);
      return false;
    }
  }

  async function getLocalProjectImage(projectId) {
    if (!projectId) return null;
    try {
      const db = await openDatabase();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_IMAGES, 'readonly');
        const store = tx.objectStore(STORE_IMAGES);
        const req = store.get(projectId);
        req.onsuccess = () => resolve(req.result?.dataUrl || null);
        req.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  }

  async function getAllProjectImagesMap() {
    try {
      const db = await openDatabase();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_IMAGES, 'readonly');
        const store = tx.objectStore(STORE_IMAGES);
        const req = store.getAll();
        req.onsuccess = () => {
          const map = {};
          (req.result || []).forEach((row) => {
            if (row.projectId && row.dataUrl) map[row.projectId] = row.dataUrl;
          });
          resolve(map);
        };
        req.onerror = () => resolve({});
      });
    } catch (e) {
      return {};
    }
  }

  /* =========================================================
     CLOUD STORAGE SUPABASE (IMMAGINI HD)
     ========================================================= */
  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1] || 'image/jpeg';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function uploadCloudProjectImage(projectId, dataUrl) {
    const sb = initSupabaseClient();
    if (!sb || !currentUser) return;
    const path = `${currentUser.id}/${projectId}.jpg`;
    try {
      if (!dataUrl) {
        await sb.storage.from(STORAGE_BUCKET).remove([path]);
        return;
      }
      const blob = dataUrlToBlob(dataUrl);
      await sb.storage.from(STORAGE_BUCKET).upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true
      });
    } catch (e) {
      console.warn('Errore upload foto HD su Supabase:', e);
    }
  }

  async function downloadCloudProjectImage(projectId) {
    const sb = initSupabaseClient();
    if (!sb || !currentUser) return null;
    const path = `${currentUser.id}/${projectId}.jpg`;
    try {
      const { data, error } = await sb.storage.from(STORAGE_BUCKET).download(path);
      if (error || !data) return null;
      const dataUrl = await blobToDataUrl(data);
      await saveLocalProjectImage(projectId, dataUrl);
      return dataUrl;
    } catch (e) {
      return null;
    }
  }

  async function saveProjectImage(projectId, dataUrl) {
    const ok = await saveLocalProjectImage(projectId, dataUrl);
    if (currentUser) {
      uploadCloudProjectImage(projectId, dataUrl);
    }
    return ok;
  }

  async function getProjectImage(projectId) {
    const localImg = await getLocalProjectImage(projectId);
    if (localImg) return localImg;
    if (currentUser) {
      return await downloadCloudProjectImage(projectId);
    }
    return null;
  }

  /* =========================================================
     SINCRONIZZAZIONE TABELLA CLOUD (PAINTS, PROJECTS, RECIPES)
     ========================================================= */
  function scheduleCloudPush() {
    if (!currentUser) return;
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      pushAllDataToCloud();
    }, 900);
  }

  async function pushAllDataToCloud() {
    const sb = initSupabaseClient();
    if (!sb || !currentUser) return false;

    const payload = {
      user_id: currentUser.id,
      paints: readJson(KEYS.PAINTS, []),
      projects: readJson(KEYS.PROJECTS, []),
      recipes: readJson(KEYS.RECIPES, []),
      updated_at: new Date().toISOString()
    };

    const { error } = await sb.from('user_paintlab_data').upsert(payload, { onConflict: 'user_id' });
    if (error) {
      console.warn('Errore sync verso Supabase:', error.message);
      return false;
    }
    return true;
  }

  async function pullOrMigrateCloudData() {
    const sb = initSupabaseClient();
    if (!sb || !currentUser) return { status: 'offline' };

    const { data, error } = await sb
      .from('user_paintlab_data')
      .select('paints, projects, recipes, updated_at')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (error) {
      console.warn('Errore lettura dati cloud:', error.message);
      return { status: 'error', message: error.message };
    }

    if (!data) {
      // Primo accesso dell'account: carica i dati locali e le foto HD sul cloud
      await pushAllDataToCloud();
      const localImages = await getAllProjectImagesMap();
      for (const [projId, imgDataUrl] of Object.entries(localImages)) {
        await uploadCloudProjectImage(projId, imgDataUrl);
      }
      return { status: 'migrated' };
    }

    // Dati già presenti nel cloud: aggiorna la cache locale
    if (Array.isArray(data.paints)) writeJson(KEYS.PAINTS, data.paints);
    if (Array.isArray(data.projects)) writeJson(KEYS.PROJECTS, data.projects);
    if (Array.isArray(data.recipes)) writeJson(KEYS.RECIPES, data.recipes);

    return { status: 'pulled' };
  }

  /* =========================================================
     AUTENTICAZIONE SUPABASE (SIGNUP / SIGNIN / SIGNOUT)
     ========================================================= */
  async function signUp(email, password) {
    const sb = initSupabaseClient();
    if (!sb) throw new Error('Client Supabase non inizializzato');
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) throw error;
    if (data?.user) {
      currentUser = data.user;
      await pullOrMigrateCloudData();
      if (onAuthStateChangeCallback) onAuthStateChangeCallback(currentUser);
    }
    return data;
  }

  async function signIn(email, password) {
    const sb = initSupabaseClient();
    if (!sb) throw new Error('Client Supabase non inizializzato');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data?.user) {
      currentUser = data.user;
      await pullOrMigrateCloudData();
      if (onAuthStateChangeCallback) onAuthStateChangeCallback(currentUser);
    }
    return data;
  }

  async function signOut() {
    const sb = initSupabaseClient();
    if (!sb) return;
    await sb.auth.signOut();
    currentUser = null;
    if (onAuthStateChangeCallback) onAuthStateChangeCallback(null);
  }

  function getCurrentUser() {
    return currentUser;
  }

  function onAuthStateChange(cb) {
    onAuthStateChangeCallback = cb;
  }

  /* =========================================================
     INIZIALIZZAZIONE & MIGRAZIONE LOCALE
     ========================================================= */
  function ensureDefaults() {
    const defaults = window.PaintLabDefaults || {};
    if (!localStorage.getItem(KEYS.PAINTS)) {
      writeJson(KEYS.PAINTS, defaults.DEFAULT_PAINTS || []);
    }
    if (!localStorage.getItem(KEYS.PROJECTS)) {
      writeJson(KEYS.PROJECTS, defaults.DEFAULT_PROJECTS || []);
    }
    if (!localStorage.getItem(KEYS.RECIPES)) {
      writeJson(KEYS.RECIPES, defaults.DEFAULT_RECIPES || []);
    }
  }

  async function migrateLegacyBase64Images() {
    if (localStorage.getItem(KEYS.MIGRATED_IDB) === '1') return;
    const projects = readJson(KEYS.PROJECTS, []);
    let changed = false;

    for (let i = 0; i < projects.length; i++) {
      const p = projects[i];
      if (p.referenceImage && typeof p.referenceImage === 'string' && p.referenceImage.startsWith('data:image')) {
        await saveLocalProjectImage(p.id, p.referenceImage);
        const { referenceImage, ...rest } = p;
        projects[i] = { ...rest, hasHdImage: true };
        changed = true;
      }
    }

    if (changed) {
      writeJson(KEYS.PROJECTS, projects);
    }
    localStorage.setItem(KEYS.MIGRATED_IDB, '1');
  }

  async function initStorage() {
    ensureDefaults();
    await openDatabase().catch(() => {});
    await migrateLegacyBase64Images();

    const sb = initSupabaseClient();
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session?.user) {
          currentUser = data.session.user;
          await pullOrMigrateCloudData();
        }
      } catch (e) {
        console.warn('Avvio offline senza sessione cloud attiva');
      }
    }
  }

  async function getStorageUsageText() {
    let localBytes = 0;
    Object.values(KEYS).forEach((k) => {
      const val = localStorage.getItem(k);
      if (val) localBytes += val.length * 2;
    });

    const imagesMap = await getAllProjectImagesMap();
    Object.values(imagesMap).forEach((dataUrl) => {
      localBytes += dataUrl.length * 2;
    });

    const kb = localBytes / 1024;
    if (kb >= 1024) return `${(kb / 1024).toFixed(2)} MB`;
    return `${kb.toFixed(0)} KB`;
  }

  async function buildFullBackupObject() {
    const projectImages = await getAllProjectImagesMap();
    return {
      version: 3,
      exportedAt: new Date().toISOString(),
      paints: readJson(KEYS.PAINTS, []),
      projects: readJson(KEYS.PROJECTS, []),
      recipes: readJson(KEYS.RECIPES, []),
      projectImages
    };
  }

  async function restoreFullBackupObject(parsed) {
    if (Array.isArray(parsed.paints)) writeJson(KEYS.PAINTS, parsed.paints);
    if (Array.isArray(parsed.projects)) writeJson(KEYS.PROJECTS, parsed.projects);
    if (Array.isArray(parsed.recipes)) writeJson(KEYS.RECIPES, parsed.recipes);

    if (parsed.projectImages && typeof parsed.projectImages === 'object') {
      for (const [projectId, dataUrl] of Object.entries(parsed.projectImages)) {
        await saveProjectImage(projectId, dataUrl);
      }
    }
    await migrateLegacyBase64Images();
    if (currentUser) {
      await pushAllDataToCloud();
    }
  }

  window.PaintLabStorage = {
    KEYS,
    initStorage,
    ensureDefaults,
    getPaints: () => readJson(KEYS.PAINTS, []),
    savePaints: (list) => {
      writeJson(KEYS.PAINTS, list);
      scheduleCloudPush();
    },
    getProjects: () => readJson(KEYS.PROJECTS, []),
    saveProjects: (list) => {
      writeJson(KEYS.PROJECTS, list);
      scheduleCloudPush();
    },
    getRecipes: () => readJson(KEYS.RECIPES, []),
    saveRecipes: (list) => {
      writeJson(KEYS.RECIPES, list);
      scheduleCloudPush();
    },
    saveProjectImage,
    getProjectImage,
    getStorageUsageText,
    buildFullBackupObject,
    restoreFullBackupObject,
    signUp,
    signIn,
    signOut,
    getCurrentUser,
    onAuthStateChange,
    syncNow: pullOrMigrateCloudData
  };
})();