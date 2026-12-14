'use client';

/**
 * Fumadocs' default search dialog (fetch client, /api/search), plus one
 * `docs:search_submit` event per dialog session: on a result click, or on close
 * with the last query and `clickedUrl: null`. Never per keystroke.
 */
import { useEffect, useEffectEvent, useRef } from 'react';
import { useDocsSearch } from 'fumadocs-core/search/client';
import { fetchClient } from 'fumadocs-core/search/client/fetch';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search';
import { docsSearchPayload, track } from '@/lib/analytics';

const client = fetchClient({ api: '/api/search' });

export default function TrackedSearchDialog(props: SharedProps) {
  const search = useDocsSearch({ client });
  // The query last sent. The dialog keeps its text between opens, so a close
  // with the same query (after a click, or a reopen-and-dismiss) is not a new miss.
  const lastQ = useRef<string | null>(null);
  // Pages, not headings or paragraphs: "did any page match" is the question.
  const pages =
    search.data?.items.filter((r) => 'type' in r && r.type === 'page').length ??
    0;

  const send = (clickedUrl: string | null) => {
    const payload = docsSearchPayload(search.search, pages, clickedUrl);
    if (!payload || (clickedUrl === null && payload.q === lastQ.current))
      return;
    lastQ.current = payload.q;
    track('docs:search_submit', payload);
  };
  const sendOnClose = useEffectEvent(() => send(null));

  // Keyed on `open`, not onOpenChange: the ⌘K hotkey toggles the dialog without
  // calling it. A result click sends synchronously, before this effect runs.
  useEffect(() => {
    if (!props.open) sendOnClose();
  }, [props.open]);

  return (
    <SearchDialog
      {...props}
      {...search}
      onSelect={(item) => send(item.type === 'action' ? null : item.url)}
    >
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
        <SearchDialogFooter />
      </SearchDialogContent>
    </SearchDialog>
  );
}
