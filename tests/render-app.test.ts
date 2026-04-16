import { describe, expect, test } from "vitest";
import { renderBookPage, renderShelfPage } from "../src/server/render-app.js";

describe("render pages", () => {
  test("renders the shelf page with book cards", () => {
    const html = renderShelfPage({
      books: [
        {
          id: "book-1",
          title: "控制愤怒",
          readerUrl: "https://weread.qq.com/web/reader/book-1",
          coverUrl: "https://img.example.com/book-1.jpg",
          lastSyncedAt: "2026-04-16T08:00:00.000Z",
        },
      ],
      accountName: "微信用户",
      isLoggedIn: true,
      syncMessage: "已打开登录窗口",
    });

    expect(html).toContain("我的书架");
    expect(html).toContain("控制愤怒");
    expect(html).toContain("最近同步时间");
    expect(html).toContain("/books/book-1");
    expect(html).toContain("微信用户");
    expect(html).toContain("退出登录");
    expect(html).toContain("已打开登录窗口");
    expect(html).toContain("已同步");
    expect(html).toContain("book-1.jpg");
    expect(html).toContain('placeholder="搜索书名"');
    expect(html).toContain('id="shelf-sort"');
    expect(html).toContain('<option value="recent_sync" selected>最近同步</option>');
    expect(html).toContain("右上角搜索框可以按书名实时过滤当前书架卡片");
    expect(html).toContain("data-book-card");
    expect(html).toContain("data-book-last-synced");
    expect(html).toContain("shelf-search-empty");
  });

  test("renders the shelf page in logged-out state", () => {
    const html = renderShelfPage({
      books: [],
      accountName: null,
      isLoggedIn: false,
    });

    expect(html).toContain("当前账号：未登录");
    expect(html).toContain("登录微信读书");
    expect(html).not.toContain("退出登录");
  });

  test("renders the single-book reading notes page", () => {
    const html = renderBookPage({
      book: {
        id: "book-1",
        title: "控制愤怒",
        readerUrl: "https://weread.qq.com/web/reader/book-1",
        coverUrl: "https://img.example.com/book-1.jpg",
        lastSyncedAt: "2026-04-16T08:00:00.000Z",
      },
      snapshot: {
        syncedAt: "2026-04-16T08:00:00.000Z",
        book: {
          title: "控制愤怒",
          author: "埃利斯 塔夫瑞特",
          noteCount: 2,
        },
        annotations: [
          {
            chapterTitle: "第2章 应付愤怒情绪的五大误区",
            highlightText: "但是发泄愤怒真的比不发泄好很多吗？",
            noteText: "个人觉得短时间内确实起到一点作用",
            notedAt: "2026/04/16",
          },
          {
            chapterTitle: "第2章 应付愤怒情绪的五大误区",
            highlightText: "这个策略在短期和长期会有不同结果。",
            noteText: "",
            notedAt: null,
          },
          {
            chapterTitle: "第3章 学会暂停与重建",
            highlightText: "暂停不是逃避，而是打断旧反应模式。",
            noteText: "这一章开始进入可执行的方法了",
            notedAt: "2026/04/17",
          },
        ],
      },
      syncMessage: "同步成功",
    });

    expect(html).toContain("Personal Reading Notes");
    expect(html).toContain("控制愤怒");
    expect(html).toContain("个人觉得短时间内确实起到一点作用");
    expect(html).toContain("同步成功");
    expect(html).toContain("读书笔记页");
    expect(html).toContain("我的批注");
    expect(html).toContain("返回书架");
    expect(html).toContain("同步这本书的划线和批注");
    expect(html).toContain("/books/book-1/sync");
    expect(html).not.toContain("登录微信读书");
    expect(html).toContain("chapter-group");
    expect(html).toContain("第3章 学会暂停与重建");
    expect(html).toContain("chapter-toggle");
    expect(html).toContain("2 条笔记");
  });
});
