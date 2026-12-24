// Compare packed nested declaration loading with the unchanged prerequisite
// experiment. Hold actual browser requests. Use real keyboard input.
import { startupCases } from './icon-startup-cases.mjs';
import assert from 'node:assert/strict';
import { collectRegistryComparison } from './registry-browser.mjs';
import { handoffResponses } from './icon-handoff-fixture.mjs';
import { cases, fallbackPath, key } from './icon-loading-cases.mjs';

async function inspect({ kind, profile, path, policy, iconPath, independent, unicode, image, size: authoredSize, delayMs }) {
    const { CemElementRuntime, grantCemApplicationNetwork } = await import('@epa-wg/cem-elements');
    const events = [], attempts = [];
    const runtime = new CemElementRuntime({ applicationHttpHop(url, init) {
        events.push(['hop', new URL(url).pathname, init.method, init.credentials]);
        return fetch(url, init);
    } });
    runtime.install(window);
    document.body.className = 'cem-theme-light';
    document.body.dataset.cemSpacing = 'normal';
    for (const href of ['../../cem-theme/dist/lib/css/cem-combined.css', './styles.css']) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        await new Promise((done, fail) => {
            link.onload = done;
            link.onerror = () => fail(Error('stylesheet ' + href));
            document.head.append(link);
        });
    }
    const area = document.createElement(['allowed', 'denied', 'preloaded', 'refused'].includes(policy) ? 'cem-application' : 'div');
    area.id = 'loading';
    document.body.innerHTML = '<button id="before">Before</button>';
    document.body.append(area);
    document.body.insertAdjacentHTML('beforeend', '<button id="after">After</button><div id="destination"></div>');
    if (area.localName === 'cem-application') {
        const rules = document.createElement('template');
        const paths = ['allowed', 'preloaded'].includes(policy) ? [path, iconPath] : [path];
        rules.innerHTML = '<export api="network" to="loading">' + paths.map(file =>
            '<allow transport="http" scheme="http" host="127.0.0.1" path="' + file + '" methods="GET"></allow>'
        ).join('') + '</export>';
        grantCemApplicationNetwork(null, area, rules.content.firstElementChild);
    }
    const button = 'cem-icon-button', icon = 'cem-icon';
    const code = node => runtime.diagnosticsFor(node).map(d => d.code);
    const timed = delayMs !== undefined;
    const timing = [];
    function stamp(name) { timing.push([name, performance.now()]); }
    const load = runtime.loadSrcDocument.bind(runtime);
    runtime.loadSrcDocument = async (src, doc, lease) => {
        const entry = { path: new URL(src, doc.baseURI).pathname, authorizedTransport: !!lease };
        attempts.push(entry);
        if (timed && entry.path === iconPath) stamp('icon-read');
        try {
            const result = await load(src, doc, lease);
            if (timed && entry.path === path) stamp('button-source');
            entry.resolved = new URL(result.resolvedUrl).pathname;
            return result;
        } catch (error) {
            entry.error = [error.name, error.message];
            throw error;
        }
    };
    function declaration(parent, tag, url, capability) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        node.setAttribute('src', new URL(url, document.baseURI).href + '#' + tag);
        if (capability) node.setAttribute('capability', capability);
        parent.append(node);
        return node;
    }
    if (kind === 'projected') {
        const tooltip = declaration(document.body, 'cem-tooltip', '../src/components/cem-tooltip/cem-tooltip.xhtml', 'native-surface');
        await runtime.whenDeclarationSettled(tooltip);
        if (code(tooltip).length) throw Error('tooltip ' + code(tooltip));
    }
    let provider;
    if (policy === 'preloaded' || policy === 'refused') {
        provider = declaration(document.body, icon, iconPath);
        await runtime.whenDeclarationSettled(provider);
        if (code(provider).length || !customElements.get(icon)) throw Error('missing explicit icon');
    }
    const host = () => area.querySelector(button);
    const control = () => host()?.querySelector('button,a');
    const size = node => {
        if (!node) return null;
        const { width, height } = node.getBoundingClientRect();
        return [width, height];
    };
    const ids = new Map();
    const id = node => {
        if (!node) return null;
        if (!ids.has(node)) ids.set(node, ids.size + 1);
        return ids.get(node);
    };
    const who = node => node && node === control() ? 'control' : node?.id || node?.localName;
    const frame = () => new Promise(done => requestAnimationFrame(done));
    // A nonempty control box alone does not establish a visible label.
    function visibleText(node) {
        if (!node) return [];
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        const runs = [];
        while (walker.nextNode()) {
            const text = walker.currentNode;
            if (!text.data.trim() || text.parentElement.closest('[part~=glyph]')) continue;
            const range = document.createRange();
            range.selectNodeContents(text);
            const box = range.getBoundingClientRect();
            if (box.width && box.height && text.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
                runs.push(text.data.trim());
            }
        }
        return runs;
    }
    function glyphs(node) {
        return [...node.querySelectorAll('[part~=literal] > span, [part~=glyph]')].filter(part =>
            part.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && size(part).every(n => n > 0)
        ).map(part => ({
            source: part.closest('[part~=literal]') ? 'literal' : 'icon',
            text: part.textContent.trim(), hidden: !!part.closest('[aria-hidden=true]'),
            size: size(part), font: getComputedStyle(part).fontSize, color: getComputedStyle(part).color,
        }));
    }
    function snapshot() {
        const native = control();
        const glyph = native?.querySelector('[part~=glyph]');
        const surface = area.querySelector('[role=tooltip]');
        const css = native && getComputedStyle(native);
        return {
            active: who(document.activeElement), element: native?.localName, id: id(native),
            focusVisible: native?.matches(':focus-visible'), size: size(native), glyphSize: size(glyph),
            glyph: glyph?.innerText, glyphFont: glyph && getComputedStyle(glyph).fontSize, text: native?.innerText.trim(), label: native?.getAttribute('aria-label'),
            iconSize: native?.querySelector(icon) && getComputedStyle(native.querySelector(icon)).getPropertyValue('--cem-icon-size').trim(),
            description: surface ? native?.getAttribute('aria-describedby') === surface.id : null,
            tooltip: surface ? [surface.textContent.trim(), surface.matches(':popover-open')] : null,
            outline: css && [css.outlineStyle, css.outlineWidth, css.outlineColor],
            defined: [button, icon].filter(tag => customElements.get(tag)),
            styles: [...document.querySelectorAll('style[data-cem-declaration-style]')].map(node =>
                [id(node), node.parentElement.getAttribute('tag'), node.dataset.cemStyleKey]),
            ...(independent ? { embedded: !!native?.querySelector(icon),
                visibleText: visibleText(native) } : {}),
            ...(unicode ? { visibleGlyphs: native ? glyphs(native) : [],
                iconLabel: native?.querySelector('[part~=icon]')?.getAttribute('aria-label'),
                literal: !!native?.querySelector('[part~=literal]') } : {}),
            hash: location.hash,
        };
    }
    for (const type of ['focusin', 'click', 'keydown', 'keyup']) {
        document.addEventListener(type, event => {
            if (timed && timing.length && !timing.some(([name]) => name === 'focus')) {
                if (type === 'keydown' && event.key === 'Tab') stamp('tab');
                if (type === 'focusin') {
                    stamp('focus');
                    events.push(['first-focus', snapshot()]);
                }
            }
            events.push([type, who(event.target), event.key ?? null, event.isTrusted, id(control()), size(control())]);
        }, true);
    }
    // Keep frame observations distinct from intermediate mutation records.
    let last, frameId;
    const frames = [];
    function observeFrame() {
        const node = control();
        if (node) frames.push([id(node), size(node), glyphs(node)]);
        frameId = requestAnimationFrame(observeFrame);
    }
    const observer = new MutationObserver(() => {
        if (control() && !events.some(e => e[0] === 'insert')) {
            if (timed) stamp('insert');
            events.push(['insert', snapshot()]);
        }
        if (independent && control()) {
            const node = control();
            const state = [id(node), who(document.activeElement), node.innerText.trim(), size(node), visibleText(node)];
            if (unicode) state.push(glyphs(node));
            if (JSON.stringify(last) !== JSON.stringify(state)) events.push(['content', ...state]);
            last = state;
        }
    });
    observer.observe(area, { subtree: true, childList: true, characterData: !!independent });
    let root;
    async function start() {
        const attributes = profile === 'distinct' ? 'label="Details" aria-label="Inspect"' :
            profile === 'precedence' ? 'label="Inspect" slot="trigger"' :
            kind === 'label' ? 'label="Inspect"' : kind === 'projected' ? 'slot="trigger"' :
            kind === 'link' ? 'aria-label="Inspect" href="#destination"' : 'aria-label="Inspect"';
        const command = '<cem-icon-button image="◐" variant="contextual" ' + attributes + '>' +
            (profile === 'precedence' ? '<template><strong>Details</strong></template>' :
                kind === 'projected' ? '<template>Inspect</template>' : '') + '</cem-icon-button>';
        area.innerHTML = kind === 'projected'
            ? '<cem-tooltip message="Opens details" show-delay="0">' + command + '</cem-tooltip>' : command;
        if (kind === 'projected') await runtime.whenRenderSettled(area.querySelector('cem-tooltip'));
        if (unicode) {
            frameId = requestAnimationFrame(observeFrame);
            if (image === null) host().removeAttribute('image');
            else host().setAttribute('image', image);
            if (authoredSize) host().setAttribute('size', authoredSize);
        }
        if (profile === 'forced' || kind === 'projected') host().style.setProperty('--cem-icon-size', '1.5rem');
        if (independent) host().setAttribute('fixture-icon-ready', 'spoof');
        if (timed) stamp('start');
        root = declaration(area, button, path);
        if (timed) {
            // Return directly to the keyboard driver. No request, layout,
            // accessible-name or render query gates the first Tab.
            let timer;
            try {
                await Promise.race([customElements.whenDefined(button), new Promise((_, fail) => {
                    timer = setTimeout(() => fail(Error('missing button definition')), 15000);
                })]);
            } finally { clearTimeout(timer); }
            stamp('defined');
            if (delayMs === null) {
                for (let i = 0; i < 2; i++) {
                    await frame();
                    stamp('frame');
                }
            } else {
                await new Promise(done => setTimeout(done, delayMs));
            }
            stamp('dispatch');
        }
    }
    async function settle() {
        await runtime.whenDeclarationSettled(root);
        const seen = new Set();
        for (let pass = 0; pass < 10; ++pass) {
            const declarations = [...area.querySelectorAll('cem-element')];
            const hosts = [...area.querySelectorAll('cem-icon-button,cem-icon,cem-tooltip')];
            await Promise.all(declarations.map(node => runtime.whenDeclarationSettled(node)));
            await Promise.all(hosts.map(node => runtime.whenRenderSettled(node)));
            await frame();
            const current = [...area.querySelectorAll('cem-element,cem-icon-button,cem-icon,cem-tooltip')];
            if (current.every(node => seen.has(node))) return;
            for (const node of [...declarations, ...hosts]) seen.add(node);
        }
        throw Error('unsettled standalone host');
    }
    async function challenge() {
        const requests = [];
        for (const [tag, url] of [[button, path], ...(customElements.get(icon) ? [[icon, iconPath]] : [])]) {
            const count = tag === icon && !provider ? 2 : 1;
            for (let n = 0; n < count; n++) {
                const node = declaration(area, tag, url);
                await runtime.whenDeclarationSettled(node);
                requests.push([tag, runtime.declarationOwners.has(node), code(node)]);
            }
        }
        await frame();
        return { requests, after: snapshot() };
    }
    window.loading = { start, settle, events, snapshot, challenge,
        initial: () => runtime.whenRenderSettled(host()), async sample(stage) {
        await frame();
        await frame();
        events.push(['stage', stage]);
        return snapshot();
    }, finish() {
        observer.disconnect();
        if (unicode) cancelAnimationFrame(frameId);
        return { events, attempts, ...(timed ? { timing } : {}), ...(unicode ? { frames } : {}), density: document.body.dataset.cemDensity,
            zone: getComputedStyle(document.body).getPropertyValue('--cem-coupling-zone-min'),
            forced: matchMedia('(forced-colors: active)').matches,
            declarations: [...area.querySelectorAll('cem-element')].map(node =>
                [node.getAttribute('tag'), runtime.declarationOwners.has(node), code(node)]),
            hostDiagnostics: runtime.diagnosticsFor(host()).map(d => [d.code, d.message]),
            hosts: [...area.querySelectorAll('cem-icon-button,cem-icon,cem-tooltip')].map(node => [node.localName, code(node)]) };
    } };
    return { samples: {}, transport: [] };
}

