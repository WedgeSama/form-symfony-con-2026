import deck from './reveal';

// "Since" badge: one gold pill at the bottom-center (where the rune bar was) telling since which Symfony version
// the feature of the current slide exists. Set it with `data-since="2.3"` on the slide's <section>.
// Hidden on slides without `data-since`.
const badge = document.createElement('div');
badge.className = 'since-badge is-hidden';

const update = (): void => {
    const current = deck.getCurrentSlide() as HTMLElement | undefined;
    const since = current?.dataset.since;

    if (since) {
        badge.textContent = `Since ${since}`;
    }

    badge.classList.toggle('is-hidden', !since);
};

deck.on('ready', () => {
    (deck.getRevealElement() as HTMLElement).append(badge);
    update();
});
deck.on('slidechanged', update);
