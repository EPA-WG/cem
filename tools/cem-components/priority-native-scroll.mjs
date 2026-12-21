// Standalone native control for the Priority return-scroll traces.
// Usage: node tools/cem-components/priority-native-scroll.mjs <fresh-directory> <firefox|chromium> [rounds]
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, firefox } from 'playwright';

const [directory, engine, count = '3'] = process.argv.slice(2);
const rounds = Number(count);
assert.ok(directory && ['firefox', 'chromium'].includes(engine) && Number.isSafeInteger(rounds) && rounds > 0);
await mkdir(directory);

const options = '<option>Low</option><option selected>Normal</option><option>High</option>';
const html = `<!doctype html>
<html lang="en">
<title>Native dialog keyboard scroll</title>
<main style="padding-block: 150rem 375rem">
  <select id="original" aria-label="Priority" size="3">${options}</select>
  <button id="launcher" commandfor="chooser" command="show-modal">Choose priority</button>
  <dialog id="chooser" aria-label="Choose priority">
    <select id="list" aria-label="Priority" size="3">${options}</select>
    <form method="dialog"><button id="done" autofocus>Done</button></form>
  </dialog>
</main>
</html>`;
await writeFile(join(directory, 'native.html'), html);

// Only the initial calibration positions the page. All subsequent focus,
// selection, opening, dismissal and scrolling belong to the browser.
async function installTrace() {
    const launcher = document.querySelector('#launcher');
    const modal = document.querySelector('dialog');
    const list = modal.querySelector('select');
    const original = document.querySelector('#original');
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    launcher.scrollIntoView({ block: 'center' });
    launcher.focus();
    await frame();
    await frame();
    const trace = [];
    const mark = (step, event) => trace.push({
        step, at: performance.now(), y: scrollY, active: document.activeElement?.id,
        modal: modal.matches(':modal'), dialogY: modal.scrollTop, listY: list.scrollTop,
        selected: list.value, original: original.value,
        target: event?.target === document ? 'page' : event?.target.id,
        key: event?.key, trusted: event?.isTrusted, prevented: event?.defaultPrevented,
    });
    for (const type of ['keydown', 'keyup', 'click', 'command', 'focusin', 'focusout', 'beforetoggle',
        'toggle', 'input', 'change', 'cancel', 'close', 'scroll', 'scrollend'])
        document.addEventListener(type, event => mark(type, event), { capture: true, passive: true });
    const sample = () => {
        mark('frame');
        requestAnimationFrame(sample);
    };
    mark('start');
    requestAnimationFrame(sample);
    window.nativeScroll = {
        trace, mark,
        async frames(count) {
            for (let i = 0; i < count; i++) await frame();
            mark('frames-' + count);
        },
        async observe() {
            // Fixed observation window, including controls that never fire scrollend.
            const start = performance.now();
            do { await frame(); } while (performance.now() - start < 700);
            mark('observed');
        },
    };
    return { maximum: document.scrollingElement.scrollHeight - innerHeight, initial: scrollY,
        fixtureOnly: !document.scripts.length && !window.cemPlaygroundRuntime };
}

