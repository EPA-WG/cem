// Isolated packed and observed runs of the same registry scenarios.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

export async function collectRegistryComparison({ cases, key, observe, inspect }) {
    const output = resolve(process.argv[2]);
    await mkdir(output);
    const installed = await unpackPlaygroundPackages(resolve(import.meta.dirname, '../..'), output, process.argv[3]);
    const origin = 'http://127.0.0.1';
    const folder = '/node_modules/@epa-wg/cem-components/';
    const lib = '/node_modules/@epa-wg/cem-elements/dist/lib/cem-elements.js';
    const packed = await readFile(join(installed, lib), 'utf8');
    const traced = observe(packed);
    const map = await readFile(join(installed, folder, 'playgrounds/bundle.importmap.package.json'), 'utf8');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script type="importmap">${map}</script></head><body data-cem-density="super-compact"></body></html>`;
    async function visit(browser, engine, mode, test) {
        const page = await browser.newPage();
        const row = { engine, version: browser.version(), mode, test, errors: [] };
        page.on('pageerror', error => row.errors.push(error.message));
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            const file = resolve(installed, '.' + url.pathname);
            if (url.origin !== origin || !file.startsWith(installed + '/')) return route.abort();
            if (url.pathname === folder + 'dist/probe.html') return route.fulfill({ contentType: 'text/html', body: html });
            if (url.pathname === lib && mode === 'trace') return route.fulfill({ contentType: 'text/javascript', body: traced });
            try {
                await route.fulfill({ path: file });
            } catch (error) {
                row.errors.push(error.message);
                await route.abort();
            }
        });
        const name = key(engine, mode, test);
        try {
            await page.goto(origin + folder + 'dist/probe.html');
            row.result = await page.evaluate(inspect, test);
            row.trace = await page.evaluate(() => window.registryTrace);
        } catch (error) {
            row.errors.push(error.message);
        } finally {
            await writeFile(join(output, name + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
            await page.close();
        }
        console.log(name, row.errors, row.trace?.length);
        assert.deepEqual(row.errors, []);
    }
    await Promise.all(Object.entries({ chromium, firefox }).map(async ([engine, type]) => {
        const browser = await type.launch();
        try {
            for (const test of cases) {
                for (const mode of ['packed', 'trace']) await visit(browser, engine, mode, test);
            }
        } finally {
            await browser.close();
        }
    }));
}
