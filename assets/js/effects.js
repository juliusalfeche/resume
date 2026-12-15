// The "alive" touches: reveal on scroll, count-up numbers, active menu link, progress bar.
// Everything switches off when the visitor prefers reduced motion.

import { reducedMotion } from './motion.js';
import { scrollToTop } from './sections.js';

function reveal() {
    const items = [...document.querySelectorAll('.reveal')];
    if (!('IntersectionObserver' in window)) {
        items.forEach((item) => item.classList.add('is-visible'));
        return;
    }
    // Hero items arrive one after another (not with reduced motion: they just fade together).
    if (!reducedMotion()) {
        document.querySelectorAll('.hero .reveal').forEach((item, i) => item.style.setProperty('--delay', `${i * 0.08}s`));
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.12 });
    items.forEach((item) => observer.observe(item));
}

// Whole years since a start month, e.g. data-since="2019-03".
function yearsSince(value) {
    const [year, month] = value.split('-').map(Number);
    const now = new Date();
    const months = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
    return Math.max(0, Math.floor(months / 12));
}

// The highlight numbers count themselves: years from a start date, the rest from how many items the page has.
function countUp() {
    const numbers = [...document.querySelectorAll('.stat__count')];
    const targets = numbers.map((el) => {
        if (el.dataset.since) return yearsSince(el.dataset.since);
        if (el.dataset.countOf) return document.querySelectorAll(el.dataset.countOf).length || Number(el.textContent) || 0;
        return Number(el.dataset.count);
    });
    if (reducedMotion()) {
        numbers.forEach((el, i) => { el.textContent = String(targets[i]); });
        return;
    }
    numbers.forEach((el) => { el.textContent = '0'; });
    const stats = document.querySelector('.stats');
    // On a big screen the row is already in view at load, while it is still fading in (it is the last hero
    // item to arrive). Wait until it is fully visible, or the numbers would finish counting unseen.
    const shown = () => new Promise((resolve) => {
        if (getComputedStyle(stats).opacity === '1') { resolve(); return; }
        const done = (event) => {
            if (event.target !== stats) return;
            stats.removeEventListener('transitionend', done);
            resolve();
        };
        stats.addEventListener('transitionend', done);
        setTimeout(resolve, 2500);                      // safety net
    });
    const run = async () => {
        await shown();
        const DELAY_MS = 150;                           // short pause before the first number moves
        const COUNT_MS = 2000;                          // how long each number takes to count up
        const STAGGER_MS = 250;                         // each box starts a little after the one before it
        const SETTLE_MS = 250;                          // the small pop when a number lands
        const easeOut = (t) => 1 - (1 - t) ** 3;        // quick at the start, slowing as it lands
        const begin = performance.now() + DELAY_MS;
        const landed = new Set();

        const frame = (now) => {
            let running = false;
            numbers.forEach((el, i) => {
                const t = Math.max(0, Math.min(1, (now - begin - i * STAGGER_MS) / COUNT_MS));
                el.textContent = String(Math.round(targets[i] * easeOut(t)));
                if (t < 1) { running = true; return; }
                if (!landed.has(i)) {                   // arrived: a brief pop and flash of red
                    landed.add(i);
                    el.parentElement.animate(
                        [{ transform: 'scale(1)', color: 'var(--heading)' }, { transform: 'scale(1.12)', color: 'var(--accent-bright)', offset: 0.4 }, { transform: 'scale(1)', color: 'var(--heading)' }],
                        { duration: SETTLE_MS * 2, easing: 'ease-out' }
                    );
                }
            });
            if (running) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    };
    new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();                          // count once, not every time it scrolls past
        run();
    }, { threshold: 0.5 }).observe(stats);
}

function activeLink() {
    const links = new Map([...document.querySelectorAll('[data-nav]')].map((a) => [a.dataset.nav, a]));
    const watched = [['top', document.querySelector('.hero')], ...[...document.querySelectorAll('details.card')].map((s) => [s.id, s])];
    const menu = document.querySelector('.top-nav');
    const mark = (id) => {
        links.forEach((link, key) => {
            link.classList.toggle('is-active', key === id);
            if (key === id) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
        });
        // On phones the menu scrolls sideways: keep the active link in the middle.
        const active = links.get(id);
        if (active && menu && menu.scrollWidth > menu.clientWidth) {
            menu.scrollTo({ left: active.offsetLeft - (menu.clientWidth - active.offsetWidth) / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
        }
    };
    const observer = new IntersectionObserver((entries) => {
        if (document.documentElement.dataset.gliding) return;        // the menu already shows where we are heading
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const found = watched.find(([, el]) => el === entry.target);
            if (found) mark(found[0]);
        });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.addEventListener('nav-mark', (event) => mark(event.detail));
    watched.forEach(([, el]) => el && observer.observe(el));
    mark('top');
}

function scrollFeedback() {
    const bar = document.querySelector('.progress span');
    const nav = document.querySelector('.nav-wrap');
    const top = document.getElementById('scroll-top');
    let ticking = false;
    const update = () => {
        ticking = false;
        const root = document.documentElement;
        const max = root.scrollHeight - root.clientHeight;
        bar?.style.setProperty('--progress', (max > 0 ? root.scrollTop / max : 0).toFixed(4));
        nav?.classList.toggle('is-stuck', root.scrollTop > 8);
        top?.classList.toggle('is-visible', root.scrollTop > 500);
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
    top?.addEventListener('click', scrollToTop);
}

export function initEffects() {
    // Copyright years: from the year the site went public to the current year.
    const firstYear = 2025;
    const thisYear = new Date().getFullYear();
    document.getElementById('year').textContent = thisYear > firstYear ? `${firstYear}–${thisYear}` : String(firstYear);
    document.querySelectorAll('.years-since').forEach((el) => { el.textContent = String(yearsSince(el.dataset.since)); });
    reveal();
    countUp();
    activeLink();
    scrollFeedback();
}
