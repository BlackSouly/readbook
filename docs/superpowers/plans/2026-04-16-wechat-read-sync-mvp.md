# WeChat Read Sync MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal-use MVP that syncs highlights and highlight notes from one WeChat Read book into a local web page with a manual "Sync" button.

**Architecture:** Use a local full-stack web app with a single-page UI, a sync API, and a browser-driven extractor that reuses an existing WeChat Read web login session. The MVP stores one book's metadata plus highlight/note records locally, performs first-run full import, and then uses deterministic upsert rules for later incremental syncs.

**Tech Stack:** Next.js, TypeScript, Playwright, Prisma, SQLite

---

## Proposed File Structure

- `package.json`
  Project scripts and dependencies.
- `next.config.ts`
  Next.js configuration.
- `tsconfig.json`
  TypeScript project settings.
- `prisma/schema.prisma`
  SQLite schema for book and highlight data.
- `src/app/page.tsx`
  Single-book sync page and list UI.
- `src/app/api/sync/route.ts`
  HTTP endpoint for triggering sync.
- `src/lib/wechat-read/session.ts`
  Playwright browser/session bootstrap that attaches to the existing local browser profile or launches the dedicated browser flow.
- `src/lib/wechat-read/extractor.ts`
  Pure extraction logic for turning the WeChat Read page state into normalized records.
- `src/lib/sync/sync-book.ts`
  Sync orchestration, dedupe, upsert, and summary reporting.
- `src/lib/db.ts`
  Prisma client setup.
- `src/lib/types.ts`
  Shared sync/result/data types.
- `src/components/sync-button.tsx`
  Manual sync trigger UI.
- `src/components/highlight-list.tsx`
  List renderer for the synced records.
- `src/components/book-header.tsx`
  Current-book metadata display.
- `tests/extractor.spec.ts`
  Extractor normalization tests.
- `tests/sync-book.spec.ts`
  Upsert and incremental sync behavior tests.
- `tests/page.spec.ts`
  UI/API interaction tests.

## Data Model

### Book

- `id`
- `wechatBookId`
- `title`
- `author`
- `coverUrl`
- `lastSyncedAt`
- `createdAt`
- `updatedAt`

### Highlight

- `id`
- `bookId`
- `externalHighlightId`
- `chapterTitle`
- `text`
- `noteText`
- `highlightedAt`
- `sourceUpdatedAt`
- `contentFingerprint`
- `createdAt`
- `updatedAt`

## Sync Contract

### Sync Request

- Optional target book identifier if we already know the WeChat Read book id.
- Otherwise use a fixed configured book for the MVP.

### Sync Response

- `status`: `success` | `error`
- `book`
- `summary`
- `summary.createdCount`
- `summary.updatedCount`
- `summary.unchangedCount`
- `summary.totalCount`
- `summary.lastSyncedAt`
- `message`

## MVP Rules

- Personal use only.
- One user, one account, one target book.
- Sync only the logged-in user's own highlights and attached notes.
- Exclude all other readers' highlights, comments, popular annotations, and community content.
- Triggered only by clicking the web page sync button.
- First sync is full import.
- Later syncs are incremental through deterministic upsert logic.
- No fallback scraping branches, no heuristic matching, no post-processing bandages.
- Highlight-to-note association must come from stable source structure, not text similarity.
- Correctness priority is "do not miss content."

## Task 1: Bootstrap the App Skeleton

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `src/app/page.tsx`

- [ ] Step 1: Initialize the project with Next.js, TypeScript, Prisma, Playwright, and test tooling.
- [ ] Step 2: Add scripts for `dev`, `build`, `test`, `test:e2e`, `prisma:migrate`, and `prisma:generate`.
- [ ] Step 3: Create a placeholder home page with a heading, a sync button placeholder, and an empty-state list region.
- [ ] Step 4: Run the app locally and confirm the page renders.

