import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { focusProbeModule } from './priority-focus.mjs';
import { scalarProbeModule } from './priority-scalar-revision.mjs';
import { verifyPriorityTask, verifyPriorityViews } from './priority-task.mjs';
import { traceMarkerPlans } from './priority-marker-trace.mjs';
import { recordedHigh, highEntryModule } from './priority-high-entry.mjs';
import { originalReplayModule } from './priority-original-replay.mjs';
import { traceChooserGeometry } from './priority-chooser-geometry.mjs';
import { traceChoiceModule } from './priority-chooser-writes.mjs';
import { verifyOpenChooser } from './priority-open-chooser.mjs';
import { tracePriorityPreparation } from './priority-sequencing.mjs';
import { priorityCandidate, verifyPrioritySecondEdits } from './priority-second-edits.mjs';
import { priorityExample, verifyPriorityKeyboard } from './priority-page-checks.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';

const ps01 = process.argv.find(arg => arg.startsWith('--ps01='))?.slice('--ps01='.length);
const scalar = process.argv.find(arg => arg.startsWith('--scalar='))?.slice('--scalar='.length);
assert.ok(scalar === undefined || (['observe', 'guard'].includes(scalar) &&
    ['dense-order', 'dense-reopen', 'dense-joined', 'scalar-contract', 'metadata-contract', 'processing-contract', 'guarded-entry', 'selection-views'].includes(ps01)));
if (['dense-joined', 'scalar-contract'].includes(ps01)) assert.ok(scalar);
const metadata = process.argv.find(arg => arg.startsWith('--metadata='))?.slice('--metadata='.length);
if (ps01 === 'metadata-contract') assert.equal(metadata, 'skip');
if (metadata !== undefined) assert.ok(['observe', 'skip'].includes(metadata));
const processing = process.argv.find(arg => arg.startsWith('--processing='))?.slice('--processing='.length);
if (['processing-contract', 'guarded-entry'].includes(ps01)) assert.ok(processing);
if (processing !== undefined) assert.ok(metadata === 'skip' && ['observe', 'skip'].includes(processing));
const traceChooser = !!metadata || process.argv.includes('--trace-chooser');
if (traceChooser) assert.ok(scalar === 'guard' && ['dense-order', 'dense-reopen', 'dense-joined', 'metadata-contract', 'processing-contract', 'guarded-entry', 'selection-views'].includes(ps01));
const focusModes = ['focus-return', 'focus-guarded', 'focus-rapid', 'focus-after-close'];
const galleryFocusModes = ['focus-page', 'focus-page-ready', 'focus-contract'];
const focusRoutes = ['guarded', 'guarded-reopen', 'selection-reopen', ...focusModes];
const refocus = process.argv.find(arg => arg.startsWith('--refocus='))?.slice('--refocus='.length);
if (refocus !== undefined) assert.ok(['observe', 'guard'].includes(refocus) &&
    (galleryFocusModes.includes(ps01) || focusRoutes.includes(ps01) || (ps01 === 'selection-views' && !scalar)));
if (ps01 === 'focus-contract') assert.ok(refocus);
const entryScroll = process.argv.find(arg => arg.startsWith('--entry-scroll='))?.slice('--entry-scroll='.length);
if (entryScroll !== undefined) assert.ok(
    (ps01 === 'guarded-entry' && ['observe', 'reveal'].includes(entryScroll)) ||
    (ps01 === 'selection-views' && processing && entryScroll === 'reveal'));
const initialFocus = process.argv.find(arg => arg.startsWith('--initial-focus='))?.slice('--initial-focus='.length);
if (initialFocus !== undefined) assert.ok(entryScroll === 'reveal' && ['current', 'done', 'listbox'].includes(initialFocus));
const entryEdit = process.argv.find(arg => arg.startsWith('--entry-edit='))?.slice('--entry-edit='.length);
if (entryEdit !== undefined) assert.ok(ps01 === 'guarded-entry' && initialFocus && ['opposite', 'normal'].includes(entryEdit));
const consecutive = process.argv.includes('--consecutive');
if (consecutive) assert.ok(entryEdit, 'Consecutive keys require a guarded entry edit');
const startAtEnd = process.argv.includes('--start-at-end');
if (startAtEnd) assert.ok(!entryEdit && entryScroll && ps01 === 'guarded-entry');
const settleNormal = process.argv.includes('--settle-normal');
const traceEntry = process.argv.includes('--trace-entry');
if (settleNormal) assert.ok(ps01 === 'guarded-entry' || (traceEntry && ps01 === 'focus-page'));
if (traceEntry) assert.ok(!refocus && ['focus-page', 'focus-page-ready'].includes(ps01));
const traceFocus = process.argv.includes('--trace-focus') || focusModes.includes(ps01) ||
    (!!refocus && focusRoutes.includes(ps01));
