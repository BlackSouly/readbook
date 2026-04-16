export type ParsedCopiedNotesBook = {
  title: string;
  author: string;
  noteCount: number;
};

export type ParsedCopiedAnnotation = {
  chapterTitle: string;
  highlightText: string;
  noteText: string;
  notedAt: string | null;
};

export type ParsedCopiedNotes = {
  book: ParsedCopiedNotesBook;
  annotations: ParsedCopiedAnnotation[];
};

const NOTE_MARKER = "◆ ";
const ORIGINAL_PREFIX = "原文：";
const SOURCE_SUFFIX = "-- 来自微信读书";

function mergeDuplicateExportedEntries(
  annotations: ParsedCopiedAnnotation[],
): ParsedCopiedAnnotation[] {
  const merged: ParsedCopiedAnnotation[] = [];

  for (const annotation of annotations) {
    const previous = merged[merged.length - 1];
    const isMatchingTrailingHighlight =
      previous &&
      previous.chapterTitle === annotation.chapterTitle &&
      previous.highlightText === annotation.highlightText &&
      previous.noteText.length > 0 &&
      annotation.noteText.length === 0 &&
      annotation.notedAt === null;

    if (isMatchingTrailingHighlight) {
      continue;
    }

    merged.push(annotation);
  }

  return merged;
}

export function parseCopiedNotesText(text: string): ParsedCopiedNotes {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 4 || !normalized.includes(SOURCE_SUFFIX)) {
    throw new Error("Input is not an official WeChat Read notes export.");
  }

  const titleLine = lines[0];
  const titleMatch = /^《(.+)》$/.exec(titleLine);
  const noteCountMatch = /^(\d+)个笔记$/.exec(lines[2] ?? "");

  if (!titleMatch || !noteCountMatch) {
    throw new Error("Input is not an official WeChat Read notes export.");
  }

  const book = {
    title: titleMatch[1],
    author: lines[1],
    noteCount: Number(noteCountMatch[1]),
  };

  const annotations: ParsedCopiedAnnotation[] = [];
  let currentChapter = "";

  for (let index = 3; index < lines.length; index += 1) {
    const line = lines[index];

    if (line === SOURCE_SUFFIX) {
      break;
    }

    if (!line.startsWith(NOTE_MARKER)) {
      currentChapter = line;
      continue;
    }

    const payload = line.slice(NOTE_MARKER.length);
    const nextLine = lines[index + 1] ?? "";
    const originalLine = lines[index + 2] ?? "";

    if (/^\d{4}\/\d{2}\/\d{2}发表想法$/.test(payload) && originalLine.startsWith(ORIGINAL_PREFIX)) {
      annotations.push({
        chapterTitle: currentChapter,
        highlightText: originalLine.slice(ORIGINAL_PREFIX.length),
        noteText: nextLine,
        notedAt: payload.slice(0, 10),
      });
      index += 2;
      continue;
    }

    annotations.push({
      chapterTitle: currentChapter,
      highlightText: payload,
      noteText: "",
      notedAt: null,
    });
  }

  return { book, annotations: mergeDuplicateExportedEntries(annotations) };
}
