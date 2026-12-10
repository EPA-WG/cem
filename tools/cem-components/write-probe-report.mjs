import { createReadStream } from 'node:fs';
import { writeFile, rename, open } from 'node:fs/promises';

// Each runner owns its output directory and awaits report writes serially.
// Keep the previous complete report if the process stops during serialization.
export async function writeProbeReport(file, contents) {
    const pending = `${file}.tmp`;
    await writeFile(pending, contents);
    await rename(pending, file);
}

// Serialize one condition at a time: settled geometry can exceed V8's maximum
// single-string length across a complete matrix. Rename only a complete array.
export async function writeProbeReportArray(file, rows) {
    const pending = `${file}.tmp`;
    const handle = await open(pending, 'w');
    try {
        await handle.writeFile('[\n');
        for (let index = 0; index < rows.length; index++) {
            await handle.writeFile((index ? ',\n' : '') + JSON.stringify(rows[index], null, 2));
        }
        await handle.writeFile('\n]\n');
    } finally { await handle.close(); }
    await rename(pending, file);
}

// Read the same top-level array of condition objects without constructing one
// string for the whole report. Braces inside JSON strings do not delimit rows.
export async function readProbeReportArray(file) {
    const rows = [];
    let phase = 'start', depth = 0, quoted = false, escaped = false, parts = [];
    for await (const chunk of createReadStream(file, { encoding: 'utf8' })) {
        let start = depth ? 0 : -1;
        for (let index = 0; index < chunk.length; index++) {
            const char = chunk[index];
            if (depth) {
                if (quoted) {
                    if (escaped) escaped = false;
                    else if (char === '\\') escaped = true;
                    else if (char === '"') quoted = false;
                } else if (char === '"') quoted = true;
                else if (char === '{' || char === '[') depth++;
                else if (char === '}' || char === ']') depth--;
                if (!depth) {
                    parts.push(chunk.slice(start, index + 1));
                    rows.push(JSON.parse(parts.join('')));
                    parts = []; start = -1; phase = 'separator';
                }
                continue;
            }
            if (/\s/.test(char)) continue;
            if (phase === 'start' && char === '[') phase = 'first';
            else if ((phase === 'first' || phase === 'value') && char === '{') {
                start = index; depth = 1;
            } else if ((phase === 'first' || phase === 'separator') && char === ']') phase = 'end';
            else if (phase === 'separator' && char === ',') phase = 'value';
            else throw new Error('Expected a JSON array of probe condition objects');
        }
        if (depth) parts.push(chunk.slice(start));
    }
    if (phase !== 'end' || depth) throw new Error('Incomplete probe report array');
    return rows;
}
