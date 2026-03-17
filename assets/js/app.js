import { $, normalizeText } from "./utils/dom.js";
import { Storage } from "./utils/storage.js";
import { loadKnowledgeBase } from "./kb/loader.js";
import { buildIndex } from "./kb/indexer.js";
import { renderChapters, renderResults, renderLesson } from "./ui/render.js";

const state = {
  kb: null,
  index: null,
  bookmarks: new Set(),
  activeLessonId: "",
  query: "",
  showBookmarksOnly: false
};

const els = {
  book: null,
  chapters: null,
  results: null,
  resultsMeta: null,
  q: null,
  breadcrumb: null,
  lessonTitle: null,
  content: null,
  bookmarkBtn: null,
  toggleBookmarksBtn: null
};

const withFlip = (dir, fn) => {
  if (!els.book) return fn();
  const cls = dir === "next" ? "book--flipNext" : "book--flipPrev";
  els.book.classList.remove("book--flipNext", "book--flipPrev");
  // force reflow for reliable animation restart
  void els.book.offsetWidth;
  els.book.classList.add(cls);
  fn();
  window.setTimeout(() => els.book?.classList?.remove(cls), 560);
};

const setActiveLesson = (lessonId, { flip } = { flip: "next" }) => {
  const id = String(lessonId || "");
  const lesson = state.index?.byId?.get?.(id);
  if (!lesson) return;

  state.activeLessonId = id;
  Storage.setLastLessonId(id);
  Storage.pushHistory(id);

  const isBookmarked = state.bookmarks.has(id);
  withFlip(flip, () => {
    renderLesson({
      lesson,
      contentEl: els.content,
      titleEl: els.lessonTitle,
      breadcrumbEl: els.breadcrumb,
      bookmarkBtn: els.bookmarkBtn,
      isBookmarked
    });
  });

  renderChapters({
    chapters: state.index?.chapters || [],
    container: els.chapters,
    bookmarks: state.bookmarks,
    activeLessonId: state.activeLessonId
  });
};

const getVisibleLessons = () => {
  const lessons = state.index?.lessons || [];
  if (!state.showBookmarksOnly) return lessons;
  return lessons.filter((l) => state.bookmarks.has(l.id));
};

const runSearch = (q) => {
  state.query = String(q || "");
  const query = normalizeText(state.query);
  const searchable = state.index?.searchable || [];

  const visibleIds = new Set(getVisibleLessons().map((l) => l.id));

  const tokens = query ? query.split(/\s+/g).filter(Boolean) : [];

  const scoreOf = (it) => {
    const title = normalizeText(it.title);
    const chapter = normalizeText(it.chapterTitle);
    const text = it.searchText;

    return tokens.reduce((score, t) => {
      if (!t) return score;
      if (title === t) return score + 120;
      if (title.startsWith(t)) return score + 80;
      if (title.includes(t)) return score + 55;
      if (chapter.includes(t)) return score + 20;
      if (text.includes(t)) return score + 10;
      return score;
    }, 0);
  };

  const items = query
    ? searchable
        .filter((it) => visibleIds.has(it.id))
        .map((it) => ({ it, score: scoreOf(it) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ it }) => ({
          id: it.id,
          title: it.title,
          chapterTitle: it.chapterTitle,
          chapterId: it.chapterId
        }))
    : [];

  renderResults({
    items,
    container: els.results,
    metaEl: els.resultsMeta,
    bookmarks: state.bookmarks,
    query: state.query
  });
};

const toggleBookmarkForActive = () => {
  const id = state.activeLessonId;
  if (!id) return;
  if (state.bookmarks.has(id)) state.bookmarks.delete(id);
  else state.bookmarks.add(id);

  Storage.setBookmarks(state.bookmarks);

  const lesson = state.index?.byId?.get?.(id);
  renderLesson({
    lesson,
    contentEl: els.content,
    titleEl: els.lessonTitle,
    breadcrumbEl: els.breadcrumb,
    bookmarkBtn: els.bookmarkBtn,
    isBookmarked: state.bookmarks.has(id)
  });

  renderChapters({
    chapters: state.index?.chapters || [],
    container: els.chapters,
    bookmarks: state.bookmarks,
    activeLessonId: state.activeLessonId
  });
  runSearch(state.query);
};