## Task 2: Define the Persistence Layer

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/db.ts`

- [ ] Step 1: Define `Book` and `Highlight` models with a unique constraint on `wechatBookId` and a unique constraint on `(bookId, externalHighlightId)`.
- [ ] Step 2: Add timestamps and fields required for deterministic incremental sync.
- [ ] Step 3: Generate the Prisma client and create the initial SQLite migration.
- [ ] Step 4: Verify the database can be created from scratch.

## Task 3: Model the Sync Domain

**Files:**
- Create: `src/lib/types.ts`

- [ ] Step 1: Define normalized types for extracted book metadata, extracted highlight records, sync input, and sync summary output.
- [ ] Step 2: Define one canonical "normalized highlight" shape that every extractor path must produce.
- [ ] Step 3: Keep the type boundary strict so UI code never depends on raw scraped page structures.

## Task 4: Build the WeChat Read Session Layer

**Files:**
- Create: `src/lib/wechat-read/session.ts`

- [ ] Step 1: Implement Playwright browser startup that reuses a user-approved local login session.
- [ ] Step 2: Define one session entry point that either confirms the current login state or fails with a clear "login required" result.
- [ ] Step 3: Return a typed browser/page handle bundle for the extractor layer.
- [ ] Step 4: Verify that the browser can open the WeChat Read web app while preserving the logged-in state.

## Task 5: Build the Deterministic Extractor

**Files:**
- Create: `src/lib/wechat-read/extractor.ts`
- Test: `tests/extractor.spec.ts`

- [ ] Step 1: Write tests for normalization from a raw WeChat Read page snapshot into one normalized book object and a list of normalized highlight records.
- [ ] Step 2: Implement extraction of title, author, cover, chapter, highlight text, note text, source timestamps, and stable external ids from the logged-in user's personal annotation records only.
- [ ] Step 3: Enforce that note association comes from the page's own record structure rather than string matching.
- [ ] Step 4: Verify extractor tests exclude non-user annotations and pass for the provided sample shape.

## Task 6: Implement Sync Orchestration

**Files:**
- Create: `src/lib/sync/sync-book.ts`
- Test: `tests/sync-book.spec.ts`

- [ ] Step 1: Write tests for first-time full import.
- [ ] Step 2: Write tests for incremental sync where some highlights are unchanged, some are updated, and some are newly added.
- [ ] Step 3: Implement book upsert and per-highlight deterministic upsert using `externalHighlightId` as the primary source key.
- [ ] Step 4: Use `contentFingerprint` plus source timestamps only as explicit change detection fields, not as matching heuristics.
- [ ] Step 5: Return a sync summary that the UI can display directly.

## Task 7: Expose the Sync API

**Files:**
- Create: `src/app/api/sync/route.ts`

- [ ] Step 1: Add a POST route that invokes the session layer, extractor, and sync orchestrator.
- [ ] Step 2: Return machine-readable success and failure payloads.
- [ ] Step 3: Ensure failures distinguish between login/session issues, extraction issues, and persistence issues.
- [ ] Step 4: Verify the route can be called locally and persists results into SQLite.

## Task 8: Build the MVP UI

**Files:**
- Create: `src/components/sync-button.tsx`
- Create: `src/components/book-header.tsx`
- Create: `src/components/highlight-list.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/page.spec.ts`

- [ ] Step 1: Render a single-book page with a sync button at the top.
- [ ] Step 2: Show sync states: idle, syncing, success, and failure.
- [ ] Step 3: Display book metadata in the header.
- [ ] Step 4: Display a flat list of highlights with chapter, highlight text, note text, and time information.
- [ ] Step 5: Add an empty state before the first sync.
- [ ] Step 6: Add a success summary after sync completes.

## Task 9: Verify End-to-End Behavior

**Files:**
- Modify: `tests/page.spec.ts`

- [ ] Step 1: Add an end-to-end scenario for first sync of a single book.
- [ ] Step 2: Add an end-to-end scenario for incremental sync with one newly added note.
- [ ] Step 3: Confirm the page shows every synced item without omission in the test fixtures.
- [ ] Step 4: Confirm the sync summary counts match the persisted records and never include other readers' content.

## Task 10: Document Local Usage

**Files:**
- Create: `README.md`

- [ ] Step 1: Document the MVP purpose and non-goals.
- [ ] Step 2: Document local setup and required dependencies.
- [ ] Step 3: Document the one-time manual login prerequisite.
- [ ] Step 4: Document how to start the app, trigger sync, and verify results.

## Phase 1 Execution Order

1. Bootstrap app
2. Add schema and local DB
3. Define domain types
4. Prove session reuse works
5. Prove extractor correctness against one book
6. Persist via full import
7. Add incremental sync
8. Add minimal page UI
9. Run end-to-end verification

## Recommended Deep Modules

- `extractor.ts`
  Input is a live WeChat Read page; output is normalized immutable data. This should be independently testable with captured page snapshots.
- `sync-book.ts`
  Input is normalized records; output is deterministic database updates plus a sync summary. This should be testable without a browser.

## Key Risks To Validate Early

- Whether WeChat Read web exposes stable identifiers for highlights and notes.
- Whether the login session can be reused reliably from the local browser environment.
- Whether source timestamps are available for deterministic incremental sync.
- Whether the target book's highlight list is fully available from a single page flow without hidden pagination surprises.
- Whether the page clearly separates the logged-in user's annotations from community annotations at the DOM or data layer.

## First Technical Spike

Before full implementation, prove these three points:

1. The web session can open while logged in.
2. One known book can be opened directly.
3. The page exposes a stable personal-annotation record shape containing both the highlighted text and the attached note, clearly separated from other readers' content.

If any of these fail, stop and revise the architecture before investing in the full app scaffold.

## Self-Review

- Spec coverage: the plan covers manual button sync, single-book scope, first full sync then incremental sync, local-only usage, and list display of all required fields.
- Placeholder scan: no TODO/TBD markers remain.
- Type consistency: the plan consistently uses `Book`, `Highlight`, normalized extraction records, and deterministic upsert logic.
