import deck from './reveal';
import { currentTheme, switchTheme } from './theme-switcher';

// Dev bar: a Symfony WebProfiler-like toolbar at the top, toggled with Shift+D (or opened with `?dev` in the URL).
// The on/off state is kept in sessionStorage (per tab). Shift combinations are ignored by reveal.js
// (except navigation ones), so Shift+D cannot clash with a reveal or plugin shortcut.
// To add an info, add an entry to BLOCKS: `render` returns the value node shown in the bar.
const STORAGE_KEY = 'dev-bar';

type Context = { slide: HTMLElement };
type Block = { label: string; render: (context: Context) => Node | string };

const el = <T extends keyof HTMLElementTagNameMap>(tag: T, className?: string, text?: string): HTMLElementTagNameMap[T] => {
    const node = document.createElement(tag);

    if (className) {
        node.className = className;
    }

    if (text !== undefined) {
        node.textContent = text;
    }

    return node;
};

const ICON_COPY = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3.5V9A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>';
const ICON_DONE = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';

// navigator.clipboard needs a secure context (https or localhost): fall back to execCommand otherwise
const copyText = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);

        return true;
    } catch {
        const area = el('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();

        try {
            return document.execCommand('copy');
        } finally {
            area.remove();
        }
    }
};

const copyButton = (text: string): HTMLButtonElement => {
    const button = el('button', 'dev-bar-copy');
    button.type = 'button';
    button.tabIndex = -1;
    button.title = 'Copy template path';
    button.innerHTML = ICON_COPY;

    button.addEventListener('click', async () => {
        const copied = await copyText(text);
        button.blur(); // keep the keyboard for reveal.js (Space, arrows…)

        if (copied) {
            button.innerHTML = ICON_DONE;
            button.classList.add('is-copied');
            window.setTimeout(() => {
                button.innerHTML = ICON_COPY;
                button.classList.remove('is-copied');
            }, 1200);
        }
    });

    return button;
};

const BLOCKS: Block[] = [
    {
        // File of the current slide, tagged at build time by loaders/twig-loader.js
        label: 'Template',
        render: ({ slide }) => {
            const template = slide.dataset.template;

            if (!template) {
                return el('span', 'dev-bar-value', 'n/a');
            }

            const cut = template.lastIndexOf('/') + 1;
            const value = el('span', 'dev-bar-value dev-bar-mono');
            value.append(el('span', 'dev-bar-dim', template.slice(0, cut)), template.slice(cut));

            const wrapper = el('span', 'dev-bar-template');
            wrapper.append(value, copyButton(template));

            return wrapper;
        },
    },
    {
        // Same numbers as the slide counter
        label: 'Slide',
        render: () => el('span', 'dev-bar-value', `${deck.getSlidePastCount() + 1}/${deck.getTotalSlides()}`),
    },
    {
        label: 'Fragment',
        render: ({ slide }) => {
            const total = slide.querySelectorAll('.fragment').length;

            return el('span', 'dev-bar-value', total ? `${slide.querySelectorAll('.fragment.visible').length}/${total}` : '–');
        },
    },    {
        // Switched with Shift+T (assets/scripts/theme-switcher.ts)
        label: 'Theme',
        render: () => {
            const button = el('button', 'dev-bar-value dev-bar-switch', currentTheme());
            button.type = 'button';
            button.tabIndex = -1;
            button.title = 'Switch theme (Shift+T)';
            button.addEventListener('click', () => {
                button.blur(); // keep the keyboard for reveal.js (Space, arrows…)
                switchTheme();
            });

            return button;
        },
    },
];

const readState = (): boolean => {
    try {
        return window.sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
};

const writeState = (enabled: boolean): void => {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch {
        // sessionStorage can be unavailable (private window, blocked site data): the bar just won't persist
    }
};

const bar = el('div', 'dev-bar');
bar.hidden = true;

const brand = el('span', 'dev-bar-brand', 'DEV');
const values = new Map<Block, HTMLElement>();

bar.append(brand);

BLOCKS.forEach(block => {
    const wrapper = el('div', 'dev-bar-block');
    const content = el('span', 'dev-bar-content');

    wrapper.append(el('span', 'dev-bar-label', block.label), content);
    bar.append(wrapper);
    values.set(block, content);
});

const update = (): void => {
    const slide = deck.getCurrentSlide() as HTMLElement | undefined;

    if (bar.hidden || !slide) {
        return;
    }

    values.forEach((content, block) => content.replaceChildren(block.render({ slide })));
};

const setEnabled = (enabled: boolean): void => {
    bar.hidden = !enabled;
    document.documentElement.classList.toggle('dev-mode', enabled);
    writeState(enabled);
    update();
    // The deck is pushed down by the bar height: let reveal compute its scale again
    deck.layout();
};

const isTyping = (): boolean => {
    const active = document.activeElement as HTMLElement | null;

    return !!active && (active.isContentEditable || /^(input|textarea|select)$/i.test(active.tagName));
};

document.body.append(bar);

// Capture phase, so nothing else can swallow the event; `key`, `code` and `keyCode` are all checked
// because some keyboards, remote desktops and browsers do not fill all of them.
const isToggleKey = (event: KeyboardEvent): boolean =>
    event.shiftKey
    && !event.ctrlKey && !event.altKey && !event.metaKey
    && (event.code === 'KeyD' || event.key?.toLowerCase() === 'd' || event.keyCode === 68);

document.addEventListener('keydown', event => {
    if (isToggleKey(event) && !event.repeat && !isTyping()) {
        event.preventDefault();
        setEnabled(bar.hidden);
    }
}, true);

deck.on('ready', () => {
    deck.registerKeyboardShortcut('Shift + D', 'Toggle dev bar');

    // `?dev` in the URL opens the bar too, whatever the keyboard
    if (readState() || new URLSearchParams(window.location.search).has('dev')) {
        setEnabled(true);
    }
});
deck.on('slidechanged', update);
deck.on('fragmentshown', update);
deck.on('fragmenthidden', update);
document.addEventListener('themechange', update);
