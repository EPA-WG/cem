import { applicationNetworkLease, applicationResources } from '../../application-resources.js';
import { denyNetwork } from './application-network-policy.js';

const unscoped = {};
const pairs = new WeakMap<object, WeakMap<object, object>>();
const leases = new WeakMap<AbortSignal, WeakMap<object, object>>();

function epochKey(epoch: AbortSignal, grant: object) {
    let grants = leases.get(epoch);
    if (!grants) leases.set(epoch, grants = new WeakMap());
    let key = grants.get(grant);
    if (!key) grants.set(grant, key = {});
    return key;
}

export function snapshotApplicationNetwork(element: Element) {
    const owner = applicationResources(element);
    const grant = owner?.policy.network.binding;
    const epoch = owner?.executionEpoch();
    const document = element.ownerDocument;
    const sameOwner = () => element.ownerDocument === document && applicationResources(element) === owner
        && (!owner || (element.isConnected && !epoch?.signal.aborted));
    const owns = () => sameOwner() && owner?.policy.network.binding === grant;
    const current = () => {
        grant?.signal.throwIfAborted();
        if (!owns() || epoch?.current() === false) denyNetwork();
    };
    return { key: epoch && owner ? epochKey(epoch.signal, grant?.signal ?? owner) : unscoped, scoped: !!owner, sameOwner, owns, current,
        transport() { current(); return applicationNetworkLease(element); } };
}

/** The declaration supplies resolution context. A different consumer also
 * supplies authority. Neither can authorize an import on the other's behalf. */
export function applicationModuleAuthority(declaration: Element, consumer: Element) {
    const source = snapshotApplicationNetwork(declaration), target = consumer === declaration ? source : snapshotApplicationNetwork(consumer);
    let targets = pairs.get(source.key);
    if (!targets) pairs.set(source.key, targets = new WeakMap());
    let key = targets.get(target.key);
    if (!key) targets.set(target.key, key = {});
    const current = () => { source.current(); target.current(); };
    return { key, current, scoped: source.scoped || target.scoped,
        transport(): ReturnType<typeof applicationNetworkLease> {
            current();
            const declared = source.transport();
            const consumed = source.key === target.key ? null : target.transport();
            const primary = declared ?? consumed;
            if (!primary) return null;
            return {
                signal: declared && consumed ? AbortSignal.any([declared.signal, consumed.signal]) : primary.signal,
                current,
                ownsConsumer: () => source.owns() && target.owns(),
                check(...args) {
                    current();
                    declared?.check(...args);
                    consumed?.check(...args);
                },
            };
        },
    };
}

export type ApplicationModuleAuthority = ReturnType<typeof applicationModuleAuthority>;
