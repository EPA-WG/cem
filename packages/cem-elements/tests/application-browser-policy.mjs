import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { expect } from 'playwright/test';

const demo = '/examples/web/cem-application/';
const runtime = '/packages/cem-elements/dist/';
const css = '/packages/cem-elements/demo/demo.css';
const repo = new URL('../../../', import.meta.url);

/** Run the published example itself, including its trusted host and ordinary location-element controls. */
export async function verifyBrowserPolicy(context, origin, mode) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.route(origin + '/**', async route => {
            const pathname = new URL(route.request().url()).pathname;
            if (!(pathname.startsWith(demo) || pathname.startsWith(runtime) || pathname === css)) return route.fallback();
            await route.fulfill({ path: fileURLToPath(new URL('.' + pathname, repo)) });
        });
        await page.goto(origin + demo + 'index.html?host=' + mode);
        const card = name => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });
        const writer = card('Workspace editor'), notes = card('Private notes'), guest = card('Uninvited editor');
        const personal = card('Personal editor'), review = card('Reviewer');
        const route = card => (mode === 'iframe' ? card.frameLocator('iframe') : card).locator('workspace-route');
        const read = async (card, value) => {
            await card.getByRole('button', { name: 'Read draft' }).click();
            await expect(card.locator('form output')).toHaveText(value);
        };
        const write = async (card, value, result = 'Saved') => {
            await card.getByRole('textbox', { name: 'Draft' }).fill(value);
            await card.getByRole('button', { name: 'Save draft' }).click();
            await expect(card.locator('form output')).toHaveText(result);
        };
        for (const kind of ['local', 'session']) {
            await page.getByLabel('Storage lifetime').selectOption(kind);
            await read(writer, 'Empty');
            await write(writer, 'First ' + kind);
            await read(review, 'First ' + kind);
            await write(review, 'Second', 'Write unavailable');
            await read(writer, 'First ' + kind);
            await read(personal, 'Empty');
            await write(notes, 'Personal ' + kind);
            await read(writer, 'First ' + kind);
            await read(guest, kind === 'local' ? 'Read unavailable' : 'Empty');
        }
        const reviewRoot = mode === 'iframe' ? review.frameLocator('iframe').locator('cem-application') : review.locator('cem-application');
        await reviewRoot.evaluate(app => {
            const doc = app.ownerDocument;
            const declaration = doc.createElement('cem-element');
            declaration.setAttribute('tag', 'reviewer-local-draft');
            declaration.innerHTML = `<template type="text/cem-ml">
{local-storage @key=draft @slice=draft @type=text @live=true @value=unauthorized}
{input @aria-label="Local draft" @value="{$datadom.slices.draft}" @slice=draft @slice-event=input @slice-value="$target.value"}
{output | {$datadom.slices.draft}}
</template>`;
            app.append(declaration, doc.createElement('reviewer-local-draft'));
        });
        const reader = reviewRoot.locator('reviewer-local-draft');
        await expect(reader.locator('output')).toHaveText('First local');
        await reader.getByLabel('Local draft').fill('attempted');
        await expect(reader.getByLabel('Local draft')).toHaveValue('First local');
        await page.getByLabel('Storage lifetime').selectOption('local');
        await read(writer, 'First local');
        await write(writer, 'Revised');
        await expect(reader.locator('output')).toHaveText('Revised');
        await page.getByLabel('Storage lifetime').selectOption('session');
        await page.getByRole('button', { name: 'Read as nested preview' }).click();
        await expect(page.locator('#nested-status')).toHaveText('Nested preview has no export');
        await route(writer).getByRole('button').click();
        for (const card of [writer, notes, review]) await expect(route(card).locator('output')).toHaveText('#editor');
        await route(review).getByRole('button').click();
        await expect(route(writer).locator('output')).toHaveText('#editor');
        await route(personal).getByRole('button').click();
        await expect(route(personal).locator('output')).toHaveText('#personal');
        await route(notes).getByRole('button').click();
        await expect(route(review).locator('output')).toHaveText('#notes');
        assert.equal(new URL(page.url()).hash, '');
        await page.getByRole('button', { name: 'Withdraw access' }).click();
        await read(review, 'Read unavailable');
        await page.getByRole('button', { name: 'Read retained local handle' }).click();
        await expect(page.locator('#grant-status')).toHaveText('Retained handle refused');
        await page.getByRole('button', { name: 'Bind separate group' }).click();
        await read(review, 'Empty');
        await expect(route(review).locator('output')).toHaveText('');
        await page.getByRole('button', { name: 'Read retained local handle' }).click();
        await expect(page.locator('#grant-status')).toHaveText('Retained handle refused');
        await read(writer, 'First session');

        const boundary = mode === 'iframe' ? personal.frameLocator('iframe').locator('cem-application') : personal.locator('cem-application');
        const result = await boundary.evaluate(async root => {
            const { getCemApplicationStorage: storage, grantCemApplicationBrowserServices: grant } =
                await import('/packages/cem-elements/dist/index.js');
            const create = (parent, policy) => {
                const app = parent.ownerDocument.createElement('cem-application');
                app.innerHTML = policy;
                return parent.appendChild(app);
            };
            const refuses = fn => { try { fn(); return false; } catch { return true; } };
            const a = create(root, '<browser-policy scope="x"></browser-policy>');
            a.setAttribute('shared', '');
            const b = create(root, '<browser-policy scope="other" session-storage="private"></browser-policy>');
            b.setAttribute('shared', '');
            const config = { scope: 'x', groupId: 'same', 'local-storage': 'read-write' };
            const fallback = storage(a), session = storage(a, 'session');
            fallback.setItem('draft', 'private');
            const first = grant(root, a, config);
            const ownSession = storage(b, 'session');
            const second = grant(root, b, { ...config, scope: 'other', 'session-storage': 'read-write' });
            const old = storage(a);
            old.setItem('draft', 'group');
            let events = 0;
            old.subscribe('draft', () => events++);
            storage(b).setItem('draft', 'changed');
            const retired = grant(root, a, { ...config, groupId: 'replacement', 'local-storage': 'read' });
            first.revoke();
            storage(b).setItem('draft', 'after rebind');
            const nested = create(a, '<browser-policy scope="x" local-storage="shared"></browser-policy>');
            const bad = create(root, '');
            bad.setAttribute('private', ''); bad.setAttribute('shared', '');
            const typo = create(root, '<browser-policy loction="shared"></browser-policy>');
            const checks = {
                oldPrivateRefused: refuses(() => fallback.getItem('draft')), siblingRetainsGroup: storage(b).getItem('draft'),
                oldGrantRefused: refuses(() => old.removeItem('draft')), events, newGroupEmpty: storage(a).getItem('draft'),
                unexportedSession: storage(a, 'session') === session,
                explicitPrivate: storage(b, 'session') === ownSession,
                scopeMismatchRefused: refuses(() => grant(root, b, config)), childRefused: refuses(() => grant(a, root, config)),
                skippedParentRefused: refuses(() => grant(root, nested, config)), nestedDenied: refuses(() => storage(nested)),
                conflictsDenied: refuses(() => storage(bad)), typoDenied: refuses(() => storage(typo)),
            };
            second.revoke(); retired.revoke();
            return checks;
        });
        assert.deepEqual(result, { oldPrivateRefused: true, siblingRetainsGroup: 'after rebind', oldGrantRefused: true,
            events: 1, newGroupEmpty: null, unexportedSession: true, childRefused: true, skippedParentRefused: true,
            nestedDenied: true, conflictsDenied: true, typoDenied: true, explicitPrivate: true, scopeMismatchRefused: true });
        await page.reload();
        await page.getByLabel('Storage lifetime').selectOption('local');
        await read(review, 'Revised');
        await page.getByLabel('Storage lifetime').selectOption('session');
        await read(review, 'First session');
        await expect(route(review).locator('output')).toHaveText('');
        assert.deepEqual(errors, []);
    } finally { await page.close(); }
}

