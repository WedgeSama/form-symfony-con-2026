import deck from './reveal';

// Theme switcher: Shift+T toggles between the deck themes (a class on <html>, see assets/styles/themes/).
// `?theme=<name>` in the URL forces one; the choice is kept in sessionStorage (per tab), like the dev bar.
export const THEMES = ['astral-codex', 'classic'] as const;
export type Theme = typeof THEMES[number];

const STORAGE_KEY = 'theme';
const DEFAULT_THEME: Theme = 'classic';

const isTheme = (value: string | null): value is Theme => THEMES.includes(value as Theme);

const readState = (): Theme | null => {
    try {
        const value = window.sessionStorage.getItem(STORAGE_KEY);

        return isTheme(value) ? value : null;
    } catch {
        return null;
    }
};

const writeState = (theme: Theme): void => {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // sessionStorage can be unavailable (private window, blocked site data): the theme just won't persist
    }
};

export const currentTheme = (): Theme =>
    THEMES.find(theme => document.documentElement.classList.contains(`theme-${theme}`)) ?? DEFAULT_THEME;

const setTheme = (theme: Theme): void => {
    THEMES.forEach(name => document.documentElement.classList.toggle(`theme-${name}`, name === theme));
    writeState(theme);
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
};

// Next theme in THEMES (Shift+T, or a click on the dev bar's Theme block)
export const switchTheme = (): void => {
    setTheme(THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length]);
    // Fonts and sizes change with the theme: let reveal compute its scale again
    deck.layout();
};

const isTyping = (): boolean => {
    const active = document.activeElement as HTMLElement | null;

    return !!active && (active.isContentEditable || /^(input|textarea|select)$/i.test(active.tagName));
};

// Applied right away (before reveal.js is ready), so the deck never shows the other theme first
const fromUrl = new URLSearchParams(window.location.search).get('theme');
setTheme(isTheme(fromUrl) ? fromUrl : readState() ?? DEFAULT_THEME);

// Same key handling as the dev bar: capture phase, `key`, `code` and `keyCode` all checked
const isToggleKey = (event: KeyboardEvent): boolean =>
    event.shiftKey
    && !event.ctrlKey && !event.altKey && !event.metaKey
    && (event.code === 'KeyT' || event.key?.toLowerCase() === 't' || event.keyCode === 84);

document.addEventListener('keydown', event => {
    if (isToggleKey(event) && !event.repeat && !isTyping()) {
        event.preventDefault();
        switchTheme();
    }
}, true);

deck.on('ready', () => {
    deck.registerKeyboardShortcut('Shift + T', 'Switch theme');
});
