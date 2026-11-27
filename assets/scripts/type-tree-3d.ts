import { animate, utils } from 'animejs';
import deck from './reveal';

// 3D type tree (03-context/05-tree-schema): the `.type-tilt` fragment turns the `.type-scene` so the type extensions
// (`.type-ext`, translated along Z in CSS) show up as layers in front of their type. Going back un-turns it.
const TILTED = { rotateY: -55, rotateX: 12, scale: 0.9 };
const FLAT = { rotateY: 0, rotateX: 0, scale: 1 };

const sceneOf = (fragment: Element): HTMLElement | null =>
    fragment.classList.contains('type-tilt')
        ? fragment.closest('.type-stage')?.querySelector<HTMLElement>('.type-scene') ?? null
        : null;

const onFragment = (shown: boolean) => (event: { fragments?: Element[]; fragment?: Element }): void => {
    for (const fragment of event.fragments ?? (event.fragment ? [event.fragment] : [])) {
        const scene = sceneOf(fragment);

        if (scene) {
            animate(scene, { ...(shown ? TILTED : FLAT), duration: 900, ease: 'inOutCubic' });
        }
    }
};

// Entering a slide (any direction, or by URL): match the scene to its fragment state, without animation.
const sync = (): void => {
    const slide = deck.getCurrentSlide() as HTMLElement | undefined;

    slide?.querySelectorAll('.type-tilt').forEach((fragment) => {
        const scene = sceneOf(fragment);

        if (scene) {
            utils.set(scene, fragment.classList.contains('visible') ? TILTED : FLAT);
        }
    });
};

deck.on('fragmentshown', onFragment(true) as EventListener);
deck.on('fragmenthidden', onFragment(false) as EventListener);
deck.on('ready', sync);
deck.on('slidechanged', sync);
