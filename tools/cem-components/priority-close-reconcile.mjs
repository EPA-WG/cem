import assert from 'node:assert/strict';
import { selection } from './priority-list-state.mjs';

// Use the recorded owner revision, retained nodes and real focus events.
// Never infer the state at return from the eventual settled selection.
function inspect(event, expected, group, phase) {
    const { live, markers } = selection(event, expected, 0);
    const paint = event.densePaint;
    const outline = paint.filter(p => p.outlined).map(p => p.name).join() === expected;
    const visible = paint.find(p => p.name === expected)?.visible;
    const counts = group[phase] ??= { staleLive: 0, staleMarkers: 0, missingPaint: 0, aligned: 0 };
    counts[!live ? 'staleLive' : !markers ? 'staleMarkers' : !outline || !visible ? 'missingPaint' : 'aligned']++;
}

export function auditCloseReconcile(row, stats) {
    const { reopened, cancelClose } = row;
    const apply = stats.closeReconcile !== 'observe';
    const history = [...row.trace, ...reopened.trace.slice(1)];
    for (const [phase, trace, expected] of [
        ['first', row.trace, row.choices.at(-1)],
        [reopened.repeat ? 'repeat' : 'change', reopened.trace, reopened.requested],
    ]) {
        const group = stats.close[phase] ??= { attempts: 0, vetoes: 0, setters: 0, markerRepairs: 0 };
        group.attempts++;
        const events = step => trace.filter(e => e.step === step);
        const one = step => {
            const matches = events(step);
            assert.equal(matches.length, 1, step);
            return matches[0];
        };
        const index = e => trace.indexOf(e);
        const request = one('close-request'), closing = one('closing'), ready = one('close-ready');
        const closed = one('cem-close');
        const keys = events('keydown').filter(e => e.modal);
        const escape = keys.at(-1);
        const launcher = events('focusin').find(e => index(e) > index(ready) && !e.modal);
        assert.ok(launcher?.trusted && launcher.button === 'Larger priority choices');
        assert.ok(escape.key === 'Escape' && escape.trusted && escape.listTarget === 1);
        assert.ok(index(escape) < index(request) && index(request) < index(closing) &&
            index(closing) < index(ready) && index(ready) < index(launcher) && index(ready) < index(closed));
        assert.ok(closing.trusted && closing.modal && ready.modal && !closed.modal);
        for (const event of [escape, request, closing, ready, launcher]) {
            assert.equal(event.value, expected);
            assert.equal(event.rev, closing.rev);
        }

        assert.equal(events('veto').length, Number(!!cancelClose));
        if (cancelClose) {
            const veto = one('veto'), cancelled = keys.at(-3), retry = keys.at(-2);
            assert.ok(index(cancelled) < index(veto) && index(veto) < index(retry) && index(retry) < index(escape));
            assert.equal(cancelled.key, 'Escape');
            assert.equal(retry.key, expected === 'low' ? 'Home' : 'End');
            for (const event of [cancelled, veto, retry, escape]) {
                assert.ok(event.modal && event.focus === 1 && event.rev === closing.rev &&
                    selection(event, expected).live);
                if (event !== veto) assert.ok(event.trusted && event.listTarget === 1);
            }
            assert.ok(!trace.slice(index(cancelled), index(escape)).some(e =>
                ['focusin', 'input', 'change', 'closing', 'close-ready', 'cem-close'].includes(e.step)));
            group.vetoes++;
        }

        const prior = selection(closing, expected, 0);
        const between = trace.slice(index(closing) + 1, index(ready));
        const setter = apply && !prior.live;
        assert.equal(between.length, Number(setter));
        if (setter) {
            const [update] = between;
            assert.ok(update.op === 'slices' && update.host === 'original' && update.silent &&
                update.incoming === expected && update.rev === closing.rev);
            group.setters++;
        }
        if (apply && !prior.markers) group.markerRepairs++;
        for (const key of ['focus', 'pageY', 'scrollTop', 'scroll']) assert.deepEqual(ready[key], closing[key]);
        assert.deepEqual(ready.lists[1], closing.lists[1]);
        assert.equal(ready.lists[0].request, closing.lists[0].request);
        if (apply) assert.ok(selection(ready, expected, 0).aligned);
        else assert.deepEqual(ready.lists[0], closing.lists[0]);
        inspect(closing, expected, group, 'before');
        inspect(ready, expected, group, 'ready');
        inspect(launcher, expected, group, 'launcher');
        if (phase === 'first') {
            const focus = events('focusin').find(e => index(e) > index(launcher) && e.listTarget === 0);
            const edit = events('keydown').at(-1);
            assert.ok(focus?.trusted && focus.focus === 0 && index(focus) < index(edit) && edit.key === row.denseKey);
            assert.ok(focus.rev === closing.rev && edit.rev === closing.rev);
            inspect(focus, expected, group, 'denseFocus');
            inspect(edit, expected, group, 'denseKey');
        } else if (!row.secondReturn) {
            // A subsequent dense key has its own intent and settlement audit.
            inspect(trace.at(-1), expected, group, 'settled');
            auditAfterReturn(history, launcher, stats.afterReturn);
        }
        if (apply) {
            const phases = phase === 'first' ? ['ready', 'launcher', 'denseFocus', 'denseKey'] :
                row.secondReturn ? ['ready', 'launcher'] : ['ready', 'launcher', 'settled'];
            for (const name of phases)
                assert.equal(group[name].aligned, group.attempts, phase + ' close at ' + name);
        }
    }
}

// Follow a plain scalar separately from the two value-request guards.
// A correct launcher sample can precede an older queued model assignment.
function auditAfterReturn(trace, launcher, stats) {
    const index = event => trace.indexOf(event);
    const prior = (event, match) => trace.slice(0, index(event)).findLast(match);
    const model = e => e.op === 'model-before' && e.host === 'original';
    for (const before of trace.slice(index(launcher) + 1).filter(model)) {
        const after = trace[index(before) + 1];
        assert.ok(after.op === 'model-after' && after.host === 'original' && after.token === before.token);
        if (before.local !== before.value || after.local === before.value) continue;
        const write = prior(before, e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
        assert.ok(write?.source === 'owner' && write.attempted === write.to);
        const snapshot = prior(write, e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === write.renderToken);
        assert.ok(snapshot && snapshot.rendered === write.to);
        const dense = prior(snapshot, e => e.op === 'capture');
        const chooser = prior(launcher, e => e.op === 'capture');
        assert.ok(before.initialized && before.authoredValueChanged && !before.payloadChanged &&
            !before.modeChanged && !before.typed && !before.valueRequest && !before.valueRequested);
        assert.ok(write.to === before.raw && before.raw === after.local && snapshot.rendered === dense?.value);
        assert.ok(dense.sourceTag === 'cem-select' && dense.rev === snapshot.rev && dense.rev < before.rev);
        assert.ok(chooser?.sourceTag === 'cem-dialog' && chooser.rev === before.rev && chooser.value === before.value);
        stats.reversed++;
        if (index(write) < index(chooser)) stats.writtenBeforeEdit++;
        const recovery = trace.slice(index(after) + 1).find(model);
        if (recovery?.valueRequested && recovery.valueRequest === String(chooser.rev) &&
            recovery.raw === chooser.value && trace[index(recovery) + 1].local === chooser.value) {
            stats.recovered++;
            if (index(recovery) < trace.findIndex(e => e.step === 'page-return')) stats.beforePageSample++;
        }
    }
}