function classify({ trace, target, key, schedule, initial, maximum, fixtureOnly }) {
    const failures = [];
    const check = (ok, message) => { if (!ok) failures.push(message); };
    const keys = trace.filter(e => e.step === 'keydown');
    const edit = keys.find(e => e.key === key);
    const escape = keys.find(e => e.key === 'Escape');
    const tab = keys.findLast(e => e.key === 'Tab');
    const returned = trace.find(e => e.step === 'focusin' && e.target === 'launcher' && !e.modal);
    const position = e => trace.indexOf(e);
    const first = trace.find(e => e.y !== initial);
    const scroll = trace.find(e => e.step === 'scroll' && e.target === 'page' && e.y !== initial);
    const before = (a, b) => a && b && position(a) < position(b);
    const open = schedule === 'stay-open';
    const firstFocus = trace.find(e => e.step === 'focusin' && e.modal);
    const cancel = trace.find(e => e.step === 'cancel');
    const command = trace.find(e => e.step === 'command');
    const boundary = key === 'Home' ? 0 : maximum;
    const edge = key && trace.find(e => e.y === boundary);
    const observed = trace.find(e => e.step === 'observed');
    check(fixtureOnly && initial > 0 && initial < maximum, 'invalid calibration');
    check(keys.every(e => e.trusted && !e.prevented) && keys[0]?.key === 'Enter' && keys[0].target === 'launcher',
        'launcher or trusted delivery');
    check(command?.trusted && firstFocus?.target === 'done' && before(command, firstFocus), 'native opening');
    if (key) check(edit?.target === target && edit.modal && before(firstFocus, edit) && before(edit, escape) &&
        edit.y === initial && (!first || before(edit, first)), 'edit delivery');
    check(escape?.modal && escape.target === target && cancel?.trusted && before(escape, cancel) && before(cancel, returned), 'native dismissal');
    check(before(returned, tab) && tab.target === 'launcher' && !tab.modal && trace.at(-1).active === 'original',
        'return navigation');
    const during = schedule === 'late-tab' ? before(returned, observed) && before(observed, tab) : before(tab, observed);
    check(observed?.modal === open && (open ? before(observed, escape) : during), 'observation order');
    const expected = target === 'list' && key ? (key === 'Home' ? 'Low' : 'High') : 'Normal';
    check(escape?.selected === expected && trace.at(-1).selected === expected &&
        trace.every(e => e.original === 'Normal'), 'native selection');
    check(trace.every(e => e.dialogY === 0 && e.listY === 0), 'internal scroll');
    check(!first, 'page moved');
    return { failures, firstChange: first && (before(first, escape) ? 'open' :
        before(first, returned) ? 'closing' : before(first, tab) ? 'returned' : 'after-tab'),
        firstScrollModal: scroll?.modal, firstScrollMs: scroll && edit && scroll.at - edit.at,
        edgeReached: !!edge, edgeWhileOpen: edge?.modal,
        yAtEscape: escape?.y, yAtReturn: returned?.y, yAtTab: tab?.y, yAtEnd: trace.at(-1).y,
        range: [Math.min(...trace.map(e => e.y)), Math.max(...trace.map(e => e.y))] };
}

const browser = await ({ firefox, chromium })[engine].launch();
const context = await browser.newContext({ viewport: { width: 320, height: 900 }, reducedMotion: 'reduce' });
const report = { engine, version: browser.version(), rounds, rows: [] };
const save = () => writeFile(join(directory, 'native.json'), JSON.stringify(report, null, 2) + '\n');

async function run(round, target, key, schedule) {
    const page = await context.newPage();
    const press = key => page.keyboard.press(key);
    const frames = count => page.evaluate(n => window.nativeScroll.frames(n), count);
    const observe = () => page.evaluate(() => window.nativeScroll.observe());
    const row = { round, target, key, schedule, errors: [] };
    report.rows.push(row);
    page.on('pageerror', error => row.errors.push(error.message));
    try {
        await page.setContent(html);
        Object.assign(row, await page.evaluate(installTrace));
        await press('Enter');
        if (target === 'list') await press('Shift+Tab');
        if (key) await press(key);
        if (schedule === 'stay-open') await observe();
        await press('Escape');
        if (schedule === 'late-tab') await observe();
        else await frames(schedule === 'eight-frames' ? 8 : 2);
        await press('Shift+Tab');
        if (schedule === 'rapid' || schedule === 'eight-frames') await observe();
        else await frames(2);
        row.trace = await page.evaluate(() => window.nativeScroll.trace);
        Object.assign(row, classify(row));
        if (row.errors.length) row.failures.push('page error');
        console.log(round, target, key, schedule, row.firstChange, row.yAtReturn, row.yAtTab, row.yAtEnd, row.failures);
    } finally {
        row.trace ??= await page.evaluate(() => window.nativeScroll?.trace).catch(() => null);
        await save();
        await page.close();
    }
}

try {
    for (let round = 0; round < rounds; round++) {
        for (const target of ['done', 'list']) {
            await run(round, target, null, 'rapid');
            for (const key of ['Home', 'End'])
                for (const schedule of ['rapid', 'eight-frames', 'stay-open', 'late-tab']) await run(round, target, key, schedule);
        }
    }
    const failed = report.rows.filter(row => row.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing native sequences of ' + report.rows.length);
} finally {
    await browser.close();
}
