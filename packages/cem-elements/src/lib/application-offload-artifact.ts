import { portableDenied, portableName } from './application-portable-state.js';
import { MAX_WORKSPACE_CHECKPOINT_BYTES, type CemCommitReceipt, type CemCheckpointOwnerReceipt } from './committed-checkpoint.js';
import initializeNativeRuntime, { sealCommittedCheckpoint } from './internal/runtime-support/native-runtime.js';

export interface CemOffloadedOwnerSnapshot {
    readonly receipt: Readonly<CemCheckpointOwnerReceipt>;
    readonly island: string;
}

export interface CemOffloadedTreeMember {
    readonly parent: number | null;
    readonly id: string;
    readonly authoredId: string;
    readonly paused: boolean;
}

export interface CemOffloadedTreeEntry extends CemOffloadedTreeMember {
    readonly application: Uint8Array;
    readonly checkpoint: Uint8Array;
}

export interface CemOffloadedApplicationTree {
    readonly version: 'cem-application-offload-tree/1';
    readonly entries: readonly CemOffloadedTreeEntry[];
    readonly digest: string;
}

export function isPortableDeclarationIdentity(identity: string) {
    return identity.startsWith('cem-registration-v1:');
}

export const MAX_OFFLOAD_APPLICATIONS = 64;

function validBytes(bytes: Uint8Array) {
    return ArrayBuffer.isView(bytes) && Object.prototype.toString.call(bytes) === '[object Uint8Array]' &&
        bytes.byteLength > 0 && bytes.byteLength <= MAX_WORKSPACE_CHECKPOINT_BYTES;
}

async function digestBytes(bytes: Uint8Array<ArrayBuffer>) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function offloadDigest(application: Uint8Array, checkpoint: Uint8Array) {
    const bytes = new Uint8Array(4 + application.length + checkpoint.length);
    new DataView(bytes.buffer).setUint32(0, application.length);
    bytes.set(application, 4);
    bytes.set(checkpoint, 4 + application.length);
    return digestBytes(bytes);
}

export async function validateOffloadCheckpoint(checkpoint: Uint8Array, portableDeclarations = false): Promise<readonly CemOffloadedOwnerSnapshot[]> {
    if (!validBytes(checkpoint)) throw portableDenied('checkpoint');
    await initializeNativeRuntime();
    try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(checkpoint);
        // The native checkpoint DTO leaves islands opaque to tree orchestration.
        const body = JSON.parse(text) as { receipt: CemCommitReceipt; owners: { instanceId: string; island: string }[] };
        const { receipt } = body;
        if (!receipt.owners.length || receipt.nativeRuntimes?.length ||
            portableDeclarations && receipt.owners.some(owner => !isPortableDeclarationIdentity(owner.declarationIdentity)) ||
            receipt.operations.some(operation => !['acknowledged', 'not-applied'].includes(operation.outcome)) ||
            text !== sealCommittedCheckpoint(text, JSON.stringify(receipt))) throw portableDenied('checkpoint');
        const islands = new Map(body.owners.map(owner => [owner.instanceId, owner.island]));
        return Object.freeze(receipt.owners.map(owner => Object.freeze({
            receipt: Object.freeze({ ...owner }), island: islands.get(owner.instanceId)!,
        })));
    } catch { throw portableDenied('checkpoint'); }
}

function treeMetadata(entries: readonly CemOffloadedTreeEntry[]) {
    if (!Array.isArray(entries) || !entries.length || entries.length > MAX_OFFLOAD_APPLICATIONS) throw portableDenied('tree size');
    const seenIds = new Set<string>();
    const seenSlots = new Set<string>();
    let size = 0;
    const members = Array.from(entries, (entry, index) => {
        if (!entry || (index === 0 ? entry.parent !== null :
            entry.parent === null || !Number.isInteger(entry.parent) || entry.parent < 0 || entry.parent >= index) ||
            !portableName(entry.id) || !portableName(entry.authoredId) || typeof entry.paused !== 'boolean' ||
            !validBytes(entry.application) || !validBytes(entry.checkpoint)) throw portableDenied('tree entry');
        const id = JSON.stringify([entry.parent, entry.id]), slot = JSON.stringify([entry.parent, entry.authoredId]);
        if (seenIds.has(id) || seenSlots.has(slot)) throw portableDenied('tree identity');
        seenIds.add(id); seenSlots.add(slot);
        size += entry.application.byteLength + entry.checkpoint.byteLength;
        return [entry.parent, entry.id, entry.authoredId, entry.paused, entry.application.byteLength, entry.checkpoint.byteLength];
    });
    const header = new TextEncoder().encode(JSON.stringify(['cem-application-offload-tree/1', members]));
    if (4 + header.length + size > MAX_WORKSPACE_CHECKPOINT_BYTES) throw portableDenied('tree size');
    return { header, size };
}

export async function offloadTreeDigest(entries: readonly CemOffloadedTreeEntry[]) {
    const { header, size } = treeMetadata(entries);
    const bytes = new Uint8Array(4 + header.length + size);
    new DataView(bytes.buffer).setUint32(0, header.length);
    bytes.set(header, 4);
    let offset = 4 + header.length;
    for (const entry of entries) {
        bytes.set(entry.application, offset);
        offset += entry.application.length;
        bytes.set(entry.checkpoint, offset);
        offset += entry.checkpoint.length;
    }
    return digestBytes(bytes);
}

export async function readOffloadedTree(snapshot: CemOffloadedApplicationTree) {
    if (snapshot?.version !== 'cem-application-offload-tree/1') throw portableDenied('tree version');
    treeMetadata(snapshot.entries);
    const digest = snapshot.digest;
    const entries = snapshot.entries.map(({ parent, id, authoredId, paused, application, checkpoint }) => ({
        parent, id, authoredId, paused, application: new Uint8Array(application), checkpoint: new Uint8Array(checkpoint),
    }));
    if (await offloadTreeDigest(entries) !== digest) throw portableDenied('tree digest');
    const owners = await Promise.all(entries.map(entry => validateOffloadCheckpoint(entry.checkpoint, true)));
    return { entries, owners };
}
