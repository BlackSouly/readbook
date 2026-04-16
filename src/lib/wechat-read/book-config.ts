import fs from "node:fs/promises";
import path from "node:path";

export type BookConfig = {
  targetBookTitle: string;
  targetBookUrl: string;
};

const DEFAULT_BOOK_CONFIG: BookConfig = {
  targetBookTitle: "",
  targetBookUrl: "",
};

export async function loadBookConfig(configPath: string): Promise<BookConfig> {
  try {
    const raw = await fs.readFile(configPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<BookConfig>;
    return {
      targetBookTitle: typeof parsed.targetBookTitle === "string" ? parsed.targetBookTitle : "",
      targetBookUrl: typeof parsed.targetBookUrl === "string" ? parsed.targetBookUrl : "",
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return DEFAULT_BOOK_CONFIG;
    }
    throw error;
  }
}

export async function saveBookConfig(
  configPath: string,
  config: BookConfig,
): Promise<BookConfig> {
  const nextConfig = {
    targetBookTitle: config.targetBookTitle.trim(),
    targetBookUrl: config.targetBookUrl.trim(),
  };

  await fs.mkdir(path.dirname(configPath), { recursive: true });
  await fs.writeFile(configPath, JSON.stringify(nextConfig, null, 2), "utf8");
  return nextConfig;
}