if (traceFocus) assert.ok(focusRoutes.includes(ps01));
const immediate = process.argv.includes('--immediate');
const secondEdit = process.argv.includes('--second-edit');
const sameChoice = process.argv.includes('--same-choice');
const openModes = { 'open-chooser-current': 'current', 'open-chooser': 'rapid', 'open-chooser-page': 'page', 'open-chooser-ordered': 'ordered' };
const openChooser = Object.hasOwn(openModes, ps01);
const denseReturn = process.argv.find(arg => arg.startsWith('--dense-return='))?.slice('--dense-return='.length);
const secondReturn = process.argv.includes('--second-return');
const guardDenseEdits = process.argv.includes('--guard-dense-edits');
const denseScalar = process.argv.find(arg => arg.startsWith('--dense-scalar='))?.slice('--dense-scalar='.length);
const closeReconcile = process.argv.find(arg => arg.startsWith('--close-reconcile='))?.slice('--close-reconcile='.length);
const reopenScroll = process.argv.find(arg => arg.startsWith('--reopen-scroll='))?.slice('--reopen-scroll='.length);
const lateChooser = process.argv.find(arg => arg.startsWith('--late-chooser='))?.slice('--late-chooser='.length);
const originalReplay = process.argv.find(arg => arg.startsWith('--original-replay='))?.slice('--original-replay='.length);
const immediateReopen = process.argv.includes('--immediate-reopen');
const reopen = process.argv.includes('--reopen') || immediateReopen;
if (reopen) assert.ok(denseReturn && ['page', 'ordered'].includes(openModes[ps01]));
const fourthEdit = process.argv.includes('--fourth-edit');
if (fourthEdit) assert.ok(openChooser, 'Fourth edits require an open chooser profile');
const consumption = process.argv.find(arg => arg.startsWith('--consumption='))?.slice('--consumption='.length);
const currentControl = ps01 === 'open-chooser-current';
if (currentControl) assert.ok(consumption && !fourthEdit);
if (denseReturn !== undefined) assert.ok(openChooser && !currentControl && !fourthEdit &&
    ((['single', 'newer'].includes(denseReturn) && !consumption) || (denseReturn === 'burst' && consumption === 'guard')));
if (consumption !== undefined) assert.ok((fourthEdit || currentControl || denseReturn) && ['observe', 'guard'].includes(consumption));
const traceWrites = !!consumption || process.argv.includes('--trace-writes');
if (traceWrites) assert.ok(openChooser, 'Write tracing requires an open chooser profile');
if (openChooser) assert.ok(!scalar && !traceChooser && !refocus && !entryScroll);
const ps01Modes = [...Object.keys(openModes), 'control', 'task', 'views', 'keyboard-open',
    ...focusModes, ...galleryFocusModes, 'boundary', 'guarded', 'boundary-views', 'guarded-reopen', 'trace-reopen', 'selection-reopen', 'selection-only', 'selection-views',
    'dense-reopen', 'dense-order', 'dense-joined', 'scalar-contract', 'metadata-contract', 'processing-contract', 'guarded-entry'];
assert.ok(ps01 === undefined || (ps01Modes.includes(ps01) && !immediate && !secondEdit));
assert.ok(!sameChoice || secondEdit);
assert.ok(!(immediate && secondEdit), 'Run immediate opening and second edits separately');
const sequence = process.argv.find(arg => arg.startsWith('--sequence='))?.slice('--sequence='.length);
const candidate = process.argv.find(arg => arg.startsWith('--candidate='))?.slice('--candidate='.length);
assert.ok(!sequence || (!candidate && (secondEdit || immediate) &&
    ['trace', 'wait', 'chain', 'prime', 'pair', 'handoff'].includes(sequence)));
