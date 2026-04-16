import fs from "node:fs/promises";
import path from "node:path";
import { copyAllNotesTextFromTarget } from "../lib/wechat-read/copy-all-notes.js";

async function main() {
  const artifactsDir = path.resolve("artifacts");
  await fs.mkdir(artifactsDir, { recursive: true });
  console.log("WeChat Read browser opened.");
  console.log("Navigate to the target book reader page and keep it open.");
  const clipboardText = await copyAllNotesTextFromTarget("", { headless: false });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = path.join(artifactsDir, `weread-copied-notes-${stamp}.txt`);
  await fs.writeFile(outputPath, clipboardText, "utf8");

  console.log(`Saved copied notes to ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
