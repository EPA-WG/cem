import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { chromium, firefox } from 'playwright';
const output = resolve(process.argv[2] ?? 'dist/reports/workspace-edit-diagnostic-native');
assert.ok(basename(output).startsWith('workspace-edit-diagnostic-'));
await mkdir(output, { recursive: true });
const results = [];
for (const [engine, launcher] of Object.entries({ chromium, firefox })) {
    const browser = await launcher.launch();
    try {
        for (const width of [1280, 320]) for (const scenario of ['textarea-scrolled', 'textarea-unscrolled', 'input-return'])
            for (const variant of ['center', 'text', 'mouse', 'after-delay', 'before-delay']) for (let trial = 0; trial < 3; trial++) {
                const page = await browser.newPage({ hasTouch: true, viewport: { width, height: 900 } });
                const input = scenario === 'input-return';
                await page.setContent(`<!doctype html><style>body{margin:24px} input,textarea{display:block;box-sizing:border-box;width:100%;font:16px monospace;padding:4px;border:1px solid}textarea{height:128px}input{height:24px}label{display:block;margin:8px 0}</style><button>Before controls</button><label>Previous ${input ? '<input aria-label="Previous" value="Previous source">' : '<textarea aria-label="Previous">Previous source</textarea>'}</label><label>Target ${input ? '<input aria-label="Target" value="Original target">' : '<textarea aria-label="Target">Original target</textarea>'}</label>`);
                if (scenario === 'textarea-scrolled') await page.addStyleTag({ content: 'label:first-of-type{margin-top:1000px;margin-bottom:1000px}label:last-of-type{margin-bottom:1000px}' });
                assert.ok(await page.evaluate(() => !document.scripts.length && !window.cemPlaygroundRuntime));
                await page.evaluate(() => {
                    window.nativeEditTrace = [];
                    const state = n => n ? { label: n.getAttribute('aria-label'), value: n.value, selection: [n.selectionStart, n.selectionEnd, n.selectionDirection] } : null;
                    for (const type of ['pointerdown','pointerup','click','focusin','keydown','keyup','beforeinput','input','selectionchange']) document.addEventListener(type, e => {
                        const r = { type, key: e.key, inputType: e.inputType, trusted: e.isTrusted, at: performance.now(), x: e.clientX, y: e.clientY, active: state(document.activeElement) };
                        window.nativeEditTrace.push(r); setTimeout(() => { r.defaultPreventedAfter = e.defaultPrevented; r.activeAfter = state(document.activeElement); }, 0);
                    }, true);
                });
                const first = page.getByRole('textbox', { name: 'Previous' }), target = input ? first : page.getByRole('textbox', { name: 'Target' });
                const state = () => target.evaluate(n => ({ active: document.activeElement === n, value: n.value, selection: [n.selectionStart, n.selectionEnd, n.selectionDirection], rect: n.getBoundingClientRect().toJSON(), scrollY }));
                await first[variant === 'mouse' ? 'click' : 'tap'](); await page.keyboard.press('Control+a');
                if (input) { await page.keyboard.insertText('Changed label'); await page.keyboard.press('Tab'); }
                else {
                    await page.keyboard.insertText('Workspace pointer draft\nSecond line'); await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
                    await page.keyboard.press('Control+z'); await page.keyboard.press('Control+y'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
                    await page.keyboard.press('Control+a'); await page.keyboard.insertText('Previous source');
                }
                const before = await state(); await target.scrollIntoViewIfNeeded();
                if (variant === 'before-delay') await page.waitForTimeout(600);
                if (variant === 'mouse') await target.click();
                else await target.tap(variant === 'text' ? { position: { x: 12, y: 10 } } : undefined);
                if (variant === 'after-delay') await page.waitForTimeout(500);
                const focused = await state(); await page.keyboard.press('Control+a'); const selected = await state();
                const expected = input ? 'Previous source' : 'Changed source';
                await page.keyboard.insertText(expected); const edited = await state();
                // Drain observation timers only after the editing outcome is captured.
                await page.evaluate(() => new Promise(done => setTimeout(done, 0)));
                results.push({ engine, version: browser.version(), width, scenario, variant, trial, before, focused, selected, edited, expected, replaced: edited.value === expected, trace: await page.evaluate(() => window.nativeEditTrace) });
                await page.close();
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
            }
    } finally { await browser.close(); }
}
console.log(JSON.stringify({ cases: results.length, replaced: results.filter(r => r.replaced).length, failures: results.filter(r => !r.replaced).map(({ trace, ...r }) => r) }, null, 2));
