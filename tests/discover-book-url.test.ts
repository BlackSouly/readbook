import { describe, expect, test } from "vitest";
import {
  collectShelfEntries,
  discoverBookUrlInShelfEntries,
} from "../src/lib/wechat-read/discover-book-url.js";

describe("discoverBookUrlInShelfEntries", () => {
  test("finds the exact target book link from the shelf entries", () => {
    expect(
      discoverBookUrlInShelfEntries(
        [
          { href: "/web/reader/book-aaa", title: "别的书", coverUrl: "" },
          { href: "/web/reader/book-bbb", title: "控制愤怒", coverUrl: "" },
        ],
        "控制愤怒",
      ),
    ).toBe(
      "https://weread.qq.com/web/reader/book-bbb",
    );
  });

  test("rejects when the target title cannot be found exactly once", () => {
    expect(
      () =>
        discoverBookUrlInShelfEntries(
          [
            { href: "/web/reader/book-aaa", title: "控制愤怒", coverUrl: "" },
            { href: "/web/reader/book-bbb", title: "控制愤怒", coverUrl: "" },
          ],
          "控制愤怒",
        ),
    ).toThrow(
      /unique shelf match/i,
    );
  });

  test("collects unique shelf entries from mixed anchor data", () => {
    expect(
      collectShelfEntries([
        {
          href: "/web/reader/book-aaa",
          title: " 慢慢变富 ",
          coverUrl: "https://img.example.com/book-a.jpg",
        },
        {
          href: "https://weread.qq.com/web/reader/book-aaa",
          title: "慢慢变富",
          coverUrl: "https://img.example.com/book-a-duplicate.jpg",
        },
        {
          href: "/web/reader/book-bbb",
          title: "控制愤怒",
          coverUrl: "https://img.example.com/book-b.jpg",
        },
        { href: "/web/book/detail", title: "不是阅读页", coverUrl: "" },
      ]),
    ).toEqual([
      {
        href: "https://weread.qq.com/web/reader/book-aaa",
        title: "慢慢变富",
        coverUrl: "https://img.example.com/book-a.jpg",
      },
      {
        href: "https://weread.qq.com/web/reader/book-bbb",
        title: "控制愤怒",
        coverUrl: "https://img.example.com/book-b.jpg",
      },
    ]);
  });
});
