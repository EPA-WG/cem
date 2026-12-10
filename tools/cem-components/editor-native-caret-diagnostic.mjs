import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';

// No CEM runtime, application script or synthetic selection-restoration events.
const output = resolve(process.argv[2] ?? 'dist/reports/editor-native-caret');
await mkdir(output, { recursive: true });
const results = [];
for (const [engine, launcher] of Object.entries({ chromium, firefox })) {
    const browser = await launcher.launch();
    try {
        for (const width of [1280, 320]) for (const neighbor of ['editable', 'preview']) {
            const page = await browser.newPage({ viewport: { width, height: 900 } });
            await page.setContent(`<!doctype html><html><body>
                <pre contenteditable="plaintext-only" tabindex="0" aria-label="First source" style="white-space:pre;overflow:auto;width:250px">Original source</pre>
                <pre ${neighbor === 'editable' ? 'contenteditable="plaintext-only"' : ''} tabindex="0" aria-label="Next source" style="white-space:pre;overflow:auto;width:250px">Next source</pre>
                </body></html>`);
            const first = page.locator('pre').first(), second = page.locator('pre').last();
            const snapshot = () => page.evaluate(() => {
                const first = document.querySelector('pre'), selection = document.getSelection();
                const offset = node => {
                    if (!node || !first.contains(node)) return null;
                    const range = document.createRange(); range.selectNodeContents(first); range.setEnd(node, selection.anchorOffset);
                    return range.toString().length;
                };
                return { active: document.activeElement.getAttribute('aria-label'),
                    selectionOwner: selection.anchorNode?.parentElement?.closest('pre')?.getAttribute('aria-label'),
                    anchorOffset: selection.anchorOffset, firstOffset: offset(selection.anchorNode), html: first.innerHTML };
            });
            await first.focus(); await page.keyboard.press('Control+End'); await page.keyboard.type('!');
            const before = await snapshot();
            await page.keyboard.press('Tab'); assert.equal(await second.evaluate(node => node === document.activeElement), true);
            const away = await snapshot();
            await page.keyboard.press('Shift+Tab'); assert.equal(await first.evaluate(node => node === document.activeElement), true);
            const returned = await snapshot();
            assert.equal(returned.html, before.html, 'focus traversal leaves native source DOM unchanged');
            assert.equal(before.firstOffset, 'Original source!'.length);
            // This is a controlled native-behavior comparison, not a replacement
            // for the retained application assertion or a conformance gate.
            assert.equal(returned.firstOffset, neighbor === 'editable' ? 0 : before.firstOffset);
            results.push({ engine, width, neighbor, before, away, returned });
            await page.close();
        }
    } finally { await browser.close(); }
}
await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
console.log('8 no-runtime transitions verified: editable neighbors reset selection; non-editable previews retain it.');