const reconcileEntry = process.argv.includes('--reconcile-entry');
const rapidEndpoints = process.argv.includes('--rapid-endpoints');
const ownerMarkers = process.argv.includes('--owner-markers');
const scalarClick = process.argv.includes('--scalar-click');
const handoffScalar = process.argv.includes('--handoff-scalar');
const guardDialogCapture = process.argv.includes('--guard-dialog-capture');
const returnLow = process.argv.includes('--replay-return-low') ?
    JSON.parse(await readFile(new URL('./priority-return-low.json', import.meta.url), 'utf8')) : undefined;
const correctHighReturn = process.argv.includes('--correct-high-return');
const traceHighReturn = process.argv.includes('--trace-high-return');
const guardOriginalCapture = process.argv.includes('--guard-original-capture');
const queueHigh = process.argv.includes('--queue-high');
const replayPath = process.argv.find(arg => arg.startsWith('--replay-high='))?.slice('--replay-high='.length);
const highEntry = replayPath === undefined ? undefined : await recordedHigh(replayPath);
const observeOpen = process.argv.includes('--observe-open');
const lowReopen = process.argv.includes('--low-reopen');
const protectInitialHigh = process.argv.includes('--protect-initial-high');
const returnEdit = process.argv.includes('--return-edit');
const clickReturn = process.argv.includes('--click-return');
const clickMarkers = process.argv.includes('--click-markers');
const launchPointer = process.argv.includes('--launch-pointer');
const launchKeys = process.argv.includes('--launch-keys');
const initialLocalMarkers = process.argv.includes('--initial-local-markers');
const traceInitialDense = process.argv.includes('--trace-initial-dense');
const initialAdmission = process.argv.includes('--initial-admission');
const initialHome = process.argv.find(arg => arg.startsWith('--initial-home='))?.slice('--initial-home='.length);
const homeResponse = process.argv.find(arg => arg.startsWith('--home-response='))?.slice('--home-response='.length);
const traceSetup = process.argv.includes('--trace-setup');
const revealChooser = process.argv.includes('--reveal-chooser');
const chooserGeometry = process.argv.includes('--trace-chooser-geometry');
const protectSilentRepeat = process.argv.includes('--protect-silent-repeat');
const activeMarkers = process.argv.includes('--active-markers');
const correctRepeatMarkers = process.argv.includes('--correct-repeat-markers');
const protectLateMarkers = process.argv.includes('--protect-late-markers');
const correctDenseMarkers = process.argv.includes('--correct-dense-markers');
const traceDenseMarkers = process.argv.includes('--trace-dense-markers');
const traceMarkers = process.argv.includes('--trace-markers');
const correctMarkers = process.argv.includes('--correct-markers');
const inspectOpen = process.argv.includes('--inspect-open');
if (inspectOpen) assert.ok(correctMarkers, 'Open-state control requires marker correction');
if (correctMarkers) assert.ok(traceMarkers, 'Marker correction requires marker tracing');
if (traceMarkers) assert.ok(reconcileEntry, 'Marker traces require entry reconciliation');
const freshReopen = process.argv.includes('--fresh-reopen');
if (reconcileEntry || freshReopen) assert.ok(immediateReopen && traceWrites && candidate === 'dense-replay',
    'Entry reconciliation requires immediate reopening with traced dense replay');
const newerFrame = process.argv.includes('--newer-frame');
if (newerFrame) assert.equal(denseReturn, 'newer');
if (denseReturn === 'newer') assert.ok(originalReplay && !reopen && openModes[ps01] === 'rapid');
if (originalReplay !== undefined) assert.ok(['observe', 'guard'].includes(originalReplay) && traceWrites &&
    candidate === 'dense-replay' && (denseReturn === 'newer' || (denseReturn === 'single' && correctMarkers)));
