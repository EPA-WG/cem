// Isolated scroll and refusal controls. The full profiles exercise real
// keyboard commits. Here we call only the disposable marker observer.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { installChooserGeometry } from './priority-chooser-geometry.mjs';

for (const engine of [chromium, firefox]) {
    const browser = await engine.launch();
    try {
        const page = await browser.newPage();
        for (const revealChooser of [false, true]) {
            await page.setContent(`<style>
              body { height: 150vh; width: 150vw; }
              main, dialog, [role=listbox] { overflow: auto; }
              main, dialog { height: 14rem; width: 20rem; }
              main::after, dialog::after { content: ""; display: block; width: 30rem; height: 20rem; }
              [role=listbox] { height: 9rem; box-sizing: border-box; padding-block: .125rem; }
              [role=option] { height: 3rem; }
            </style>
            <main><cem-dialog><dialog>
              <cem-select><div role="listbox" tabindex="0" aria-activedescendant="high">
                <div role="option" id="low">Low</div><div role="option">Normal</div>
                <div role="option" id="high" aria-selected="true" data-active="true">High</div>
              </div></cem-select>
              <button>Done</button>
            </dialog></cem-dialog></main>`);
            const observer = await page.evaluateHandle(() => {
                const chooser = document.querySelector('cem-select');
                chooser.value = 'high';
                document.addEventListener('focus', () => {
                    window.scrollTo(20, 20);
                    document.querySelector('main').scrollTo(12, 12);
                    document.querySelector('dialog').scrollTo(6, 6);
                }, { capture: true, once: true });
                return { write() {}, finish: () => ({}) };
            });
            await page.locator('main').evaluate(installChooserGeometry, { observer, revealChooser });
            const result = await observer.evaluate(probe => {
                const dialog = document.querySelector('dialog'), list = dialog.querySelector('[role=listbox]');
                const chooser = list.parentElement, low = list.firstElementChild, high = list.lastElementChild;
                const offsets = () => [document.scrollingElement, document.querySelector('main'), dialog]
                    .map(node => [node.scrollLeft, node.scrollTop]);
                const write = (n = 5) => probe.write({ host: 'chooser', op: 'local-markers', writes: Array(n) });
                dialog.showModal();
                const entry = list.scrollTop, before = offsets();
                const refused = [];
                list.scrollTop = 0;
                function check(change, restore) {
                    change();
                    write();
                    refused.push(list.scrollTop);
                    restore();
                }
                check(() => chooser.value = 'low', () => chooser.value = 'high');
                check(() => low.dataset.active = 'true', () => delete low.dataset.active);
                check(() => low.ariaSelected = 'true', () => low.removeAttribute('aria-selected'));
                check(() => list.setAttribute('aria-activedescendant', 'low'),
                    () => list.setAttribute('aria-activedescendant', 'high'));
                check(() => high.ariaDisabled = 'true', () => high.removeAttribute('aria-disabled'));
                check(() => dialog.querySelector('button').focus({ preventScroll: true }),
                    () => list.focus({ preventScroll: true }));
                write(0);
                refused.push(list.scrollTop);
                write();
                const down = list.scrollTop;
                high.removeAttribute('aria-selected');
                delete high.dataset.active;
                low.ariaSelected = 'true';
                low.dataset.active = 'true';
                chooser.value = 'low';
                list.setAttribute('aria-activedescendant', 'low');
                list.scrollTop = 4;
                write();
                return { entry, before, refused, down, up: list.scrollTop, after: offsets(),
                    focus: document.activeElement === list, geometry: probe.finish().geometry };
            });
            assert.deepEqual(result.before, [[20, 20], [12, 12], [6, 6]]);
            assert.deepEqual(result.after, result.before);
            assert.ok(result.focus);
            assert.deepEqual(result.refused, Array(7).fill(0));
            assert.deepEqual([result.entry, result.down, result.up], revealChooser ? [2, 2, 2] : [0, 0, 4]);
            const attempts = result.geometry.filter(e => e.step === 'reveal');
            assert.ok(attempts.every(e => e.focusPreserved));
            assert.deepEqual(attempts.filter(e => e.allowed).map(e => e.delta), revealChooser ? [2, 2, -2] : []);
            assert.equal(attempts.filter(e => !e.allowed).length, revealChooser ? 6 : 0);
            console.log(engine.name(), revealChooser ? 'reveal' : 'observe', 'focus, local commits and refusals passed');
        }
    } finally {
        await browser.close();
    }
}
