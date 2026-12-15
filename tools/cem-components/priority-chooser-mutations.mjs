// PS-01 only. Observe a retained Priority chooser without replacing its
// request, render promise, DOM publication or native preparation.
export function traceChooserMutations(demo) {
    const runtime = window.cemPlaygroundRuntime;
    const { work, childStatus } = window.ps01;
    const peer = demo.querySelector('cem-dialog cem-select');
    const artifact = 'data-cem-template-artifact-id', revision = 'data-cem-data-revision';
    const metadata = name => name === artifact || name === revision;
    const initial = runtime.readInstanceSnapshot(peer);
    const payload = JSON.stringify(initial.payload);
    const write = peer.setAttribute;
    peer.setAttribute = function (name, value) {
        if (!metadata(name) && name !== 'value') return write.call(this, name, value);
        const from = this.getAttribute(name);
        const result = write.call(this, name, value);
        work('host-write', { name, from, to: this.getAttribute(name), attempted: value,
            origin: metadata(name) ? new Error().stack.split('\n').slice(2, 4) : undefined });
        return result;
    };

    // Compare the capability's actual incoming slices to its own input
    // immediately before synchronization, including queued pair work.
    const serialize = slices => Object.fromEntries(Object.entries(slices).map(([k, v]) => [k, JSON.stringify(v)]));
    const changes = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
    const perform = runtime.performRender;
    let previous;
    runtime.performRender = function (host, ...args) {
        if (host === peer) previous = serialize(runtime.instanceStates.get(peer).slices);
        return perform.call(this, host, ...args);
    };
    const render = runtime.renderRetainedUpdate;
    runtime.renderRetainedUpdate = function (host, compiled, snapshot, token) {
        if (host === peer) work('chooser-input', { ...childStatus(), token,
            samePayload: JSON.stringify(snapshot.payload) === payload,
            changedSlices: changes(previous, serialize(snapshot.slices)),
            value: snapshot.slices.value, attribute: snapshot.hostAttributes.value,
            artifact: snapshot.hostAttributes[artifact], revision: snapshot.hostAttributes[revision] });
        return render.apply(this, arguments);
    };

    // Compare the synchronous commit itself. A selection made while the
    // asynchronous renderer ran must not be mistaken for a patch effect.
    const tree = () => {
        const nodes = [], attrs = {}, text = [], markers = {};
        function visit(node) {
            const i = nodes.push(node) - 1;
            if (node.nodeType === Node.TEXT_NODE) text.push(node.data);
            if (node.nodeType === Node.ELEMENT_NODE) {
                for (const { name, value } of node.attributes) {
                    (metadata(name) ? markers : attrs)[i + '/' + name] = value;
                }
            }
            for (const child of node.childNodes) visit(child);
        }
        visit(peer);
        return { nodes, attrs, markers, text: JSON.stringify(text), live: peer.value, focus: document.activeElement };
    };
    function compare(before, after) {
        const attributes = changes(before.attrs, after.attrs);
        return {
            retained: before.nodes.length === after.nodes.length && before.nodes.every((node, i) => node === after.nodes[i]),
            attributes: attributes.map(key => ({ key, from: before.attrs[key], to: after.attrs[key] })),
            markers: changes(before.markers, after.markers),
            sameText: before.text === after.text, sameFocus: before.focus === after.focus, sameLive: before.live === after.live,
        };
    }
    let published;
    const publish = runtime.publishElementPlacements;
    runtime.publishElementPlacements = function (host, token, uses, commit) {
        if (host !== peer) return publish.apply(this, arguments);
        const before = tree();
        const result = publish.call(this, host, token, uses, commit);
        const after = tree();
        published = { token, before };
        work('chooser-commit', { ...childStatus(), token, status: result?.status, ...compare(before, after) });
        return result;
    };
    const finish = runtime.finishRender;
    runtime.finishRender = function (host, compiled, snapshot, token) {
        if (host !== peer || published?.token !== token) return finish.apply(this, arguments);
        const before = tree();
        const result = finish.apply(this, arguments);
        const after = tree();
        work('chooser-finished', { ...childStatus(), token, hook: compare(before, after),
            total: compare(published.before, after) });
        published = undefined;
        return result;
    };
}
