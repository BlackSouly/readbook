import { describe, expect, test } from "vitest";
import { assertExpectedWereadBookTitle } from "../src/lib/wechat-read/copy-all-notes.js";

describe("assertExpectedWereadBookTitle", () => {
  test("accepts a page title that matches the configured target book title", () => {
    expect(() =>
      assertExpectedWereadBookTitle("慢慢变富", "慢慢变富 - 郝旭帅 - 微信读书"),
    ).not.toThrow();
  });

  test("rejects a page title that points to a different book", () => {
    expect(() =>
      assertExpectedWereadBookTitle("慢慢变富", "控制愤怒 - 埃利斯 塔夫瑞特 - 微信读书"),
    ).toThrow("当前目标书 URL 指向《控制愤怒》");
  });
});
