import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';

// Diagnostic controls have no CEM runtime or app editing handlers. Never a passing retry.
const output = resolve(process.argv[2] ?? 'dist/reports/editor-native-touch');
await mkdir(output, { recursive: true });
const results = [];
const repeats = Number(process.argv.find(arg => arg.startsWith('--repeat='))?.split('=')[1] ?? 1);
assert.ok(Number.isInteger(repeats) && repeats >= 1 && repeats <= 5);
for (const [engine, launcher] of Object.entries({ chromium, firefox })) {
    const browser = await launcher.launch();
    try {
        for (const width of [1280, 320]) for (const variant of ['center', 'text', 'mouse', 'delayed', 'before-delayed']) for (let trial = 0; trial < repeats; trial++) {
            const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: true });
            await page.setContent(`<!doctype html><style>
                body { margin:24px; } pre { box-sizing:border-box; min-height:128px; padding:16px; border:1px solid; white-space:pre; overflow:auto; }
                </style><pre contenteditable="plaintext-only" tabindex="0" aria-label="Previous">Previous source</pre>
                <pre contenteditable="plaintext-only" tabindex="0" aria-label="Target">{"title":"Unchanged source"}</pre>`);
            if (process.argv.includes('--scrolled')) await page.addStyleTag({ content: 'pre:first-of-type { margin-top:1000px; margin-bottom:1000px; } pre:last-of-type { margin-bottom:1000px; }' });
            assert.equal(await page.evaluate(() => document.scripts.length), 0);
            await page.evaluate(() => {
                window.nativeTouchTrace = [];
                for (const type of ['pointerdown', 'pointerup', 'focusin', 'beforeinput', 'input']) document.addEventListener(type, event => {
                    const selection = getSelection();
                    window.nativeTouchTrace.push({ type, target: event.target.getAttribute('aria-label'), at: performance.now(),
                        clientX: event.clientX, clientY: event.clientY, pointerType: event.pointerType,
                        anchor: selection.anchorNode?.parentElement?.getAttribute('aria-label'), selected: selection.toString() });
                }, true);
            });
            const first = page.locator('pre').first(), target = page.locator('pre').last();
            const snapshot = () => target.evaluate(node => {
                const s = getSelection();
                return { active: document.activeElement === node, ownsSelection: node.contains(s.anchorNode) && node.contains(s.focusNode),
                    anchor: s.anchorNode?.parentElement?.getAttribute('aria-label'), anchorOffset: s.anchorOffset,
                    focus: s.focusNode?.parentElement?.getAttribute('aria-label'), focusOffset: s.focusOffset,
                    selected: s.toString(), value: node.textContent, rect: node.getBoundingClientRect().toJSON(), scrollY };
            });
            await first.tap(); await page.keyboard.press('Control+a');
            if (process.argv.includes('--full-edit')) {
                const draft = 'long_source_'.repeat(30) + '\n<b>Literal pointer source</b>';
                await page.keyboard.insertText(draft);
                await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
                await page.keyboard.press('Control+z'); await page.keyboard.press('Control+y');
                await page.keyboard.press('Control+a');
            }
            await page.keyboard.insertText('Previous restored'); await page.keyboard.press('Control+Home');
            await target.scrollIntoViewIfNeeded();
            if (variant === 'before-delayed') await page.waitForTimeout(600);
            if (variant === 'mouse') await target.click();
            else await target.tap(variant === 'text' ? { position: { x: 25, y: 25 } } : undefined);
            if (variant === 'delayed') await page.waitForTimeout(500);
            const focused = await snapshot();
            await page.keyboard.press('Control+a'); const selected = await snapshot();
            await page.keyboard.insertText('Changed source'); const edited = await snapshot();
            results.push({ engine, width, variant, trial, trace: await page.evaluate(() => window.nativeTouchTrace), fullEdit: process.argv.includes('--full-edit'), scrolled: process.argv.includes('--scrolled'), focused, selected, edited, changed: edited.value === 'Changed source' });
            await page.close();
        }
    } finally { await browser.close(); }
}
await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
console.log(results.map(({ engine, width, variant, changed, focused }) => ({ engine, width, variant, changed, ownsSelection: focused.ownsSelection })));
