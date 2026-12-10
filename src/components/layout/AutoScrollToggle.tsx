'use client';

import { useSyncExternalStore } from 'react';

import { AUTO_SCROLL_TOGGLE_ATTR, autoScrollStore } from '@/lib/idleAutoScroll';

/**
 * ?autoplay 로 열었을 때만 오른쪽 아래에 뜨는 자동 스크롤 켜기/끄기 버튼.
 * 끄면 10초가 지나도 다시 내려가지 않는다.
 */
export default function AutoScrollToggle() {
  const state = useSyncExternalStore(
    autoScrollStore.subscribe,
    autoScrollStore.getState,
    autoScrollStore.getServerState
  );

  if (state === 'unavailable') return null;

  const isOff = state === 'off';

  return (
    <button
      type="button"
      {...{ [AUTO_SCROLL_TOGGLE_ATTR]: '' }}
      onClick={() => autoScrollStore.setEnabled(isOff)}
      className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-white/80 py-2.5 pr-4 pl-3 text-sm font-semibold text-grey-700 shadow-[0_12px_32px_rgba(25,31,40,0.1)] backdrop-blur-md transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span
        aria-hidden
        className="grid size-6 place-items-center rounded-full bg-primary text-on-primary"
      >
        {isOff ? (
          <svg viewBox="0 0 12 12" className="ml-px size-2.5" fill="currentColor">
            <path d="M2.5 1.2v9.6L10.5 6z" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" className="size-2.5" fill="currentColor">
            <rect x="2" y="1.5" width="2.6" height="9" rx="0.8" />
            <rect x="7.4" y="1.5" width="2.6" height="9" rx="0.8" />
          </svg>
        )}
      </span>
      {isOff ? '자동 스크롤 켜기' : '자동 스크롤 끄기'}
    </button>
  );
}
