// Build a real nested registry and external declaration receipt using the
// same CLI and offline resolver as verify-ssr-template-modules.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export async function buildSsr(directory) {
    const cwd = resolve(directory);
    await mkdir(cwd);
    const origin = 'http://127.0.0.1';
    const source = '<cem-element tag="x-entry" version="1.2.3">'
        + '<template id="x-entry" type="text/cem-ml">{p | Ready}</template></cem-element>';
    const body = '<section data-cem-registry="a"><section data-cem-registry="middle"><section data-cem-registry="inner">'
        + '<cem-element tag="x-entry" version="1.2.3" src="/entry.html#x-entry"></cem-element>'
        + '<x-entry></x-entry></section></section></section><section data-cem-registry="b"></section>';
    await writeFile(join(cwd, 'entry.html'), source);
    await writeFile(join(cwd, 'page.html'), '<!doctype html><html><head></head><body>' + body + '</body></html>');
    const params = {
        'page-url': origin + '/node_modules/@epa-wg/cem-components/dist/probe.html',
        'consumer-versions': 'x-entry=1.9.0',
        'max-depth': 8, 'max-instances': 8, 'max-render-passes': 8, 'max-resources': 16,
        'max-bytes': 1048576, 'wall-ms': 60000, 'cpu-ms': 10000,
    };
    await writeFile(join(cwd, 'graph.cem'), `{run |
        {import @id=page @src=page.html |
          {transform @id=ssr @src="builtin:cem-elements/ssr-page.cemt" @entrypoint="ssr:render-page" |
            ${Object.entries(params).map(([key, value]) => `{param @name=${key} @value="${value}"}`).join('\n')}
            {export @id=html @out=out.html @content-type=text/html}
            {export @id=summary @out=ready.json @content-type=application/vnd.cem.ssr-report+json}
          }
        }
    }`);
    const cli = resolve(import.meta.dirname, '../../dist/target/cem_ml_cli/debug/cem-ml');
    execFileSync(cli, ['transform', '--config', 'graph.cem', '--no-color',
        '--resolver-read-map', origin + '/=' + cwd], { cwd });
    const html = await readFile(join(cwd, 'out.html'), 'utf8');
    assert.match(html, /data-cem-ssr-registry="a\/middle\/inner"/);
    assert.match(html, /data-cem-ssr-declaration=/);
    assert.match(html, /data-cem-ssr-profile=/);
    return { html, source };
}
