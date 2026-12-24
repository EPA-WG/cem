import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runSliderBrowsers } from './slider-browser-runs.mjs';

function recordLaunches() {
    const launches = [];
    function type(engine) {
        return { async launch() {
            const browser = { engine, inputs: [], closes: 0, async close() { this.closes++; } };
            launches.push(browser);
            return browser;
        } };
    }
    return { launches, chromium: type('chromium'), firefox: type('firefox') };
}

test('slider matrix runs Firefox inputs concurrently in distinct launches and shares Chromium', async () => {
    const types = recordLaunches();
    const gate = Promise.withResolvers();
    const matrix = runSliderBrowsers(types, async (engine, browser, touch) => {
        assert.equal(engine, browser.engine);
        browser.inputs.push(touch);
        await gate.promise;
    });
    // Inspect the active jobs while every started input is still blocked.
    await new Promise(resolve => setImmediate(resolve));
    try {
        const inputs = engine => types.launches.filter(b => b.engine === engine).map(b => b.inputs);
        assert.deepEqual(inputs('chromium'), [[false, true]]);
        assert.deepEqual(inputs('firefox'), [[false], [true]]);
        assert.ok(types.launches.every(b => b.closes === 0));
    } finally {
        gate.resolve();
        await matrix;
    }
    assert.ok(types.launches.every(b => b.closes === 1));
});

test('release check launches Firefox mouse alone and closes it on failure', async () => {
    const types = recordLaunches();
    await assert.rejects(runSliderBrowsers(types, async (engine, browser, touch) => {
        assert.equal(engine, 'firefox');
        assert.equal(browser.engine, engine);
        assert.equal(touch, false);
        throw new Error('incomplete drag');
    }, true), /incomplete drag/);
    assert.equal(types.launches.length, 1);
    assert.equal(types.launches[0].closes, 1);
});