export async function verifyBrowserServiceDelegation(context, origin, mode) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/browser-delegation');
        await page.evaluate(async mode => {
            const { grantCemApplicationBrowserServices: grant, delegateCemApplicationBrowserServices: forward,
                getCemApplicationStorage: storage } = await import('/runtime/index.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            const shell = document.getElementById('shell');
            const check = (condition, message) => { if (!condition) throw Error(message); };
            const denied = (action, message, name = 'NotAllowedError') => {
                try { action(); } catch (error) { check(error.name === name, message + ': ' + error); return; }
                throw Error(message);
            };
            const allow = (mask, operations = 'read set remove subscribe') =>
                '<allow key-mask="' + mask + '" operations="' + operations + '"></allow>';
            const exportLocal = (to, alias, rules) => '<export api="local-storage" to="' + to + '" scope="' + alias + '">'
                + rules + '</export>';
            function policy(app, alias, rules = '', shared = true) {
                if (shared) app.setAttribute('shared', '');
                app.innerHTML = '<browser-policy' + (alias ? ' scope="' + alias + '"' : '') + '>' + rules + '</browser-policy>';
            }
            async function children(parent) {
                if (mode === 'light') return parent;
                const frame = parent.ownerDocument.createElement('iframe');
                const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
                frame.src = '/editor';
                parent.append(frame);
                await loaded;
                frame.contentDocument.querySelector('main').replaceChildren();
                return frame.contentDocument.querySelector('main');
            }
            function app(container, id, alias, rules) {
                const child = container.ownerDocument.createElement('cem-application');
                child.id = id;
                policy(child, alias, rules);
                return container.appendChild(child);
            }
            policy(shell, null, exportLocal('lead', 'upstream', allow('draft/**')), false);
            const hosted = await children(shell);
            const lead = app(hosted, 'lead', 'upstream',
                '<filter api="local-storage">' + allow('*/team/**') + '</filter>'
                + exportLocal('leaf', 'downstream', allow('*/*/shown') + allow('draft/team/leaf-private')));
            const peer = app(hosted, 'peer', 'peer');
            const useOnly = app(hosted, 'use-only', 'upstream');
            const descendants = await children(lead);
            const leaf = app(descendants, 'leaf', 'downstream', '<filter api="local-storage">' + allow('*/*/shown', 'read set subscribe') + '</filter>');
            const independent = app(descendants, 'independent', 'downstream');
            const tiny = app(leaf, 'tiny', 'deep');
            const useOnlyChild = app(useOnly, 'use-only-child', 'downstream');

            const rights = { 'local-storage': 'read-write', 'session-storage': 'read-write', location: 'read-write' };
            const caps = { 'local-storage': 'read-write', 'session-storage': 'read', location: 'read' };
            const incoming = { ...rights, groupId: 'project', scope: 'upstream', delegate: caps };
            grant(shell, peer, { ...rights, groupId: 'project', scope: 'peer' });
            grant(shell, useOnly, { ...rights, groupId: 'project', scope: 'upstream' });
            const old = grant(shell, lead, incoming);
            caps.location = 'read-write'; // Grant records own a snapshot.
            const narrow = { 'local-storage': 'read-write', 'session-storage': 'read', location: 'read',
                scope: 'downstream', delegate: { 'local-storage': 'read' } };
            denied(() => forward(useOnly, useOnlyChild, { scope: 'downstream', 'local-storage': 'read' }), 'Use-only grant forwarded');
            denied(() => forward(lead, leaf, { ...narrow, location: 'read-write' }), 'Location ceiling was enlarged');
            denied(() => forward(lead, leaf, { ...narrow, 'session-storage': 'read-write' }), 'Session ceiling was enlarged');
            denied(() => forward(lead, leaf, { ...narrow, groupId: 'project' }), 'Forwarding accepted a provider name', 'TypeError');
            denied(() => forward(lead, leaf, { ...narrow, scope: 'upstream' }), 'Forwarding accepted a mismatched alias');
            denied(() => forward(shell, leaf, narrow), 'Forwarding skipped an owner');
            denied(() => forward(leaf, lead, { scope: 'upstream', location: 'read' }), 'Child forwarded to its container');
            const childGrant = forward(lead, leaf, narrow);
            const leafLocal = storage(leaf), leafSession = storage(leaf, 'session');
            const leadRoute = applicationResources(lead).location, leafRoute = applicationResources(leaf).location;
            const peerLocal = storage(peer), peerSession = storage(peer, 'session');
            grant(lead, independent, { ...rights, groupId: 'project', scope: 'downstream' });
            denied(() => forward(leaf, tiny, { scope: 'deep', 'local-storage': 'read-write' }), 'Deeper hop exceeded its cap');
            forward(leaf, tiny, { scope: 'deep', 'local-storage': 'read' });
            const tinyLocal = storage(tiny);

            const key = 'draft/team/shown';
            peerLocal.setItem(key, 'Original draft');
            check(leafLocal.getItem(key) === 'Original draft' && tinyLocal.getItem(key) === 'Original draft', 'Forwarded provider differs');
            check(storage(independent).getItem(key) === null, 'Matching group ID joined a different issuer’s provider');
            for (const hidden of ['other/team/shown', 'draft/general/shown', 'draft/team/unexported', 'draft/team/leaf-private']) {
                peerLocal.setItem(hidden, 'Hidden');
                denied(() => leafLocal.getItem(hidden), 'Read ignored a policy layer for ' + hidden);
                denied(() => leafLocal.setItem(hidden, 'Exposed'), 'Write ignored a policy layer for ' + hidden);
            }
            denied(() => leafLocal.removeItem(key), 'Recipient filter allowed removal');
            denied(() => tinyLocal.setItem(key, 'Exposed'), 'Read-only grandchild could write');
            denied(() => forward(lead, leaf, { ...narrow, 'session-storage': 'read-write' }), 'Rejected replacement expanded authority');
            check(leafLocal.getItem(key) === 'Original draft', 'Rejected replacement retired a live binding');
            peerSession.setItem('scratch', 'Original session');
            check(leafSession.getItem('scratch') === 'Original session', 'Session provider differs');
            denied(() => leafSession.setItem('scratch', 'Exposed'), 'Read-only session binding could write');
            leadRoute.write('location.hash', '#project');
            check(new URL(leafRoute.href).hash === '#project', 'Forwarded route differs');
            denied(() => leafRoute.write('location.hash', '#changed'), 'Read-only route could navigate');
            check(!location.hash, 'The virtual route changed the page URL');

            await Promise.resolve();
            let writes = 0, navigations = 0, deepWrites = 0;
            leafLocal.subscribe(key, () => writes++);
            leafRoute.subscribe(() => navigations++);
            tinyLocal.subscribe(key, () => deepWrites++);
            leafLocal.setItem(key, 'Child edit');
            leadRoute.write('location.hash', '#before-rebind');
            await Promise.resolve();
            check(peerLocal.getItem(key) === 'Child edit' && writes === 1 && deepWrites === 1 && navigations === 1, 'Forwarded events differ');

            const replacement = grant(shell, lead, { ...incoming, groupId: 'replacement', delegate: {
                'local-storage': 'read-write', 'session-storage': 'read', location: 'read',
            } });
            old.revoke();
            denied(() => leafLocal.getItem(key), 'Retained local handle survived upstream replacement');
            denied(() => leafSession.getItem('scratch'), 'Retained session handle survived upstream replacement');
            denied(() => tinyLocal.getItem(key), 'Deeper grant survived upstream replacement');
            denied(() => leafRoute.href, 'Retained location survived upstream replacement');
            denied(() => storage(leaf), 'Leaf silently rebound to the new group');
            peerLocal.setItem(key, 'Old group still live');
            applicationResources(peer).location.write('location.hash', '#old-group');
            await Promise.resolve();
            check(writes === 1 && deepWrites === 1 && navigations === 1, 'A retired grant sent notifications');

            const fresh = forward(lead, leaf, narrow);
            childGrant.revoke();
            const freshLocal = storage(leaf);
            check(freshLocal.getItem(key) === null && storage(leaf, 'session').getItem('scratch') === null
                && !new URL(applicationResources(leaf).location.href).hash, 'Reissue joined the old provider or stale revoke retired it');
            freshLocal.setItem(key, 'New provider');
            check(storage(lead).getItem(key) === 'New provider' && peerLocal.getItem(key) === 'Old group still live', 'Replacement groups interfered');
            replacement.revoke();
            denied(() => freshLocal.getItem(key), 'Retained handle survived ancestor revoke');
            denied(() => forward(lead, leaf, narrow), 'Revoked upstream grant forwarded');
            fresh.revoke();
        }, mode);
    } finally { await page.close(); }
}