if (rapidEndpoints) assert.ok(correctRepeatMarkers && closeReconcile === 'apply', 'Endpoint burst requires the guarded ordinary close');
if (ownerMarkers) assert.ok(traceSetup, 'Owner marker fixture requires setup tracing');
if (scalarClick || handoffScalar) assert.ok(guardDialogCapture);
if (guardDialogCapture) assert.ok(returnLow);
if (returnLow) assert.ok(correctHighReturn);
if (correctHighReturn) assert.ok(traceHighReturn, 'High correction requires the publication trace');
if (traceHighReturn) assert.ok(guardOriginalCapture, 'High return requires the original capture guard');
if (guardOriginalCapture) assert.ok(queueHigh, 'Original capture guard requires the queued comparison');
if (queueHigh) assert.ok(highEntry, 'Queued High requires the recorded request');
if (highEntry) assert.ok(observeOpen && lateChooser === 'guard' && guardDenseEdits && denseScalar === 'guard');
if (observeOpen) assert.ok(lowReopen, 'Opening observation requires Low reopening');
if (lowReopen) assert.ok(protectInitialHigh, 'Low reopening requires initial High protection');
if (protectInitialHigh) assert.ok(returnEdit && protectLateMarkers && protectSilentRepeat);
if (returnEdit) assert.ok(clickReturn, 'Original pointer edits require dismissal');
if (clickReturn) assert.ok(clickMarkers, 'Pointer dismissal requires click markers');
if (clickMarkers) assert.ok(launchPointer, 'Click markers require the pointer launch fixture');
if (launchKeys || launchPointer) assert.ok(initialLocalMarkers && initialHome === 'rapid-immediate' && guardDenseEdits &&
    lateChooser === 'guard' && originalReplay === 'guard' && denseScalar === 'guard');
if (initialLocalMarkers) assert.ok(traceInitialDense && activeMarkers, 'Initial local markers require dense setup trace and active markers');
if (traceInitialDense) assert.ok(initialAdmission, 'Dense setup trace requires initial admission');
if (initialAdmission) assert.ok(initialHome && reconcileEntry, 'Initial admission requires the Home comparison');
if (initialHome !== undefined) assert.ok(['wait', 'immediate', 'rapid-wait', 'rapid-immediate'].includes(initialHome) &&
    ownerMarkers && !homeResponse && !rapidEndpoints && !freshReopen && closeReconcile === 'apply' && openModes[ps01] === 'page');
if (homeResponse !== undefined) assert.ok(['control', 'hold'].includes(homeResponse) && traceSetup &&
    !rapidEndpoints && closeReconcile === 'apply' && openModes[ps01] === 'page');
if (traceSetup) assert.ok(revealChooser, 'Setup trace requires list reveal');
if (revealChooser) assert.ok(chooserGeometry, 'Chooser reveal requires geometry tracing');
if (chooserGeometry) assert.ok(protectSilentRepeat, 'Geometry trace requires silent repeat protection');
if (protectSilentRepeat) assert.ok(activeMarkers, 'Silent repeat protection requires active markers');
if (activeMarkers) assert.ok(correctRepeatMarkers, 'Active markers require chooser repeat correction');
if (correctRepeatMarkers) assert.ok(protectLateMarkers, 'Chooser repeat correction requires late patch protection');
if (protectLateMarkers) assert.ok(correctDenseMarkers, 'Late protection requires original marker correction');
if (correctDenseMarkers) assert.ok(traceDenseMarkers, 'Original marker correction requires original traces');
if (traceDenseMarkers) assert.ok(guardDenseEdits, 'Original marker traces require both scalar guards');
if (guardDenseEdits) assert.ok(secondReturn && denseScalar === 'guard',
    'Dense edit protection requires second return with chooser scalar protection');
if (secondReturn) assert.ok(denseScalar && !inspectOpen, 'Second return requires immediate Escape and a scalar comparison');
if (denseScalar !== undefined) assert.ok(['observe', 'guard'].includes(denseScalar) &&
    ['apply', 'veto'].includes(closeReconcile));
if (closeReconcile !== undefined) assert.ok(reopenScroll === 'reveal' && ['observe', 'apply', 'veto'].includes(closeReconcile));
if (reopenScroll !== undefined) assert.ok(lateChooser === 'guard' && ['observe', 'reveal'].includes(reopenScroll));
if (lateChooser !== undefined) assert.ok(['observe', 'guard'].includes(lateChooser) &&
    originalReplay === 'guard' && denseReturn === 'single' && openModes[ps01] === 'page');
