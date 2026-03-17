const KEY = {
  bookmarks: "chem12.bookmarks",
  lastLessonId: "chem12.lastLessonId",
  showBookmarksOnly: "chem12.showBookmarksOnly",
  history: "chem12.history"
};

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota / privacy mode
  }
};

export const Storage = {
  getBookmarks: () => new Set(readJson(KEY.bookmarks, [])),
  setBookmarks: (set) => writeJson(KEY.bookmarks, Array.from(set)),

  getLastLessonId: () => {
    try {
      return localStorage.getItem(KEY.lastLessonId) || "";
    } catch {
      return "";
    }
  },
  setLastLessonId: (id) => {
    try {
      localStorage.setItem(KEY.lastLessonId, String(id || ""));
    } catch {
      // ignore
    }
  },

  getShowBookmarksOnly: () => {
    try {
      return localStorage.getItem(KEY.showBookmarksOnly) === "1";
    } catch {
      return false;
    }
  },
  setShowBookmarksOnly: (value) => {
    try {
      localStorage.setItem(KEY.showBookmarksOnly, value ? "1" : "0");
    } catch {
      // ignore
    }
  },

  getHistory: () => readJson(KEY.history, []),
  setHistory: (items) => writeJson(KEY.history, Array.isArray(items) ? items : []),
  pushHistory: (lessonId, { limit = 30 } = {}) => {
    const id = String(lessonId || "");
    if (!id) return;
    const prev = readJson(KEY.history, []);
    const next = [id].concat((Array.isArray(prev) ? prev : []).filter((x) => String(x) !== id)).slice(0, limit);
    writeJson(KEY.history, next);
  }
};

