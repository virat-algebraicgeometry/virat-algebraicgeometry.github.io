/* ==========================================================================
   Virat Chauhan's Math Expository Website

   The page works without this file. With it, visitors also get:

     1. Light and dark      a button on the cover; follows the device until used
     2. Active section      marks the current section in <nav>, if there is one
     3. Section links       a small § beside each title, to share that section
     4. Placeholders        the keyboard skips "Coming soon" links, like the mouse
     5. Fold-out blocks     opens <details> for links that lead into them, and
                            for printing
     6. Back to top         a button that appears after scrolling down

   Load it in the <head> of index.html, above the stylesheet, so that the
   right colours are chosen before the page is drawn:
       <script src="js/scripts.js"></script>

   All looks are in styles.css. To switch a feature off, delete its line in
   "Start" at the bottom.
   ========================================================================== */

(() => {
    'use strict';

    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');


    /* ---------- Helpers ---------- */

    // Calls fn now, then at most once per frame while scrolling or resizing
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

    // The element that a hash such as "#articles" points to, or null
    const targetOf = (hash) => {
        try {
            return document.getElementById(decodeURIComponent(hash.slice(1)));
        } catch {
            return null;                     // Malformed address
        }
    };

    const makeButton = (className, label, icon) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `icon-button ${className}`;
        button.setAttribute('aria-label', label);
        button.innerHTML = icon;
        return button;
    };

    const ICONS = {
        theme: `
            <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>
            <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>`,
        up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14.5 12 8.5l6 6"/></svg>',
    };


    /* ---------- 1. Light and dark ---------- */

    const THEME_KEY = 'theme';
    const deviceIsDark = window.matchMedia('(prefers-color-scheme: dark)');

    // The visitor's own choice: 'light', 'dark', or null to follow the device.
    // Storage can be blocked (e.g. private browsing); the choice then lasts
    // until the page is closed.
    let choice = null;

    const readChoice = () => {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            return saved === 'light' || saved === 'dark' ? saved : null;
        } catch {
            return null;
        }
    };

    const saveChoice = () => {
        try {
            if (choice) localStorage.setItem(THEME_KEY, choice);
            else localStorage.removeItem(THEME_KEY);
        } catch { /* Not remembered */ }
    };

    const isDark = () => (choice ? choice === 'dark' : deviceIsDark.matches);

    const applyTheme = () => {
        root.classList.toggle('dark-mode', isDark());
        root.classList.toggle('light-mode', !isDark());
        document.getElementById('dark-mode-toggle')?.setAttribute('aria-pressed', String(isDark()));
    };

    // Runs straight away, before the page is drawn, to avoid a flash
    choice = readChoice();
    applyTheme();

    const setUpTheme = () => {
        // Uses your own #dark-mode-toggle if the page has one, otherwise adds a button
        let toggle = document.getElementById('dark-mode-toggle');
        if (!toggle) {
            toggle = makeButton('theme-toggle', 'Dark mode', ICONS.theme);
            toggle.id = 'dark-mode-toggle';
            (document.querySelector('header') || document.body).append(toggle);
        }
        applyTheme();

        toggle.addEventListener('click', () => {
            const next = isDark() ? 'light' : 'dark';
            const device = deviceIsDark.matches ? 'dark' : 'light';

            // Back to what the device uses: forget the choice and follow it again
            choice = next === device ? null : next;
            saveChoice();

            // Cross-fade where the browser supports it
            if (document.startViewTransition && !reducedMotion.matches) {
                document.startViewTransition(applyTheme);
            } else {
                applyTheme();
            }
        });

        // The device switches, for example at sunset
        deviceIsDark.addEventListener('change', applyTheme);

        // The button was used in another tab
        window.addEventListener('storage', (event) => {
            if (event.key !== THEME_KEY && event.key !== null) return;
            choice = readChoice();
            applyTheme();
        });
    };


    /* ---------- 2. Active section in the navigation ---------- */

    const setUpActiveSection = () => {
        const nav = document.querySelector('nav');
        if (!nav) return;

        // Pair each link to a place on this page with the element it points to
        const entries = [...nav.querySelectorAll('a[href*="#"]')]
            .filter((link) => link.pathname === location.pathname && link.hash.length > 1)
            .map((link) => ({ link, target: targetOf(link.hash) }))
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

        onScroll(() => {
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
        });
    };


    /* ---------- 3. Section links ---------- */

    // For every <section id="..."> with an <h2>. Right-click the § to copy its
    // address, or click it and copy the address bar.
    const setUpSectionLinks = () => {
        document.querySelectorAll('main section[id] > h2').forEach((title) => {
            const link = document.createElement('a');
            link.className = 'section-link';
            link.href = `#${encodeURIComponent(title.parentElement.id)}`;
            link.textContent = '§';
            link.setAttribute('aria-label', `Link to “${title.textContent.trim()}”`);
            title.append(' ', link);
        });
    };


    /* ---------- 4. Placeholders ---------- */

    // Links such as href="path_to_article1" lead nowhere yet. The stylesheet
    // stops the mouse; this stops the keyboard as well. They work normally once
    // you enter a real address.
    const setUpPlaceholders = () => {
        document.querySelectorAll('main a[href^="path_to"]').forEach((link) => {
            link.tabIndex = -1;
            link.setAttribute('aria-disabled', 'true');
        });
    };


    /* ---------- 5. Fold-out blocks ---------- */

    const setUpDetails = () => {
        // A link to something inside a closed block opens the block first
        const openTarget = () => {
            const target = location.hash.length > 1 ? targetOf(location.hash) : null;
            let block = target?.closest('details');
            if (!block || block.open) return;

            while (block) {
                block.open = true;
                block = block.parentElement.closest('details');
            }
            target.scrollIntoView();
        };
        openTarget();
        window.addEventListener('hashchange', openTarget);

        // Solutions are printed in full, then folded up again
        let opened = [];
        window.addEventListener('beforeprint', () => {
            opened = [...document.querySelectorAll('details:not([open])')];
            opened.forEach((block) => { block.open = true; });
        });
        window.addEventListener('afterprint', () => {
            opened.forEach((block) => { block.open = false; });
            opened = [];
        });
    };


    /* ---------- 6. Back to top ---------- */

    const setUpBackToTop = () => {
        const button = makeButton('back-to-top', 'Back to top', ICONS.up);

        button.addEventListener('click', () => {
            window.scrollTo({ top: 0 });     // Smooth or not: styles.css decides

            // The button is about to vanish, so keyboard users continue from the title
            const title = document.querySelector('h1');
            if (title) {
                title.tabIndex = -1;
                title.focus({ preventScroll: true });
            }
        });

        document.body.append(button);
        onScroll(() => button.classList.toggle('visible', window.scrollY > 600));
    };


    /* ---------- Start ---------- */

    const start = () => {
        setUpTheme();
        setUpActiveSection();
        setUpSectionLinks();
        setUpPlaceholders();
        setUpDetails();
        setUpBackToTop();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