const replay = openChooser && (reopen || fourthEdit || originalReplay) && candidate === 'dense-replay';
assert.ok(!candidate || replay || (secondEdit && ['input', 'replay', 'conditional'].includes(candidate)));
const [output, engine, pixels, pointer, revision = 'b773f8e7', baseline = 'ddcfac39'] =
    process.argv.slice(2).filter(arg => !['--scalar-click', '--handoff-scalar', '--guard-dialog-capture', '--replay-return-low', '--correct-high-return', '--trace-high-return', '--guard-original-capture', '--queue-high', '--observe-open', '--low-reopen', '--protect-initial-high', '--return-edit', '--click-return', '--click-markers', '--launch-pointer', '--launch-keys', '--initial-local-markers', '--trace-initial-dense', '--initial-admission', '--owner-markers', '--trace-setup', '--reveal-chooser', '--trace-chooser-geometry', '--protect-silent-repeat', '--rapid-endpoints', '--active-markers', '--correct-repeat-markers', '--protect-late-markers', '--correct-dense-markers', '--trace-dense-markers', '--guard-dense-edits', '--second-return', '--newer-frame', '--inspect-open', '--correct-markers', '--trace-markers', '--fresh-reopen', '--reconcile-entry', '--immediate-reopen', '--reopen', '--fourth-edit', '--trace-writes', '--consecutive', '--start-at-end', '--settle-normal', '--trace-entry', '--trace-focus', '--trace-chooser', '--immediate', '--second-edit', '--same-choice'].includes(arg)
        && !arg.startsWith('--replay-high=') && !arg.startsWith('--initial-home=') && !arg.startsWith('--home-response=') && !arg.startsWith('--dense-scalar=') && !arg.startsWith('--close-reconcile=') && !arg.startsWith('--reopen-scroll=') && !arg.startsWith('--late-chooser=') && !arg.startsWith('--original-replay=') && !arg.startsWith('--dense-return=') && !arg.startsWith('--consumption=') && !arg.startsWith('--candidate=') && !arg.startsWith('--sequence=') && !arg.startsWith('--ps01=') && !arg.startsWith('--scalar=') && !arg.startsWith('--metadata=')
        && !arg.startsWith('--entry-edit=') && !arg.startsWith('--initial-focus=') && !arg.startsWith('--entry-scroll=') && !arg.startsWith('--processing=') && !arg.startsWith('--refocus='));
const width = Number(pixels), hasTouch = pointer === 'coarse';
assert.ok(output && ['chromium', 'firefox'].includes(engine) && [320, 1280].includes(width));
assert.ok(['fine', 'coarse'].includes(pointer) || ((secondEdit || ps01) && pointer === 'keyboard'));
if (launchPointer) assert.ok(openChooser && !launchKeys && pointer !== 'keyboard');
else if (openChooser || traceFocus || ps01 === 'guarded-entry' || galleryFocusModes.includes(ps01)) assert.equal(pointer, 'keyboard');
await mkdir(output);
const root = resolve(import.meta.dirname, '../..');
const fixture = 'cem-select';
const path = 'packages/cem-components/playgrounds/cem-select.html';
// Compare the original and pilot HTML with identical built dependencies.
const source = ref => execFileSync('git', ['show', ref + ':' + path], { cwd: root });
const originalHtml = immediate || secondEdit || ps01 ? null : source(baseline);
let pilotHtml = source(revision);
if (candidate) {
    // Change only the Priority demo on the probe server, never the working tree.
    const html = pilotHtml.toString();
    const start = html.indexOf('{slice @name=priority | normal}');
    const end = html.indexOf('</template>', start);
    assert.ok(start >= 0 && end > start);
    const demo = html.slice(start, end);
    const variant = priorityCandidate(demo, candidate, originalReplay);
    assert.notEqual(variant, demo);
    pilotHtml = html.slice(0, start) + variant + html.slice(end);
    await writeFile(resolve(output, 'candidate.html'), pilotHtml);
}
const engineModule = resolve(root, 'packages/cem-elements/dist/lib/internal/runtime-support/processing-engine.js');
const markerEngine = traceMarkers && traceMarkerPlans(await readFile(engineModule, 'utf8'), correctDenseMarkers);
const choiceModule = resolve(root, 'packages/cem-elements/dist/lib/choice-select-capability.js');
const instrumented = originalReplay ? originalReplayModule(traceChoiceModule(await readFile(choiceModule, 'utf8')), denseScalar) :
    consumption ? scalarProbeModule(traceChoiceModule(await readFile(choiceModule, 'utf8'))) :
    traceWrites ? traceChoiceModule(await readFile(choiceModule, 'utf8')) :
    traceFocus || refocus ? focusProbeModule(await readFile(choiceModule, 'utf8'), refocus) :
    scalar && scalarProbeModule(await readFile(choiceModule, 'utf8'));
