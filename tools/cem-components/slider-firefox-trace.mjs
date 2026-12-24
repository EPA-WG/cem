// Diagnostic only. Keep the standard preparation, mouse commands and immediate
// and later samples. Observe capture before the runner's document listeners.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export function installTrace(matrix) {
    const { inputs, values } = window.sliderProbe;
    const describe = node => inputs.includes(node) ? node.slot : node?.localName ?? null;
    const hit = (x, y) => describe(document.elementFromPoint(x, y));
    const log = [];
    let aim;
    function record(type, event) {
        const coords = event instanceof MouseEvent ? [event.clientX, event.clientY] : null;
        log.push({
            time: performance.timeOrigin + performance.now(), type, target: describe(event?.target),
            trusted: event?.isTrusted, pointer: event?.pointerType, buttons: event?.buttons, coords,
            hit: coords && hit(...coords), aim: aim && hit(...aim), scroll: [scrollX, scrollY],
            tops: inputs.map(input => input.getBoundingClientRect().top),
            values: values(), focus: describe(document.activeElement), focused: document.hasFocus(),
            visible: document.visibilityState, active: inputs.map(input => input.matches(':active')),
        });
    }
    for (const type of ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'gotpointercapture',
        'lostpointercapture', 'mousedown', 'mouseup', 'mousemove', 'input', 'change', 'click', 'dragstart',
        'keydown', 'blur', 'focus', 'scroll', 'visibilitychange', 'touchstart', 'touchend']) {
        window.addEventListener(type, event => record(type, event), { capture: true, passive: true });
    }
    if (matrix) {
        const original = window.sliderProbe.snapshot;
        window.sliderProbe.snapshot = (...args) => ({ ...original(...args), trace: window.sliderTrace.end() });
    }
    window.sliderTrace = {
        prepared() {
            if (!matrix) return;
            const geometry = window.sliderProbe.geometry();
            record('prepared');
            log.at(-1).centers = [geometry.y, geometry.endY].map((y, i) => {
                const x = Math.round(geometry.centers[i]);
                return { x, y, hit: hit(x, y) };
            });
        },
        begin(point) {
            aim = point;
            record('before');
            return window.sliderProbe.geometry();
        },
        end() {
            record('after');
            return log.splice(0);
        },
    };
}

export async function traceFirefox({ firefox, output, followUp, openGallery, prepare, pointerTrial, run }) {
    const read = async name => JSON.parse(await readFile(resolve(followUp, name), 'utf8'));
    const targets = [];
    for (const { file, name, aim } of (await read('audit.json')).incomplete) {
        const row = await read(file);
        const { engine, touch, delivery, width, density, theme, scheme, version } = row;
        assert.deepEqual([engine, touch, delivery, width, density], ['firefox', false, 'package', 320, 'super-compact']);
        const { values, geometry, trials } = row.states.find(s => s.name === name);
        const x = trials.find(t => t.aim === aim).x;
        const y = aim === 'end' ? geometry.endY : geometry.y;
        targets.push({ file, name, aim, theme, scheme, values, version, x, y });
    }
    assert.equal(targets.length, 3);
    const peer = process.argv.find(arg => arg.startsWith('--peer='))?.slice(7) ?? 'shared';
    assert.ok(['shared', 'isolated', 'matrix', 'separate-matrix'].includes(peer));
    const rounds = Number(process.argv.find(arg => arg.startsWith('--rounds='))?.slice(9) ?? 20);
    assert.ok(Number.isSafeInteger(rounds) && rounds > 0);
    const browser = await firefox.launch();
    let other = browser;
    const results = [];
    try {
        assert.ok(targets.every(target => target.version === browser.version()));
        if (['isolated', 'separate-matrix'].includes(peer)) other = await firefox.launch();
        if (peer.endsWith('matrix')) {
            await Promise.all([run('firefox', browser, false), run('firefox', other, true)]);
            return;
        }
        const pages = await Promise.all([false, true].map(async touch => {
            const session = await openGallery('firefox', touch ? other : browser, touch);
            await session.page.setViewportSize({ width: 320, height: 900 });
            await session.page.evaluate(installTrace);
            return session;
        }));
        let finished = false;
        async function exercise({ page, errors }, touch) {
            const mode = touch ? 'touch' : 'mouse';
            for (let i = 0; touch ? !finished : i < rounds * targets.length; i++) {
                const target = targets[i % targets.length];
                const { theme, scheme, values, aim, x, y } = target;
                await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
                await page.locator('cem-gallery-page > [part=content]').evaluate((node, theme) => {
                    node.dataset.theme = 'cem-theme-' + theme;
                    node.dataset.cemDensity = 'super-compact';
                }, theme);
                await prepare(page, values);
                const geometry = await page.evaluate(point => window.sliderTrace.begin(point), [x, y]);
                const trial = await pointerTrial(page, touch, { ...geometry, y }, aim, x);
                const trace = await page.evaluate(() => window.sliderTrace.end());
                const row = { peer, mode, i, target, geometry, trial, trace, errors };
                await writeFile(resolve(output, mode + '-' + i + '.json'), JSON.stringify(row) + '\n', { flag: 'wx' });
                assert.deepEqual(errors, []);
                assert.equal(geometry.size, 20);
                if (!touch) {
                    const events = trial.events.map(e => e.type);
                    const status = !events.includes('pointerdown') ? 'no-press' : !events.includes('pointerup') ? 'no-release'
                        : !events.includes('change') ? 'no-change' : 'complete';
                    results.push(status);
                    if (status !== 'complete') console.log(i, target.name, status);
                }
            }
        }
        await Promise.all([exercise(pages[0], false).finally(() => { finished = true; }),
            exercise(pages[1], true)]);
        console.log(peer, results.length, results.filter(s => s === 'complete').length);
    } finally {
        if (other !== browser) await other.close();
        await browser.close();
    }
}