async function interact(page, row) {
    const { profile, kind, path, iconPath, policy } = row.test;
    const { samples, transport } = row.result;
    const timed = row.test.delayMs !== undefined;
    if (profile === 'forced') await page.emulateMedia({ forcedColors: 'active' });
    page.on('request', request => {
        const url = new URL(request.url());
        if (url.pathname.endsWith('.xhtml')) transport.push(['request', url.pathname]);
    });
    page.on('response', response => {
        const url = new URL(response.url());
        if (url.pathname.endsWith('.xhtml')) transport.push(['response', url.pathname, response.status()]);
    });
    let reached, resume;
    const held = new Promise(done => { reached = done; });
    const released = new Promise(done => { resume = done; });
    const delayed = ['slow', 'early', 'held'].includes(policy);
    if (policy === 'missing') {
        // Packed nested loading can also try the authored path relative to the page.
        for (const file of [iconPath, fallbackPath]) {
            await page.route('http://127.0.0.1' + file, route => route.fulfill({ status: 404, body: 'Missing icon' }));
        }
    } else if (delayed) {
        await page.route('http://127.0.0.1' + (policy === 'early' ? path : iconPath), async route => {
            transport.push(['hold', new URL(route.request().url()).pathname]);
            reached();
            await released;
            transport.push(['release', new URL(route.request().url()).pathname]);
            await route.fallback();
        });
    }
    async function sample(stage) {
        const state = samples[stage] = await page.evaluate(key => window.loading.sample(key), stage);
        state.transportLength = transport.length;
        state.named = await page.getByRole(kind === 'link' ? 'link' : 'button', { name: 'Inspect', exact: true }).count();
        return state;
    }
    const press = key => page.keyboard.press(key);
    async function exercise(stage) {
        await press('Tab');
        const focused = await sample(stage);
        if (focused.active !== 'control') return;
        if (focused.tooltip?.[1]) {
            await press('Escape');
            await sample(stage + '-escape');
        }
        await press('Enter');
        await sample(stage + '-enter');
        if (kind !== 'link') {
            await press('Space');
            await sample(stage + '-space');
        }
    }
    await press('Tab');
    await sample('before');
    await page.evaluate(() => window.loading.start());
    try {
        if (delayed) {
            if (timed) await exercise('pending');
            let timer;
            try {
                await Promise.race([held, new Promise((_, fail) => {
                    timer = setTimeout(() => fail(Error('missing held request')), 15000);
                })]);
            } finally { clearTimeout(timer); }
            if (policy === 'held') await page.evaluate(() => window.loading.initial());
            if (!timed) {
                await sample('held');
                await exercise('pending');
            }
        }
    } finally { resume(); }
    await page.evaluate(() => window.loading.settle());
    await sample('settled');
    if (delayed) {
        // Following the link moves the sequential focus start to the fragment
        // after the trailing sentinel. Walk back via native keys only.
        for (let i = 0; i < 4 && await page.evaluate(() => document.activeElement.id !== 'before'); ++i)
            await press('Shift+Tab');
        await sample('reverse');
    }
    await exercise('ready');
    await press('Tab');
    await sample('next');
    Object.assign(row.result, await page.evaluate(() => window.loading.finish()));
    if (independent && row.mode === 'candidate') {
        row.result.mainTransport = transport.length;
        row.result.duplicate = await page.evaluate(() => window.loading.challenge());
    }
}
const unicode = process.argv[4] === '--unicode';
const independent = unicode || process.argv[4] === '--independent';
const suite = unicode ? (await import('./icon-unicode-cases.mjs')).cases :
    independent ? (await import('./icon-independent-cases.mjs')).cases : cases;
const candidate = unicode ? (await import('./icon-unicode-fixture.mjs')).unicodeResponses :
    independent ? (await import('./icon-independent-fixture.mjs')).independentResponses : handoffResponses;
const startup = independent && process.argv[5] === '--startup';
const filter = process.argv[startup ? 6 : independent ? 5 : 4];
const selection = (startup ? startupCases(suite) : suite).filter(test => !filter || key('', '', test).includes(filter));
assert.ok(selection.length);
await collectRegistryComparison({ cases: selection, key, candidate, controls: true, inspect, interact,
    reversePair: test => startup && test.trial % 2 === 0,
    assets: () => ({ independent, unicode }) });