const setShowBookmarksOnly = (value) => {
  state.showBookmarksOnly = Boolean(value);
  Storage.setShowBookmarksOnly(state.showBookmarksOnly);
  if (els.toggleBookmarksBtn) els.toggleBookmarksBtn.setAttribute("aria-pressed", state.showBookmarksOnly ? "true" : "false");
  renderChapters({
    chapters: state.index?.chapters || [],
    container: els.chapters,
    bookmarks: state.bookmarks,
    activeLessonId: state.activeLessonId
  });
  runSearch(state.query);
};

const goSibling = (dir) => {
  const order = state.index?.order || [];
  if (!order.length) return;
  const cur = state.activeLessonId;
  const idx = order.indexOf(cur);
  const nextIdx = dir === "next" ? Math.min(order.length - 1, Math.max(0, idx) + 1) : Math.max(0, (idx < 0 ? 0 : idx) - 1);
  const nextId = order[nextIdx];
  if (!nextId || nextId === cur) return;
  setActiveLesson(nextId, { flip: dir });
};

const onClick = (e) => {
  const btn = e.target?.closest?.("[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  if (!action) return;

  if (action === "toggle-chapter") {
    const item = btn.closest(".tocItem");
    if (item) item.classList.toggle("tocItem--open");
    return;
  }

  if (action === "open-lesson") {
    const id = btn.getAttribute("data-lesson-id");
    setActiveLesson(id, { flip: "next" });
    return;
  }

  if (action === "toggle-bookmark") {
    toggleBookmarkForActive();
    return;
  }

  if (action === "toggle-bookmarks") {
    setShowBookmarksOnly(!state.showBookmarksOnly);
    return;
  }

  if (action === "clear-search") {
    if (els.q) els.q.value = "";
    runSearch("");
    return;
  }

  if (action === "next") {
    goSibling("next");
    return;
  }

  if (action === "prev") {
    goSibling("prev");
  }
};

const onInput = (e) => {
  if (e.target !== els.q) return;
  runSearch(els.q?.value || "");
};

const hydrateDom = () => {
  els.book = $(".book");
  els.chapters = $("#chapters");
  els.results = $("#results");
  els.resultsMeta = $("#resultsMeta");
  els.q = $("#q");
  els.breadcrumb = $("#breadcrumb");
  els.lessonTitle = $("#lessonTitle");
  els.content = $("#content");
  els.bookmarkBtn = document.querySelector('[data-action="toggle-bookmark"]');
  els.toggleBookmarksBtn = document.querySelector('[data-action="toggle-bookmarks"]');
};

const init = async () => {
  hydrateDom();
  if (!els.chapters || !els.content) return;

  state.bookmarks = Storage.getBookmarks();
  state.showBookmarksOnly = Storage.getShowBookmarksOnly();
  if (els.toggleBookmarksBtn) els.toggleBookmarksBtn.setAttribute("aria-pressed", state.showBookmarksOnly ? "true" : "false");

  try {
    state.kb = await loadKnowledgeBase({ url: "./assets/data/chem12.json", fallbackScriptId: "kb-fallback" });
    state.index = buildIndex(state.kb);
  } catch (err) {
    renderLesson({
      lesson: null,
      contentEl: els.content,
      titleEl: els.lessonTitle,
      breadcrumbEl: els.breadcrumb,
      bookmarkBtn: els.bookmarkBtn,
      isBookmarked: false
    });
    if (els.resultsMeta) els.resultsMeta.textContent = "Không thể tải dữ liệu. Hãy mở trang bằng server tĩnh.";
    return;
  }

  renderChapters({
    chapters: state.index?.chapters || [],
    container: els.chapters,
    bookmarks: state.bookmarks,
    activeLessonId: ""
  });

  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput, { passive: true });

  const lastId = Storage.getLastLessonId();
  if (lastId && state.index.byId.has(lastId)) {
    setActiveLesson(lastId, { flip: "next" });
  }
};

init();

