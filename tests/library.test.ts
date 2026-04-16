import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import {
  getBookIdFromReaderUrl,
  loadLibraryIndex,
  syncLibraryFromShelfEntries,
  updateLibraryBookSyncTime,
} from "../src/lib/wechat-read/library.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("library index", () => {
  test("derives a stable id from the WeChat Read reader URL", () => {
    expect(getBookIdFromReaderUrl("https://weread.qq.com/web/reader/861320907186fbcb861428a")).toBe(
      "861320907186fbcb861428a",
    );
  });

  test("syncs shelf books and preserves each book's last sync time", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jjband3-library-"));
    tempDirs.push(dir);
    const indexPath = path.join(dir, "library.json");

    await syncLibraryFromShelfEntries(indexPath, [
      {
        href: "https://weread.qq.com/web/reader/book-a",
        title: "慢慢变富",
        coverUrl: "https://img.example.com/book-a.jpg",
      },
    ]);
    await updateLibraryBookSyncTime(indexPath, "book-a", "2026-04-16T12:00:00.000Z");
    await syncLibraryFromShelfEntries(indexPath, [
      {
        href: "https://weread.qq.com/web/reader/book-a",
        title: "慢慢变富",
        coverUrl: "https://img.example.com/book-a.jpg",
      },
      {
        href: "https://weread.qq.com/web/reader/book-b",
        title: "控制愤怒",
        coverUrl: "https://img.example.com/book-b.jpg",
      },
    ]);

    expect(await loadLibraryIndex(indexPath)).toEqual({
      books: [
        {
          id: "book-a",
          title: "慢慢变富",
          readerUrl: "https://weread.qq.com/web/reader/book-a",
          coverUrl: "https://img.example.com/book-a.jpg",
          lastSyncedAt: "2026-04-16T12:00:00.000Z",
        },
        {
          id: "book-b",
          title: "控制愤怒",
          readerUrl: "https://weread.qq.com/web/reader/book-b",
          coverUrl: "https://img.example.com/book-b.jpg",
          lastSyncedAt: null,
        },
      ],
    });
  });
});
