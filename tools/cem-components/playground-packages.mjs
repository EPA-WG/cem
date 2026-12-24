import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function copyArchive(saved, temporary, manifest, name) {
    const archives = [...manifest.matchAll(/^([a-f0-9]{64})  \.\/(epa-wg-([a-z-]+)-\d[\w.-]*\.tgz)$/gm)];
    const matches = archives.filter(([, , , pkg]) => pkg === name);
    assert.equal(matches.length, 1, 'Expected one saved archive for ' + name);
    const [, checksum, filename] = matches[0];
    const bytes = await readFile(join(saved, filename));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), checksum, filename);
    await writeFile(join(temporary, filename), bytes, { flag: 'wx' });
    return filename;
}

function pack(folder, temporary) {
    const output = execFileSync('npm', ['pack', '--json', '--pack-destination', temporary], {
        cwd: folder, encoding: 'utf8', env: { ...process.env, npm_config_update_notifier: 'false' },
    });
    return JSON.parse(output)[0].filename;
}

// Serve only published files from a fresh installation of the playground dependencies.
export async function unpackPlaygroundPackages(root, temporary, saved) {
    const manifest = saved && await readFile(join(saved, 'SHA256SUMS'), 'utf8');
    for (const [folder, name] of [['cem-components','cem-components'], ['cem-elements','cem-elements'], ['cem-demo-element','cem-demo-element'], ['cem-theme','cem-theme'], ['cem-ml-npm','cem-ml']]) {
        const filename = saved
            ? await copyArchive(saved, temporary, manifest, name)
            : pack(join(root, 'packages', folder), temporary);
        const target = join(temporary, 'installed/node_modules/@epa-wg', name);
        await mkdir(target, { recursive: true });
        execFileSync('tar', ['-xzf', join(temporary, filename), '--strip-components=1', '-C', target]);
    }
    return join(temporary, 'installed');
}