const choice = returnLow || (highEntry && !queueHigh) ? highEntryModule(instrumented, scalarClick) : instrumented;
const servedChoice = chooserGeometry ? traceChooserGeometry(choice) : choice;
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const body = file === resolve(root, path)
            ? (request.url.endsWith('?original') ? originalHtml : pilotHtml)
            : markerEngine && file === engineModule ? markerEngine
            : instrumented && file === choiceModule ? servedChoice : await readFile(file);
        response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
});
const save = (name, data) => writeFile(resolve(output, name + '.json'), JSON.stringify(data, null, 2) + '\n');
const matrix = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].flatMap(theme =>
    (theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
        .map(colorScheme => ({ theme, colorScheme, mode: 'matrix' })));
if (width === 320) matrix.push({ theme: 'light', colorScheme: 'light', mode: 'forced' },
    { theme: 'dark', colorScheme: 'dark', mode: 'forced' }, { theme: 'light', colorScheme: 'light', mode: 'text' });
const results = [], errors = [];
const browser = await ({ chromium, firefox })[engine].launch();
const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch, reducedMotion: 'reduce' });
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(10000);
const content = page.locator('cem-gallery-page > [part=content]');
const settle = () => page.evaluate(async () => {
    window.prioritySetupSample?.('wait');
    await Promise.all([...document.querySelectorAll('template[data-cem-island=instance]')]
        .map(n => {
            const pending = window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement);
            return window.priorityHomeWait?.(n.parentElement, pending) ?? pending;
        }));
    window.prioritySetupSample?.('promises');
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    window.prioritySetupSample?.('frames');
});
const activate = async target => {
    await target.scrollIntoViewIfNeeded();
    await target[hasTouch ? 'tap' : 'click']();
    await settle();
};
async function load(original) {
    await page.goto('http://127.0.0.1:' + server.address().port + '/' + path + (original ? '?original' : ''));
    await page.locator('#example-single [role=listbox]').waitFor({ timeout: 45000 });
    await page.waitForLoadState('networkidle');
    await page.locator('cem-gallery-page').evaluate(async node => {
        node.dataset.cemDensity = 'normal';
        await window.cemPlaygroundRuntime.whenRenderSettled(node);
    });
    await settle();
}
async function profile({ theme, colorScheme, mode }) {
    // The text-spacing case runs last on each fresh page.
    if (mode === 'text') await page.evaluate(installTextSpacing);
    await page.emulateMedia({ colorScheme, forcedColors: mode === 'forced' ? 'active' : 'none', reducedMotion: 'reduce' });
    await content.evaluate((node, name) => {
        node.dataset.theme = 'cem-theme-' + name;
        node.dataset.cemDensity = 'super-compact';
    }, theme);
    await settle();
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), mode === 'forced');
}

const names = ['Low', 'Normal', 'High'];
const launcher = 'Larger priority choices';
async function geometry(labels, density, popupId = null) {
    const data = await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId });
    assert.equal(data.media['pointer: coarse'], hasTouch);
    assert.ok(data.pageWidth <= width + 1);
    const targets = data.targets.filter(t => labels.includes(t.name) && (t.part === 'option' || t.element === 'button'));
    assert.deepEqual(targets.map(t => t.name), labels);
    for (const target of targets) {
        assert.equal(target.densityBoundary, density);
        if (density === 'normal') {
            assert.equal(target.zone, '3rem');
            assert.equal(target.guard, '0.5rem');
            assert.ok(target.sizeCandidate);
        } else assert.equal(target.zone, '0px');
    }
    return targets;
}

async function checkReflow() {
    assertSpacing(await page.evaluate(spacingSamples));
    const layout = await page.evaluate(measureTextReflow, { fixture, mode: 'text' });
    assert.equal(layout.clippedTextCount, 0, JSON.stringify(layout.clippedText));
    assert.equal(layout.textEdgeCount, 0, JSON.stringify(layout.textEdges));
}

