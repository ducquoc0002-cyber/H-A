import { escapeHtml, safeText } from "../utils/dom.js";

export const renderChapters = ({ chapters, container, bookmarks, activeLessonId }) => {
  if (!container) return;
  const html = (chapters || [])
    .map((ch) => {
      const lessons = Array.isArray(ch?.lessons) ? ch.lessons : [];
      const count = lessons.length;
      const lessonItems = lessons
        .map((ls) => {
          const id = safeText(ls?.id);
          const title = safeText(ls?.title);
          const isActive = id && id === activeLessonId;
          const isStar = bookmarks?.has?.(id);
          const badge = isStar ? `<span class="lessonLink__star" aria-label="Đã bookmark">★</span>` : "";
          return `
            <li>
              <button class="lessonLink ${isActive ? "lessonLink--active" : ""}" type="button" data-action="open-lesson" data-lesson-id="${escapeHtml(id)}" data-chapter-id="${escapeHtml(safeText(ch?.id))}">
                <span class="lessonLink__title">${escapeHtml(title)}</span>
                <span class="lessonLink__meta">
                  ${badge}
                  <span class="lessonLink__badge">Bài</span>
                </span>
              </button>
            </li>
          `;
        })
        .join("");

      return `
        <li class="tocItem" data-chapter-id="${escapeHtml(safeText(ch?.id))}">
          <button class="tocItem__head" type="button" data-action="toggle-chapter">
            <span class="tocItem__title">${escapeHtml(safeText(ch?.title))}</span>
            <span class="tocItem__count">${count} bài</span>
          </button>
          <ul class="tocItem__lessons">
            ${lessonItems || `<li><span class="tocItem__count">Chưa có bài.</span></li>`}
          </ul>
        </li>
      `;
    })
    .join("");

  container.innerHTML = html || `<li class="tocItem"><div class="tocItem__head"><span class="tocItem__title">Chưa có dữ liệu</span></div></li>`;
};

export const renderResults = ({ items, container, metaEl, bookmarks, query }) => {
  if (!container) return;
  const q = safeText(query);

  if (!q) {
    container.innerHTML = "";
    if (metaEl) metaEl.textContent = "Nhập từ khóa để xem kết quả.";
    return;
  }

  const html = (items || [])
    .slice(0, 40)
    .map((it) => {
      const isStar = bookmarks?.has?.(it.id);
      const badge = isStar ? `<span class="lessonLink__star" aria-label="Đã bookmark">★</span>` : "";
      return `
        <li>
          <button class="lessonLink" type="button" data-action="open-lesson" data-lesson-id="${escapeHtml(it.id)}" data-chapter-id="${escapeHtml(it.chapterId || "")}">
            <span class="lessonLink__title">${escapeHtml(it.title)}</span>
            <span class="lessonLink__meta">
              ${badge}
              <span class="lessonLink__badge">${escapeHtml(it.chapterTitle || "")}</span>
            </span>
          </button>
        </li>
      `;
    })
    .join("");

  container.innerHTML = html || `<li><span class="tocItem__count">Không có kết quả phù hợp.</span></li>`;
  if (metaEl) {
    const total = items?.length || 0;
    metaEl.textContent = total > 40 ? `Hiển thị 40/${total} kết quả.` : `${total} kết quả.`;
  }
};

export const renderLesson = ({ lesson, contentEl, titleEl, breadcrumbEl, bookmarkBtn, isBookmarked }) => {
  if (!contentEl || !titleEl) return;

  if (!lesson) {
    titleEl.textContent = "Nội dung";
    if (breadcrumbEl) breadcrumbEl.textContent = "Chọn một bài học để bắt đầu.";
    contentEl.innerHTML = `<section class="content__empty" id="emptyState">
      <p class="content__emptyTitle">Chưa có bài học nào được mở.</p>
      <p class="content__emptyText">Hãy chọn một bài ở trang trái hoặc tìm kiếm theo từ khóa.</p>
    </section>`;
    if (bookmarkBtn) bookmarkBtn.setAttribute("aria-pressed", "false");
    return;
  }

  titleEl.textContent = lesson.title || "Bài học";
  if (breadcrumbEl) breadcrumbEl.textContent = `${lesson.chapterTitle || "Chương"} → ${lesson.title || ""}`.trim();
  if (bookmarkBtn) bookmarkBtn.setAttribute("aria-pressed", isBookmarked ? "true" : "false");

  const section = (title, bodyHtml) => `
    <section class="content__section">
      <h3 class="content__sectionTitle">${escapeHtml(title)}</h3>
      ${bodyHtml}
    </section>
  `;

  const list = (items) => {
    const safeItems = Array.isArray(items) ? items : [];
    if (!safeItems.length) return `<p class="tocItem__count">Chưa có nội dung.</p>`;
    return `<ul class="content__list">${safeItems.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
  };

  const formulas = (items) => {
    const safeItems = Array.isArray(items) ? items : [];
    if (!safeItems.length) return `<p class="tocItem__count">Chưa có công thức.</p>`;
    return `<div class="content__pillRow">${safeItems
      .map((f) => `<span class="content__formula" title="Công thức">${escapeHtml(f)}</span>`)
      .join("")}</div>`;
  };

  contentEl.innerHTML = `
    <article class="lesson" data-chapter-id="${escapeHtml(safeText(lesson.chapterId))}" aria-label="Bài học">
      ${[
        section("Kiến thức trọng tâm", list(lesson.corePoints)),
        section("Công thức & phản ứng", formulas(lesson.formulas)),
        section("Kiến thức mở rộng", list(lesson.extended))
      ].join("")}
    </article>
  `;
};

