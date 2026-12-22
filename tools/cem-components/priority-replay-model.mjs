// Use the same disposable choice model for the controlled browser checks.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { traceChoiceModule } from './priority-chooser-writes.mjs';
import { originalReplayModule } from './priority-original-replay.mjs';

const source = originalReplayModule(traceChoiceModule(await readFile(
    'packages/cem-elements/dist/lib/choice-select-capability.js', 'utf8')), 'guard');
function functions(first, end) {
    const start = source.indexOf('function ' + first + '(');
    const stop = source.indexOf('function ' + end + '(', start);
    assert.ok(start >= 0 && stop > start, first);
    return source.slice(start, stop);
}
export const model = functions('synchronizeModel', 'renderSlices') +
    functions('firstSelectedOrEnabledIndex', 'isEnabledIndex') + functions('isDisabled', 'hasExternalFocus');
