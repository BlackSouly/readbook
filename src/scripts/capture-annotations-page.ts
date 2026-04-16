import fs from "node:fs/promises";
import path from "node:path";
import { openPersistentWereadSession, waitForWereadLogin } from "../lib/wechat-read/session.js";

async function saveSnapshot(artifactsDir: string, page: import("playwright").Page) {
  const snapshot = await page.evaluate(() => {
    const visibleText = document.body.innerText;
    const candidates = Array.from(
      document.querySelectorAll("button, a, [role='button'], [data-testid], [class]"),
    )
      .slice(0, 200)
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        text: (element.textContent ?? "").trim().slice(0, 120),
        className: element.className,
        dataset: { ...element.dataset },
      }));

    return {
      url: window.location.href,
      title: document.title,
      visibleText,
      candidates,
      html: document.documentElement.outerHTML,
    };
  });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const jsonPath = path.join(artifactsDir, `weread-page-${stamp}.json`);
  const htmlPath = path.join(artifactsDir, `weread-page-${stamp}.html`);

  await fs.writeFile(
    jsonPath,
    JSON.stringify(
      {
        url: snapshot.url,
        title: snapshot.title,
        visibleText: snapshot.visibleText,
        candidates: snapshot.candidates,
      },
      null,
      2,
    ),
    "utf8",
  );
  await fs.writeFile(htmlPath, snapshot.html, "utf8");

  return { jsonPath, htmlPath, url: snapshot.url, title: snapshot.title };
}

async function main() {
  const artifactsDir = path.resolve("artifacts");
  await fs.mkdir(artifactsDir, { recursive: true });

  const { context, page } = await openPersistentWereadSession({ headless: false });

  console.log("WeChat Read browser opened.");
  console.log("Log in if needed, then navigate to the target book's notes/highlights page.");
  console.log("While the browser is open, this probe will capture snapshots every 5 seconds.");
  console.log("Once the target page is visible, wait a few seconds, then close the browser window.");

  await waitForWereadLogin(page);
  const timer = setInterval(async () => {
    try {
      const saved = await saveSnapshot(artifactsDir, page);
      console.log(`Captured ${saved.url} -> ${saved.jsonPath}`);
    } catch (error) {
      console.error("Snapshot capture failed:", error);
    }
  }, 5000);

  try {
    const saved = await saveSnapshot(artifactsDir, page);
    console.log(`Initial snapshot saved for ${saved.title}`);
    await context.waitForEvent("close", { timeout: 0 });
  } finally {
    clearInterval(timer);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
