// Controlled geometry for the upward branch. The full keyboard profiles
// keep the browser's initial offsets and exercise the downward branch.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { installReopenScroll } from './priority-reopen-scroll.mjs';

for (const engine of [chromium, firefox]) {
    const browser = await engine.launch();
    try {
        const page = await browser.newPage();
        for (const mode of ['observe', 'reveal']) {
            await page.setContent(`<style>
                body { min-height: 150vh; }
                main, dialog, [role=listbox] { overflow: auto; }
                main { height: 14rem; }
                main::after, dialog::after { content: ""; display: block; height: 20rem; }
                dialog { height: 12rem; }
                cem-select { display: block; }
                [role=listbox] { box-sizing: border-box; height: 9rem; padding-block: .125rem; }
                [role=option] { height: 3rem; }
            </style>
            <main>
              <cem-select><div role="listbox"><div style="height:12rem"></div></div></cem-select>
              <button>Open</button>
              <dialog>
                <cem-select><div role="listbox" tabindex="0" aria-activedescendant="low">
                  <div role="option" id="low" aria-selected="true" data-active="true">Low</div>
                  <div role="option">Normal</div><div role="option">High</div>
                </div></cem-select>
                <button>Done</button>
              </dialog>
            </main>`);
            const observer = await page.evaluateHandle(() => ({}));
            await page.locator('main').evaluate(installReopenScroll, { observer, mode });
            await observer.evaluate(probe => {
                const dialog = document.querySelector('dialog');
                const [dense, list] = document.querySelectorAll('[role=listbox]');
                document.querySelector('button').onclick = () => {
                    probe.admission = probe.reopenScroll('admission');
                    dialog.showModal();
                };
                probe.samples = [];
                dialog.addEventListener('focus', event => {
                    if (!probe.samples.length) {
                        // Deliberately offset each scrollport before the synchronous measurement.
                        window.scrollTo(0, 16);
                        document.querySelector('main').scrollTop = 8;
                        dense.scrollTop = 4;
                        dialog.scrollTop = 6;
                        list.scrollTop = list.scrollHeight;
                    }
                    probe.samples.push(probe.reopenScroll('focus', event, dialog.matches(':modal')));
                }, true);
            });
            await page.locator('main > button').click();
            await page.keyboard.press('Tab');
            const { admission, samples } = await observer.evaluate(({ admission, samples }) => ({ admission, samples }));
            assert.equal(samples.length, 2);
            const [first, second] = samples;
            const { before, delta, selected, valid, focusPreserved } = first.attempt;
            assert.ok(valid && focusPreserved && selected === 'low' && !second.attempt);
            assert.equal(before.list[1], 4);
            assert.equal(delta, -2);
            assert.equal(first.list[1], mode === 'reveal' ? 2 : 4);
            assert.equal(before.ancestors[admission.dialogIndex][1], 6);
            assert.equal(before.ancestors[admission.names.indexOf('main')][1], 8);
            assert.equal(before.page[1], 16);
            assert.equal(before.dense[1], 4);
            for (const key of ['page', 'dense', 'ancestors']) assert.deepEqual(first[key], before[key]);
            await page.keyboard.press('Escape');
            assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Open');
            await observer.dispose();
            console.log(engine.name(), mode, 'bottom-start and scroll scope passed');
        }
    } finally {
        await browser.close();
    }
}
