import { openPersistentWereadSession, waitForWereadLogin } from "./session.js";

const WEREAD_ORIGIN = "https://weread.qq.com";
const SHELF_URL = `${WEREAD_ORIGIN}/web/shelf`;

export type ShelfEntry = {
  href: string;
  title: string;
  coverUrl: string;
};

export type ShelfContext = {
  accountName: string | null;
  isLoggedIn: boolean;
  entries: ShelfEntry[];
};

function normalizeTitle(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function collectShelfEntries(rawEntries: ShelfEntry[]): ShelfEntry[] {
  const deduped = new Map<string, ShelfEntry>();

  for (const entry of rawEntries) {
    const href = entry.href.trim();
    const title = normalizeTitle(entry.title);
    const coverUrl = entry.coverUrl.trim();

    if (!href || !href.includes("/web/reader/") || !title) {
      continue;
    }

    const absoluteHref = href.startsWith("http") ? href : `${WEREAD_ORIGIN}${href}`;
    if (!deduped.has(absoluteHref)) {
      deduped.set(absoluteHref, {
        href: absoluteHref,
        title,
        coverUrl,
      });
    }
  }

  return Array.from(deduped.values());
}

export function discoverBookUrlInShelfEntries(
  entries: ShelfEntry[],
  targetBookTitle: string,
): string {
  const normalizedTitle = normalizeTitle(targetBookTitle);
  const matches = entries.filter((entry) => normalizeTitle(entry.title) === normalizedTitle);

  if (matches.length !== 1) {
    throw new Error("Could not find a unique shelf match for the target book title.");
  }

  const href = matches[0].href.trim();
  if (!href) {
    throw new Error("Could not read the target book link from the shelf page.");
  }

  return href.startsWith("http") ? href : `${WEREAD_ORIGIN}${href}`;
}

export async function discoverBookUrlByTitle(targetBookTitle: string): Promise<string> {
  const { context, page } = await openPersistentWereadSession();

  try {
    await waitForWereadLogin(page);
    await page.goto(SHELF_URL, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");

    const rawEntries = await page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"));
      return anchors
        .map((anchor) => ({
          href: anchor.getAttribute("href") ?? "",
          title: anchor.textContent ?? "",
          coverUrl: "",
        }));
    });

    return discoverBookUrlInShelfEntries(collectShelfEntries(rawEntries), targetBookTitle);
  } finally {
    await context.close();
  }
}

export async function listShelfEntries(): Promise<ShelfEntry[]> {
  const context = await listShelfContext();
  return context.entries;
}

export async function listShelfContext(): Promise<ShelfContext> {
  const { context, page } = await openPersistentWereadSession();

  try {
    await waitForWereadLogin(page);
    await page.goto(SHELF_URL, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");

    const snapshot = await page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"));
      return {
        accountName: document.querySelector(".shelf_title")?.textContent?.trim() ?? "",
        bodyText: document.body.innerText,
        rawEntries: anchors.map((anchor) => ({
          href: anchor.getAttribute("href") ?? "",
          title: anchor.textContent ?? "",
          coverUrl:
            anchor.querySelector("img")?.getAttribute("src") ??
            anchor.querySelector("img")?.getAttribute("data-src") ??
            "",
        })),
      };
    });

    const entries = collectShelfEntries(snapshot.rawEntries);
    const bodyText = snapshot.bodyText.replace(/\s+/g, " ").trim();
    const accountName = snapshot.accountName || null;
    const isLoggedIn = Boolean(accountName) || entries.length > 0 || !bodyText.includes("登录");

    return {
      accountName,
      isLoggedIn,
      entries,
    };
  } finally {
    await context.close();
  }
}
