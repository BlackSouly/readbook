import { describe, expect, test } from "vitest";
import { normalizePersonalAnnotations } from "../src/lib/wechat-read/personal-annotations.js";

describe("normalizePersonalAnnotations", () => {
  test("keeps only the logged-in user's personal highlights and notes", () => {
    const result = normalizePersonalAnnotations({
      book: {
        bookId: "book-1",
        title: "控制愤怒",
        author: "作者A",
        coverUrl: "https://example.com/cover.jpg",
      },
      annotations: [
        {
          annotationId: "mine-1",
          chapterTitle: "第一章",
          highlightText: "但是发泄愤怒真的比不发泄愤怒好很多吗？",
          noteText: "个人认为短时间内确实起到一点作用",
          highlightedAt: "2026-04-16T08:00:00Z",
          updatedAt: "2026-04-16T08:01:00Z",
          ownerUserId: "user-1",
          viewerUserId: "user-1",
          isMine: true,
          source: "personal",
        },
        {
          annotationId: "other-1",
          chapterTitle: "第一章",
          highlightText: "他人的划线",
          noteText: "他人的批注",
          highlightedAt: "2026-04-16T08:00:00Z",
          updatedAt: "2026-04-16T08:01:00Z",
          ownerUserId: "user-2",
          viewerUserId: "user-1",
          isMine: false,
          source: "community",
        },
      ],
    });

    expect(result.book.title).toBe("控制愤怒");
    expect(result.annotations).toEqual([
      {
        annotationId: "mine-1",
        chapterTitle: "第一章",
        highlightText: "但是发泄愤怒真的比不发泄愤怒好很多吗？",
        noteText: "个人认为短时间内确实起到一点作用",
        highlightedAt: "2026-04-16T08:00:00Z",
        updatedAt: "2026-04-16T08:01:00Z",
      },
    ]);
  });
});
