// Settings, saved translations and recent history, kept in this browser only.
const KEY = 'tournure:v1';

const DEFAULTS = {
  settings: {
    dir: 'en-fr',
    context: 'everyday',
    gender: 'both',
    meaningCheck: true,
    voice: { fr: '', en: '' },
    theme: 'auto', // 'auto' follows the phone, or 'light' / 'dark'
    showExample: true, // the "See it in a message" preview under the main version
    installDismissed: false,
    // The AI writer (js/ai.js): whether its files are on this device, whether to use it,
    // whether its "Get the AI writer" card was dismissed, how long its last answer took, whether
    // it checks the sentence first, the writer's own instructions, and which model it uses.
    // model: 'e2b' or 'e4b'; '' until chosen (then the one stored, or the best for the device).
    ai: { installed: false, on: true, dismissed: false, lastMs: 0, check: true, wishes: '', model: '' },
    hiddenContexts: [], // contexts unticked in Settings
  },
  saved: [],
  history: [],
};

const clone = (v) => JSON.parse(JSON.stringify(v));

function load() {
  const base = clone(DEFAULTS);
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (data && typeof data === 'object') {
      Object.assign(base.settings, data.settings);
      base.settings.voice = { ...DEFAULTS.settings.voice, ...(data.settings?.voice || {}) };
      base.settings.ai = { ...DEFAULTS.settings.ai, ...(data.settings?.ai || {}) };
      if (Array.isArray(data.saved)) base.saved = data.saved;
      if (Array.isArray(data.history)) base.history = data.history;
    }
  } catch { /* unreadable: start fresh */ }
  return base;
}

export const state = load();

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

export function addHistory(text, dir) {
  state.history = [{ text, dir, at: Date.now() }, ...state.history.filter((h) => h.text !== text || h.dir !== dir)]
    .slice(0, 30);
  persist();
}

export function clearHistory() {
  state.history = [];
  persist();
}

export const isSaved = (src, text) => state.saved.some((s) => s.src === src && s.text === text);

/** Saves the item, or removes it if it was already saved. Returns true when now saved. */
export function toggleSaved(item) {
  const i = state.saved.findIndex((s) => s.src === item.src && s.text === item.text);
  if (i >= 0) {
    state.saved.splice(i, 1);
    persist();
    return false;
  }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  state.saved.unshift({ ...item, id, at: Date.now() });
  persist();
  return true;
}

export function removeSaved(id) {
  state.saved = state.saved.filter((s) => s.id !== id);
  persist();
}
