// Each attempt starts on the launcher after Tab or the preceding dismissal.
// Test activation independently of missed entry by navigating from a known item.
export function compiledCases(engine) {
    const documents = [];
    for (const internal of [false, true]) for (const density of ['normal', 'super-compact']) {
        function add(name, items, attempts, { delayed = false, touch = false } = {}) {
            const id = [internal ? 'internal' : 'external', density, name].join('-');
            documents.push({ id, internal, density, items, delayed, touch, attempts });
        }
        const mixed = ['aria', 'button', 'unavailable'];
        add('mixed', mixed, [
            ['Enter', '', 'Enter'], ['Space', 'ArrowUp', 'Space'], ['ArrowUp'],
            ['mouse', '', 'mouse'], ['mouse', 'ArrowUp', 'mouse'], ['ArrowDown', 'ArrowDown', 'Enter'],
        ]);
        add('links', ['unavailable', 'link', 'aria'], [
            ['Enter'], ['Space'], ['ArrowDown'], ['mouse'],
            ['ArrowUp', 'ArrowDown', 'Enter'], ['ArrowUp', 'ArrowUp', 'Enter'],
        ]);
        add('all', ['aria', 'unavailable', 'aria'], [
            ['Enter', '', 'Space'], ['ArrowUp', '', 'Enter'], ['ArrowDown', 'ArrowDown', 'Enter'],
        ]);
        add('native', ['native', 'explicit', 'native'], [
            ['ArrowUp', 'ArrowDown', 'Space'], ['ArrowDown', 'ArrowUp', 'Enter'],
        ]);
        add('late-button', ['aria'], [['Enter', '', 'Enter']], { delayed: true });
        add('late-link', ['unavailable'], [['Enter']], { delayed: true });
        if (engine === 'chromium') add('touch', mixed, [
            ['touch', '', 'touch'], ['touch', 'ArrowUp', 'touch'], ['touch', 'ArrowDown', 'touch'],
        ], { touch: true });
    }
    return documents;
}
