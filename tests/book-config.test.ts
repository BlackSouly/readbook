import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import {
  loadBookConfig,
  saveBookConfig,
} from "../src/lib/wechat-read/book-config.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("book-config", () => {
  test("returns an empty config when no file exists yet", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jjband3-config-"));
    tempDirs.push(dir);

    const config = await loadBookConfig(path.join(dir, "book-config.json"));

    expect(config).toEqual({ targetBookTitle: "", targetBookUrl: "" });
  });

  test("persists the target book url", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jjband3-config-"));
    tempDirs.push(dir);
    const configPath = path.join(dir, "book-config.json");

    await saveBookConfig(configPath, {
      targetBookTitle: "控制愤怒",
      targetBookUrl: "https://weread.qq.com/web/reader/book-1",
    });

    await expect(loadBookConfig(configPath)).resolves.toEqual({
      targetBookTitle: "控制愤怒",
      targetBookUrl: "https://weread.qq.com/web/reader/book-1",
    });
  });
});
