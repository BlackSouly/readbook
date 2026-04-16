import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { syncCopiedNotes } from "../src/lib/wechat-read/sync-copied-notes.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("syncCopiedNotes", () => {
  test("imports the official copied notes into local storage", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jjband3-sync-"));
    tempDirs.push(dir);

    const result = await syncCopiedNotes({
      dataFilePath: path.join(dir, "notes.json"),
      getCopiedNotesText: async () => `《控制愤怒》

埃利斯 塔夫瑞特
2个笔记

第2章 应付愤怒情绪的五大误区

◆ 2026/04/16发表想法

个人觉得短时间内确实起到一点作用

原文：但是发泄愤怒真的比不发泄好很多吗？

◆ 但是发泄愤怒真的比不发泄好很多吗？

-- 来自微信读书`,
    });

    expect(result.summary).toEqual({
      createdCount: 1,
      updatedCount: 0,
      totalCount: 1,
    });

    const saved = JSON.parse(
      await fs.readFile(path.join(dir, "notes.json"), "utf8"),
    ) as {
      book: { title: string };
      annotations: Array<{ highlightText: string; noteText: string }>;
    };

    expect(saved.book.title).toBe("控制愤怒");
    expect(saved.annotations).toHaveLength(1);
  });

  test("updates the stored book snapshot when copied notes change", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jjband3-sync-"));
    tempDirs.push(dir);
    const dataFilePath = path.join(dir, "notes.json");

    await syncCopiedNotes({
      dataFilePath,
      getCopiedNotesText: async () => `《控制愤怒》

埃利斯 塔夫瑞特
1个笔记

第2章 应付愤怒情绪的五大误区

◆ 2026/04/16发表想法

旧批注

原文：但是发泄愤怒真的比不发泄好很多吗？

-- 来自微信读书`,
    });

    const result = await syncCopiedNotes({
      dataFilePath,
      getCopiedNotesText: async () => `《控制愤怒》

埃利斯 塔夫瑞特
1个笔记

第2章 应付愤怒情绪的五大误区

◆ 2026/04/16发表想法

新批注

原文：但是发泄愤怒真的比不发泄好很多吗？

-- 来自微信读书`,
    });

    expect(result.summary).toEqual({
      createdCount: 0,
      updatedCount: 1,
      totalCount: 1,
    });
  });
});
