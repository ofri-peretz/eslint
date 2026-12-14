# Findability: from real queries to ratchet questions

The questions in [`apps/docs/src/__tests__/findability.test.ts`](../apps/docs/src/__tests__/findability.test.ts)
started as our guesses. Two PostHog events on the docs site show what readers actually ask:

| Event                       | Properties                                    | Sent when                                           |
| --------------------------- | --------------------------------------------- | --------------------------------------------------- |
| `docs:search_submit`        | `q`, `resultCount`, `clickedUrl` (or null)    | once per search dialog: on a result click, or close |
| `docs:page_feedback_submit` | `path`, `helpful`, `comment` (≤200, optional) | on 👍/👎; again with `comment` if a note is sent    |

Count votes from events **without** `comment`; events with one are the follow-up note.

## Monthly pass

1. **Misses.** In PostHog, list `docs:search_submit` from the last 30 days where `resultCount = 0`
   or `clickedUrl` is null, grouped by lower-cased `q`, most frequent first.
2. **Unhelpful pages.** List `docs:page_feedback_submit` with `helpful = false`, grouped by `path`, and
   read the `comment`s: they usually name the question the page did not answer.
3. **Add a question** for each query asked by more than one visitor. Keep the reader's
   wording; add the page that should answer it:

   ```ts
   { id: 'ignore-generated', q: 'ignore generated files', expect: /faq|configuration/ },
   ```

   No page answers it yet? Write it first, or add the id to `misses` in
   [`findability-baseline.json`](../apps/docs/src/__tests__/findability-baseline.json) so the
   gap is on record.

4. **Run** `npx vitest run src/__tests__/findability.test.ts` in `apps/docs`. A new miss fails
   until the page is fixed (title, description, or a heading in plain words; never the query) or
   baselined. A baselined question that now hits fails too: remove it from `misses`.

Queries are free text from visitors. Copy the wording, never a name, email or key someone
pasted into the search box.
