import fs from "node:fs/promises";
import path from "node:path";
import {
  parseCopiedNotesText,
  type ParsedCopiedAnnotation,
  type ParsedCopiedNotes,
} from "./parse-copied-notes.js";

export type StoredCopiedNotes = ParsedCopiedNotes & {
  syncedAt: string;
};

export type SyncCopiedNotesOptions = {
  dataFilePath: string;
  getCopiedNotesText: () => Promise<string>;
};

export type SyncCopiedNotesResult = {
  snapshot: StoredCopiedNotes;
  summary: {
    createdCount: number;
    updatedCount: number;
    totalCount: number;
  };
};

function buildAnnotationKey(annotation: ParsedCopiedAnnotation): string {
  return [
    annotation.chapterTitle,
    annotation.highlightText,
    annotation.notedAt ?? "",
  ].join("\n");
}

async function readStoredSnapshot(dataFilePath: string): Promise<StoredCopiedNotes | null> {
  try {
    const raw = await fs.readFile(dataFilePath, "utf8");
    return JSON.parse(raw) as StoredCopiedNotes;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function loadStoredCopiedNotes(
  dataFilePath: string,
): Promise<StoredCopiedNotes | null> {
  return readStoredSnapshot(dataFilePath);
}

export async function syncCopiedNotes(
  options: SyncCopiedNotesOptions,
): Promise<SyncCopiedNotesResult> {
  const copiedNotesText = await options.getCopiedNotesText();
  const parsed = parseCopiedNotesText(copiedNotesText);
  const previous = await readStoredSnapshot(options.dataFilePath);

  const previousByKey = new Map(
    (previous?.annotations ?? []).map((annotation) => [buildAnnotationKey(annotation), annotation]),
  );

  let createdCount = 0;
  let updatedCount = 0;

  for (const annotation of parsed.annotations) {
    const previousAnnotation = previousByKey.get(buildAnnotationKey(annotation));
    if (!previousAnnotation) {
      createdCount += 1;
      continue;
    }

    if (
      previousAnnotation.noteText !== annotation.noteText ||
      previousAnnotation.highlightText !== annotation.highlightText
    ) {
      updatedCount += 1;
    }
  }

  const snapshot: StoredCopiedNotes = {
    ...parsed,
    syncedAt: new Date().toISOString(),
  };

  await fs.mkdir(path.dirname(options.dataFilePath), { recursive: true });
  await fs.writeFile(options.dataFilePath, JSON.stringify(snapshot, null, 2), "utf8");

  return {
    snapshot,
    summary: {
      createdCount,
      updatedCount,
      totalCount: parsed.annotations.length,
    },
  };
}
