import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Observe failures without changing readiness, retrying navigation or extending timeouts.
export async function withLoadDiagnostics(page, output, metadata, load) {
    const events = [], pending = new Map();
    const record = event => { if (events.length < 300) events.push(event); };
    const describe = request => ({ url: request.url(), method: request.method(), resourceType: request.resourceType() });
    const listeners = {
        console: message => { if (['error', 'warning'].includes(message.type())) record({ type: message.type(), text: message.text() }); },
        pageerror: error => record({ type: 'pageerror', message: error.message }),
        request: request => pending.set(request, describe(request)),
        requestfinished: request => pending.delete(request),
        requestfailed: request => { record({ type: 'requestfailed', ...describe(request), failure: request.failure() }); pending.delete(request); },
        response: response => { if (response.status() >= 400) record({ type: 'response', url: response.url(), status: response.status() }); },
    };
    for (const [event, listener] of Object.entries(listeners)) page.on(event, listener);
    try { return await load(); }
    catch (error) {
        await mkdir(output, { recursive: true });
        const snapshot = await page.evaluate(() => ({ readyState: document.readyState,
            runtime: !!window.cemPlaygroundRuntime, gallery: document.querySelector('cem-gallery-page')?.outerHTML,
            title: document.title, url: location.href })).catch(snapshotError => ({ error: snapshotError.message }));
        await writeFile(resolve(output, 'startup-failure.json'), JSON.stringify({ ...metadata,
            message: error.message, events, pending: [...pending.values()], snapshot }, null, 2) + '\n');
        throw error;
    } finally {
        for (const [event, listener] of Object.entries(listeners)) page.off(event, listener);
    }
}
