import { z } from "zod";

const annotationSchema = z.object({
  book: z.object({
    bookId: z.string().min(1),
    title: z.string().min(1),
    author: z.string().min(1),
    coverUrl: z.string().url().or(z.literal("")),
  }),
  annotations: z.array(
    z.object({
      annotationId: z.string().min(1),
      chapterTitle: z.string().min(1),
      highlightText: z.string().min(1),
      noteText: z.string(),
      highlightedAt: z.string().min(1),
      updatedAt: z.string().min(1),
      ownerUserId: z.string().min(1),
      viewerUserId: z.string().min(1),
      isMine: z.boolean(),
      source: z.enum(["personal", "community"]),
    }),
  ),
});

export type PersonalAnnotationSnapshot = z.infer<typeof annotationSchema>;

export type NormalizedBook = {
  bookId: string;
  title: string;
  author: string;
  coverUrl: string;
};

export type NormalizedPersonalAnnotation = {
  annotationId: string;
  chapterTitle: string;
  highlightText: string;
  noteText: string;
  highlightedAt: string;
  updatedAt: string;
};

export type NormalizedPersonalAnnotationResult = {
  book: NormalizedBook;
  annotations: NormalizedPersonalAnnotation[];
};

export function normalizePersonalAnnotations(
  input: unknown,
): NormalizedPersonalAnnotationResult {
  const snapshot = annotationSchema.parse(input);
  const annotations = snapshot.annotations
    .filter((annotation) => {
      return (
        annotation.isMine &&
        annotation.source === "personal" &&
        annotation.ownerUserId === annotation.viewerUserId
      );
    })
    .map((annotation) => ({
      annotationId: annotation.annotationId,
      chapterTitle: annotation.chapterTitle.trim(),
      highlightText: annotation.highlightText.trim(),
      noteText: annotation.noteText.trim(),
      highlightedAt: annotation.highlightedAt,
      updatedAt: annotation.updatedAt,
    }));

  return {
    book: {
      bookId: snapshot.book.bookId,
      title: snapshot.book.title.trim(),
      author: snapshot.book.author.trim(),
      coverUrl: snapshot.book.coverUrl,
    },
    annotations,
  };
}
