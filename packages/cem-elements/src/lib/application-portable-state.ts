import type { CemCheckpointPublicationCoordinator } from './checkpoint-publication.js';
import initializeNativeRuntime, { exportCemJsonValue, importCemDocumentValue } from './internal/runtime-support/native-runtime.js';

export interface CemPortableApplicationProfile {
    readonly definition: string;
    readonly version: string;
    readonly name?: string;
    readonly localKeys?: readonly string[];
    readonly sessionKeys?: readonly string[];
    readonly location?: boolean;
    readonly allow: (operation: 'save' | 'load' | 'clone') => boolean;
    readonly allowOffload?: () => boolean;
    readonly journal?: Pick<CemCheckpointPublicationCoordinator, 'hasUnsettledOperation'>;
}
export interface CemApplicationInstanceIdentity {
    readonly instanceId: string;
    readonly name: string;
}
export type PrivateState = {
    readonly local: readonly (readonly [string, string | null])[];
    readonly session: readonly (readonly [string, string | null])[];
    readonly location: string | null;
};
export interface PortableState {
    readonly schema: 'cem-application-state/1';
    readonly definition: string;
    readonly version: string;
    readonly owner: string;
    readonly authoredId: string;
    readonly registrationId: string;
    readonly instanceId: string;
    readonly name: string;
    readonly state: PrivateState;
}

const format = 'cem-application-state/1';
const limit = 1024 * 1024;
const limits = JSON.stringify({ maxBytes: limit, maxValues: 4096, maxDepth: 16 });
const utf8 = new TextEncoder();
export class PortableRollbackFailure extends Error {}
export const portableDenied = (reason: string) => new DOMException('Application state ' + reason, 'InvalidStateError');
const namePattern = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$/;
const idPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
const allowed = (value: string) => typeof value === 'string' && namePattern.test(value);

export const portableName = allowed;

export function portableProfile(profile: CemPortableApplicationProfile) {
    const keys = (values: readonly string[] | undefined) => {
        if (values === undefined) return Object.freeze([] as string[]);
        if (!Array.isArray(values) || values.length > 64) throw portableDenied('keys');
        const snapshot = Array.from(values);
        if (snapshot.some(key => typeof key !== 'string' || key.length > 256) || new Set(snapshot).size !== snapshot.length)
            throw portableDenied('keys');
        return Object.freeze(snapshot);
    };
    if (!allowed(profile.definition) || !allowed(profile.version) || (profile.name !== undefined && !allowed(profile.name)) ||
        typeof profile.allow !== 'function' || (profile.allowOffload !== undefined && typeof profile.allowOffload !== 'function') ||
        (profile.location !== undefined && typeof profile.location !== 'boolean'))
        throw portableDenied('profile');
    return Object.freeze({ ...profile, localKeys: keys(profile.localKeys), sessionKeys: keys(profile.sessionKeys) });
}
export type PortableProfile = ReturnType<typeof portableProfile>;

export function encodePortableState(state: Omit<PortableState, 'schema'>) {
    const source = utf8.encode(JSON.stringify({ schema: format, ...state }));
    if (source.byteLength > limit) throw portableDenied('size');
    try { return importCemDocumentValue(source, 'application/json', 'urn:cem:application-state:1', limits).slice(); }
    catch { throw portableDenied('encoding'); }
}

function shape(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value) &&
        Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}
function entries(value: unknown, keys: readonly string[]) {
    return Array.isArray(value) && value.length === keys.length && value.every((row, index) =>
        Array.isArray(row) && row.length === 2 && row[0] === keys[index] && (row[1] === null || typeof row[1] === 'string'));
}

export async function decodePortableState(bytes: Uint8Array, profile: PortableProfile, owner: string): Promise<PortableState> {
    // Snapshot the admitted bytes before initialization can yield.
    if (!ArrayBuffer.isView(bytes) || Object.prototype.toString.call(bytes) !== '[object Uint8Array]' ||
        !bytes.byteLength || bytes.byteLength > limit) throw portableDenied('size');
    const input = new Uint8Array(bytes);
    await initializeNativeRuntime();
    let wire: unknown;
    try { wire = JSON.parse(exportCemJsonValue(input, 0, '', limits) ?? 'null'); }
    catch { throw portableDenied('artifact'); }
    if (!shape(wire, ['schema', 'definition', 'version', 'owner', 'authoredId', 'registrationId', 'instanceId', 'name', 'state']) ||
        wire.schema !== format || wire.definition !== profile.definition || wire.version !== profile.version || wire.owner !== owner ||
        typeof wire.authoredId !== 'string' || !allowed(wire.authoredId) ||
        typeof wire.registrationId !== 'string' || !allowed(wire.registrationId) || typeof wire.name !== 'string' || !allowed(wire.name) ||
        typeof wire.instanceId !== 'string' || !idPattern.test(wire.instanceId) ||
        !shape(wire.state, ['local', 'session', 'location']) || !entries(wire.state.local, profile.localKeys) ||
        !entries(wire.state.session, profile.sessionKeys) ||
        (profile.location ? typeof wire.state.location !== 'string' : wire.state.location !== null))
        throw portableDenied('schema');
    return wire as unknown as PortableState;
}
