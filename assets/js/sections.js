// Accordion sections with smooth opening and closing, and a smooth glide to the section you pick.
//
// Why this is built by hand: the browser's own <details> opens and closes instantly, which makes
// the page jump. Here the height is animated, and the page scrolls in one smooth, steady movement
// that ends exactly where the section lands.

import { reducedMotion } from './motion.js';

const OPEN_MS = 440;                        // how long a section takes to open or close
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const GAP = 16;                             // breathing room between the menu and the section

let cards = [];
let printing = false;
let scrollJob = 0;

const root = document.documentElement;
const navHeight = () => document.querySelector('.nav-wrap')?.offsetHeight ?? 0;
const bodyOf = (details) => details.querySelector(':scope > .card__body, :scope > .cap__body');
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function docTop(element) {
    let y = 0;
    for (let node = element; node; node = node.offsetParent) y += node.offsetTop;
    return y;
}

// While sections slide (or while we peek at their sizes) the page must not get shorter,
// or the browser would push the scroll position up and the page would jerk.
let holds = 0;
function holdPageHeight() {
    if (holds++ === 0) document.body.style.minHeight = `${root.scrollHeight}px`;
    let released = false;
    return () => {
        if (released) return;
        released = true;
        if (--holds === 0) document.body.style.minHeight = '';
    };
}

/* ---------- opening and closing one section ---------- */

function setOpen(details, open) {
    const body = bodyOf(details);

    // Reduced motion (or printing): no sliding. A short fade-in keeps it from feeling abrupt.
    if (reducedMotion() || printing) {
        details._anim?.cancel();
        details._anim = null;
        details._closing = false;
        details.classList.remove('is-closing');
        details.open = open;
        if (open && body && !printing) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
        return Promise.resolve();
    }

    const releaseMeasure = holdPageHeight();
    const from = details.getBoundingClientRect().height;
    details._anim?.cancel();

    let to;
    if (open) {
        details.open = true;
        details.dispatchEvent(new CustomEvent('opening'));       // lets the carousel size itself first
        to = details.getBoundingClientRect().height;
    } else {
        details.open = false;
        to = details.getBoundingClientRect().height;             // closed height
        details.open = true;                                     // stay open while it animates shut
    }
    releaseMeasure();
    details._closing = !open;
    details.classList.toggle('is-closing', !open);

    const slide = details.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: OPEN_MS, easing: EASE });
    details._anim = slide;
    const fade = body?.animate(
        open ? [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1 }, { opacity: 0 }],
        { duration: open ? OPEN_MS * 0.9 : OPEN_MS * 0.55, easing: open ? EASE : 'ease-in', fill: open ? 'none' : 'forwards' }
    );

    return slide.finished
        .then(() => { if (!open) details.open = false; })
        .catch(() => { /* a newer click took over */ })
        .finally(() => {
            fade?.cancel();
            if (details._anim === slide) { details._anim = null; details._closing = false; details.classList.remove('is-closing'); }
        });
}

/* ---------- smooth scrolling ---------- */

// Where the page should end up (scroll position) once `target` is open and `others` are closed.
// Measured in one go with no repainting in between, with the page height held so nothing moves.
function finalScrollFor(target, others) {
    const release = holdPageHeight();
    const before = [target, ...others].map((d) => [d, d.open]);
    others.forEach((d) => { d.open = false; });
    target.open = true;
    const container = document.querySelector('.container');
    const finalHeight = Math.max(window.innerHeight, docTop(container) + container.offsetHeight);   // how tall the page will really be
    const y = Math.max(0, Math.min(finalHeight - window.innerHeight, docTop(target) - navHeight() - GAP));
    before.forEach(([d, wasOpen]) => { d.open = wasOpen; });
    release();
    return y;
}

function glide(y, duration) {
    const job = ++scrollJob;
    const start = window.scrollY;
    const t0 = performance.now();
    root.dataset.gliding = 'true';
    return new Promise((resolve) => {
        const frame = (now) => {
            if (job !== scrollJob) return resolve(false);            // replaced, or the visitor took over
            const p = Math.min(1, (now - t0) / duration);
            window.scrollTo({ top: start + (y - start) * ease(p), behavior: 'instant' });
            if (p < 1) requestAnimationFrame(frame);
            else { delete root.dataset.gliding; resolve(true); }
        };
        requestAnimationFrame(frame);
    });
}

