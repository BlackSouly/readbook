import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Page } from "playwright";
import {
  openPersistentWereadSession,
  type WereadSessionOptions,
  waitForWereadLogin,
} from "./session.js";

const execFileAsync = promisify(execFile);
const COPY_ALL_NOTES_LABEL = "复制全部笔记";

function extractWereadBookTitle(pageTitle: string): string {
  return pageTitle.split(" - ")[0]?.trim() ?? "";
}

export function assertExpectedWereadBookTitle(
  expectedBookTitle: string,
  pageTitle: string,
): void {
  if (!expectedBookTitle.trim()) {
    return;
  }

  const actualBookTitle = extractWereadBookTitle(pageTitle);
  if (!actualBookTitle || actualBookTitle === expectedBookTitle.trim()) {
    return;
  }

  throw new Error(
    `当前目标书 URL 指向《${actualBookTitle}》，不是《${expectedBookTitle.trim()}》。请重新自动发现目标书 URL。`,
  );
}

async function readClipboardText(page: Page) {
  try {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: "https://weread.qq.com",
    });
    await page.waitForTimeout(500);
    return await page.evaluate(async () => navigator.clipboard.readText());
  } catch {
    const result = await execFileAsync("powershell", [
      "-NoProfile",
      "-Command",
      "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); Get-Clipboard",
    ]);
    return result.stdout;
  }
}

export async function copyAllNotesText(): Promise<string> {
  return copyAllNotesTextFromTarget("");
}

export async function copyAllNotesTextFromTarget(
  targetBookUrl: string,
  sessionOptions: WereadSessionOptions = {},
  expectedBookTitle = "",
): Promise<string> {
  const { context, page } = await openPersistentWereadSession(sessionOptions);

  try {
    await waitForWereadLogin(page);

    if (targetBookUrl) {
      await page.goto(targetBookUrl, { waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle");
      assertExpectedWereadBookTitle(expectedBookTitle, await page.title());
    }

    const copyButton = page.getByText(COPY_ALL_NOTES_LABEL, { exact: false }).first();
    try {
      await copyButton.waitFor({ timeout: 5000 });
      if (await copyButton.isVisible()) {
        await copyButton.click();
      } else {
        await page.evaluate((label) => {
          const buttons = Array.from(document.querySelectorAll<HTMLElement>("div,button,a"));
          const target = buttons.find(
            (element) =>
              element.textContent?.includes(label) &&
              element.className.includes("wr_reader_note_panel_footer_button"),
          );
          if (!target) {
            throw new Error("未找到隐藏的复制全部笔记按钮。");
          }
          target.click();
        }, COPY_ALL_NOTES_LABEL);
      }
    } catch {
      await page.evaluate((label) => {
        const buttons = Array.from(document.querySelectorAll<HTMLElement>("div,button,a"));
        const target = buttons.find(
          (element) =>
            element.textContent?.includes(label) &&
            element.className.includes("wr_reader_note_panel_footer_button"),
        );
        if (!target) {
          throw new Error("未找到复制全部笔记按钮。");
        }
        target.click();
      }, COPY_ALL_NOTES_LABEL);
    }

    const clipboardText = await readClipboardText(page);
    if (!clipboardText.trim()) {
      throw new Error("已点击“复制全部笔记”，但剪贴板内容为空。");
    }

    return clipboardText;
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    throw new Error(`读取微信读书笔记失败：${message}`);
  } finally {
    await context.close();
  }
}
