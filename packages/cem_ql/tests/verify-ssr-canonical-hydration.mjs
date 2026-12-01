import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const temp = await mkdtemp(path.join(os.tmpdir(), 'cem-canonical-resume-'));
const source = path.join(temp, 'source.html');
const output = path.join(temp, 'rendered.html');
const builtin = path.join(root, 'packages/cem_ml_transform_cem_ql/templates/ssr-page.cemt');
const cli = path.join(root, `dist/target/cem_ml_cli/debug/cem-ml${process.platform === 'win32' ? '.exe' : ''}`);
const template = '{article | {$ datadom.slots.heading}}';
async function render(body, versions, extra = [], head = '') {
    return renderSource(source, `<!doctype html><html><head><title>Canonical SSR</title>${head}</head><body>${body}</body></html>`, versions, extra);
}
async function renderSource(source, content, versions, extra = []) {
    await writeFile(source, content);
    execFileSync(cli, ['transform', source, '--template', builtin, '--template-content-type', 'text/cem-ml',
        '--template-entrypoint', 'ssr:render-page', '--to-content-type', 'text/html', '--out', output,
        ...['page-url=https://ssr.example.test/', `consumer-versions=${versions}`, 'max-depth=8',
            'max-instances=8', 'max-render-passes=8', 'max-resources=16', 'max-bytes=1048576',
            'wall-ms=60000', 'cpu-ms=10000'].flatMap(value => ['--param', value]), ...extra], { stdio: 'pipe' });
    return readFile(output, 'utf8');
}
const guardedDeclaration = content =>
    '<cem-element tag="x-guard" version="1.9.0" scope="guard"><template id="x-guard" type="text/cem-ml">'
    + content + '</template></cem-element>';
