'use client';

/**
 * "Was this page helpful?" footer on every docs page. The vote is sent at
 * once as `docs:page_feedback_submit`; an optional note (≤200 chars) follows as a
 * second event carrying `comment`. Votes = events without `comment`.
 */
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@interlace/ui/button';
import { Textarea } from '@interlace/ui/textarea';

import {
  docsPageFeedbackPayload,
  FEEDBACK_COMMENT_MAX,
  track,
} from '@/lib/analytics';

export function PageFeedback() {
  const path = usePathname();
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);

  const vote = (value: boolean) => {
    if (helpful !== null) return;
    setHelpful(value);
    track('docs:page_feedback_submit', docsPageFeedbackPayload(path, value));
  };

  return (
    <section
      aria-label="Page feedback"
      className="mt-12 border-t border-fd-border pt-6"
    >
      {done ? (
        <p className="text-sm text-fd-muted-foreground" role="status">
          Thanks, that helps us fix this page.
        </p>
      ) : helpful === null ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-fd-muted-foreground">
            Was this page helpful?
          </p>
          <Button
            variant="outline"
            size="sm"
            data-testid="page-feedback-yes"
            onClick={() => vote(true)}
          >
            <span aria-hidden="true">👍</span> Yes
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="page-feedback-no"
            onClick={() => vote(false)}
          >
            <span aria-hidden="true">👎</span> No
          </Button>
        </div>
      ) : (
        <form
          data-testid="page-feedback-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) {
              track(
                'docs:page_feedback_submit',
                docsPageFeedbackPayload(path, helpful, comment),
              );
            }
            setDone(true);
          }}
        >
          <label
            htmlFor="page-feedback-comment"
            className="text-sm text-fd-muted-foreground"
          >
            {helpful
              ? 'Thanks! Anything we could add? (optional)'
              : 'What were you looking for? (optional)'}
          </label>
          <Textarea
            id="page-feedback-comment"
            data-testid="page-feedback-comment"
            maxLength={FEEDBACK_COMMENT_MAX}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            size="sm"
          />
          <div className="flex gap-3">
            <Button type="submit" size="sm" data-testid="page-feedback-send">
              Send
            </Button>
            <Button
              type="button"
              data-testid="page-feedback-skip"
              variant="ghost"
              size="sm"
              onClick={() => setDone(true)}
            >
              Skip
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