const glideTime = (distance) => Math.min(1100, 600 + distance * 0.12);

function stopGliding() {
    scrollJob += 1;
    delete root.dataset.gliding;
}

export function scrollToTop() {
    if (reducedMotion()) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    glide(0, glideTime(window.scrollY));
}

// Open `target`, close its neighbours, and glide to it. All at the same time.
async function reveal(target, group, { instant = false } = {}) {
    const others = group.filter((d) => d !== target);
    const y = finalScrollFor(target, others);

    if (instant || reducedMotion()) {
        others.forEach((d) => setOpen(d, false));
        setOpen(target, true);
        window.scrollTo({ top: y, behavior: 'instant' });
        return;
    }

    const release = holdPageHeight();
    try {
        const animations = [
            ...others.filter((d) => d.open && !d._closing).map((d) => setOpen(d, false)),
            setOpen(target, true)
        ];
        const arrived = await glide(y, glideTime(Math.abs(y - window.scrollY)));
        await Promise.all(animations);
        if (!arrived) return;

        // A last tiny nudge if anything moved while the sections were still sliding.
        release();
        const want = Math.max(0, Math.min(root.scrollHeight - window.innerHeight, docTop(target) - navHeight() - GAP));
        if (Math.abs(window.scrollY - want) > 2) await glide(want, 260);
    } finally {
        release();
    }
}

export function goTo(id, { instant = false } = {}) {
    document.dispatchEvent(new CustomEvent('nav-mark', { detail: id }));
    if (id === 'top') {
        history.replaceState(null, '', location.pathname + location.search);
        if (instant || reducedMotion()) window.scrollTo({ top: 0, behavior: 'instant' });
        else glide(0, glideTime(window.scrollY));
        return;
    }
    const target = document.getElementById(id);
    if (!target || !target.matches('details.card')) return;
    history.replaceState(null, '', `#${id}`);
    reveal(target, cards, { instant });
}

/* ---------- clicking a section title ---------- */

function onSummary(event) {
    event.preventDefault();                                           // we animate it ourselves
    const details = event.currentTarget.parentElement;
    if (details.open && !details._closing) { setOpen(details, false); return; }
    const group = details.classList.contains('card')
        ? cards
        : [...details.parentElement.querySelectorAll(':scope > details.cap')];
    reveal(details, group);
}

/* ---------- printing: open everything, then put it back ---------- */

let before = [];

function openEverything() {
    printing = true;
    before = [...document.querySelectorAll('details')].map((d) => [d, d.open]);
    before.forEach(([d]) => { d._anim?.cancel(); d.open = true; });
}

function restore() {
    before.forEach(([d, wasOpen]) => { d.open = wasOpen; });
    before = [];
    printing = false;
}

export function initSections() {
    cards = [...document.querySelectorAll('details.card')];

    document.querySelectorAll('details.card > summary, details.cap > summary').forEach((summary) => {
        summary.addEventListener('click', onSummary);
    });
    document.querySelectorAll('[data-nav]').forEach((link) => {
        link.addEventListener('click', (event) => { event.preventDefault(); goTo(link.dataset.nav); });
    });

    // If the visitor scrolls, drags or presses a key while we are gliding, they take over at once.
    ['wheel', 'touchstart', 'keydown'].forEach((type) => window.addEventListener(type, stopGliding, { passive: true }));

    // A link like juliusalfeche.com/#projects opens that section.
    const fromHash = (instant) => {
        const id = decodeURIComponent(location.hash.slice(1));
        if (id && document.getElementById(id)) goTo(id, { instant });
    };
    if (location.hash) fromHash(true);
    window.addEventListener('hashchange', () => fromHash(false));

    window.addEventListener('beforeprint', openEverything);
    window.addEventListener('afterprint', restore);
}
