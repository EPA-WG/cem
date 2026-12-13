import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright/test';

const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(process.argv[2] && ['chromium', 'firefox'].includes(browserName));
await mkdir(output);
const root = resolve(import.meta.dirname, '../..');
const css = await readFile(resolve(root, 'packages/cem-theme/dist/lib/css/cem-colors.css'), 'utf8');
const generator = await readFile(resolve(root, 'packages/cem-theme/src/lib/css-generators/cem-colors.html'), 'utf8');
// Diagnostic candidate only: add self-matching branches to five descendant-only rules.
function includeRoot(source) {
    let changes = 0;
    const result = source.split('\n').map(line => {
        if (![
            '  &.cem-theme-projector,', '  .cem-theme-projector,',
            '  .cem-theme-dark,', '  .cem-theme-native,',
            '  [data-theme="cem-theme-contrast-light"],',
        ].some(prefix => line.startsWith(prefix))) return line;
        if (line.startsWith('  &.cem-theme-projector,') && !line.includes('.cem-theme-native')) return line;
        const end = line.indexOf(' {');
        assert.ok(end > 0);
        const descendants = line.slice(0, end).trim().split(', ').filter(selector => !selector.startsWith('&'));
        changes++;
        return `  &:is(${descendants.join(', ')}), ${line.trimStart()}`;
    }).join('\n');
    assert.equal(changes, 5);
    return result;
}
// Production verification is the default; candidate diagnosis is for a pre-repair checkout.
const verifyBuilt = !process.argv.includes('--diagnose-root-candidate');
const candidate = verifyBuilt ? css : includeRoot(css);
await writeFile(resolve(output, 'candidate.css'), candidate);
if (!verifyBuilt) await writeFile(resolve(output, 'candidate-generator.html'), includeRoot(generator));
const browser = await ({chromium, firefox})[browserName].launch();
const rows = [], comparisons = [];
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'native', 'projector'];
const attributes = (theme, syntax) => syntax === 'class' ? `class="cem-theme-${theme}"` : `data-theme="cem-theme-${theme}"`;
try {
    const page = await browser.newPage({colorScheme:'light'});
    for (const [phase, sheet] of verifyBuilt ? [['built',css]] : [['baseline', css], ['candidate', candidate]]) {
        for (const theme of themes) for (const syntax of ['class','data-theme']) for (const placement of ['html','body']) {
            await page.setContent(`<!doctype html><html ${placement === 'html' ? attributes(theme,syntax) : ''}><body ${placement === 'body' ? attributes(theme,syntax) : ''}>Theme boundary <input aria-label="Native field"><section ${attributes(theme === 'dark' ? 'light' : 'dark',syntax)}>Nested boundary</section></body></html>`);
            await page.addStyleTag({content:sheet});
            const values = await page.evaluate(placement => {
                const sample = node => {
                    const s = getComputedStyle(node);
                    return Object.fromEntries(['color-scheme','background-color','color','--cem-action-primary-default-background','--cem-action-primary-default-text','--cem-action-outline-display'].map(key=>[key,s.getPropertyValue(key).trim()]));
                };
                return { boundary:sample(document.querySelector(placement)), root:sample(document.documentElement), nested:sample(document.querySelector('section')) };
            },placement);
            rows.push({phase,theme,syntax,placement,...values});
            if (theme === 'dark' && syntax === 'class') await page.screenshot({path:resolve(output,`${phase}-${placement}-dark.png`)});
        }
    }
    for (const theme of themes) for (const syntax of ['class','data-theme']) {
        const get = (phase, placement) => rows.find(r=>r.phase===phase&&r.placement===placement&&r.theme===theme&&r.syntax===syntax);
        const body=get(verifyBuilt?'built':'baseline','body'), old=get(verifyBuilt?'built':'baseline','html'), next=get(verifyBuilt?'built':'candidate','html');
        comparisons.push({theme,syntax,baselineRootMatchesContainer:JSON.stringify(old.boundary)===JSON.stringify(body.boundary)});
        assert.deepEqual(next.boundary,body.boundary,`${theme}/${syntax} root candidate matches working container`);
        if (!verifyBuilt) assert.deepEqual(get('candidate','body'), {...body,phase:'candidate'}, `${theme}/${syntax} container and canvas unchanged`);
        assert.deepEqual(next.nested,body.nested,`${theme}/${syntax} nested override`);
    }
    await writeFile(resolve(output,'observations.json'),JSON.stringify({browser:browserName,version:browser.version(),verifyBuilt,rows,comparisons},null,2));
    console.log(`${browserName}: ${rows.length} theme states; root candidate matches containers; nested overrides preserved`);
} catch(error) {
    await writeFile(resolve(output,'failure.json'),JSON.stringify({error:String(error.stack),rows,comparisons},null,2));
    throw error;
} finally { await browser.close(); }
