import type { LibraryBook } from "../lib/wechat-read/library.js";
import type { StoredCopiedNotes } from "../lib/wechat-read/sync-copied-notes.js";

export type RenderShelfPageInput = {
  books: LibraryBook[];
  accountName: string | null;
  isLoggedIn: boolean;
  syncMessage?: string;
  syncError?: string;
};

export type RenderBookPageInput = {
  book: LibraryBook;
  snapshot: StoredCopiedNotes | null;
  syncMessage?: string;
  syncError?: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatSyncTime(value: string | null | undefined): string {
  if (!value) {
    return "未同步";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderStatus(syncMessage?: string, syncError?: string): string {
  if (syncError) {
    return `<div class="status error">${escapeHtml(syncError)}</div>`;
  }

  if (syncMessage) {
    return `<div class="status success">${escapeHtml(syncMessage)}</div>`;
  }

  return "";
}

function renderShelfSyncStatus(book: LibraryBook): string {
  if (!book.lastSyncedAt) {
    return `<span class="status-chip pending">未同步</span>`;
  }

  return `<span class="status-chip synced">已同步</span>`;
}

function renderBaseLayout(title: string, body: string): string {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #efe4d1;
        --paper: #fffaf1;
        --paper-strong: #fffdf7;
        --ink: #22170f;
        --muted: #756557;
        --accent: #b5522d;
        --accent-soft: #f0d4c3;
        --line: #ddccb9;
        --shadow: rgba(78, 51, 32, 0.09);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "Georgia", "Noto Serif SC", serif;
        background:
          radial-gradient(circle at top, rgba(255, 248, 232, 0.95), transparent 34%),
          linear-gradient(180deg, #f5ecdc 0%, var(--bg) 100%);
        color: var(--ink);
      }
      a { color: inherit; text-decoration: none; }
      main {
        max-width: 1120px;
        margin: 0 auto;
        padding: 32px 20px 64px;
      }
      .hero, .panel, .notes-shell, .card, .entry-body, .empty {
        background: rgba(255, 250, 241, 0.9);
        border: 1px solid var(--line);
        box-shadow: 0 18px 50px var(--shadow);
      }
      .hero {
        border-radius: 28px;
        padding: 28px;
      }
      .hero-header {
        display: flex;
        justify-content: space-between;
        align-items: start;
        gap: 16px;
      }
      .hero-actions {
        display: flex;
        justify-content: end;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .hero-actions form {
        margin-top: 0;
      }
      .eyebrow {
        font-size: 13px;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: var(--muted);
        margin-bottom: 10px;
      }
      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      h1, h2 {
        margin: 0;
      }
      h1 {
        font-size: 48px;
        line-height: 1.08;
      }
      .subtitle, .helper, .chapter, .panel-title, .card-meta, .book-stat-label, .notes-subtitle {
        color: var(--muted);
      }
      .intro {
        max-width: 700px;
        line-height: 1.8;
        margin: 16px 0 0;
        color: #5f5147;
      }
      .status {
        margin-top: 18px;
        padding: 12px 14px;
        border-radius: 14px;
      }
      .success { background: #f9e5d8; color: #6e2f14; }
      .error { background: #ffe3e1; color: #8e221f; }
      .button-row, .book-meta, .card-grid, .entries {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .search-panel {
        margin-top: 0;
      }
      .sort-panel {
        margin-top: 0;
      }
      .search-input {
        width: 240px;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 12px 16px;
        background: rgba(255, 253, 247, 0.96);
        color: var(--ink);
        font-size: 14px;
        font-family: inherit;
      }
      .sort-select {
        width: 150px;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 12px 16px;
        background: rgba(255, 253, 247, 0.96);
        color: var(--ink);
        font-size: 14px;
        font-family: inherit;
      }
      .book-meta {
        margin-top: 18px;
      }
      .book-pill {
        display: inline-flex;
        align-items: center;
        padding: 8px 12px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: rgba(255, 253, 247, 0.9);
        font-size: 13px;
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-top: 22px;
      }
      .stat, .panel {
        background: rgba(255, 253, 247, 0.92);
        border-radius: 22px;
        padding: 16px 18px;
      }
      .book-stat-label {
        font-size: 12px;
        margin-bottom: 8px;
      }
      .book-stat-value {
        font-size: 26px;
      }
      .panel {
        margin-top: 22px;
      }
      .panel-title {
        font-size: 13px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        margin-bottom: 10px;
      }
      form { margin-top: 14px; }
      button {
        border: 0;
        border-radius: 999px;
        padding: 14px 20px;
        background: var(--accent);
        color: white;
        font-size: 16px;
        cursor: pointer;
      }
      .secondary {
        background: transparent;
        color: var(--accent);
        border: 1px solid var(--accent);
      }
      .helper {
        font-size: 13px;
        line-height: 1.6;
      }
      .card-grid {
        margin-top: 28px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      }
      .card {
        border-radius: 24px;
        padding: 18px;
        display: grid;
        gap: 12px;
        transition: transform 120ms ease, box-shadow 120ms ease;
      }
      .card-cover {
        aspect-ratio: 3 / 4;
        width: 100%;
        border-radius: 18px;
        overflow: hidden;
        background:
          linear-gradient(180deg, rgba(246, 225, 205, 0.9), rgba(224, 195, 165, 0.9));
        border: 1px solid var(--line);
      }
      .card-cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .card-cover-fallback {
        width: 100%;
        height: 100%;
        display: grid;
        place-items: center;
        color: #7d5e4a;
        font-size: 14px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .card:hover {
        transform: translateY(-2px);
        box-shadow: 0 24px 56px rgba(78, 51, 32, 0.12);
      }
      .card-topline {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      .card-title {
        font-size: 24px;
        line-height: 1.24;
      }
      .card-meta {
        font-size: 14px;
        line-height: 1.6;
      }
      .status-chip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        padding: 6px 10px;
        font-size: 12px;
        border: 1px solid currentColor;
        white-space: nowrap;
      }
      .status-chip.pending {
        color: #8b5a2b;
        background: #fff2df;
      }
      .status-chip.synced {
        color: #6e2f14;
        background: #f9e5d8;
      }
      .card-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--accent);
        font-size: 14px;
      }
      .search-empty {
        margin-top: 28px;
      }
      .notes-shell {
        margin-top: 28px;
        border-radius: 28px;
        padding: 28px;
      }
      .notes-header {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: end;
        padding-bottom: 18px;
        border-bottom: 1px solid var(--line);
      }
      .notes-title {
        font-size: 28px;
        margin: 0;
      }
      .entries {
        margin-top: 24px;
        display: grid;
        gap: 22px;
      }
      .chapter-group {
        border-radius: 22px;
        border: 1px solid var(--line);
        background: rgba(255, 253, 247, 0.78);
        box-shadow: 0 12px 32px rgba(78, 51, 32, 0.06);
      }
      .chapter-group[open] {
        background: rgba(255, 253, 247, 0.9);
      }
      .chapter-toggle {
        list-style: none;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 18px 20px;
        cursor: pointer;
      }
      .chapter-toggle::-webkit-details-marker {
        display: none;
      }
      .chapter-toggle::marker {
        content: "";
      }
      .chapter-toggle-main {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      .chapter-group-line {
        width: 42px;
        height: 1px;
        background: var(--line);
        flex-shrink: 0;
      }
      .chapter-group-title {
        font-size: 16px;
        color: var(--muted);
        letter-spacing: 0.04em;
      }
      .chapter-count {
        display: inline-flex;
        align-items: center;
        padding: 6px 10px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: #f8efe3;
        color: var(--muted);
        font-size: 12px;
        white-space: nowrap;
      }
      .chapter-group-entries {
        display: grid;
        gap: 22px;
        padding: 0 20px 20px;
      }
      .entry {
        display: grid;
        grid-template-columns: 28px minmax(0, 1fr);
        gap: 16px;
        align-items: start;
      }
      .entry-rail {
        display: flex;
        justify-content: center;
        position: relative;
        min-height: 100%;
      }
      .entry-rail::after {
        content: "";
        position: absolute;
        top: 14px;
        bottom: -22px;
        width: 1px;
        background: var(--line);
      }
      .entry:last-child .entry-rail::after {
        display: none;
      }
      .entry-dot {
        width: 11px;
        height: 11px;
        border-radius: 999px;
        background: var(--accent);
        box-shadow: 0 0 0 5px var(--accent-soft);
        margin-top: 8px;
        position: relative;
        z-index: 1;
      }
      .entry-body, .empty {
        border-radius: 22px;
        padding: 20px;
      }
      .entry-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12px;
        color: var(--muted);
      }
      .entry-meta span {
        padding: 6px 10px;
        border-radius: 999px;
        background: #f8efe3;
        border: 1px solid var(--line);
      }
      .highlight {
        margin: 14px 0 0;
        padding: 0 0 0 18px;
        border-left: 4px solid #d8b08b;
        font-size: 24px;
        line-height: 1.75;
        color: #2f2117;
      }
      .note-block {
        margin-top: 18px;
        padding: 16px 18px;
        border-radius: 18px;
        background: linear-gradient(180deg, #fff7eb, #fbefe2);
        border: 1px solid #ecd5c2;
      }
      .note-label {
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--muted);
        margin-bottom: 10px;
      }
      .note {
        line-height: 1.7;
        font-size: 16px;
      }
      .top-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--accent);
        margin-bottom: 14px;
      }
      @media (max-width: 840px) {
        .hero-header {
          flex-direction: column;
          align-items: start;
        }
        .hero-actions {
          width: 100%;
          justify-content: start;
          flex-wrap: wrap;
        }
        .stats {
          grid-template-columns: 1fr;
        }
        .notes-header {
          flex-direction: column;
          align-items: start;
        }
      }
      @media (max-width: 640px) {
        main {
          padding: 18px 14px 48px;
        }
        .hero, .notes-shell, .panel, .card {
          padding: 20px;
          border-radius: 22px;
        }
        h1 {
          font-size: 34px;
        }
        .card-title, .notes-title {
          font-size: 24px;
        }
        .highlight {
          font-size: 20px;
          line-height: 1.65;
        }
        .entry {
          grid-template-columns: 20px minmax(0, 1fr);
          gap: 12px;
        }
        .chapter-toggle {
          padding: 16px;
          align-items: start;
        }
        .chapter-group-entries {
          padding: 0 16px 16px;
        }
      }
    </style>
  </head>
  <body>
    <main>
      ${body}
    </main>
  </body>
</html>`;
}

export function renderShelfPage(input: RenderShelfPageInput): string {
  const cards =
    input.books.length === 0
      ? `<div class="empty">还没有识别到书架里的书。先点击“登录微信读书”，登录完成后刷新页面，系统会自动读取你的书架并生成卡片。</div>`
      : input.books
          .map(
            (book) => `
              <a class="card" href="/books/${encodeURIComponent(book.id)}" data-book-card data-book-title="${escapeHtml(book.title.toLowerCase())}">
                <div hidden data-book-last-synced="${escapeHtml(book.lastSyncedAt ?? "")}"></div>
                <div class="card-cover">
                  ${
                    book.coverUrl
                      ? `<img src="${escapeHtml(book.coverUrl)}" alt="${escapeHtml(book.title)} 封面" loading="lazy" />`
                      : `<div class="card-cover-fallback">WeRead</div>`
                  }
                </div>
                <div class="card-topline">
                  <div class="eyebrow">Book Card</div>
                  ${renderShelfSyncStatus(book)}
                </div>
                <div class="card-title">${escapeHtml(book.title)}</div>
                <div class="card-meta">最近同步时间：${escapeHtml(formatSyncTime(book.lastSyncedAt))}</div>
                <div class="card-link">进入读书笔记页 →</div>
              </a>
            `,
          )
          .join("");

  return renderBaseLayout(
    "微信读书书架",
    `
      <section class="hero">
        <div class="hero-header">
          <div>
            <div class="eyebrow">WeChat Read Shelf</div>
            <h1>我的书架</h1>
          </div>
          <div class="hero-actions">
            <div class="sort-panel">
              <label class="visually-hidden" for="shelf-sort">书架排序</label>
              <select id="shelf-sort" class="sort-select">
                <option value="recent_sync" selected>最近同步</option>
                <option value="unsynced_first">未同步优先</option>
                <option value="title">书名</option>
              </select>
            </div>
            <div class="search-panel">
              <label class="visually-hidden" for="shelf-search">书架搜索</label>
              <input
                id="shelf-search"
                class="search-input"
                type="search"
                placeholder="搜索书名"
                autocomplete="off"
              />
            </div>
            ${
              input.isLoggedIn
                ? `
                  <form method="post" action="/logout">
                    <button type="submit" class="secondary">退出登录</button>
                  </form>
                `
                : `
                  <form method="post" action="/login">
                    <button type="submit" class="secondary">登录微信读书</button>
                  </form>
                `
            }
          </div>
        </div>
        <div class="subtitle">登录后自动识别书架里的书，并整理成可进入的笔记卡片。</div>
        <p class="intro">这里是多本书的前置页。系统会自动读取你当前微信读书账号的书架，把识别到的书整理成卡片；点击任意一本书，就进入它自己的读书笔记页。</p>
        <div class="book-meta">
          <div class="book-pill">识别到 ${input.books.length} 本书</div>
          <div class="book-pill">当前账号：${escapeHtml(input.accountName ?? "未登录")}</div>
        </div>
        <div class="helper">右上角搜索框可以按书名实时过滤当前书架卡片，不会触发新的同步或网络请求。</div>
        ${renderStatus(input.syncMessage, input.syncError)}
        <section class="panel">
          <div class="panel-title">账号状态</div>
          ${
            input.isLoggedIn
              ? `
                <div class="helper">当前已登录微信读书账号：${escapeHtml(input.accountName ?? "微信用户")}。右上角可直接退出登录。</div>
              `
              : `
                <div class="helper">当前未登录。右上角可打开微信读书登录窗口，登录完成后刷新本页，书架会自动更新。</div>
              `
          }
        </section>
      </section>
      <section class="card-grid">
        ${cards}
      </section>
      <div class="empty search-empty" id="shelf-search-empty" hidden>没有找到匹配的书。换个关键词试试。</div>
      <script>
        (() => {
          const searchInput = document.getElementById("shelf-search");
          const sortSelect = document.getElementById("shelf-sort");
          const cards = Array.from(document.querySelectorAll("[data-book-card]"));
          const grid = document.querySelector(".card-grid");
          const emptyState = document.getElementById("shelf-search-empty");
          if (
            !(searchInput instanceof HTMLInputElement) ||
            !(sortSelect instanceof HTMLSelectElement) ||
            !(grid instanceof HTMLElement) ||
            !emptyState
          ) {
            return;
          }

          const compareCards = (left, right) => {
            const mode = sortSelect.value;
            const leftTitle = (left.getAttribute("data-book-title") ?? "").toLowerCase();
            const rightTitle = (right.getAttribute("data-book-title") ?? "").toLowerCase();
            const leftSynced = left.querySelector("[data-book-last-synced]")?.getAttribute("data-book-last-synced") ?? "";
            const rightSynced = right.querySelector("[data-book-last-synced]")?.getAttribute("data-book-last-synced") ?? "";
            const leftTime = leftSynced ? Date.parse(leftSynced) : Number.NaN;
            const rightTime = rightSynced ? Date.parse(rightSynced) : Number.NaN;
            const leftHasSync = Number.isFinite(leftTime);
            const rightHasSync = Number.isFinite(rightTime);

            if (mode === "title") {
              return leftTitle.localeCompare(rightTitle, "zh-CN");
            }

            if (mode === "unsynced_first") {
              if (leftHasSync !== rightHasSync) {
                return leftHasSync ? 1 : -1;
              }
              if (leftHasSync && rightHasSync && leftTime !== rightTime) {
                return rightTime - leftTime;
              }
              return leftTitle.localeCompare(rightTitle, "zh-CN");
            }

            if (leftHasSync !== rightHasSync) {
              return leftHasSync ? -1 : 1;
            }
            if (leftHasSync && rightHasSync && leftTime !== rightTime) {
              return rightTime - leftTime;
            }
            return leftTitle.localeCompare(rightTitle, "zh-CN");
          };

          const applySearch = () => {
            const query = searchInput.value.trim().toLowerCase();
            const sortedCards = [...cards].sort(compareCards);
            for (const card of sortedCards) {
              grid.appendChild(card);
            }
            let visibleCount = 0;

            for (const card of sortedCards) {
              const title = (card.getAttribute("data-book-title") ?? "").toLowerCase();
              const visible = !query || title.includes(query);
              card.toggleAttribute("hidden", !visible);
              if (visible) {
                visibleCount += 1;
              }
            }

            emptyState.toggleAttribute("hidden", visibleCount !== 0 || query.length === 0);
          };

          searchInput.addEventListener("input", applySearch);
          sortSelect.addEventListener("change", applySearch);
          applySearch();
        })();
      </script>
    `,
  );
}

function renderAnnotationMeta(
  annotation: StoredCopiedNotes["annotations"][number],
  index: number,
): string {
  return [
    `笔记 ${index + 1}`,
    annotation.notedAt ? `批注于 ${annotation.notedAt}` : "仅划线",
  ]
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join("");
}

function groupAnnotationsByChapter(snapshot: StoredCopiedNotes) {
  const groups: Array<{
    chapterTitle: string;
    annotations: Array<StoredCopiedNotes["annotations"][number]>;
  }> = [];

  for (const annotation of snapshot.annotations) {
    const previousGroup = groups[groups.length - 1];
    if (previousGroup && previousGroup.chapterTitle === annotation.chapterTitle) {
      previousGroup.annotations.push(annotation);
      continue;
    }

    groups.push({
      chapterTitle: annotation.chapterTitle,
      annotations: [annotation],
    });
  }

  return groups;
}

function renderAnnotations(snapshot: StoredCopiedNotes | null): string {
  if (!snapshot || snapshot.annotations.length === 0) {
    return `<div class="empty">这本书还没有同步内容。点击上方“同步这本书的划线和批注”后，这里会生成对应的读书笔记流。</div>`;
  }

  let noteIndex = 0;

  return groupAnnotationsByChapter(snapshot)
    .map((group) => {
      const entries = group.annotations
        .map((annotation) => {
          noteIndex += 1;

          return `
            <article class="entry">
              <div class="entry-rail">
                <div class="entry-dot"></div>
              </div>
              <div class="entry-body">
                <div class="entry-meta">${renderAnnotationMeta(annotation, noteIndex - 1)}</div>
                <blockquote class="highlight">${escapeHtml(annotation.highlightText)}</blockquote>
                <div class="note-block">
                  <div class="note-label">我的批注</div>
                  <div class="note">${escapeHtml(annotation.noteText || "这条划线还没有批注。")}</div>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      return `
        <details class="chapter-group" open>
          <summary class="chapter-toggle">
            <div class="chapter-toggle-main">
              <div class="chapter-group-line"></div>
              <div class="chapter-group-title">${escapeHtml(group.chapterTitle)}</div>
            </div>
            <div class="chapter-count">${group.annotations.length} 条笔记</div>
          </summary>
          <div class="chapter-group-entries">
            ${entries}
          </div>
        </details>
      `;
    })
    .join("");
}

export function renderBookPage(input: RenderBookPageInput): string {
  const title = input.snapshot?.book.title ?? input.book.title;
  const subtitle = input.snapshot?.book.author ?? "个人划线与批注同步";
  const noteSummary = input.snapshot
    ? `${input.snapshot.annotations.length} 条已整理笔记`
    : "等待首次同步";
  const sourceSummary = input.snapshot
    ? `微信读书导出共 ${input.snapshot.book.noteCount} 条`
    : "同步后自动生成";
  const syncTime = formatSyncTime(input.snapshot?.syncedAt ?? input.book.lastSyncedAt);

  return renderBaseLayout(
    title,
    `
      <a class="top-link" href="/">← 返回书架</a>
      <section class="hero">
        <div class="eyebrow">Personal Reading Notes</div>
        <h1>${escapeHtml(title)}</h1>
        <div class="subtitle">${escapeHtml(subtitle)}</div>
        <p class="intro">这一页只展示当前这本书的划线和批注。你可以在这里同步最新内容，也可以随时返回书架切到别的书。</p>
        <div class="book-meta">
          <div class="book-pill">当前书名：${escapeHtml(input.book.title)}</div>
          <div class="book-pill">最近同步：${escapeHtml(syncTime)}</div>
        </div>
        <div class="stats">
          <div class="stat">
            <div class="book-stat-label">已整理笔记</div>
            <div class="book-stat-value">${escapeHtml(noteSummary)}</div>
          </div>
          <div class="stat">
            <div class="book-stat-label">导出记录</div>
            <div class="book-stat-value">${escapeHtml(sourceSummary)}</div>
          </div>
          <div class="stat">
            <div class="book-stat-label">阅读状态</div>
            <div class="book-stat-value">${input.snapshot ? "已同步" : "待同步"}</div>
          </div>
        </div>
        ${renderStatus(input.syncMessage, input.syncError)}
        <section class="panel">
          <div class="panel-title">当前书工具</div>
          <form method="post" action="/books/${encodeURIComponent(input.book.id)}/sync">
            <button type="submit">同步这本书的划线和批注</button>
          </form>
          <div class="helper">同步过程在后台静默执行。登录和退出登录只在书架首页管理。</div>
        </section>
      </section>
      <section class="notes-shell">
        <div class="notes-header">
          <div>
            <div class="eyebrow">Reading Stream</div>
            <h2 class="notes-title">读书笔记页</h2>
            <div class="notes-subtitle">按同步结果整理这本书的划线原文与个人批注。</div>
          </div>
          <div class="card-meta">最后同步时间：${escapeHtml(syncTime)}</div>
        </div>
        <div class="entries">
          ${renderAnnotations(input.snapshot)}
        </div>
      </section>
    `,
  );
}
