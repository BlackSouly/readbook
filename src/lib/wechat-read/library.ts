import fs from "node:fs/promises";
import path from "node:path";
import type { ShelfEntry } from "./discover-book-url.js";

export type LibraryBook = {
  id: string;
  title: string;
  readerUrl: string;
  coverUrl: string;
  lastSyncedAt: string | null;
};

export type LibraryIndex = {
  books: LibraryBook[];
};

const EMPTY_LIBRARY: LibraryIndex = {
  books: [],
};

export function getBookIdFromReaderUrl(readerUrl: string): string {
  const url = new URL(readerUrl);
  const match = /^\/web\/reader\/([^/?#]+)/.exec(url.pathname);

  if (!match) {
    throw new Error("Could not derive a book id from the reader URL.");
  }

  return match[1];
}

export async function loadLibraryIndex(indexPath: string): Promise<LibraryIndex> {
  try {
    const raw = await fs.readFile(indexPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LibraryIndex>;

    return {
      books: Array.isArray(parsed.books)
        ? parsed.books
            .filter((book): book is LibraryBook => {
              return (
                typeof book?.id === "string" &&
                typeof book?.title === "string" &&
                typeof book?.readerUrl === "string" &&
                typeof book?.coverUrl === "string" &&
                (typeof book?.lastSyncedAt === "string" || book?.lastSyncedAt === null)
              );
            })
            .map((book) => ({
              id: book.id,
              title: book.title,
              readerUrl: book.readerUrl,
              coverUrl: book.coverUrl,
              lastSyncedAt: book.lastSyncedAt ?? null,
            }))
        : [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return EMPTY_LIBRARY;
    }
    throw error;
  }
}

async function saveLibraryIndex(indexPath: string, library: LibraryIndex): Promise<void> {
  await fs.mkdir(path.dirname(indexPath), { recursive: true });
  await fs.writeFile(indexPath, JSON.stringify(library, null, 2), "utf8");
}

export async function syncLibraryFromShelfEntries(
  indexPath: string,
  entries: ShelfEntry[],
): Promise<LibraryIndex> {
  const previous = await loadLibraryIndex(indexPath);
  const previousById = new Map(previous.books.map((book) => [book.id, book]));

  const nextBooks = entries.map((entry) => {
    const id = getBookIdFromReaderUrl(entry.href);
    const previousBook = previousById.get(id);

    return {
      id,
      title: entry.title.trim(),
      readerUrl: entry.href,
      coverUrl: entry.coverUrl,
      lastSyncedAt: previousBook?.lastSyncedAt ?? null,
    };
  });

  const library = { books: nextBooks };
  await saveLibraryIndex(indexPath, library);
  return library;
}

export async function updateLibraryBookSyncTime(
  indexPath: string,
  bookId: string,
  syncedAt: string,
): Promise<LibraryIndex> {
  const library = await loadLibraryIndex(indexPath);
  const nextBooks = library.books.map((book) =>
    book.id === bookId ? { ...book, lastSyncedAt: syncedAt } : book,
  );

  const nextLibrary = { books: nextBooks };
  await saveLibraryIndex(indexPath, nextLibrary);
  return nextLibrary;
}

export async function findLibraryBookById(
  indexPath: string,
  bookId: string,
): Promise<LibraryBook | null> {
  const library = await loadLibraryIndex(indexPath);
  return library.books.find((book) => book.id === bookId) ?? null;
}