const guardedStyle = css => '{style @scope=guard |' + '```' + css + '```' + '}';
const app = content => '<cem-application id="guarded" private><browser-policy></browser-policy>' + content + '</cem-application>';
const deniedPath = '/denied-application-network/';
async function verifyApplicationNetworkSsr(origin, engines, deniedReads) {
    for (const [engine, browser] of engines) {
        for (const hostType of ['light DOM', 'iframe']) {
            const detail = engine + ' ' + hostType;
            const framed = hostType === 'iframe';
            const page = await browser.newPage();
            const requests = [];
            try {
                page.on('request', request => {
                    if (new URL(request.url()).pathname.startsWith(deniedPath)) requests.push(request.url());
                });
                await page.goto(origin + (framed ? '/guarded-frame.html' : '/guarded.html'));
                const frame = framed ? page.frames().find(frame => new URL(frame.url()).pathname === '/guarded.html') : page.mainFrame();
                const article = frame.locator('cem-application x-guard article');
                assert.equal(await article.isVisible(), true, detail);
                assert.equal(await article.textContent(), 'Safe first paint', detail);
                assert.equal(await article.evaluate(node => getComputedStyle(node).color), 'rgb(17, 34, 51)', detail);
                await article.screenshot(); // Paint before importing any application runtime.
                assert.deepEqual(requests, [], detail + ' before hydration');
                assert.deepEqual(deniedReads, [], detail + ' before hydration');
                const resumed = await frame.evaluate(async () => {
                    const host = document.querySelector('x-guard');
                    const declaration = document.querySelector('cem-element');
                    const article = host.querySelector('article');
                    const island = host.firstElementChild;
                    const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
                    const runtime = new CemElementRuntime({
                        processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); },
                    });
                    runtime.install(window);
                    runtime.registerDeclaration(declaration);
                    await runtime.whenDeclarationSettled(declaration);
                    await runtime.whenRenderSettled(host);
                    return {
                        retained: host.querySelector('article') === article,
                        hydrated: !island.hasAttribute('data-cem-ssr-profile'),
                        diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
                        dormant: document.querySelector('#dormant').content.querySelector('object').getAttribute('data'),
                    };
                });
                assert.deepEqual(resumed, {
                    retained: true, hydrated: true, diagnostics: [], dormant: deniedPath + 'template.html',
                }, detail);
                await article.screenshot();
                assert.deepEqual(requests, [], detail + ' after hydration');
                assert.deepEqual(deniedReads, [], detail + ' after hydration');
            } finally {
                await page.close();
            }
        }
    }
}
let server, remoteServer, browser, finishCrossPage;
try {
    const html = await render(`<cem-element tag="x-resume" version="1.2.3"><template id="x-resume" type="text/cem-ml">${template}</template></cem-element><x-resume><strong slot="heading">Island input</strong></x-resume>`, 'x-resume=1.9.0');
    const childSource = '{x-child | {em @slot=heading | Nested input}}';
    const renderNested = parentSource => render([
        `<cem-element tag="x-parent" version="1.2.3"><template id="x-parent" type="text/cem-ml">${parentSource}</template></cem-element>`,
        `<cem-element tag="x-child" version="1.2.3"><template id="x-child" type="text/cem-ml">${template}</template></cem-element>`,
        '<x-parent></x-parent>',
    ].join(''), 'x-parent=1.9.0,x-child=1.9.0');
    const nested = await renderNested(`{section | ${childSource}}`);
    const direct = await renderNested(childSource);
    const styled = await render([
        '<cem-element tag="x-parent" version="1.2.3"><template id="x-parent" type="text/cem-ml">',
        '{style |```section {color:rgb(7,31,55)}```}',
        `{section | ${childSource} {$ datadom.slots.heading}}</template></cem-element>`,
        '<cem-element tag="x-child" scope="ssr-test" version="1.2.3"><template id="x-child" type="text/cem-ml">',
        '{style @scope=ssr-test |```@keyframes pulse {from {opacity:.5} to {opacity:1}} article {font-size:23px;animation:pulse 60s}```}',
        `${template}</template></cem-element>`,
        '<x-parent><template><style>section {background-color:rgb(29,47,71)}</style><strong slot="heading">Styled input</strong></template></x-parent>',
        '<section>Outside scope</section>',
    ].join(''), 'x-parent=1.9.0,x-child=1.9.0');
    const foreign = await render([
        `<cem-element tag="x-foreign" version="1.2.3"><template id="x-foreign" type="text/cem-ml">${template}</template></cem-element>`,
        '<x-foreign><svg slot="heading" viewBox="0 0 24 24" xml:lang="en">',
        '<defs><path id="shape" d="M0 0h1"></path><linearGradient id="paint"></linearGradient></defs>',
        '<use xlink:href="#shape"></use></svg><math slot="heading"><mi>x</mi></math></x-foreign>',
    ].join(''), 'x-foreign=1.9.0');
    const cemSource = await render([
        '<cem-element tag="x-source" version="1.2.3"><template id="x-source" type="text/cem-ml">{article | Visible}</template></cem-element>',
        '<x-source><template type="cem-ml">{item | {$ 1 div 0}}</template></x-source>',
    ].join(''), 'x-source=1.9.0');
    const forms = await render([
        '<cem-element tag="x-profile" version="1.2.3"><template id="x-profile" type="text/cem-ml">',
        '{slice @name=message | Ready}{slice @name=flag | false}{slice @name=choice}',
        '{article | {p | {$ message}}{form @id=profile-form @name=profile |',
        '{input @type=text @name=message @value=Ready @required @slice=message}',
        '{input @type=checkbox @name=flag @value=yes @checked @slice=flag}',
        '{select @name=choice @slice=choice | {option @value=a | Alpha}{option @value=b | Beta}}',
        '}}</template></cem-element><x-profile></x-profile>',
    ].join(''), 'x-profile=1.9.0');
    const groupFormMarkup = parentCss => [
        '<cem-element tag="x-form-outer" version="1.2.3"><template id="x-form-outer" type="text/cem-ml">',
        '{slice @name=message | Outer}', `{style |\`\`\`${parentCss}\`\`\`}`,
        '{section | {p | {$ message}}{form @id=outer-form @name=profile | {input @name=message @value=Outer @slice=message}}',
        '{x-form-inner | {template | {strong @slot=heading | {$ message}}}}}</template></cem-element>',
        '<cem-element tag="x-form-inner" scope="inner-form" version="1.2.3"><template id="x-form-inner" type="text/cem-ml">',
        '{slice @name=message | Inner}{style @scope=inner-form |```article {color:rgb(7,31,55)}```}',
        '{article | {p | {$ message}}{form @id=inner-form @name=profile | {input @name=message @value=Inner @slice=message}}',
        '{$ datadom.slots.heading}}</template></cem-element>',
        '<x-form-outer><template><style>section {background-color:rgb(29,47,71)}</style></template></x-form-outer>',
    ].join('');
    const groupVersions = 'x-form-outer=1.9.0,x-form-inner=1.9.0';
    const groupParentCss = 'section {color:rgb(12,34,56)}';
    const groupedForms = await render(groupFormMarkup(groupParentCss), groupVersions);
    const projectedForms = await render([
        '<cem-element tag="x-project-outer" version="1.2.3"><template id="x-project-outer" type="text/cem-ml">',
        '{slice @name=message | Outer}{section | {p | {$ message}}{x-project-inner |',
        '{template | {input @slot=field @name=projected @value=Initial @required @slice=message @slice-event=input}}}}</template></cem-element>',
        '<cem-element tag="x-project-inner" version="1.2.3"><template id="x-project-inner" type="text/cem-ml">',
        '{slice @name=message | Inner}{article | {p | {$ message}}{form @id=projected-form @name=profile | {$ datadom.slots.field}}}',
        '</template></cem-element><x-project-outer></x-project-outer>',
    ].join(''), 'x-project-outer=1.9.0,x-project-inner=1.9.0');
    const standaloneProjectedForm = await render([
        '<cem-element tag="x-project-local" version="1.2.3"><template id="x-project-local" type="text/cem-ml">',
        '{slice @name=message | Local}{article | {p | {$ message}}{$ datadom.slots.panel}}</template></cem-element>',
        '<x-project-local><template><form slot="panel" name="profile">',
        '<input name="projected" value="Initial" required slice="message" slice-event="input">',
        '</form></template></x-project-local>',
    ].join(''), 'x-project-local=1.9.0');
    const mirror = path.join(temp, 'mirror');
    await mkdir(mirror);
    await writeFile(path.join(mirror, 'theme.css'), 'article { color: rgb(12,34,56) }');
    const mapped = await render([
        '<cem-element tag="x-mapped" version="1.2.3"><template id="x-mapped" type="text/cem-ml">',
        '{style |```@import "./theme.css";```}{article | Mapped}',
        '</template></cem-element><x-mapped></x-mapped><article>Outside</article>',
    ].join(''), 'x-mapped=1.9.0', ['--resolver-read-map', `https://ssr.example.test/assets/=${mirror}`],
    '<base href="/assets/">');
    const externalDeclaration = '<cem-element tag="x-external" version="1.2.3">'
        + '<template id="x-external" type="text/cem-ml">{article | From external declaration}</template></cem-element>';
    await writeFile(path.join(mirror, 'external.html'), externalDeclaration);
    const externalPage = await render(
        '<cem-element tag="x-external" version="1.2.3" src="./external.html#x-external"></cem-element><x-external></x-external>',
        'x-external=1.9.0', ['--resolver-read-map', `https://ssr.example.test/assets/=${mirror}`],
        '<base href="/assets/">',
    );
    const payloadText = '{item | Mapped payload {$ 1 div 0}}';
    await writeFile(path.join(mirror, 'payload.cem'), payloadText);
    const externalPayloadPage = await render([
        '<cem-element tag="x-payload" version="1.2.3"><template id="x-payload" type="text/cem-ml">',
        '{article | {$ datadom.payload.children.targets.children}}</template></cem-element>',
        '<x-payload><template type="text/cem-ml" data-cem-payload-src="./payload.cem"></template></x-payload>',
    ].join(''), 'x-payload=1.9.0', ['--resolver-read-map', `https://ssr.example.test/assets/=${mirror}`],
    '<base href="/assets/">');
    const component = path.join(mirror, 'components');
    await mkdir(path.join(component, 'styles'), { recursive: true });
    await writeFile(path.join(component, 'card.xhtml'), [
        '<cem-element xmlns="http://www.w3.org/1999/xhtml" tag="x-card" version="1.2.3" scope="card">',
        '<template id="x-card" type="text/cem-ml">',
        "{style @scope=card |```@import './styles/card.css';```}{article | XHTML &amp; CSS}",
        '</template></cem-element>',
    ].join(''));
    await writeFile(path.join(component, 'styles/card.css'),
        "@import './color.css'; article {padding:3px}");
    await writeFile(path.join(component, 'styles/color.css'), 'article {color:rgb(17,34,51)}');
    const xhtmlPage = await render([
        '<cem-element tag="x-card" version="1.2.3" scope="card" src="./components/card.xhtml#x-card"></cem-element>',
        '<x-card></x-card><x-card></x-card><article>Outside scope</article>',
    ].join(''), 'x-card=1.9.0', ['--resolver-read-map', `https://ssr.example.test/assets/=${mirror}`],
    '<base href="/assets/">');
    const authored = '{cem-element @tag=x-authored @version="1.2.3" | {template @id=x-authored @type="text/cem-ml" |```{article | From source}```}}{x-authored}';
    const cemPage = await renderSource(path.join(temp, 'source.cem'),
        `{html | {head | {title | Native page}}{body | ${authored}}}`,
        'x-authored=1.9.0', ['--data-content-type', 'application/vnd.cem.page+cem']);
    const markdownPage = await renderSource(path.join(temp, 'source.cem.md'),
        `# Native page\n\n\`\`\`cem-ml\n${authored}\n\`\`\`\n`, 'x-authored=1.9.0');
    const guardHost = '<x-guard></x-guard>';
    const guarded = await render(
        guardedDeclaration(guardedStyle('article { color: rgb(17, 34, 51) }') + '{article | Safe first paint}')
        + app(guardHost + '<template id="dormant"><object data="' + deniedPath + 'template.html"></object></template>'),
        'x-guard=1.9.0');
    assert.match(guarded, /<article>Safe first paint<\/article>/);
    assert.match(guarded, /data-cem-ssr-profile=/);
    const refusedByImport = /cem\.html\.external_resource_rejected/;
    const refusedByApplication = /cem\.ssr\.application_network_publication/;
    const unsafeMarkup = [
        ['<img src="' + deniedPath + 'image.png">', refusedByImport],
        ['<picture><source srcset="' + deniedPath + 'responsive.png"><img alt=""></picture>', refusedByImport],
        ['<iframe srcdoc="&lt;img src=' + deniedPath + 'frame.png&gt;"></iframe>', refusedByApplication],
        ['<form><button>Submit</button></form>', refusedByApplication],
        ['<form method="dialog"><button formmethod="get">Submit</button></form>', refusedByApplication],
        ['<div><template shadowrootmode="open"><object data="' + deniedPath + 'shadow.html"></object></template></div>', refusedByApplication],
        ['<noscript><object data="' + deniedPath + 'noscript.html"></object></noscript>', /cem\.ssr\.page_profile_unsupported/],
        ['<style>.x::before{content:"/*";background:image("' + deniedPath + 'masked.png");/* */}</style>', refusedByApplication],
    ];
    const deniedPages = [
        ...unsafeMarkup.map(([markup, code]) => [guardedDeclaration('{article | Safe}') + app(guardHost + markup), code]),
        [guardedDeclaration('{img @src="#generated"}') + app(guardHost), refusedByApplication],
        [guardedDeclaration(guardedStyle('article { background-image: image("' + deniedPath + 'style.png") }')
            + '{article | Safe}') + guardHost + app(guardHost), refusedByApplication],
    ];
    for (const [body, code] of deniedPages) {
        await rm(output, { force: true });
        await assert.rejects(render(body, 'x-guard=1.9.0'), error => {
            assert.match(error.stderr.toString(), code, body);
            return true;
        });
        await assert.rejects(readFile(output), { code: 'ENOENT' });
    }
    const authoredPages = ['/cem.html', '/cem-markdown.html'];
    const pages = new Map([
        ['/guarded.html', guarded], ['/guarded-frame.html', '<!doctype html><iframe src="/guarded.html"></iframe>'],
        ['/ssr.html', html], ['/nested.html', nested], ['/direct.html', direct], ['/styled.html', styled],
        ['/foreign.html', foreign], ['/source.html', cemSource], ['/forms.html', forms], ['/grouped-forms.html', groupedForms],
        ['/projected-forms.html', projectedForms], ['/projected-local.html', standaloneProjectedForm],
        ['/mapped.html', mapped], [authoredPages[0], cemPage], [authoredPages[1], markdownPage],
        ['/external.html', externalPage.replace(/ data-cem-ssr-declaration="[^"]*"/gu, '')],
        ['/assets/external.html', externalDeclaration],
        ['/external-payload.html', externalPayloadPage.replace(/ data-cem-ssr-payload="[^"]*"/gu, '')], ['/xhtml.html', xhtmlPage],
    ]);
    assert.match(html, /<article><strong\b[^>]*\bslot="heading"[^>]*>Island input<\/strong><\/article>/);
    assert.match(html, /data-cem-ssr-profile="cem-native-inline\/1"/);
    assert.match(nested, /<article><em\b[^>]*\bslot="heading"[^>]*>Nested input<\/em><\/article>/);
    assert.equal((styled.match(/data-cem-style-key="cem-ssr-closed-css-1-/g) ?? []).length, 2);
    assert.match(styled, /data-cem-instance-style="0"/);
    const deniedReads = [];
    server = http.createServer(async (req, res) => {
        try {
            const pathname = new URL(req.url, 'http://localhost').pathname;
            if (pathname.startsWith(deniedPath)) {
                deniedReads.push(pathname);
                res.writeHead(404).end();
                return;
            }
            if (pages.has(pathname)) {
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                const html = pages.get(pathname);
                if (pathname === '/cross-streamed.html') {
                    const split = html.indexOf('<x-cross');
                    res.write(html.slice(0, split));
                    finishCrossPage = () => res.end(html.slice(split));
                } else res.end(html);
                return;
            }
            const file = path.resolve(root, `.${pathname}`);
            assert.ok(file.startsWith(path.join(root, 'packages/cem-elements/dist/')));
            res.setHeader('Content-Type', pathname.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
            res.end(await readFile(file));
        } catch { res.statusCode = 404; res.end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true, executablePath: process.env.CEM_CHROME });
    const otherBrowser = await firefox.launch({ headless: true });
    try {
        await verifyApplicationNetworkSsr(origin, [['Chromium', browser], ['Firefox', otherBrowser]], deniedReads);
    } finally {
        await otherBrowser.close();
    }
    console.log('Application SSR: Chromium and Firefox, light DOM and same-origin iframes, zero blocked requests before or during canonical hydration');
    const requests = [], errors = [];
    const cases = ['compatible', 'missing', 'malformed', 'incompatible', 'unknown-schema', 'unknown-profile', 'tampered-range', 'stale', 'duplicate'];
    for (const scenario of cases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        await page.goto(`${origin}/ssr.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-resume');
            const declaration = document.querySelector('cem-element');
            const island = host.querySelector('template[data-cem-island]');
            const root = island.content.firstElementChild;
            const field = name => [...root.firstElementChild.children].find(f => f.getAttribute('name') === name);
            const retained = host.querySelector('article');
            const version = field('declarationVersion');
            declaration.setAttribute('version', scenario === 'incompatible' ? '2.0.0' : '1.9.0');
            if (scenario === 'missing') version.remove();
            if (scenario === 'malformed') version.textContent = 'v1';
            if (scenario === 'incompatible') {
                declaration.querySelector('template').innerHTML = '{section | {$ datadom.slots.heading}}';
                retained.querySelector('strong').textContent = 'Stale output';
            }
            if (scenario === 'unknown-profile') island.setAttribute('data-cem-ssr-profile', 'unknown/2');
            if (scenario === 'unknown-schema') { root.setAttribute('version', '0.3.0'); field('version').textContent = '0.3.0'; }
            if (scenario === 'tampered-range') retained.querySelector('strong').textContent = 'Tampered output';
            const duplicate = scenario === 'duplicate' ? host.cloneNode(true) : null;
            if (duplicate) host.after(duplicate);
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'stale') {
                const support = runtime.renderSupport.bind(runtime);
                runtime.renderSupport = scope => {
                    const bindings = support(scope);
                    return { ...bindings, admitCanonicalSsrInstance: async (...args) => {
                        const decision = await bindings.admitCanonicalSsrInstance(...args);
                        retained.querySelector('strong').textContent = 'Changed during admission';
                        return decision;
                    } };
                };
            }
            const before = host.innerHTML;
            runtime.install(window);
            runtime.registerDeclaration(declaration);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            if (duplicate) await runtime.whenRenderSettled(duplicate);
            const retainedNow = host.querySelector('article') === retained;
            const unchanged = host.innerHTML === before;
            const text = host.querySelector('article > strong, section > strong')?.textContent;
            const diagnostics = runtime.diagnosticsFor(host).map(d => d.code);
            let reconnect = null, invalidated = null, legacy = null;
            if (scenario === 'compatible') {
                const restored = host.cloneNode(true);
                const restoredOutput = restored.querySelector('article');
                host.remove(); document.body.append(host); await runtime.whenRenderSettled(host);
                reconnect = host.querySelector('article') === retained;
                const payload = [...root.children].find(e => e.localName === 'cem-payload:payload');
                payload.querySelector('strong').textContent = 'Updated island';
                await new Promise(resolve => setTimeout(resolve, 0));
                await runtime.whenRenderSettled(host);
                invalidated = host.querySelector('article > strong')?.textContent;
                host.remove(); document.body.append(restored); await runtime.whenRenderSettled(restored);
                legacy = {
                    retained: restored.querySelector('article') === restoredOutput,
                    marked: restored.querySelector('template[data-cem-ssr-profile]') !== null,
                    diagnostics: runtime.diagnosticsFor(restored).map(d => d.code),
                };
            }
            return { retainedNow, unchanged, text, diagnostics, reconnect, invalidated, legacy,
                duplicateRefusals: duplicate ? [host, duplicate].filter(node => runtime.diagnosticsFor(node)
                    .some(d => d.code === 'cem-element.hydration_native_refused')).length : 0 };
        }, scenario);
        if (scenario === 'compatible') {
            assert.equal(result.retainedNow, true, JSON.stringify(result)); assert.equal(result.reconnect, true);
            assert.equal(result.invalidated, 'Updated island', JSON.stringify(result)); assert.deepEqual(result.diagnostics, []);
            assert.deepEqual(result.legacy, { retained: true, marked: false, diagnostics: [] });
        } else if (['missing', 'malformed', 'incompatible'].includes(scenario)) {
            assert.equal(result.retainedNow, false, JSON.stringify(result));
            assert.equal(result.text, 'Island input');
            assert.ok(result.diagnostics.includes(`cem-element.hydration_declaration_version_${scenario === 'missing' ? 'missing' : 'incompatible'}`));
        } else if (scenario === 'duplicate') {
            assert.equal(result.duplicateRefusals, 1, JSON.stringify(result));
        } else {
            assert.equal(result.retainedNow, true); assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), JSON.stringify(result));
            if (scenario === 'stale') assert.equal(result.text, 'Changed during admission');
            else assert.equal(result.unchanged, true);
        }
        await page.close();
    }
    const accepted = ['compatible', 'child-first', 'direct-root'];
    const nestedCases = [...accepted, 'child-version', 'child-output', 'child-payload', 'child-marker', 'duplicate-id', 'stale-child', 'stale-declaration'];
    for (const scenario of nestedCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        await page.goto(`${origin}/${scenario === 'direct-root' ? 'direct' : 'nested'}.html`);
        const result = await page.evaluate(async ({ scenario, adopt }) => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const parent = document.querySelector('x-parent');
            const child = parent.querySelector('x-child');
            const hosts = [parent, child];
            const islands = hosts.map(host => host.querySelector(':scope > template[data-cem-island]'));
            const field = (island, name) => island.content.querySelector(`[name="${name}"]`);
            const payload = islands[1].content.querySelector('em');
            const section = parent.querySelector('section');
            const article = child.querySelector('article');
            const projected = article.querySelector('em');
            if (scenario === 'child-first') document.body.prepend(document.querySelector('cem-element[tag="x-child"]'));
            if (scenario === 'child-version') field(islands[1], 'declarationVersion').textContent = '2.0.0';
            if (scenario === 'child-output') projected.textContent = 'Changed output';
            if (scenario === 'child-payload') payload.textContent = projected.textContent = 'Changed input';
            if (scenario === 'child-marker') islands[1].removeAttribute('data-cem-ssr-profile');
            if (scenario === 'duplicate-id') field(islands[1], 'instanceId').textContent = field(islands[0], 'instanceId').textContent;
            const before = parent.innerHTML;
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'stale-child') {
                const support = runtime.renderSupport.bind(runtime);
                runtime.renderSupport = scope => {
                    const bindings = support(scope);
                    return { ...bindings, admitCanonicalSsrInstance: async (...args) => {
                        const decision = await bindings.admitCanonicalSsrInstance(...args);
                        payload.textContent = 'Changed during admission';
                        return decision;
                    } };
                };
            }
            runtime.install(window);
            if (scenario === 'stale-declaration') document.querySelector('cem-element[tag="x-child"]').setAttribute('version', '2.0.0');
            await Promise.all([...document.querySelectorAll('cem-element')].map(node => runtime.whenDeclarationSettled(node)));
            await Promise.all(hosts.map(host => runtime.whenRenderSettled(host)));
            const unchanged = parent.innerHTML === before;
            const retained = parent.querySelector('section') === section && parent.querySelector('x-child') === child
                && child.querySelector('article') === article && article.querySelector('em') === projected;
            const marks = islands.map(island => island.hasAttribute('data-cem-ssr-profile'));
            const diagnostics = hosts.map(host => runtime.diagnosticsFor(host).map(diagnostic => diagnostic.code));
            const leakedMetadata = islands[1].content.querySelector('[name="data-cem-template-artifact-id"]') !== null;
            let updated = null;
            if (adopt) {
                payload.textContent = 'Live child input';
                await new Promise(resolve => setTimeout(resolve, 0));
                await runtime.whenRenderSettled(child);
                updated = child.querySelector('article em')?.textContent;
            }
            return { unchanged, retained, marks, diagnostics, leakedMetadata, updated };
        }, { scenario, adopt: accepted.includes(scenario) });
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        if (accepted.includes(scenario)) {
            assert.deepEqual(result.marks, [false, false], detail);
            assert.deepEqual(result.diagnostics, [[], []], detail);
            assert.equal(result.leakedMetadata, false, detail);
            assert.equal(result.updated, 'Live child input', detail);
        } else {
            assert.deepEqual(result.marks, [true, scenario !== 'child-marker'], detail);
            assert.ok(result.diagnostics[0].includes('cem-element.hydration_native_refused'), detail);
            if (scenario !== 'child-marker') assert.ok(result.diagnostics[1].includes('cem-element.hydration_native_refused'), detail);
            if (scenario !== 'stale-child') assert.equal(result.unchanged, true, detail);
        }
        await page.close();
    }
    const cssCases = ['compatible', 'compatible-worker', 'missing-declaration-style', 'changed-declaration-style', 'wrong-style-key',
        'missing-instance-style', 'changed-instance-style', 'unresolved-payload-style', 'unadmitted-shared-owner',
        'disabled-style', 'changed-cssom', 'stale-style'];
    for (const scenario of cssCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        await page.goto(`${origin}/styled.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const parent = document.querySelector('x-parent');
            const child = parent.querySelector('x-child');
            const section = parent.querySelector('section');
            const article = child.querySelector('article');
            const declarations = [...document.querySelectorAll('cem-element')];
            const styles = [...declarations.map(d => d.querySelector('style')), parent.querySelector(':scope > style[data-cem-instance-style]')];
            const sheets = styles.map(style => style.sheet);
            const initial = [getComputedStyle(section).color, getComputedStyle(section).backgroundColor, getComputedStyle(article).fontSize];
            const islands = [parent, child].map(host => host.querySelector(':scope > template[data-cem-island]'));
            if (scenario === 'missing-declaration-style') styles[1].remove();
            if (scenario === 'changed-declaration-style') styles[1].textContent = '@scope (x-child) { article {font-size:32px} }';
            if (scenario === 'wrong-style-key') styles[0].setAttribute('data-cem-style-key', 'wrong-key');
            if (scenario === 'missing-instance-style') styles[2].remove();
            if (scenario === 'changed-instance-style') styles[2].textContent = '@scope { section {background-color:black} }';
            if (scenario === 'unresolved-payload-style') islands[0].content.querySelector('style').textContent = '@import "https://ssr.example.test/unresolved.css";';
            if (scenario === 'disabled-style') styles[1].sheet.disabled = true;
            if (scenario === 'changed-cssom') styles[2].sheet.insertRule('section {background-color:black}', 0);
            if (scenario === 'unadmitted-shared-owner') {
                const extra = document.createElement('cem-element');
                extra.setAttribute('tag', 'x-extra');
                extra.setAttribute('scope', 'ssr-test');
                extra.innerHTML = '<template type="text/cem-ml">{style @scope=ssr-test |```@import "https://ssr.example.test/unadmitted.css";```}{span | Extra}</template>';
                document.body.append(extra);
            }
            const before = parent.innerHTML;
            const beforeDeclarations = declarations.map(d => d.innerHTML);
            const runtime = scenario === 'compatible-worker' ? new CemElementRuntime()
                : new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'stale-style') {
                const support = runtime.renderSupport.bind(runtime);
                runtime.renderSupport = scope => {
                    const bindings = support(scope);
                    return { ...bindings, admitCanonicalSsrInstance: async (...args) => {
                        const decision = await bindings.admitCanonicalSsrInstance(...args);
                        styles[1].textContent = '@scope (x-child) { article {font-size:42px} }';
                        return decision;
                    } };
                };
            }
            runtime.install(window);
            await Promise.all(declarations.map(node => runtime.whenDeclarationSettled(node)));
            await Promise.all([parent, child].map(host => runtime.whenRenderSettled(host)));
            const afterStyles = [...declarations.map(d => d.querySelector('style')), parent.querySelector(':scope > style[data-cem-instance-style]')];
            return {
                retained: parent.querySelector('section') === section && parent.querySelector('x-child') === child && child.querySelector('article') === article,
                unchanged: parent.innerHTML === before && declarations.every((d, i) => d.innerHTML === beforeDeclarations[i]),
                sameStyles: afterStyles.every((style, i) => style === styles[i] && style.sheet === sheets[i]),
                counts: [...declarations.map(d => d.querySelectorAll('style').length), parent.querySelectorAll(':scope > style').length],
                marks: islands.map(island => island.hasAttribute('data-cem-ssr-profile')),
                diagnostics: [parent, child].map(host => runtime.diagnosticsFor(host).map(d => d.code)),
                colors: [getComputedStyle(section).color, getComputedStyle(section).backgroundColor],
                outside: getComputedStyle(document.body.querySelector(':scope > section')).backgroundColor,
                childFont: getComputedStyle(article).fontSize,
                animation: getComputedStyle(article).animationName,
                initial,
                mode: runtime.processingHost(runtime.declarationForInstance(parent)).mode,
            };
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        if (scenario === 'compatible' || scenario === 'compatible-worker') {
            assert.deepEqual(result.marks, [false, false], detail);
            const diagnostics = scenario === 'compatible' ? result.diagnostics.map(codes => codes.filter(
                code => code !== 'cem.processing_host.worker_startup_fallback')) : result.diagnostics;
            assert.deepEqual(diagnostics, [[], []], detail);
            assert.deepEqual(result.counts, [1, 1, 1], detail);
            assert.equal(result.sameStyles, true, detail);
            assert.deepEqual(result.initial, ['rgb(7, 31, 55)', 'rgb(29, 47, 71)', '23px'], detail);
            assert.deepEqual(result.colors, ['rgb(7, 31, 55)', 'rgb(29, 47, 71)'], detail);
            assert.equal(result.outside, 'rgba(0, 0, 0, 0)', detail);
            assert.equal(result.childFont, '23px', detail);
            assert.match(result.animation, /^pulse-cem-/);
            assert.equal(result.mode, scenario === 'compatible-worker' ? 'worker' : 'main-thread', detail);
        } else {
            assert.deepEqual(result.marks, [true, true], detail);
            assert.ok(result.diagnostics.every(codes => codes.includes('cem-element.hydration_native_refused')), detail);
            if (scenario !== 'stale-style') assert.equal(result.unchanged, true, detail);
        }
        await page.close();
    }
    const payloadCases = [
        'foreign-compatible', 'foreign-range', 'foreign-active',
        'source-compatible', 'source-invalid', 'source-markup', 'source-incompatible', 'source-stale',
    ];
    for (const scenario of payloadCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        const foreign = scenario.startsWith('foreign');
        await page.goto(`${origin}/${foreign ? 'foreign' : 'source'}.html`);
        const result = await page.evaluate(async ({ scenario, foreign }) => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector(foreign ? 'x-foreign' : 'x-source');
            const declaration = document.querySelector('cem-element');
            const island = host.querySelector('template[data-cem-island]');
            const article = host.querySelector('article');
            const svg = article.querySelector('svg');
            const math = article.querySelector('math');
            const envelope = island.content.querySelector('template');
            const xlink = 'http://www.w3.org/1999/xlink';
            const xml = 'http://www.w3.org/XML/1998/namespace';
            const expandedNames = () => {
                const current = host.querySelector('article');
                const svg = current.querySelector('svg');
                return [svg.namespaceURI, svg.getAttribute('viewBox'), svg.getAttributeNS(xml, 'lang'),
                    svg.querySelector('[id="paint"]').localName, svg.querySelector('use').getAttributeNS(xlink, 'href'),
                    current.querySelector('math').namespaceURI];
            };
            if (scenario === 'foreign-range') svg.setAttribute('viewBox', '0 0 48 48');
            if (scenario === 'foreign-active') {
                island.content.querySelector('use').setAttributeNS(xlink, 'xlink:href', 'https://ssr.example.test/active.svg');
            }
            if (scenario === 'source-invalid') envelope.content.textContent = '{unclosed |';
            if (scenario === 'source-markup') envelope.content.append(document.createElement('p'));
            if (scenario === 'source-incompatible') declaration.setAttribute('version', '2.0.0');
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'source-stale') {
                const support = runtime.renderSupport.bind(runtime);
                runtime.renderSupport = scope => {
                    const bindings = support(scope);
                    return { ...bindings, admitCanonicalSsrInstance: async (...args) => {
                        const decision = await bindings.admitCanonicalSsrInstance(...args);
                        envelope.content.textContent = '{item | Changed during admission}';
                        return decision;
                    } };
                };
            }
            const before = host.innerHTML;
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            const result = {
                retained: host.querySelector('article') === article && article.querySelector('svg') === svg
                    && article.querySelector('math') === math && island.content.querySelector('template') === envelope,
                unchanged: host.innerHTML === before,
                marked: island.hasAttribute('data-cem-ssr-profile'),
                diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
            };
            if (scenario === 'foreign-compatible') {
                result.expandedNames = expandedNames();
                island.content.querySelector('mi').textContent = 'y';
                await new Promise(resolve => setTimeout(resolve, 0));
                await runtime.whenRenderSettled(host);
                result.updated = host.querySelector('article mi')?.textContent;
                result.updatedNames = expandedNames();
            }
            if (scenario === 'source-compatible') {
                result.literal = envelope.content.textContent;
                result.output = article.textContent;
                const renderToken = runtime.renderTokens.get(host);
                envelope.content.textContent = '{item | Updated {$ 1 div 0}}';
                await new Promise(resolve => setTimeout(resolve, 0));
                await runtime.whenRenderSettled(host);
                result.invalidated = runtime.renderTokens.get(host) > renderToken;
                result.updated = host.querySelector('article')?.textContent;
                result.afterEdit = runtime.diagnosticsFor(host).map(d => d.code);
            }
            return result;
        }, { scenario, foreign });
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        if (scenario.endsWith('-compatible')) {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
            if (foreign) {
                assert.deepEqual(result.expandedNames, ['http://www.w3.org/2000/svg', '0 0 24 24', 'en',
                    'linearGradient', '#shape', 'http://www.w3.org/1998/Math/MathML'], detail);
                assert.deepEqual(result.updatedNames, result.expandedNames, detail);
                assert.equal(result.updated, 'y', detail);
            } else {
                assert.equal(result.literal, '{item | {$ 1 div 0}}', detail);
                assert.equal(result.output, 'Visible', detail);
                assert.equal(result.invalidated, true, detail);
                assert.equal(result.updated, 'Visible', detail);
                assert.deepEqual(result.afterEdit, [], detail);
            }
        } else {
            assert.equal(result.marked, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
            if (scenario !== 'source-stale') assert.equal(result.unchanged, true, detail);
        }
        await page.close();
    }
    const formCases = ['dirty-compatible', 'worker-compatible', 'slice-tampered', 'forged-form-state',
        'private-field', 'external-owner', 'shadowed-form', 'stale-form'];
    for (const scenario of formCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        await page.goto(`${origin}/forms.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-profile');
            const declaration = document.querySelector('cem-element');
            const island = host.querySelector('template[data-cem-island]');
            const form = host.querySelector('form');
            const message = form.querySelector('input[name=message]');
            const flag = form.querySelector('input[name=flag]');
            const choice = form.querySelector('select');
            const paragraph = host.querySelector('p');
            const comments = [...host.childNodes].filter(node => node.nodeType === Node.COMMENT_NODE);
            const retained = () => host.querySelector('p') === paragraph && host.querySelector('form') === form
                && form.querySelector('input') === message && form.querySelector('input[name=flag]') === flag
                && form.querySelector('select') === choice && comments.every(comment => comment.parentNode === host);
            const state = () => [message.value, flag.checked, choice.value];
            const inputState = ['Pre-hydration edit', false, 'b'];
            [message.value, flag.checked, choice.value] = inputState;
            message.focus();
            message.setSelectionRange(3, 8);
            let formdataEvents = 0;
            form.addEventListener('formdata', () => formdataEvents++);
            const external = () => {
                const input = document.createElement('input');
                input.name = 'external';
                input.value = 'External private value';
                input.setAttribute('form', form.id);
                document.body.append(input);
                return input;
            };
            if (scenario === 'slice-tampered') island.content.querySelector('[name="flag"]').textContent = 'true';
            if (scenario === 'forged-form-state') {
                const entry = document.createElement('cem-form:form');
                entry.textContent = 'Forged value';
                island.content.firstElementChild.children[6].append(entry);
            }
            if (scenario === 'private-field') {
                message.type = 'password';
                message.value = 'Private password';
                const template = declaration.querySelector('template');
                template.content.textContent = template.content.textContent.replace('@type=text', '@type=password');
            }
            if (scenario === 'external-owner') external();
            if (scenario === 'shadowed-form') {
                message.name = 'setAttribute';
                const template = declaration.querySelector('template');
                template.content.textContent = template.content.textContent.replace('@type=text @name=message', '@type=text @name=setAttribute');
                if (typeof form.setAttribute === 'function') throw new Error('Fixture must shadow the form method');
            }
            const runtime = scenario === 'worker-compatible' ? new CemElementRuntime()
                : new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'stale-form') {
                const prepare = runtime.prepareCanonicalSsrState.bind(runtime);
                runtime.prepareCanonicalSsrState = async (...args) => {
                    const baseline = await prepare(...args);
                    message.value = 'Changed while preparing baseline';
                    return baseline;
                };
            }
            const before = host.innerHTML;
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            const result = {
                retained: retained(), unchanged: host.innerHTML === before,
                marked: island.hasAttribute('data-cem-ssr-profile'),
                diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
                messages: runtime.diagnosticsFor(host).map(d => d.message),
                formdataEvents,
            };
            if (scenario.endsWith('-compatible') && !result.marked) {
                result.mode = runtime.processingHost(runtime.declarationForInstance(host)).mode;
                result.state = state();
                result.focus = document.activeElement === message && message.selectionStart === 3 && message.selectionEnd === 8;
                const initial = runtime.readInstanceSnapshot(host);
                result.slices = [initial.slices.message, initial.slices.flag, initial.slices.choice];
                result.form = initial.formData.profile;
                result.valid = initial.validationState.profile?.valid;
                message.value = 'Browser update';
                message.dispatchEvent(new Event('change', { bubbles: true }));
                await runtime.whenRenderSettled(host);
                flag.click();
                choice.value = 'a';
                choice.dispatchEvent(new Event('change', { bubbles: true }));
                await runtime.whenRenderSettled(host);
                const updated = runtime.readInstanceSnapshot(host);
                result.updated = [updated.slices.message, updated.slices.flag, updated.slices.choice, paragraph.textContent];
                result.afterState = state();
                result.afterRetained = retained();
                result.afterDiagnostics = runtime.diagnosticsFor(host).map(d => d.code);
                result.localSubmit = !form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
                await runtime.whenRenderSettled(host);
                const outside = external();
                message.type = 'password';
                message.value = 'Entered private value';
                message.dispatchEvent(new Event('change', { bubbles: true }));
                const snapshot = runtime.readInstanceSnapshot(host);
                result.privacy = !JSON.stringify(snapshot).includes('Entered private value')
                    && !JSON.stringify(snapshot).includes('External private value');
                outside.remove();
                result.formdataEvents = formdataEvents;
            }
            return result;
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        assert.equal(result.formdataEvents, 0, detail);
        if (scenario.endsWith('-compatible')) {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
            assert.equal(result.mode, scenario === 'worker-compatible' ? 'worker' : 'main-thread', detail);
            assert.deepEqual(result.state, ['Pre-hydration edit', false, 'b'], detail);
            assert.equal(result.focus, true, detail);
            assert.deepEqual(result.slices, ['Ready', false, null], detail);
            assert.deepEqual(result.form, { message: 'Pre-hydration edit', choice: 'b' }, detail);
            assert.equal(result.valid, true, detail);
            assert.deepEqual(result.updated, ['Browser update', 'yes', 'a', 'Browser update'], detail);
            assert.deepEqual(result.afterState, ['Browser update', true, 'a'], detail);
            assert.equal(result.afterRetained, true, detail);
            assert.equal(result.localSubmit, true, detail);
            assert.equal(result.privacy, true, detail);
            assert.deepEqual(result.afterDiagnostics, [], detail);
        } else {
            assert.equal(result.marked, true, detail);
            assert.equal(result.unchanged, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
        }
        await page.close();
    }
    const groupCssUrl = `${origin}/stateful.css`;
    await writeFile(path.join(mirror, 'stateful.css'), groupParentCss);
    const importedGroupedForms = await render(groupFormMarkup(`@import "${groupCssUrl}";`), groupVersions,
        ['--resolver-read-map', `${origin}/=${mirror}`], `<base href="${origin}/">`);
    pages.set('/imported-grouped-forms.html', importedGroupedForms);
    const groupedFormCases = ['compatible', 'worker-compatible', 'imported-compatible', 'child-baseline-refused',
        'stale-parent-form', 'stale-cssom', 'foreign-form-owner'];
    for (const scenario of groupedFormCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.href === groupCssUrl) return route.fulfill({ contentType: 'text/css', body: groupParentCss });
            if (url.origin === origin) return route.continue();
            requests.push(url.href); return route.abort();
        });
        await page.goto(`${origin}/${scenario === 'imported-compatible' ? 'imported-' : ''}grouped-forms.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const hosts = [...document.querySelectorAll('x-form-outer, x-form-inner')];
            const [outer, inner] = hosts;
            const declarations = [...document.querySelectorAll('cem-element')];
            const islands = hosts.map(host => host.firstElementChild);
            const forms = [outer.querySelector('section > form'), inner.querySelector('article > form')];
            const inputs = forms.map(form => form.querySelector('input'));
            const outputs = [outer.querySelector('section > p'), inner.querySelector('article > p')];
            const styles = [...document.querySelectorAll('style[data-cem-declaration-style], style[data-cem-instance-style]')];
            const nodes = hosts.map(host => [...host.childNodes]);
            const retained = () => hosts.every((host, index) => host.childNodes.length === nodes[index].length
                && nodes[index].every((node, offset) => host.childNodes[offset] === node))
                && forms.every((form, index) => form.querySelector('input') === inputs[index] && form.isConnected)
                && outputs.every(output => output.isConnected) && inner.isConnected;
            const colors = () => [getComputedStyle(outputs[0]).color, getComputedStyle(outputs[1]).color,
                getComputedStyle(outer.querySelector('section')).backgroundColor];
            inputs[0].value = 'Edited outer';
            inputs[1].value = 'Edited inner';
            inputs[1].focus();
            inputs[1].setSelectionRange(1, 5);
            if (scenario === 'foreign-form-owner') {
                const external = document.createElement('input');
                external.name = 'external';
                external.setAttribute('form', forms[1].id);
                document.body.append(external);
            }
            const before = outer.outerHTML;
            const runtime = scenario === 'worker-compatible' ? new CemElementRuntime()
                : new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            const prepare = runtime.prepareCanonicalSsrState.bind(runtime);
            const baselines = [];
            runtime.prepareCanonicalSsrState = async (...args) => {
                const baseline = await prepare(...args);
                baselines.push(args[0].localName);
                if (args[0] === inner) {
                    if (scenario === 'child-baseline-refused') throw new Error('Refused the last baseline');
                    if (scenario === 'stale-parent-form') inputs[0].value = 'Changed while proving child';
                    if (scenario === 'stale-cssom') styles[0].sheet.insertRule('section { margin: 1px }');
                }
                return baseline;
            };
            runtime.install(window);
            await Promise.all(declarations.map(declaration => runtime.whenDeclarationSettled(declaration)));
            await runtime.whenRenderSettled(outer);
            const marked = islands.map(island => island.hasAttribute('data-cem-ssr-profile'));
            const diagnostics = hosts.map(host => runtime.diagnosticsFor(host).map(d => ({ code: d.code, message: d.message })));
            const state = () => hosts.map(host => {
                const snapshot = runtime.readInstanceSnapshot(host);
                return [snapshot.slices.message, snapshot.formData.profile?.message];
            });
            const detail = { marked, diagnostics, baselines, retained: retained(), unchanged: outer.outerHTML === before,
                stylesRetained: styles.every(style => style.isConnected), colors: colors() };
            if (marked.some(Boolean)) return { ...detail,
                submitStillUnbound: forms.every(form => form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))) };
            const focus = document.activeElement === inputs[1] && inputs[1].selectionStart === 1 && inputs[1].selectionEnd === 5;
            const initial = state();
            const change = async (index, value) => {
                inputs[index].value = value;
                inputs[index].dispatchEvent(new Event('change', { bubbles: true }));
                await runtime.whenRenderSettled(hosts[index]);
                await runtime.whenRenderSettled(inner);
            };
            await change(1, 'Inner update');
            const childOnly = state();
            await change(0, 'Outer update');
            const updated = state();
            const patchedText = [...outputs.map(output => output.textContent), inner.querySelector('strong')?.textContent];
            const submitBlocked = forms.every(form => !form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true })));
            await Promise.all(hosts.map(host => runtime.whenRenderSettled(host)));
            return { ...detail, focus, initial, childOnly, updated, patchedText, submitBlocked, afterRetained: retained(), afterColors: colors(),
                mode: runtime.processingHost(runtime.declarationForInstance(outer)).mode,
                afterDiagnostics: hosts.flatMap(host => runtime.diagnosticsFor(host).map(d => ({ code: d.code, message: d.message }))) };
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        assert.equal(result.stylesRetained, true, detail);
        assert.deepEqual(result.colors, ['rgb(12, 34, 56)', 'rgb(7, 31, 55)', 'rgb(29, 47, 71)'], detail);
        if (scenario.endsWith('compatible')) {
            assert.deepEqual(result.marked, [false, false], detail);
            assert.deepEqual(result.diagnostics, [[], []], detail);
            assert.equal(result.mode, scenario === 'worker-compatible' ? 'worker' : 'main-thread', detail);
            assert.equal(result.focus, true, detail);
            assert.deepEqual(result.initial, [['Outer', 'Edited outer'], ['Inner', 'Edited inner']], detail);
            assert.deepEqual(result.childOnly, [['Outer', 'Edited outer'], ['Inner update', 'Inner update']], detail);
            assert.deepEqual(result.updated, [['Outer update', 'Outer update'], ['Inner update', 'Inner update']], detail);
            assert.deepEqual(result.patchedText, ['Outer update', 'Inner update', 'Outer update'], detail);
            assert.equal(result.submitBlocked, true, detail);
            assert.equal(result.afterRetained, true, detail);
            assert.deepEqual(result.afterColors, result.colors, detail);
            assert.deepEqual(result.afterDiagnostics, [], detail);
        } else {
            assert.deepEqual(result.marked, [true, true], detail);
            assert.equal(result.unchanged, true, detail);
            assert.equal(result.submitStillUnbound, true, detail);
            assert.ok(result.diagnostics.every(items => items.some(d => d.code === 'cem-element.hydration_native_refused')), detail);
        }
        assert.deepEqual(result.baselines, scenario === 'foreign-form-owner' ? [] : ['x-form-outer', 'x-form-inner'], detail);
        await page.close();
    }
    const projectedFormCases = ['main-thread', 'worker', 'local-form', 'tampered-payload', 'external-member', 'stale-form'];
    for (const scenario of projectedFormCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            requests.push(route.request().url()); return route.abort();
        });
        await page.goto(`${origin}/projected-${scenario === 'local-form' ? 'local' : 'forms'}.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const author = document.querySelector('x-project-outer, x-project-local');
            const receiver = document.querySelector('x-project-inner') ?? author;
            const hosts = [...new Set([author, receiver])];
            const islands = hosts.map(host => host.firstElementChild);
            const form = receiver.querySelector('form');
            const input = form.querySelector('input');
            const ranges = hosts.map(host => [...host.childNodes]);
            const retained = () => hosts.every((host, index) => ranges[index].length === host.childNodes.length
                && ranges[index].every((node, offset) => host.childNodes[offset] === node))
                && form.querySelector('input') === input && input.form === form;
            input.value = 'Pre-hydration edit';
            input.focus();
            input.setSelectionRange(1, 5);
            if (scenario === 'tampered-payload') islands[1].content.querySelector('input').setAttribute('slice', 'other');
            if (scenario === 'external-member') {
                const foreign = document.createElement('input');
                foreign.name = 'foreign';
                foreign.setAttribute('form', form.id);
                document.body.append(foreign);
            }
            const before = author.outerHTML;
            const runtime = scenario === 'worker' ? new CemElementRuntime()
                : new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            const prepare = runtime.prepareCanonicalSsrState.bind(runtime);
            runtime.prepareCanonicalSsrState = async (...args) => {
                const baseline = await prepare(...args);
                if (scenario === 'stale-form' && args[0] === receiver) input.value = 'Late edit';
                return baseline;
            };
            runtime.install(window);
            await Promise.all([...document.querySelectorAll('cem-element')].map(declaration => runtime.whenDeclarationSettled(declaration)));
            await runtime.whenRenderSettled(author);
            const marked = islands.map(island => island.hasAttribute('data-cem-ssr-profile'));
            const diagnostics = () => hosts.flatMap(host => runtime.diagnosticsFor(host).map(d => ({ code: d.code, message: d.message })));
            const submitBlocked = () => !form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
            const detail = { marked, retained: retained(), diagnostics: diagnostics() };
            if (marked.some(Boolean)) return { ...detail, unchanged: author.outerHTML === before, submitBlocked: submitBlocked() };
            const focus = document.activeElement === input && input.selectionStart === 1 && input.selectionEnd === 5;
            const state = () => hosts.map(host => {
                const snapshot = runtime.readInstanceSnapshot(host);
                return [snapshot.slices.message, snapshot.formData.profile?.projected ?? null];
            });
            const initial = state();
            for (const value of ['First edit', 'Second edit']) {
                input.value = value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                await Promise.all(hosts.map(host => runtime.whenRenderSettled(host)));
            }
            const blocked = submitBlocked();
            await runtime.whenRenderSettled(receiver);
            return { ...detail, initial, focus, updated: state(), submitBlocked: blocked, afterRetained: retained(),
                texts: hosts.map(host => host.querySelector('p').textContent), afterDiagnostics: diagnostics(),
                mode: runtime.processingHost(runtime.declarationForInstance(author)).mode };
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        if (['main-thread', 'worker', 'local-form'].includes(scenario)) {
            const local = scenario === 'local-form';
            assert.deepEqual(result.marked, local ? [false] : [false, false], detail);
            assert.deepEqual(result.initial, local ? [['Local', 'Pre-hydration edit']]
                : [['Outer', null], ['Inner', 'Pre-hydration edit']], detail);
            assert.deepEqual(result.updated, local ? [['Second edit', 'Second edit']]
                : [['Second edit', null], ['Inner', 'Second edit']], detail);
            assert.deepEqual(result.texts, local ? ['Second edit'] : ['Second edit', 'Inner'], detail);
            assert.equal(result.mode, scenario === 'worker' ? 'worker' : 'main-thread', detail);
            assert.equal(result.focus, true, detail);
            assert.equal(result.submitBlocked, true, detail);
            assert.equal(result.afterRetained, true, detail);
            assert.deepEqual(result.afterDiagnostics, [], detail);
        } else {
            assert.deepEqual(result.marked, [true, true], detail);
            assert.equal(result.unchanged, true, detail);
            assert.equal(result.submitBlocked, false, detail);
            assert.ok(result.diagnostics.some(d => d.code === 'cem-element.hydration_native_refused'), detail);
        }
        await page.close();
    }
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        requests.push(route.request().url()); return route.abort();
    });
    await page.goto(`${origin}/mapped.html`);
    const mappedResult = await page.evaluate(async () => {
        const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
        const host = document.querySelector('x-mapped');
        const output = host.querySelector('article');
        const declaration = document.querySelector('cem-element');
        const style = declaration.querySelector('style');
        const initial = getComputedStyle(output).color;
        const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
        runtime.install(window);
        await runtime.whenDeclarationSettled(declaration);
        await runtime.whenRenderSettled(host);
        return {
            baseUrl: document.baseURI,
            initial, current: getComputedStyle(output).color,
            outside: getComputedStyle(document.querySelector('body > article')).color,
            retained: host.querySelector('article') === output && declaration.querySelector('style') === style,
            imported: style.textContent.includes('@import'),
            marked: host.querySelector('template[data-cem-ssr-profile]') !== null,
            diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
        };
    });
    assert.equal(mappedResult.baseUrl, `${origin}/assets/`);
    assert.equal(mappedResult.initial, 'rgb(12, 34, 56)');
    assert.equal(mappedResult.current, mappedResult.initial);
    assert.notEqual(mappedResult.outside, mappedResult.initial);
    assert.equal(mappedResult.retained, true);
    assert.equal(mappedResult.imported, false);
    assert.equal(mappedResult.marked, true);
    assert.ok(mappedResult.diagnostics.includes('cem-element.hydration_native_refused'));
    await page.close();
    for (const [route, tag, text] of [
        ['/external.html', 'x-external', 'From external declaration'],
        ['/external-payload.html', 'x-payload', payloadText],
    ]) {
        const external = await browser.newPage();
        external.on('pageerror', error => errors.push(error.message));
        const payloadReads = [];
        await external.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.pathname === '/assets/payload.cem') payloadReads.push(url.pathname);
            if (url.origin === origin) return route.continue();
            requests.push(url.href); return route.abort();
        });
        await external.goto(`${origin}${route}`);
        const externalResult = await external.evaluate(async tag => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector(tag);
            const declaration = document.querySelector('cem-element');
            const article = host.querySelector('article');
            const before = host.innerHTML;
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                text: article?.textContent,
                unchanged: host.innerHTML === before && host.querySelector('article') === article,
                marked: host.querySelector('template[data-cem-ssr-profile]') !== null,
                diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
            };
        }, tag);
        assert.deepEqual(externalResult, {
            text, unchanged: true, marked: true,
            diagnostics: ['cem-element.hydration_native_refused'],
        }, route);
        assert.deepEqual(payloadReads, []);
        await external.close();
    }
    const proofRoot = path.join(temp, 'verified');
    await mkdir(proofRoot);
    const proofDeclaration = '<cem-element xmlns="http://www.w3.org/1999/xhtml" tag="x-proof" version="1.2.3">'
        + '<template id="x-proof" type="text/cem-ml">{article | {$ datadom.payload.children.targets.children}}</template></cem-element>';
    const proofPayload = '{item | Verified {$ 1 div 0}}';
    await writeFile(path.join(proofRoot, 'card.xhtml'), proofDeclaration);
    await writeFile(path.join(proofRoot, 'payload.cem'), proofPayload);
    const proofPage = await render([
        '<cem-element tag="x-proof" version="1.2.3" src="./card.xhtml#x-proof"></cem-element>',
        '<x-proof><template type="text/cem-ml" data-cem-payload-src="./payload.cem"></template></x-proof>',
    ].join(''), 'x-proof=1.9.0', ['--resolver-read-map', `${origin}/verified/=${proofRoot}`],
    `<base href="${origin}/verified/">`);
    pages.set('/resource-proof.html', proofPage);
    const resourceCases = ['matching', 'missing-declaration', 'changed-declaration', 'missing-payload',
        'changed-payload', 'redirect', 'tampered-island', 'missing-receipt', 'stale-stub'];
    for (const scenario of resourceCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        const reads = [];
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) {
                requests.push(url.href);
                return route.abort();
            }
            if (!url.pathname.startsWith('/verified/')) return route.continue();
            reads.push(url.pathname);
            if (url.pathname.endsWith('/card.xhtml')) {
                if (scenario === 'missing-declaration') return route.fulfill({ status: 404 });
                return route.fulfill({ contentType: 'application/xhtml+xml',
                    body: scenario === 'changed-declaration' ? proofDeclaration.replace('article', 'section') : proofDeclaration });
            }
            if (url.pathname.endsWith('/payload.cem')) {
                if (scenario === 'missing-payload') return route.fulfill({ status: 404 });
                if (scenario === 'redirect') return route.fulfill({ status: 302, headers: { location: '/verified/replacement.cem' } });
                return route.fulfill({ contentType: 'text/cem-ml',
                    body: scenario === 'changed-payload' ? proofPayload.replace('Verified', 'Tampered') : proofPayload });
            }
            return route.fulfill({ status: 404 });
        });
        await page.goto(`${origin}/resource-proof.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-proof');
            const declaration = document.querySelector('cem-element');
            const island = host.querySelector('template[data-cem-island]');
            const article = host.querySelector('article');
            if (scenario === 'tampered-island') {
                island.content.querySelector('template[type="text/cem-ml"]').content.textContent = '{item | Tampered {$ 1 div 0}}';
            }
            if (scenario === 'missing-receipt') island.removeAttribute('data-cem-ssr-payload');
            if (scenario === 'stale-stub') declaration.setAttribute('src', './replacement.xhtml#x-proof');
            const nodes = [...host.childNodes];
            const before = host.innerHTML;
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                text: article.textContent,
                retained: host.childNodes.length === nodes.length && nodes.every((node, index) => host.childNodes[index] === node),
                unchanged: host.innerHTML === before,
                marked: island.hasAttribute('data-cem-ssr-profile'),
                diagnostics: [...runtime.diagnosticsFor(host), ...runtime.diagnosticsFor(declaration)].map(d => d.code),
            };
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.text, proofPayload, detail);
        assert.equal(result.retained, true, detail);
        if (scenario === 'matching') {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
            assert.deepEqual(reads, ['/verified/card.xhtml', '/verified/payload.cem']);
        } else {
            assert.equal(result.marked, true, detail);
            assert.equal(result.unchanged, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
            assert.ok(!reads.some(url => url.includes('replacement')), detail);
        }
        await page.close();
    }
    const cssFiles = new Map([
        ['components/card.xhtml', ['application/xhtml+xml', [
            '<cem-element xmlns="http://www.w3.org/1999/xhtml" tag="x-css-proof" version="1.2.3" scope="proof">',
            '<template id="x-css-proof" type="text/cem-ml">',
            "{style @scope=proof |```@import './styles/main.css';```}{article | Verified styles}",
            '</template></cem-element>',
        ].join('')]],
        ['components/styles/main.css', ['text/css', "@import '../color.css'; article {padding:3px}"]],
        ['components/color.css', ['text/css; charset=utf-8', 'article {color:rgb(17,34,51)} /* first */']],
        ['instance.css', ['text/css', 'article {background-color:rgb(29,47,71)}']],
    ]);
    const cssRoot = path.join(temp, 'css-proof');
    await mkdir(path.join(cssRoot, 'components/styles'), { recursive: true });
    for (const [name, [, body]] of cssFiles) await writeFile(path.join(cssRoot, name), body);
    const cssBase = `${origin}/verified-css/`;
    const instanceInput = '<x-css-proof><template><style>@import "./instance.css";</style></template></x-css-proof>';
    const cssProof = await render([
        '<cem-element tag="x-css-proof" version="1.2.3" scope="proof" src="./components/card.xhtml#x-css-proof"></cem-element>',
        instanceInput, '<article>Outside scope</article>',
    ].join(''), 'x-css-proof=1.9.0', ['--resolver-read-map', `${cssBase}=${cssRoot}`], `<base href="${cssBase}">`);
    assert.equal((cssProof.match(/data-cem-ssr-stylesheets=/gu) ?? []).length, 2);
    pages.set('/css-proof.html', cssProof);
    const inlineCssProof = await render([
        '<cem-element tag="x-css-proof" version="1.2.3" scope="proof">',
        '<template id="x-css-proof" type="text/cem-ml">',
        "{style @scope=proof |```@import './components/styles/main.css';```}{article | Verified styles}",
        '</template></cem-element>', instanceInput, '<article>Outside scope</article>',
    ].join(''), 'x-css-proof=1.9.0', ['--resolver-read-map', `${cssBase}=${cssRoot}`], `<base href="${cssBase}">`);
    pages.set('/css-inline-proof.html', inlineCssProof);
    const importCases = ['matching', 'inline-matching', 'worker-matching', 'missing', 'changed', 'wrong-mime',
        'redirect', 'missing-manifest', 'tampered-style', 'tampered-context', 'stale-base'];
    for (const scenario of importCases) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        const reads = [];
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) {
                requests.push(url.href);
                return route.abort();
            }
            if (!url.href.startsWith(cssBase)) return route.continue();
            const name = url.href.slice(cssBase.length);
            reads.push(name);
            const file = cssFiles.get(name);
            if (!file || (scenario === 'missing' && name === 'instance.css')) return route.fulfill({ status: 404 });
            if (scenario === 'redirect' && name === 'components/color.css') {
                return route.fulfill({ status: 302, headers: { location: '/verified-css/replacement.css' } });
            }
            const [contentType, body] = file;
            return route.fulfill({
                contentType: scenario === 'wrong-mime' && name === 'components/color.css' ? 'text/plain' : contentType,
                body: scenario === 'changed' && name === 'components/color.css' ? body.replace('first', 'other') : body,
            });
        });
        await page.goto(`${origin}/${scenario === 'inline-matching' ? 'css-inline-proof' : 'css-proof'}.html`);
        const result = await page.evaluate(async scenario => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-css-proof');
            const declaration = document.querySelector('cem-element');
            const island = host.querySelector('template[data-cem-island]');
            const article = host.querySelector('article');
            const style = declaration.querySelector('style');
            if (scenario === 'missing-manifest') island.removeAttribute('data-cem-ssr-stylesheets');
            if (scenario === 'tampered-style') style.sheet.insertRule('article { margin: 2px }');
            if (scenario === 'tampered-context') host.setAttribute('data-cem-css-context', 'foreign');
            const nodes = [...host.childNodes];
            const before = host.outerHTML;
            const initial = [getComputedStyle(article).color, getComputedStyle(article).backgroundColor];
            const context = host.getAttribute('data-cem-css-context');
            const runtime = scenario === 'worker-matching' ? new CemElementRuntime()
                : new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'stale-base') {
                const support = runtime.renderSupport.bind(runtime);
                runtime.renderSupport = scope => {
                    const bindings = support(scope);
                    return { ...bindings, admitCanonicalSsrInstance: async (...args) => {
                        const decision = await bindings.admitCanonicalSsrInstance(...args);
                        document.querySelector('base').href = '/another-base/';
                        return decision;
                    } };
                };
            }
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                retained: host.childNodes.length === nodes.length && nodes.every((node, index) => host.childNodes[index] === node)
                    && declaration.querySelector('style') === style,
                current: [getComputedStyle(article).color, getComputedStyle(article).backgroundColor], initial,
                outside: getComputedStyle(document.querySelector('body > article')).color,
                contextRetained: host.getAttribute('data-cem-css-context') === context,
                unchanged: host.outerHTML === before,
                marked: island.hasAttribute('data-cem-ssr-profile'),
                diagnostics: [...runtime.diagnosticsFor(host), ...runtime.diagnosticsFor(declaration)].map(d => d.code),
            };
        }, scenario);
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        assert.equal(result.contextRetained, true, detail);
        assert.deepEqual(result.current, result.initial, detail);
        if (scenario.endsWith('matching')) {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
            assert.deepEqual(result.current, ['rgb(17, 34, 51)', 'rgb(29, 47, 71)'], detail);
            assert.notEqual(result.outside, result.current[0], detail);
            assert.deepEqual(reads, [...cssFiles.keys()].slice(scenario === 'inline-matching' ? 1 : 0));
        } else {
            assert.equal(result.marked, true, detail);
            assert.equal(result.unchanged, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
            assert.ok(!reads.includes('replacement.css'), detail);
        }
        await page.close();
    }
    const crossFiles = new Map([
        ['card.xhtml', ['application/xhtml+xml', [
            '<cem-element xmlns="http://www.w3.org/1999/xhtml" tag="x-cross" version="1.2.3">',
            '<template id="x-cross" type="text/cem-ml">{style |```@import "./main.css";```}',
            '{article | {$ datadom.payload.children.targets.children}}</template></cem-element>',
        ].join('')]],
        ['main.css', ['text/css', '@import "./nested/color.css"; article {padding:3px}']],
        ['nested/color.css', ['text/css', 'article {color:rgb(18,36,54)} /* first */']],
        ['payload.cem', ['text/cem-ml', '{item | Verified across origins}']],
    ]);
    const crossReads = [];
    let crossScenario = '';
    let revokedProofClosed, onRevokedProofStart;
    remoteServer = http.createServer((req, res) => {
        const name = req.url.slice('/cross/'.length);
        crossReads.push({ name, method: req.method, origin: req.headers.origin, referer: req.headers.referer,
            cookie: req.headers.cookie, authorization: req.headers.authorization });
        const file = crossFiles.get(name);
        if (!(crossScenario === 'missing-cors' && name === 'card.xhtml')) res.setHeader('Access-Control-Allow-Origin', origin);
        if (!file || (crossScenario === 'missing-font' && name === 'caption.woff2')) { res.writeHead(404).end(); return; }
        const [type, body] = file;
        if (crossScenario === 'scoped-revocation' && name === 'main.css') {
            res.writeHead(200, { 'content-type': type });
            res.write(body.slice(0, 8));
            revokedProofClosed = new Promise(resolve => res.on('close', resolve));
            onRevokedProofStart?.();
            return;
        }
        if (crossScenario === 'cross-redirect' && name === 'nested/color.css') {
            res.writeHead(302, { Location: '/cross/replacement.css' }).end();
            return;
        }
        res.setHeader('Content-Type', crossScenario === 'wrong-response-type' && name === 'main.css' ? 'text/plain' : type);
        if (crossScenario === 'partial-response' && name === 'payload.cem') {
            res.writeHead(206, { 'Content-Range': `bytes 0-${body.length - 1}/${body.length}` });
        }
        if (crossScenario === 'changed-font' && name === 'caption.woff2') {
            const changed = Buffer.from(body);
            changed[changed.length - 1] ^= 1;
            res.end(changed);
        } else res.end(crossScenario === 'changed-css' && name === 'nested/color.css' ? body.replace('first', 'other') : body);
    });
    await new Promise(resolve => remoteServer.listen(0, '127.0.0.1', resolve));
    const remoteOrigin = `http://127.0.0.1:${remoteServer.address().port}`;
    const remoteBase = `${remoteOrigin}/cross/`;
    const remoteMirror = path.join(temp, 'cross');
    await mkdir(path.join(remoteMirror, 'nested'), { recursive: true });
    for (const [name, [, body]] of crossFiles) await writeFile(path.join(remoteMirror, name), body);
    const crossPage = await render([
        '<cem-element tag="x-cross" version="1.2.3" src="./card.xhtml#x-cross"></cem-element>',
        '<x-cross><template type="text/cem-ml" data-cem-payload-src="./payload.cem"></template></x-cross>',
    ].join(''), 'x-cross=1.9.0', ['--resolver-read-map', `${remoteBase}=${remoteMirror}`], `<base href="${remoteBase}">`);
    pages.set('/cross-proof.html', crossPage);
    pages.set('/cross-streamed.html', crossPage.replace(/ data-cem-ssr-declaration="[^"]*"/gu, ''));
    const allCrossReads = [...crossFiles.keys()];
    const allGrants = allCrossReads.map(name => ({ documentOrigin: origin, url: `${remoteBase}${name}`, contentType: crossFiles.get(name)[0] }));
    pages.set('/scoped-proof-frame.html', '<!doctype html><iframe src="/cross-proof.html"></iframe>');
    const proofFirefox = await firefox.launch({ headless: true });
    try {
        for (const [engine, scopedBrowser] of [['Chromium', browser], ['Firefox', proofFirefox]]) {
            for (const representation of ['light DOM', 'iframe']) {
                for (const scenario of ['granted', 'denied-declaration', 'denied-css', 'denied-payload', 'missing-page-grant', 'scoped-revocation']) {
                    crossScenario = scenario;
                    crossReads.length = 0;
                    const page = await scopedBrowser.newPage();
                    const detail = [engine, representation, scenario].join(' ');
                    try {
                        const framed = representation === 'iframe';
                        await page.goto(origin + (framed ? '/scoped-proof-frame.html' : '/cross-proof.html'));
                        const frame = framed ? page.frames().find(frame => new URL(frame.url()).pathname === '/cross-proof.html') : page.mainFrame();
                        const streaming = scenario === 'scoped-revocation' ? new Promise((resolve, reject) => {
                            const timer = setTimeout(() => reject(Error(detail + ' never reached the proof endpoint')), 7500);
                            onRevokedProofStart = () => { clearTimeout(timer); resolve(); };
                        }) : null;
                        await frame.evaluate(async ({ scenario, allGrants, remoteBase }) => {
                            const { CemElementRuntime, grantCemApplicationNetwork } =
                                await import(new URL('/packages/cem-elements/dist/index.js', location.href).href);
                            const declaration = document.querySelector('cem-element');
                            const host = document.querySelector('x-cross');
                            const article = host.querySelector('article');
                            const island = host.firstElementChild;
                            const sibling = host.cloneNode(true);
                            const app = document.createElement('cem-application');
                            app.id = 'proof-app';
                            host.before(app);
                            app.append(host);
                            const template = document.createElement('template');
                            const port = new URL(remoteBase).port;
                            const excluded = { 'denied-declaration': 'card.xhtml', 'denied-css': 'nested/color.css', 'denied-payload': 'payload.cem' }[scenario];
                            const paths = allGrants.map(grant => new URL(grant.url).pathname).filter(path => !excluded || !path.endsWith(excluded));
                            template.innerHTML = '<export api="network" to="proof-app">' + paths.map(path =>
                                '<allow transport="http" scheme="http" host="127.0.0.1" port="' + port + '" path="' + path + '" methods="GET"></allow>'
                            ).join('') + '</export>';
                            const grant = grantCemApplicationNetwork(null, app, template.content.firstElementChild);
                            const runtime = new CemElementRuntime({
                                ssrCrossOriginReads: scenario === 'missing-page-grant' ? [] : allGrants,
                                retainedStylesheets: {},
                                processingWorkerFactory: () => { throw Error('Use main-thread runtime'); },
                            });
                            runtime.install(window);
                            runtime.registerDeclaration(declaration);
                            window.scopedProof = {
                                revoke: () => grant.revoke(),
                                settled: (async () => {
                                    await runtime.whenDeclarationSettled(declaration);
                                    await runtime.whenRenderSettled(host);
                                    return {
                                        adopted: !island.hasAttribute('data-cem-ssr-profile'),
                                        retained: article === host.querySelector('article'),
                                        marker: host.getAttribute('data-cem-css-context'),
                                        diagnostics: [declaration, host].flatMap(node => runtime.diagnosticsFor(node).map(d => d.code)),
                                    };
                                })(),
                                marker: () => host.getAttribute('data-cem-css-context'),
                                async reuse() {
                                    const denied = document.createElement('cem-application');
                                    denied.id = 'denied-proof-sibling';
                                    app.after(denied);
                                    denied.append(sibling);
                                    await runtime.whenRenderSettled(sibling);
                                    return runtime.diagnosticsFor(sibling).map(d => d.message).join(' ');
                                },
                            };
                        }, { scenario, allGrants, remoteBase });
                        if (streaming) {
                            await streaming;
                            await frame.evaluate(() => window.scopedProof.revoke());
                            await revokedProofClosed;
                        }
                        const result = await frame.evaluate(() => window.scopedProof.settled);
                        assert.equal(result.retained, true, detail);
                        assert.equal(result.adopted, scenario === 'granted', detail + ' ' + JSON.stringify(result));
                        const names = crossReads.map(read => read.name);
                        const expected = {
                            granted: allCrossReads, 'denied-declaration': [], 'denied-css': ['card.xhtml'],
                            'denied-payload': ['card.xhtml'], 'missing-page-grant': [],
                            'scoped-revocation': ['card.xhtml', 'main.css'],
                        }[scenario];
                        assert.deepEqual(names, expected, detail);
                        if (scenario === 'granted') {
                            assert.ok(result.marker, detail);
                            assert.match(await frame.evaluate(() => window.scopedProof.reuse()), /network.*denied/i, detail);
                            assert.deepEqual(crossReads.map(read => read.name), expected, detail);
                            await frame.evaluate(() => window.scopedProof.revoke());
                            assert.equal(await frame.evaluate(() => window.scopedProof.marker()), null, detail);
                        } else assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
                    } finally { onRevokedProofStart = undefined; await page.close(); }
                }
            }
        }
    } finally { await proofFirefox.close(); }
    console.log('Application SSR proofs: Chromium and Firefox, light DOM and same-origin iframes, split grants and revocation verified');
    const crossCases = new Map([
        ['granted', allCrossReads], ['ungranted', []], ['wrong-page-origin', []], ['wrong-url', []],
        ['wrong-grant-type', []], ['missing-declaration-receipt', []], ['missing-receipt-during-parse', []], ['mutated-options', []],
        ['missing-css-grant', allCrossReads.slice(0, 2)], ['missing-payload-grant', allCrossReads.slice(0, 3)],
        ['missing-cors', allCrossReads.slice(0, 1)], ['cross-redirect', allCrossReads.slice(0, 3)],
        ['wrong-response-type', allCrossReads.slice(0, 2)], ['partial-response', allCrossReads], ['changed-css', allCrossReads],
    ]);
    for (const [scenario, expectedReads] of crossCases) {
        crossScenario = scenario;
        crossReads.length = 0;
        const context = await browser.newContext();
        await context.addCookies([{ name: 'ssr-private', value: 'secret', url: remoteOrigin }]);
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin || url.origin === remoteOrigin) return route.continue();
            requests.push(url.href); return route.abort();
        });
        if (scenario === 'missing-receipt-during-parse') {
            await page.goto(`${origin}/cross-streamed.html`, { waitUntil: 'commit' });
            await page.locator('cem-element').waitFor({ state: 'attached' });
            const readyState = await page.evaluate(async grants => {
                const { CemElementRuntime } = await import(new URL('/packages/cem-elements/dist/lib/cem-elements.js', location.href).href);
                window.ssrStreamingRuntime = new CemElementRuntime({ ssrCrossOriginReads: grants });
                window.ssrStreamingRuntime.install(window);
                return document.readyState;
            }, allGrants);
            assert.equal(readyState, 'loading');
            finishCrossPage();
            finishCrossPage = undefined;
            await page.waitForLoadState('domcontentloaded');
        } else await page.goto(`${origin}/cross-proof.html`);
        const result = await page.evaluate(async ({ scenario, allGrants, remoteBase }) => {
            const { CemElementRuntime } = await import(new URL('/packages/cem-elements/dist/lib/cem-elements.js', location.href).href);
            const declaration = document.querySelector('cem-element');
            const host = document.querySelector('x-cross');
            const island = host.firstElementChild;
            const article = host.querySelector('article');
            const style = declaration.querySelector('style');
            const nodes = [...host.childNodes];
            if (scenario === 'missing-declaration-receipt') declaration.removeAttribute('data-cem-ssr-declaration');
            const before = host.outerHTML;
            const grants = scenario === 'ungranted' || scenario === 'mutated-options' ? [] : allGrants.slice();
            if (scenario === 'wrong-page-origin') grants[0] = { ...grants[0], documentOrigin: 'https://other.example.test' };
            if (scenario === 'wrong-url') grants[0] = { ...grants[0], url: `${grants[0].url}.other` };
            if (scenario === 'wrong-grant-type') grants[0] = { ...grants[0], contentType: 'text/css' };
            if (scenario === 'missing-css-grant') grants.splice(2, 1);
            if (scenario === 'missing-payload-grant') grants.pop();
            if (scenario === 'cross-redirect') grants.push({ ...allGrants[1], url: `${remoteBase}replacement.css` });
            const invalidUrls = ['https://*.example.test/card.xhtml', 'http://example.test/card.xhtml',
                'https://example.test/card.xhtml?', 'https://example.test/card.xhtml#', 'https://user@example.test/card.xhtml'];
            const invalidGrantsRefused = invalidUrls.every(url => {
                try { new CemElementRuntime({ ssrCrossOriginReads: [{ ...allGrants[0], url }] }); return false; }
                catch { return true; }
            });
            const runtime = window.ssrStreamingRuntime ?? new CemElementRuntime({ ssrCrossOriginReads: grants,
                processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            if (scenario === 'mutated-options') grants.push(...allGrants);
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                invalidGrantsRefused, marked: island.hasAttribute('data-cem-ssr-profile'), unchanged: host.outerHTML === before,
                retained: nodes.length === host.childNodes.length && nodes.every((node, index) => host.childNodes[index] === node)
                    && style === declaration.querySelector('style'),
                text: article.textContent, color: getComputedStyle(article).color,
                diagnostics: [...runtime.diagnosticsFor(host), ...runtime.diagnosticsFor(declaration)].map(d => d.code),
            };
        }, { scenario, allGrants, remoteBase });
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.invalidGrantsRefused, true, detail);
        assert.equal(result.retained, true, detail);
        assert.equal(result.text, crossFiles.get('payload.cem')[1], detail);
        assert.equal(result.color, 'rgb(18, 36, 54)', detail);
        if (scenario === 'granted') {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
        } else {
            assert.equal(result.marked, true, detail);
            assert.equal(result.unchanged, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
        }
        assert.deepEqual(crossReads.map(read => read.name), expectedReads, detail);
        assert.ok(crossReads.every(read => read.method === 'GET' && read.origin === origin && read.cookie === undefined
            && read.authorization === undefined && read.referer === undefined), `${scenario} ${JSON.stringify(crossReads)}`);
        await context.close();
    }
    const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/t8AAAAASUVORK5CYII=', 'base64');
    const changedTile = Buffer.from(tile);
    changedTile[changedTile.length - 1] ^= 1;
    // The font URL is retained in a custom property. Its opaque bytes exercise
    // receipt verification without installing a document-global font rule.
    const font = Buffer.from('wOF2opaque-fixture');
    const fontUrl = `${remoteBase}caption.woff2`;
    const assetCss = `article { background-image:url('../tile.png'); --caption-font:url('${fontUrl}'); }`;
    const assetRoot = path.join(temp, 'css-assets');
    const assetBase = `${origin}/asset-proof/`;
    await mkdir(path.join(assetRoot, 'styles'), { recursive: true });
    await writeFile(path.join(assetRoot, 'styles/main.css'), assetCss);
    await writeFile(path.join(assetRoot, 'tile.png'), tile);
    await writeFile(path.join(remoteMirror, 'caption.woff2'), font);
    crossFiles.set('caption.woff2', ['font/woff2', font]);
    const assetPage = await render([
        '<cem-element tag="x-asset" version="1.2.3"><template id="x-asset" type="text/cem-ml">',
        '{style |```@import "./styles/main.css";```}{article | Verified assets}</template></cem-element><x-asset></x-asset>',
    ].join(''), 'x-asset=1.9.0', ['--param', 'verify-css-assets=true', '--resolver-read-map', `${assetBase}=${assetRoot}`,
        '--resolver-read-map', `${remoteBase}=${remoteMirror}`], `<base href="${assetBase}">`);
    pages.set('/asset-proof.html', assetPage);
    const assetCases = ['matching-assets', 'missing-font', 'changed-font', 'missing-image', 'changed-image', 'wrong-image-type', 'ungranted-font'];
    for (const scenario of assetCases) {
        crossScenario = scenario;
        crossReads.length = 0;
        const page = await browser.newPage();
        const proofReads = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin && url.origin !== remoteOrigin) {
                requests.push(url.href); return route.abort();
            }
            if (!url.href.startsWith(assetBase)) return route.continue();
            const name = url.href.slice(assetBase.length);
            const proving = route.request().resourceType() === 'fetch';
            if (proving) proofReads.push(name);
            if (name === 'styles/main.css') return route.fulfill({ contentType: 'text/css', body: assetCss });
            if (name !== 'tile.png' || (proving && scenario === 'missing-image')) return route.fulfill({ status: 404 });
            return route.fulfill({ contentType: proving && scenario === 'wrong-image-type' ? 'text/plain' : 'image/png',
                body: proving && scenario === 'changed-image' ? changedTile : tile });
        });
        await page.goto(`${origin}/asset-proof.html`);
        const result = await page.evaluate(async ({ scenario, fontUrl }) => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const declaration = document.querySelector('cem-element');
            const host = document.querySelector('x-asset');
            const island = host.firstElementChild;
            const article = host.querySelector('article');
            const style = declaration.querySelector('style');
            const nodes = [...host.childNodes];
            const before = host.outerHTML;
            const ssrCrossOriginReads = scenario === 'ungranted-font' ? [] : [{ documentOrigin: location.origin, url: fontUrl, contentType: 'font/woff2' }];
            const runtime = new CemElementRuntime({ ssrCrossOriginReads,
                processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                marked: island.hasAttribute('data-cem-ssr-profile'), unchanged: host.outerHTML === before,
                retained: host.childNodes.length === nodes.length && nodes.every((node, index) => host.childNodes[index] === node)
                    && style === declaration.querySelector('style'),
                background: getComputedStyle(article).backgroundImage,
                diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
            };
        }, { scenario, fontUrl });
        const detail = `${scenario} ${JSON.stringify(result)}`;
        assert.equal(result.retained, true, detail);
        assert.equal(result.background, `url("${assetBase}tile.png")`, detail);
        assert.deepEqual(proofReads, ['styles/main.css', 'tile.png'], detail);
        if (scenario === 'matching-assets') {
            assert.equal(result.marked, false, detail);
            assert.deepEqual(result.diagnostics, [], detail);
        } else {
            assert.equal(result.marked, true, detail);
            assert.equal(result.unchanged, true, detail);
            assert.ok(result.diagnostics.includes('cem-element.hydration_native_refused'), detail);
        }
        const denied = ['ungranted-font', 'missing-image', 'wrong-image-type'].includes(scenario);
        assert.deepEqual(crossReads.map(read => read.name), denied ? [] : ['caption.woff2'], detail);
        assert.ok(crossReads.every(read => read.origin === origin && read.cookie === undefined && read.referer === undefined), detail);
        await page.close();
    }
    const xhtml = await browser.newPage();
    xhtml.on('pageerror', error => errors.push(error.message));
    const xhtmlReads = [];
    await xhtml.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) {
            requests.push(url.href);
            return route.abort();
        }
        if (url.pathname.startsWith('/assets/')) xhtmlReads.push(url.pathname);
        return route.continue();
    });
    await xhtml.goto(`${origin}/xhtml.html`);
    const xhtmlResult = await xhtml.evaluate(() => {
        const style = document.querySelector('cem-element > style[data-cem-declaration-style="shared"]');
        return {
            styles: document.querySelectorAll('cem-element > style').length,
            imports: style?.textContent.includes('@import'),
            cards: Array.from(document.querySelectorAll('x-card > article'), article => [
                article.textContent, getComputedStyle(article).color, getComputedStyle(article).padding,
            ]),
            outside: getComputedStyle(document.querySelector('body > article')).color,
        };
    });
    assert.equal(xhtmlResult.styles, 1);
    assert.equal(xhtmlResult.imports, false);
    assert.deepEqual(xhtmlResult.cards, Array(2).fill(['XHTML & CSS', 'rgb(17, 34, 51)', '3px']));
    assert.notEqual(xhtmlResult.outside, 'rgb(17, 34, 51)');
    assert.deepEqual(xhtmlReads, []);
    await xhtml.close();
    for (const route of authoredPages) {
        const page = await browser.newPage();
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', request => {
            if (new URL(request.request().url()).origin === origin) return request.continue();
            requests.push(request.request().url()); return request.abort();
        });
        await page.goto(`${origin}${route}`);
        const result = await page.evaluate(async () => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-authored');
            const article = host.querySelector('article');
            const declaration = document.querySelector('cem-element');
            const runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); } });
            runtime.install(window);
            await runtime.whenDeclarationSettled(declaration);
            await runtime.whenRenderSettled(host);
            return {
                text: article?.textContent,
                retained: host.querySelector('article') === article,
                diagnostics: runtime.diagnosticsFor(host).map(d => d.code),
            };
        });
        assert.equal(result.text, 'From source', JSON.stringify(result));
        assert.equal(result.retained, true, JSON.stringify(result));
        assert.ok(!result.diagnostics.includes('cem-element.hydration_native_refused'), JSON.stringify(result));
        await page.close();
    }
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    const total = cases.length + nestedCases.length + cssCases.length + payloadCases.length + formCases.length + groupedFormCases.length + projectedFormCases.length + authoredPages.length + resourceCases.length + importCases.length + crossCases.size + assetCases.length + 4;
    console.log(`Canonical CLI hydration: ${total}/${total}, including ${nestedCases.length} nested, ${cssCases.length} inline stylesheet, ${importCases.length} CSS import, ${payloadCases.length} foreign/source, ${formCases.length} standalone form, ${groupedFormCases.length} form group, ${projectedFormCases.length} projected form, ${crossCases.size} cross-origin grant and ${assetCases.length} CSS asset cases, with zero unexpected off-origin requests`);
} finally {
    finishCrossPage?.();
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    if (remoteServer) await new Promise(resolve => remoteServer.close(resolve));
    await rm(temp, { recursive: true, force: true });
}
