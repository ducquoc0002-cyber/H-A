export const loadKnowledgeBase = async ({ url, fallbackScriptId }) => {
  const tryFetch = async () => {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  };

  const fromScript = () => {
    const el = document.getElementById(fallbackScriptId);
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || "{}");
    } catch {
      return null;
    }
  };

  try {
    return await tryFetch();
  } catch {
    const fallback = fromScript();
    if (fallback) return fallback;
    throw new Error("Không thể tải dữ liệu kiến thức.");
  }
};

