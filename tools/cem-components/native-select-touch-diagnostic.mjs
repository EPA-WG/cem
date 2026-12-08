import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';

// Diagnostic only: no component runtime, event handlers, application CSS or
// synthetic value assignment. Keep the raw pointer fixture assertion separate.
const output = resolve(process.argv[2] ?? 'dist/reports/table-native-select-diagnostic.json');
const rows = [];
for (const [name, engine] of Object.entries({ chromium, firefox })) {
    const browser = await engine.launch();
    try {
        for (const hasTouch of [false, true]) {
            const page = await browser.newPage({ hasTouch });
            for (const route of ['keyboard', 'pointer-home-enter', 'pointer-escape-home-tab', 'pointer-keyboard-reentry']) {
                await page.setContent('<!doctype html><button>Before</button><label>Size <select><option>10</option><option selected>25</option><option>50</option></select></label><button>After</button>');
                const select = page.getByRole('combobox', { name: 'Size' });
                if (route === 'keyboard') {
                    await page.getByRole('button', { name: 'Before' }).focus();
                    await page.keyboard.press('Tab');
                } else await select[hasTouch ? 'tap' : 'click']();
                const focusedAfterEntry = await select.evaluate(node => document.activeElement === node);
                if (route.includes('escape') || route === 'pointer-keyboard-reentry') await page.keyboard.press('Escape');
                if (route === 'pointer-keyboard-reentry') {
                    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
                }
                await page.keyboard.press('Home');
                await page.keyboard.press(route === 'pointer-home-enter' ? 'Enter' : 'Tab');
                const value = await select.inputValue();
                rows.push({ browser: name, version: browser.version(), hasTouch, route, focusedAfterEntry, value, selectedFirst: value === '10' });
                assert.ok(focusedAfterEntry, 'native entry must focus the select');
                if (route === 'keyboard') assert.equal(value, '10', 'control calibration: native keyboard selection');
            }
            await page.close();
        }
    } finally { await browser.close(); }
}
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(rows, null, 2) + '\n');
console.log(JSON.stringify(rows, null, 2));