async function exercise(row) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const check = async (value, source = null) => {
        await settle();
        const name = names.find(label => label.toLowerCase() === value);
        // A host value can arrive before the peer's projected option state.
        // Keep that first sample separate from convergence and never retry the edit.
        const read = consume => demo.evaluate((node, consume) => {
            const { controls, events } = window.priorityProbe;
            return { values: controls.map(c => c.value), retained: controls.every(c => node.contains(c)),
                selected: controls.map(c => [...c.querySelectorAll('[role=option][aria-selected=true]')].map(n => n.textContent.trim())),
                events: consume ? events.splice(0) : events.slice(),
                diagnostics: controls.flatMap(c => window.cemPlaygroundRuntime.diagnosticsFor(c)) };
        }, consume);
        const sample = { value, first: await read(false) };
        row.states.push(sample);
        await expect(demo.locator('cem-select [role=option][aria-selected=true]')).toHaveText([name, name]);
        const state = await read(true);
        sample.settled = state;
        assert.deepEqual(state, { values: [value, value], selected: [[name], [name]], retained: true,
            events: source === null ? [] : [[source, 'input', value], [source, 'change', value]], diagnostics: [] });
    };
    await check('normal');
    row.dense = await geometry(names, 'super-compact');
    for (const [i, option] of row.dense.entries()) {
        const before = row.before[i];
        for (const key of ['height', 'width']) assert.ok(Math.abs(option.rect[key] - before.rect[key]) < .001,
            JSON.stringify({ before, option }));
        assert.equal(option.spacingConflicts.length, before.spacingConflicts.length);
    }
    row.launcher = await geometry([launcher], 'normal');
    if (row.mode === 'text') await checkReflow();
    await activate(original.getByRole('option', { name: 'High', exact: true }));
    await check('high', 0);
    await activate(trigger);
    await expect(dialog).toBeVisible();
    await check('high');
    row.large = await geometry([...names, 'Done'], 'normal', await dialog.getAttribute('id'));
    for (const name of ['Low', 'High', 'Normal']) {
        await activate(list.getByRole('option', { name, exact: true }));
        await check(name.toLowerCase(), 1);
    }
    if (row.mode === 'text') await checkReflow();
    if (row.theme === 'light' || row.mode === 'forced')
        await page.screenshot({ path: resolve(output, row.mode + '-' + row.theme + '.png') });
    await activate(done);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await check('normal');
}

// Deliberately skip settlement between the two trusted hits. An animation
// frame samples DOM state before paint, not pixels from a displayed frame.
async function immediateOpen() {
    await load(false);
    await profile(matrix[0]);
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    await trigger.waitFor();
    if (sequence) await demo.evaluate(tracePriorityPreparation, sequence);
    await demo.evaluate(node => {
        const surface = node.querySelector('dialog');
        const samples = window.priorityOpenings = [];
        const read = () => [...node.querySelectorAll('cem-select')].map(host => ({
            value: host.value, selected: host.querySelector('[role=option][aria-selected=true]')?.textContent.trim(),
        }));
        node.addEventListener('change', () => samples.push({ change: read() }));
        new MutationObserver(() => {
            if (!surface.open) return;
            const sample = samples.at(-1);
            sample.open = read();
            requestAnimationFrame(() => { sample.firstFrame = read(); });
        }).observe(surface, { attributes: true, attributeFilter: ['open'] });
    });
    await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await settle();
    const center = target => target.evaluate(node => {
        const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        if (!node.contains(document.elementFromPoint(x, y))) throw new Error('Obscured target');
        return [x, y];
    });
    const hit = (x, y) => hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    for (const name of ['High', 'Low', 'Normal', 'High', 'Low', 'Normal']) {
        const option = await center(original.getByRole('option', { name, exact: true }));
        const launch = await center(trigger);
        await hit(...option);
        await hit(...launch);
        await expect(dialog).toBeVisible();
        await expect(list.getByRole('option', { selected: true })).toHaveText(name);
        await settle();
        const sample = await page.evaluate(() => window.priorityOpenings.at(-1));
        assert.ok(sample.firstFrame);
        results.push({ name, ...sample });
        await save('openings', results);
        if (sequence) await save('trace', await page.evaluate(() => window.prioritySequence));
        await activate(done);
        await expect(trigger).toBeFocused();
    }
    assert.deepEqual(errors, []);
    const stale = results.filter(r => r.firstFrame[1].selected !== r.name);
    assert.equal(stale.length, 0, stale.length + ' stale first-frame selections in ' + results.length + ' openings');
}

