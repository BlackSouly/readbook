import http from "node:http";
import path from "node:path";
import { copyAllNotesTextFromTarget } from "./lib/wechat-read/copy-all-notes.js";
import { listShelfContext } from "./lib/wechat-read/discover-book-url.js";
import {
  findLibraryBookById,
  loadLibraryIndex,
  syncLibraryFromShelfEntries,
  updateLibraryBookSyncTime,
} from "./lib/wechat-read/library.js";
import {
  clearWereadLoginSession,
  ensureVisibleWereadLoginSession,
} from "./lib/wechat-read/session.js";
import {
  loadStoredCopiedNotes,
  syncCopiedNotes,
} from "./lib/wechat-read/sync-copied-notes.js";
import { renderBookPage, renderShelfPage } from "./server/render-app.js";

const port = Number(process.env.PORT ?? "3000");
const libraryIndexPath = path.resolve("data", "library.json");
const booksDirPath = path.resolve("data", "books");

function redirect(response: http.ServerResponse, location: string) {
  response.statusCode = 303;
  response.setHeader("Location", location);
  response.end();
}

async function readFormBody(
  request: http.IncomingMessage,
): Promise<Record<string, string>> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const searchParams = new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
  return Object.fromEntries(searchParams.entries());
}

const server = http.createServer(async (request, response) => {
  try {
    if (request.method === "POST" && request.url === "/login") {
      await ensureVisibleWereadLoginSession();
      redirect(
        response,
        `/?message=${encodeURIComponent("微信读书登录窗口已打开。请在新窗口完成登录，然后回到这里继续同步。")}`,
      );
      return;
    }

    if (request.method === "POST" && request.url === "/logout") {
      await clearWereadLoginSession();
      redirect(response, `/?message=${encodeURIComponent("已退出当前微信读书登录状态。")}`);
      return;
    }

    const syncMatch = request.method === "POST" && request.url?.match(/^\/books\/([^/]+)\/sync$/);
    if (syncMatch) {
      const bookId = decodeURIComponent(syncMatch[1]);
      const book = await findLibraryBookById(libraryIndexPath, bookId);

      if (!book) {
        redirect(response, `/?error=${encodeURIComponent("未找到这本书，请先返回书架刷新。")}`);
        return;
      }

      const dataFilePath = path.join(booksDirPath, `${book.id}.json`);
      const result = await syncCopiedNotes({
        dataFilePath,
        getCopiedNotesText: () =>
          copyAllNotesTextFromTarget(book.readerUrl, {}, book.title),
      });
      await updateLibraryBookSyncTime(libraryIndexPath, book.id, result.snapshot.syncedAt);

      redirect(
        response,
        `/books/${encodeURIComponent(book.id)}?message=${encodeURIComponent(
          `同步成功：新增 ${result.summary.createdCount} 条，更新 ${result.summary.updatedCount} 条。`,
        )}`,
      );
      return;
    }

    if (request.method === "GET" && request.url) {
      const url = new URL(request.url, `http://127.0.0.1:${port}`);
      const bookMatch = url.pathname.match(/^\/books\/([^/]+)$/);

      if (url.pathname === "/") {
        let library = await loadLibraryIndex(libraryIndexPath);
        let shelfError: string | undefined;
        let accountName: string | null = null;
        let isLoggedIn = false;

        try {
          const shelfContext = await listShelfContext();
          accountName = shelfContext.accountName;
          isLoggedIn = shelfContext.isLoggedIn;
          if (shelfContext.isLoggedIn) {
            library = await syncLibraryFromShelfEntries(libraryIndexPath, shelfContext.entries);
          }
        } catch (error) {
          shelfError = error instanceof Error ? error.message : "读取书架失败";
        }

        const html = renderShelfPage({
          books: library.books,
          accountName,
          isLoggedIn,
          syncMessage: url.searchParams.get("message") ?? undefined,
          syncError: url.searchParams.get("error") ?? shelfError,
        });

        response.statusCode = 200;
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(html);
        return;
      }

      if (bookMatch) {
        const bookId = decodeURIComponent(bookMatch[1]);
        const book = await findLibraryBookById(libraryIndexPath, bookId);

        if (!book) {
          redirect(response, `/?error=${encodeURIComponent("这本书暂时不在当前书架里。")}`);
          return;
        }

        const snapshot = await loadStoredCopiedNotes(path.join(booksDirPath, `${book.id}.json`));
        const html = renderBookPage({
          book,
          snapshot,
          syncMessage: url.searchParams.get("message") ?? undefined,
          syncError: url.searchParams.get("error") ?? undefined,
        });

        response.statusCode = 200;
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(html);
        return;
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "同步失败";
    redirect(response, `/?error=${encodeURIComponent(message)}`);
    return;
  }

  response.statusCode = 404;
  response.end("Not found");
});

server.listen(port, () => {
  console.log(`JJBand3 MVP running at http://127.0.0.1:${port}`);
});
