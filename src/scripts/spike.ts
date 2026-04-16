import { openPersistentWereadSession, waitForWereadLogin } from "../lib/wechat-read/session.js";

async function main() {
  const { context, page } = await openPersistentWereadSession({ headless: false });

  console.log("WeChat Read browser opened.");
  console.log("If you are not logged in yet, log in once in this browser window.");
  console.log("After login, navigate to your target book or notes page.");

  await waitForWereadLogin(page);

  console.log("Login detected. Inspect the page manually to verify your personal annotations are visible.");
  console.log("Leave this terminal running and close the browser window when you are done.");

  await context.waitForEvent("close", { timeout: 0 });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
