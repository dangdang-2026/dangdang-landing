import type Lenis from 'lenis';

import { gsap } from '@/animations/gsap';

/** 1초에 내려가는 거리(px) */
const SPEED = 70;
/** 끝에 닿은 뒤 맨 위로 돌아가기까지 쉬는 시간 */
const END_PAUSE_MS = 3000;
/** 마지막 입력 뒤 자동 스크롤을 다시 시작하기까지 기다리는 시간 */
const IDLE_MS = 10000;

/** 주소에 ?autoplay 가 붙어 있으면 true (부스·발표 화면용) */
export function isAutoplayRequested() {
  return new URLSearchParams(window.location.search).has('autoplay');
}

/**
 * 손대지 않으면 페이지를 천천히 내리고, 끝에서 3초 쉰 뒤 맨 위부터 다시 내린다.
 * 마우스·휠·터치·키보드 입력이 들어오면 멈추고, 10초 동안 입력이 없으면 그 자리에서 다시 내린다.
 * 멈출 때 쓰는 정리 함수를 돌려준다.
 */
export function startIdleAutoScroll(lenis: Lenis) {
  let running = true;
  let idleTimer: number | undefined;
  let endTimer: number | undefined;
  let lastX = -1;
  let lastY = -1;

  const tick = (_time: number, deltaMs: number) => {
    if (!running || endTimer !== undefined) return;

    if (lenis.scroll >= lenis.limit - 1) {
      endTimer = window.setTimeout(() => {
        endTimer = undefined;
        if (running) lenis.scrollTo(0, { immediate: true });
      }, END_PAUSE_MS);
      return;
    }

    lenis.scrollTo(lenis.scroll + (SPEED * deltaMs) / 1000, { immediate: true });
  };

  const onActivity = () => {
    running = false;
    window.clearTimeout(endTimer);
    endTimer = undefined;
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      running = true;
    }, IDLE_MS);
  };

  // 스크롤만 돼도 브라우저가 같은 자리 mousemove 를 보낼 수 있어서, 실제로 커서가 움직였을 때만 입력으로 본다
  const onMouseMove = (event: MouseEvent) => {
    const isFirst = lastX < 0;
    const moved = event.clientX !== lastX || event.clientY !== lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    // 페이지가 뜰 때 커서 자리를 알려 주는 첫 이벤트는 기준점으로만 쓴다
    if (moved && !isFirst) onActivity();
  };

  const activityEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  activityEvents.forEach((type) => window.addEventListener(type, onActivity, { passive: true }));
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    activityEvents.forEach((type) => window.removeEventListener(type, onActivity));
    window.removeEventListener('mousemove', onMouseMove);
    window.clearTimeout(idleTimer);
    window.clearTimeout(endTimer);
  };
}
