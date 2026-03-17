import { normalizeText, safeText } from "../utils/dom.js";

const arrify = (value) => {
  if (Array.isArray(value)) return value.map(safeText).filter(Boolean);
  if (value == null) return [];
  return [safeText(value)].filter(Boolean);
};

const toSlug = (value) =>
  normalizeText(value)
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const fromNewSchema = (raw) => {
  const items = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : null;
  if (!items) return null;

  return items
    .map((it) => {
      const chapterTitle = safeText(it?.chapter);
      const topic = safeText(it?.topic);
      const id = safeText(it?.id) || `${toSlug(chapterTitle)}__${toSlug(topic)}`;
      return {
        chapterId: toSlug(chapterTitle) || "chuong",
        chapterTitle,
        id,
        title: topic || safeText(it?.title),
        keywords: arrify(it?.keywords),
        corePoints: arrify(it?.core_content),
        formulas: arrify(it?.formulas),
        extended: arrify(it?.extended_knowledge)
      };
    })
    .filter((l) => l.id && l.title);
};

const fromLegacySchema = (kb) =>
  (kb?.chapters || []).reduce((acc, ch) => {
    const lessons = (ch?.lessons || []).map((ls) => ({
      chapterId: safeText(ch?.id) || toSlug(safeText(ch?.title)) || "chuong",
      chapterTitle: safeText(ch?.title),
      id: safeText(ls?.id),
      title: safeText(ls?.title),
      keywords: Array.isArray(ls?.keywords) ? ls.keywords.map(safeText) : [],
      corePoints: Array.isArray(ls?.corePoints) ? ls.corePoints.map(safeText) : [],
      formulas: Array.isArray(ls?.formulas) ? ls.formulas.map(safeText) : [],
      extended: Array.isArray(ls?.extended) ? ls.extended.map(safeText) : []
    }));
    return acc.concat(lessons);
  }, []);

const buildSearchText = (lesson) => {
  const parts = [
    lesson.chapterTitle,
    lesson.title,
    lesson.keywords.join(" "),
    lesson.corePoints.join(" "),
    lesson.formulas.join(" "),
    lesson.extended.join(" ")
  ];
  return normalizeText(parts.join(" "));
};

const buildChapters = (lessons) =>
  lessons.reduce((acc, l) => {
    const existing = acc.find((x) => x.id === l.chapterId);
    if (existing) existing.lessons.push({ id: l.id, title: l.title });
    else acc.push({ id: l.chapterId, title: l.chapterTitle || "Chương", lessons: [{ id: l.id, title: l.title }] });
    return acc;
  }, []);

export const buildIndex = (kb) => {
  const lessons = (fromNewSchema(kb) || fromLegacySchema(kb)).filter((l) => l.id && l.title);
  const byId = lessons.reduce((m, l) => {
    m.set(l.id, l);
    return m;
  }, new Map());

  const order = lessons.map((l) => l.id);

  const searchable = lessons.map((l) => ({
    id: l.id,
    title: l.title,
    chapterTitle: l.chapterTitle,
    chapterId: l.chapterId,
    searchText: buildSearchText(l)
  }));

  const chapters = buildChapters(lessons);

  return { lessons, byId, order, searchable, chapters };
};

