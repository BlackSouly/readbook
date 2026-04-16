import { chromium, type BrowserContext, type Page } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";

export type ProbeSession = {
  context: BrowserContext;
  page: Page;
};

export type WereadSessionOptions = {
  headless?: boolean;
};

const DEFAULT_USER_DATA_DIR = path.resolve(".local/wechat-read-profile");
const WEREAD_HOME_URL = "https://weread.qq.com/";
let visibleLoginSession: ProbeSession | null = null;

export function buildWereadLaunchOptions(options: WereadSessionOptions = {}) {
  return {
    channel: "msedge" as const,
    headless: options.headless ?? true,
  };
}

export async function openPersistentWereadSession(
  options: WereadSessionOptions = {},
): Promise<ProbeSession> {
  const context = await chromium.launchPersistentContext(DEFAULT_USER_DATA_DIR, {
    ...buildWereadLaunchOptions(options),
  });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(WEREAD_HOME_URL, { waitUntil: "domcontentloaded" });
  return { context, page };
}

export async function ensureVisibleWereadLoginSession(): Promise<void> {
  if (visibleLoginSession) {
    await visibleLoginSession.page.bringToFront();
    return;
  }

  const session = await openPersistentWereadSession({ headless: false });
  visibleLoginSession = session;
  session.context.once("close", () => {
    visibleLoginSession = null;
  });
  await session.page.bringToFront();
}

export async function clearWereadLoginSession(): Promise<void> {
  if (visibleLoginSession) {
    await visibleLoginSession.context.close();
    visibleLoginSession = null;
  }

  await fs.rm(DEFAULT_USER_DATA_DIR, { recursive: true, force: true });
}

export async function waitForWereadLogin(page: Page): Promise<void> {
  await page.waitForURL(/weread\.qq\.com/, { timeout: 0 });
}
