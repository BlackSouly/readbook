import { describe, expect, test } from "vitest";
import { buildWereadLaunchOptions } from "../src/lib/wechat-read/session.js";

describe("buildWereadLaunchOptions", () => {
  test("uses headless mode by default for background sync", () => {
    expect(buildWereadLaunchOptions()).toEqual({
      channel: "msedge",
      headless: true,
    });
  });

  test("allows visible mode for manual probes", () => {
    expect(buildWereadLaunchOptions({ headless: false })).toEqual({
      channel: "msedge",
      headless: false,
    });
  });
});
