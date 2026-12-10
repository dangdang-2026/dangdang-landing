import type Lenis from 'lenis';

import { gsap } from '@/animations/gsap';

/** 1초에 내려가는 거리(px) */
const SPEED = 70;
/** 끝에 닿은 뒤 맨 위로 돌아가기까지 쉬는 시간 */
const END_PAUSE_MS = 3000;
/** 마지막 스크롤 입력 뒤 자동 스크롤을 다시 시작하기까지 기다리는 시간 */
const IDLE_MS = 10000;
/** 이 키를 누르면 사용자가 직접 스크롤한 것으로 본다 */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
/** 켜고 끄는 버튼. 이 안에서 일어난 입력은 스크롤로 세지 않는다 */
export const AUTO_SCROLL_TOGGLE_ATTR = 'data-auto-scroll-toggle';

/**
 * - unavailable: ?autoplay 가 없거나 동작 줄이기라 자동 스크롤을 쓰지 않음
 * - playing: 내려가는 중 (끝에서 쉬는 3초 포함)
 * - waiting: 사용자가 스크롤해서 잠깐 멈춤, 10초 뒤 다시 내려감
 * - off: 버튼으로 끔
 */
export type AutoScrollState = 'unavailable' | 'playing' | 'waiting' | 'off';

let state: AutoScrollState = 'unavailable';
const listeners = new Set<() => void>();
let idleTimer: number | undefined;
let endTimer: number | undefined;

function setState(next: AutoScrollState) {
  if (state === next) return;
  state = next;
  listeners.forEach((listener) => listener());
}

function clearTimers() {
  window.clearTimeout(idleTimer);
  window.clearTimeout(endTimer);
  idleTimer = undefined;
  endTimer = undefined;
}

export const autoScrollStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getState: () => state,
  getServerState: (): AutoScrollState => 'unavailable',
  /** 버튼: 켜면 지금 자리에서 바로 내려가고, 끄면 다시 켤 때까지 그대로 둔다 */
  setEnabled(enabled: boolean) {
    if (state === 'unavailable') return;
    clearTimers();
    setState(enabled ? 'playing' : 'off');
  },
};

/** 주소에 ?autoplay 가 붙어 있으면 true (부스·발표 화면용) */
export function isAutoplayRequested() {
  return new URLSearchParams(window.location.search).has('autoplay');
}

/**
 * 손대지 않으면 페이지를 천천히 내리고, 끝에서 3초 쉰 뒤 맨 위부터 다시 내린다.
 * 마우스를 움직이는 것만으로는 멈추지 않고, 휠·터치 스크롤·스크롤 키·클릭이 들어오면 멈춘다.
 * 10초 동안 그런 입력이 없으면 그 자리에서 다시 내린다. 멈출 때 쓰는 정리 함수를 돌려준다.
 */
export function startIdleAutoScroll(lenis: Lenis) {
  setState('playing');

  const tick = (_time: number, deltaMs: number) => {
    if (state !== 'playing' || endTimer !== undefined) return;

    if (lenis.scroll >= lenis.limit - 1) {
      endTimer = window.setTimeout(() => {
        endTimer = undefined;
        if (state === 'playing') lenis.scrollTo(0, { immediate: true });
      }, END_PAUSE_MS);
      return;
    }

    lenis.scrollTo(lenis.scroll + (SPEED * deltaMs) / 1000, { immediate: true });
  };

  const onUserScroll = (event: Event) => {
    if (state === 'off') return;
    if (event.target instanceof Element && event.target.closest(`[${AUTO_SCROLL_TOGGLE_ATTR}]`)) {
      return;
    }
    clearTimers();
    setState('waiting');
    idleTimer = window.setTimeout(() => setState('playing'), IDLE_MS);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (SCROLL_KEYS.has(event.key)) onUserScroll(event);
  };

  const events = ['wheel', 'touchmove', 'pointerdown'] as const;
  events.forEach((type) => window.addEventListener(type, onUserScroll, { passive: true }));
  window.addEventListener('keydown', onKeyDown);
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    events.forEach((type) => window.removeEventListener(type, onUserScroll));
    window.removeEventListener('keydown', onKeyDown);
    clearTimers();
    setState('unavailable');
  };
}