let current;
async function verifyMatrix() {
    await load(true);
    for (const item of matrix) {
        await profile(item);
        item.before = await geometry(names, 'super-compact');
    }
    await save('original', matrix);
    await load(false);
    await profile(matrix[0]);
    await verifyPriorityKeyboard(page);
    await settle();
    await priorityExample(page).demo.evaluate(node => {
        const controls = [...node.querySelectorAll('cem-select')], events = [];
        window.priorityProbe = { controls, events };
        for (const type of ['input', 'change']) node.addEventListener(type, event => {
            if (controls.includes(event.target)) events.push([controls.indexOf(event.target), type, event.target.value]);
        });
    });
    for (const item of matrix) {
        current = { engine, version: browser.version(), width, pointer, ...item, states: [] };
        await profile(item);
        await exercise(current);
        assert.deepEqual(errors, []);
        results.push(current);
        await save('observations', results);
        console.log(item.mode, item.theme, item.colorScheme);
    }
}

try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const viewModes = {
        views: ['control', 'task'],
        'boundary-views': ['boundary', 'guarded'],
        'selection-views': ['selection-only'],
    };
    if (openChooser) {
        assert.ok(!!instrumented === traceWrites && (!candidate || replay));
        const prepare = async () => {
            await load(false);
            await profile(matrix[0]);
        };
        await prepare();
        await verifyOpenChooser({ page, engine, width, revision, pace: openModes[ps01], candidate, reopen, immediateReopen,
            reconcileEntry, traceMarkers, traceDenseMarkers, correctDenseMarkers, protectLateMarkers, correctRepeatMarkers, activeMarkers, protectSilentRepeat, chooserGeometry, revealChooser, traceSetup, homeResponse, initialHome, initialAdmission, traceInitialDense, initialLocalMarkers, launchKeys, launchPointer, clickMarkers, clickReturn, returnEdit, protectInitialHigh, lowReopen, observeOpen, highEntry, queueHigh, guardOriginalCapture, traceHighReturn, correctHighReturn, returnLow, guardDialogCapture, handoffScalar, scalarClick, pointer, ownerMarkers, rapidEndpoints, correctMarkers, inspectOpen, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, secondReturn, guardDenseEdits, newerFrame, prepareFresh: freshReopen || launchKeys || launchPointer ? prepare : undefined, denseReturn, fourthEdit, traceWrites, consumption, settle, save });
        assert.deepEqual(errors, []);
    } else if (viewModes[ps01]) {
        assert.ok(width === 320 && pointer === 'fine');
        for (const mode of viewModes[ps01]) {
            for (const item of matrix.filter(m => m.theme === 'light' && m.mode !== 'text')) {
                await load(false);
                await profile(item);
                await verifyPriorityViews({ page, engine, mode, scalar, traceChooser, metadata, processing, refocus, entryScroll, initialFocus, forced: item.mode === 'forced', output, save, settle });
            }
        }
        assert.deepEqual(errors, []);
    } else if (ps01) {
        assert.ok(ps01 !== 'keyboard-open' || pointer === 'keyboard');
        await load(false);
        await profile(matrix[0]);
        await verifyPriorityTask({ page, engine, width, pointer, revision, ps01, scalar, traceChooser,
            metadata, processing, traceFocus, traceEntry, settleNormal, entryScroll, initialFocus, entryEdit, consecutive, startAtEnd, refocus, settle, activate, save });
        assert.deepEqual(errors, []);
    } else if (secondEdit) {
        assert.ok(candidate !== 'conditional' || pointer !== 'keyboard');
        await load(false);
        await profile(matrix[0]);
        await verifyPrioritySecondEdits({ page, engine, width, pointer, revision, candidate, sequence, sameChoice, settle, activate, save });
        assert.deepEqual(errors, []);
    } else if (immediate) await immediateOpen();
    else await verifyMatrix();
} catch (error) {
    await save('failure', { current, errors, error: error.stack });
    await page.screenshot({ path: resolve(output, 'failure.png') });
    throw error;
} finally {
    await browser.close();
    server.close();
}
