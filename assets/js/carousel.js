// The endorsements carousel.
//
// - Loops forever: Next on the last quote goes to the first, Previous on the first goes to the last.
//   (Copies of the first and last quote sit at the two ends, so the loop never looks like a rewind.)
// - Smooth: every move glides. Far jumps (photo dots, Home/End) cross-fade instead of racing past.
// - Swipe and trackpad scrolling use the browser's own scroll-snap; the mouse can drag; arrow keys work.
// - Advances by itself (longer quotes stay longer), but only while it is safe to: it pauses when the
//   mouse is over it, when a keyboard has focus, while touching or dragging, when the tab is hidden,
//   or when it is off-screen. Moving it yourself restarts the wait.

import { reducedMotion } from './motion.js';

const SLIDE_MS = 560;
const FADE_MS = 240;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function initCarousel(root) {
    if (!root) return;
    const viewport = root.querySelector('.carousel__viewport');
    const originals = [...viewport.children];
    const n = originals.length;
    if (n < 2) return;

    const prev = root.querySelector('[data-prev]');
    const next = root.querySelector('[data-next]');
    const controls = root.querySelector('.carousel__controls');
    const dotsBox = root.querySelector('.carousel__dots');
    const count = root.querySelector('.carousel__count');
    const bar = root.querySelector('.carousel__bar');

    // Layout: [copy of last] 1 2 3 4 5 6 [copy of first]. Positions 0 and n+1 are the copies.
    const copy = (slide) => {
        const c = slide.cloneNode(true);
        c.dataset.clone = 'true';
        c.setAttribute('aria-hidden', 'true');
        c.setAttribute('inert', '');
        ['aria-label', 'role', 'aria-roledescription'].forEach((a) => c.removeAttribute(a));
        return c;
    };
    viewport.prepend(copy(originals[n - 1]));
    viewport.append(copy(originals[0]));
    const all = [...viewport.children];

    let pos = 1;                          // where we are, in `all`
    let tween = 0;                        // id of the running animation
    let settleTimer = 0;
    let drag = null;                      // a mouse drag in progress
    let lastLogical = -1;
    const width = () => Math.max(1, viewport.clientWidth);
    const clampPos = (p) => Math.max(0, Math.min(n + 1, p));
    const posFromScroll = () => clampPos(Math.round(viewport.scrollLeft / width()));
    const logical = (p) => (p - 1 + n) % n;                     // 0..n-1, copies map to the real quote

    /* ---- photo dots ---- */
    const dots = originals.map((slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dot';
        const name = slide.querySelector('strong')?.textContent ?? `endorsement ${i + 1}`;
        button.setAttribute('aria-label', `Show endorsement from ${name}`);
        const avatar = slide.querySelector('.avatar');
        if (avatar) {
            const photo = document.createElement('img');
            photo.src = avatar.getAttribute('src');
            photo.alt = '';
            photo.width = 40;
            photo.height = 40;
            button.append(photo);
        }
        button.addEventListener('click', () => goTo(i + 1));
        dotsBox.append(button);
        return button;
    });
    controls.hidden = false;
    count.hidden = false;

    /* ---- keep the box as tall as the quote on screen ---- */
    const fit = ({ instant = false } = {}) => {
        const height = all[pos].offsetHeight;
        if (!height) return;                                    // not visible yet (section closed)
        if (instant) {
            viewport.style.transition = 'none';
            viewport.style.height = `${height}px`;
            void viewport.offsetHeight;
            viewport.style.transition = '';
        } else {
            viewport.style.height = `${height}px`;
        }
    };

    function update(p) {
        pos = p;
        const i = logical(p);
        dots.forEach((dot, k) => (k === i ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current')));
        count.textContent = `${i + 1} / ${n}`;
        fit();
        if (i !== lastLogical) { lastLogical = i; newQuote(); }     // a new quote: the wait starts from empty
    }

    /* ---- moving ---- */
    const jump = (p) => {                                       // instant, invisible (used on copies)
        viewport.classList.add('is-animating');
        viewport.scrollLeft = p * width();
        update(p);
        requestAnimationFrame(() => viewport.classList.remove('is-animating'));
    };

    // After landing on a copy, quietly swap to the identical real quote.
    function settle() {
        const p = posFromScroll();
        if (p === 0) jump(n);
        else if (p === n + 1) jump(1);
    }

    function slideTo(target) {
        const id = ++tween;
        const from = viewport.scrollLeft;
        const to = clampPos(target) * width();
        viewport.classList.add('is-animating');                 // pause scroll-snap while we animate
        const t0 = performance.now();
        const tick = (now) => {
            if (id !== tween) return;
            const t = Math.min(1, (now - t0) / SLIDE_MS);
            viewport.scrollLeft = from + (to - from) * ease(t);
            if (t < 1) requestAnimationFrame(tick);
            else { viewport.classList.remove('is-animating'); settle(); }
        };
        requestAnimationFrame(tick);
    }

    function fadeTo(target) {
        const id = ++tween;
        viewport.classList.add('is-fading');
        setTimeout(() => {
            if (id !== tween) return;
            jump(clampPos(target));
            viewport.classList.remove('is-fading');
            settle();
        }, FADE_MS);
    }

    // Neighbours glide; far jumps and "reduce motion" cross-fade.
    function goTo(target) {
        const p = clampPos(target);
        if (reducedMotion() || Math.abs(p - pos) > 1) fadeTo(p);
        else slideTo(p);
    }
    let dest = 1;                                               // where the last request is heading
    const step = (delta) => {
        const base = tween && dest !== pos ? dest : pos;
        dest = clampPos(base + delta);
        goTo(dest);
    };

    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));

    // Swipes and trackpad scrolls: keep the counter in step, and tidy up when they stop.
    let ticking = false;
    viewport.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(() => { ticking = false; update(posFromScroll()); });
        }
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
            if (!viewport.classList.contains('is-animating') && !viewport.classList.contains('is-dragging')) { settle(); dest = pos; }
        }, 110);
    }, { passive: true });

    viewport.addEventListener('keydown', (event) => {
        const moves = {
            ArrowLeft: () => step(-1),
            ArrowRight: () => step(1),
            Home: () => { dest = 1; fadeTo(1); },
            End: () => { dest = n; fadeTo(n); }
        };
        if (!(event.key in moves)) return;
        event.preventDefault();
        moves[event.key]();
    });

    /* ---- mouse drag (touch already works natively) ---- */
    viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        tween += 1;                                             // stop any running animation
        viewport.classList.remove('is-animating', 'is-fading');
        drag = { x: event.clientX, left: viewport.scrollLeft, start: posFromScroll(), moved: false, id: event.pointerId };
        sync();
    });
    viewport.addEventListener('pointermove', (event) => {
        if (!drag) return;
        const dx = event.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 5) {
            drag.moved = true;
            viewport.classList.add('is-dragging');
            viewport.setPointerCapture(drag.id);
        }
        if (drag.moved) viewport.scrollLeft = drag.left - dx;
    });
    const endDrag = (event) => {
        if (!drag) return;
        const { moved, start, x } = drag;
        drag = null;
        sync();
        if (!moved) return;
        const dx = event.clientX - x;
        viewport.classList.remove('is-dragging');
        dest = clampPos(start + (Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0));
        slideTo(dest);
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('dragstart', (event) => event.preventDefault());

    /* ---- sizing: stay on the same quote when the box changes size, or when its section opens ---- */
    let lastWidth = 0;
    const realign = () => {
        if (!viewport.clientWidth) return;
        lastWidth = viewport.clientWidth;
        viewport.classList.add('is-animating');
        viewport.scrollLeft = pos * width();
        requestAnimationFrame(() => viewport.classList.remove('is-animating'));
        fit({ instant: true });
    };
    const watcher = new ResizeObserver(() => {
        if (viewport.clientWidth !== lastWidth) realign();
        else fit();
    });
    watcher.observe(viewport);
    all.forEach((slide) => watcher.observe(slide));
    // Right before the section opens, size the box so it does not change height mid-animation.
    root.closest('details')?.addEventListener('opening', realign);

    /* ---- auto-advance ---- */
    const WAIT_MS = 8000;                                               // how long each quote stays (change here, or with data-interval on the carousel)
    const auto = { hover: false, focus: false, touch: false, inView: false };
    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let autoTimer = 0;
    let remaining = 0;                    // how many ms are left before the next quote
    let startedAt = 0;                    // when the clock last started ticking
    let counting = false;                 // is the clock ticking right now?

    const enabled = () => root.dataset.autoplay !== 'off';             // data-autoplay="off" turns it off
    const waitMs = () => (Number(root.dataset.interval) > 0 ? Number(root.dataset.interval) : WAIT_MS);
    // True while you are reading or interacting: the clock and the red bar stop where they are.
    const held = () => auto.hover || auto.focus || auto.touch || !!drag || (hasMouse && root.matches(':hover'));
    const canRun = () => enabled() && auto.inView && !document.hidden && !held();

    const restartBar = () => {
        bar.classList.remove('is-running', 'is-held');
        bar.style.setProperty('--dwell', `${waitMs()}ms`);
        void bar.offsetWidth;                                           // start the red bar again from empty
        bar.classList.add('is-running');
    };
    const stopClock = () => {
        clearTimeout(autoTimer);
        if (counting) { remaining = Math.max(0, remaining - (performance.now() - startedAt)); counting = false; }   // remember what is left
    };
    const startClock = () => { counting = true; startedAt = performance.now(); autoTimer = setTimeout(fire, remaining); };
    function fire() {
        counting = false;
        remaining = 0;
        if (canRun()) step(1);
        else { remaining = 800; sync(); }                               // somebody started reading at the last moment
    }

    // Decide: tick, or hold still. Holding keeps the time that is left, so it carries on afterwards.
    function sync() {
        const run = canRun();
        root.classList.toggle('is-playing', run);
        count.setAttribute('aria-live', run ? 'off' : 'polite');       // do not chatter at screen readers while it rotates
        if (!enabled()) {
            stopClock();
            remaining = 0;
            bar.classList.remove('is-running', 'is-held');
            return;
        }
        if (run) {
            if (remaining <= 0 && !counting) { remaining = waitMs(); restartBar(); }   // a fresh quote starts from empty
            bar.classList.remove('is-held');                            // the red bar carries on from where it stopped
            if (!counting) startClock();
        } else {
            stopClock();
            if (bar.classList.contains('is-running')) bar.classList.add('is-held');   // freeze the bar so it is clear it is only paused
        }
    }

    // A different quote is on screen: forget the old countdown.
    function newQuote() {
        stopClock();
        remaining = 0;
        bar.classList.remove('is-running', 'is-held');
        sync();
    }

    // Pause while the mouse is over it, so nobody gets cut off mid-sentence. It carries on when you leave.
    root.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { auto.hover = true; sync(); } });
    root.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') { auto.hover = false; sync(); } });
    // Pause while a finger is down.
    const touchDone = () => { auto.touch = false; sync(); };
    root.addEventListener('touchstart', () => { auto.touch = true; sync(); }, { passive: true });
    root.addEventListener('touchend', touchDone, { passive: true });
    root.addEventListener('touchcancel', touchDone, { passive: true });
    // Pause while a keyboard user is inside it (a plain mouse click does not count).
    root.addEventListener('focusin', (event) => { if (event.target.matches(':focus-visible')) { auto.focus = true; sync(); } });
    root.addEventListener('focusout', () => setTimeout(() => {
        const active = document.activeElement;
        auto.focus = root.contains(active) && active.matches(':focus-visible');
        sync();
    }, 0));
    // Only run while it is on screen and the tab is showing.
    new IntersectionObserver(([entry]) => { auto.inView = entry.isIntersecting; sync(); }, { threshold: 0.4 }).observe(root);
    document.addEventListener('visibilitychange', sync);

    update(1);
}
