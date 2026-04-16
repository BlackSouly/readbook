import { describe, expect, test } from "vitest";
import { parseCopiedNotesText } from "../src/lib/wechat-read/parse-copied-notes.js";

describe("parseCopiedNotesText", () => {
  test("merges the exported thought record with its matching highlight record", () => {
    const text = `《控制愤怒》

埃利斯 塔夫瑞特
2个笔记

第2章 应付愤怒情绪的五大误区

◆ 2026/04/16发表想法

个人觉得短时间内确实起到一点作用

原文：但是发泄愤怒真的比不发泄好很多吗？

◆ 但是发泄愤怒真的比不发泄好很多吗？

-- 来自微信读书`;

    expect(parseCopiedNotesText(text)).toEqual({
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
      ],
    });
  });

  test("rejects copied text that is not from the official notes export", () => {
    expect(() => parseCopiedNotesText("随便一段文本")).toThrow(
      /official WeChat Read notes export/i,
    );
  });
});
