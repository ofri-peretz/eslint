// @vitest-environment jsdom
/**
 * The two findability events: `docs:search_submit` (one per search session) and
 * `docs:page_feedback_submit` (vote, then optional ≤200-char note). Payloads are
 * built by pure helpers and dispatched by `track()` on the window channel.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/posthog-init', () => ({ posthog: { capture: vi.fn() } }));

import {
  docsPageFeedbackPayload,
  docsSearchPayload,
  track,
} from '@/lib/analytics';

function captureNext(): Promise<unknown> {
  return new Promise((resolve) => {
    window.addEventListener(
      'interlace:articles',
      (e) => resolve((e as CustomEvent).detail),
      { once: true },
    );
  });
}

describe('docs:search_submit payload', () => {
  it('carries the trimmed query, result count and clicked URL', () => {
    expect(
      docsSearchPayload('  flat config ', 3, '/docs/getting-started'),
    ).toEqual({
      q: 'flat config',
      resultCount: 3,
      clickedUrl: '/docs/getting-started',
    });
  });

  it('keeps clickedUrl null for a search closed without a click', () => {
    expect(docsSearchPayload('cwe-89', 0, null)).toEqual({
      q: 'cwe-89',
      resultCount: 0,
      clickedUrl: null,
    });
  });

  it('sends nothing for an empty query', () => {
    expect(docsSearchPayload('   ', 0, null)).toBeNull();
  });
});

describe('docs:page_feedback_submit payload', () => {
  it('a vote has path and helpful, no comment', () => {
    expect(docsPageFeedbackPayload('/docs/faq', false)).toEqual({
      path: '/docs/faq',
      helpful: false,
    });
    expect(
      docsPageFeedbackPayload('/docs/faq', true, '   '),
    ).not.toHaveProperty('comment');
  });

  it('clips the note to 200 characters', () => {
    const p = docsPageFeedbackPayload('/docs/faq', false, 'x'.repeat(500));
    expect(p.comment).toHaveLength(200);
  });
});

describe('track() dispatches both events', () => {
  afterEach(() => vi.restoreAllMocks());

  it('docs:search_submit and docs:page_feedback_submit reach the window channel', async () => {
    const search = docsSearchPayload('oxlint', 2, null)!;
    let got = captureNext();
    track('docs:search_submit', search);
    expect(await got).toEqual({ event: 'docs:search_submit', payload: search });

    const feedback = docsPageFeedbackPayload(
      '/docs/faq',
      true,
      'more examples',
    );
    got = captureNext();
    track('docs:page_feedback_submit', feedback);
    expect(await got).toEqual({
      event: 'docs:page_feedback_submit',
      payload: feedback,
    });
  });
});
