/* ==========================================================
   Virat's Math Website

   1. Dark mode        button in the header, choice is remembered
   2. Active section   highlights the matching link in <nav>
   3. Back to top      button that appears after scrolling down

   Smooth scrolling and collapsible blocks (<details>) are
   handled by style.css and the browser, so they need no code here.
   ========================================================== */

(() => {
    'use strict';

    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');


    /* ---------- 1. Dark mode ---------- */

    const THEME_KEY = 'theme';

    // Storage can be blocked (e.g. private browsing), so failures are ignored
    const readTheme = () => {
        try { return localStorage.getItem(THEME_KEY); } catch { return null; }
    };
    const saveTheme = (theme) => {
        try { localStorage.setItem(THEME_KEY, theme); } catch { /* not remembered */ }
    };

    // Runs straight away, before the page is drawn, to avoid a white flash
    root.classList.toggle('dark-mode', readTheme() === 'dark');

    const ICONS = `
        <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>
        <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>`;

    const setUpDarkMode = () => {
        // Uses your own #dark-mode-toggle if the page has one, otherwise adds a button
        let toggle = document.getElementById('dark-mode-toggle');

        if (!toggle) {
            toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.id = 'dark-mode-toggle';
            toggle.className = 'icon-button theme-toggle';
            toggle.setAttribute('aria-label', 'Dark mode');
            toggle.innerHTML = ICONS;
            (document.querySelector('header') || document.body).append(toggle);
        }

        const isDark = () => root.classList.contains('dark-mode');
        const updateState = () => toggle.setAttribute('aria-pressed', String(isDark()));

        const switchTheme = () => {
            root.classList.toggle('dark-mode');
            updateState();
        };

        updateState();

        toggle.addEventListener('click', () => {
            saveTheme(isDark() ? 'light' : 'dark');

            // Cross-fade where the browser supports it
            if (document.startViewTransition && !reducedMotion.matches) {
                document.startViewTransition(switchTheme);
            } else {
                switchTheme();
            }
        });
    };


    /* ---------- 2. Active section in the navigation ---------- */

    const setUpActiveSection = () => {
        const nav = document.querySelector('nav');
        if (!nav) return;

        // Pair each link to a place on this page with the element it points to
        const entries = [...nav.querySelectorAll('a[href*="#"]')]
            .filter((link) => link.pathname === location.pathname && link.hash.length > 1)
            .map((link) => ({
                link,
                target: document.getElementById(decodeURIComponent(link.hash.slice(1))),
            }))
            .filter((entry) => entry.target);

        if (!entries.length) return;

        let active = null;

        const findCurrent = () => {
            const atBottom = window.scrollY > 0 &&
                window.innerHeight + window.scrollY >= root.scrollHeight - 2;

            // A short last section can never reach the top of the window
            if (atBottom) return entries[entries.length - 1];

            const line = window.innerHeight * 0.3;
            return entries.filter(({ target }) => target.getBoundingClientRect().top <= line).pop() || null;
        };

        const update = () => {
            const current = findCurrent();
            if (current === active) return;

            if (active) {
                active.link.classList.remove('active');
                active.link.removeAttribute('aria-current');
            }

            if (current) {
                current.link.classList.add('active');
                current.link.setAttribute('aria-current', 'true');

                // On phones the menu scrolls sideways: keep the active link in view
                const navBox = nav.getBoundingClientRect();
                const linkBox = current.link.getBoundingClientRect();
                nav.scrollBy({
                    left: linkBox.left + linkBox.width / 2 - (navBox.left + navBox.width / 2),
                    behavior: reducedMotion.matches ? 'auto' : 'smooth',
                });
            }

            active = current;
        };

        onScroll(update);
    };


    /* ---------- 3. Back to top ---------- */

    const setUpBackToTop = () => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'icon-button back-to-top';
        button.setAttribute('aria-label', 'Back to top');
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14.5 12 8.5l6 6"/></svg>';
        button.addEventListener('click', () => window.scrollTo({ top: 0 }));
        document.body.append(button);

        onScroll(() => button.classList.toggle('visible', window.scrollY > 600));
    };


    /* ---------- Helper ---------- */

    // Calls fn now, and at most once per frame while scrolling or resizing
    const onScroll = (fn) => {
        let queued = false;
        const schedule = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                fn();
            });
        };
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        fn();
    };


    /* ---------- Start ---------- */

    const start = () => {
        setUpDarkMode();
        setUpActiveSection();
        setUpBackToTop();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
