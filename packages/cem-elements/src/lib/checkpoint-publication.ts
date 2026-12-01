import { applicationExecutableOwners, applicationResources } from './application-resources.js';
import { registerNativeGenerationCoverage, type CemNativeGenerationCoverage } from './internal/runtime-support/native-generation.js';
import { checkpointResumeBelongsTo, issueCheckpointResumeTicket, revokeCheckpointResumeTicket, type CemCheckpointResumeContext, type CemCheckpointResumeAdapter, type CemCheckpointResumeTicket } from './checkpoint-resume.js';
import type { CemFallbackRetirementConsent } from './internal/runtime-support/native-runtime.js';
import { nativeGenerationParticipant, closeNativeRenderingGeneration, retireNativeRenderingGeneration, type CemNativeDrain, nativeCheckpointIdentity, nativeCheckpointGeneration, nativeCheckpointValidSourceProof, nativeCheckpointSubscribe, nativeCheckpointSnapshot, type CemCheckpointNativeClient, type CemCheckpointNativeSourceProof } from './internal/runtime-support/checkpoint-domain.js';
import type { CheckpointEndpoint } from './checkpoint-interactions.js';
import { CemCommittedCheckpointStore, type CemCheckpointOwnerReceipt, type CemCheckpointSealer, type CemCommitReceipt, type CemStoredCheckpoint, type CemCheckpointRelationship } from './committed-checkpoint.js';

export interface CemCheckpointPublicationOptions {
    /** Logical host/session identity. Physical runtime coverage is issued by the
     * shared processing hosts independently of these caller-supplied labels. */
    runtimeId: string;
    generation: number;
    policyStamp: string;
    /** Reserve 4 MiB for a complete workspace before pressure; default 1 MiB. */
    maxBytes?: number;
    seal: CemCheckpointSealer;
    /** Explicit whole-island consent; absent/false denies recovery for the domain. */
    allowOwner?: (owner: Readonly<CemCheckpointOwnerReceipt>) => boolean;
    /** Coalesce automatic captures after publication/admission drain. Default false. */
    automatic?: boolean;
    /** App-only owner release on a shared runtime. Unavailable for heap retirement. */
    application?: Element;
}
export interface CemCheckpointJournalAuthority { runtimeId: string; generation: number; policyStamp: string }
export interface CemCheckpointOperation { readonly operationId: string; acknowledge(): void }
export interface CemCheckpointAction extends CemCheckpointOperation { current(): boolean }
export interface CemCheckpointPublicationOwner {
    readonly acknowledged: boolean;
    invalidate(): void;
    input(): void;
    published(receipt: Omit<CemCheckpointOwnerReceipt, 'acceptedEventSequence'>): void;
    /** Begin a fresh explicit action on this owner, only with a settled journal. */
    beginAction(): CemCheckpointAction;
    remove(): void;
    /** Rebind only after this coordinator's original complete resume admission. */
    resume(context: CemCheckpointResumeContext, nativeClient: CemCheckpointNativeClient, seal: CemCheckpointSealer): void;
}
/** Explicit host registration, never inferred from attributes or instance IDs. */
export interface CemCheckpointEndpointOwner {
    host: HTMLElement;
    /** Explicit shared semantic adapter; absent means resume is unsupported. */
    resume?: CemCheckpointResumeAdapter;
    nativeClient?: CemCheckpointNativeClient;
    /** Trusted current-host route for owners created in an admitted resumed scope.
     * Never supplied by authored attributes; ordinary initial owners use options.seal. */
    seal?: CemCheckpointSealer;
    nativeSources?: () => readonly CemCheckpointNativeSourceProof[] | undefined;
    resolve: (element: HTMLElement) => CheckpointEndpoint | undefined;
    /** Retry an already-settled interaction after a peer finishes publication. */
    refresh?: () => void;
}
interface Owner {
    id: string;
    endpoint?: CemCheckpointEndpointOwner;
    sequence: number;
    receipt?: CemCheckpointOwnerReceipt;
    publicationPolicy?: number;
    publicationRuntime?: string;
    stopNative?: () => void;
    nativeSeal?: CemCheckpointSealer;
    rebinding?: boolean;
    resumedContexts?: WeakSet<CemCheckpointResumeContext>;
    exportIsland: () => string | undefined | Promise<string | undefined>;
    current: () => boolean;
    dependencies: () => CemCheckpointRelationship[] | undefined;
}
const MAX_OWNERS = 256;

/** Host-side publication barrier. Keeps only active export hooks, bounded
 * metadata and the last sealed bytes, never event payload queues or WASM views.
 * No automatic restart, input interception or action retry. Explicit resume
 * tickets require complete shared semantic adapters. */
export class CemCheckpointPublicationCoordinator {
    private store: CemCommittedCheckpointStore;
    private readonly resumeAuthority = {};
    private readonly application?: WeakRef<Element>;
    private readonly sourceClients = new Map<CemCheckpointNativeClient, () => void>();
    private readonly endpoints = new WeakMap<HTMLElement, Owner>();
    private readonly owners = new Map<string, Owner>();
    private readonly operations = new Map<string, CemCommitReceipt['operations'][number]>();
    private readonly retirement = new Set<string>();
    private readonly relationships = new Map<string, { descriptor: CemCheckpointRelationship; current: () => boolean; policy: number }>();
    private readonly journalIdentity = crypto.randomUUID();
    private operationSequence = 0;
    private policySequence = 0;
    private readonly admissions = new Set<object>();
    private policyStamp: string;
    private allowOwner?: CemCheckpointPublicationOptions['allowOwner'];
    private sequence = 0;
    private epoch = 0;
    private resumeEpoch = 0;
    private resumeTicket?: CemCheckpointResumeTicket;
    private capturing = false;
    private dependencyIdentity?: string;
    private scheduled = false;
    private disposed = false;
    private blocked = false;
    private error?: string;
    private readonly children = new Set<CemCheckpointPublicationCoordinator>();
    private parent?: CemCheckpointPublicationCoordinator;
    private combined?: CemCheckpointPublicationCoordinator;
    private peers?: readonly CemCheckpointPublicationCoordinator[];
    private peerCurrent?: () => boolean;
    private combinedCoverage?: CemNativeGenerationCoverage;
    private ownerAuthorities?: ReadonlyMap<string, object>;

    /** One checkpoint/retirement for logical domains sharing one actual heap.
     * Full native census still checks every original client, owner and source.
     * Recreate after publication/input; no independent peer may omit a sibling. */
    static combine(peers: readonly CemCheckpointPublicationCoordinator[]): CemCheckpointPublicationCoordinator {
        if (peers.length < 2 || peers.length > 16 || new Set(peers).size !== peers.length
            || peers.some(peer => peer.application || peer.disposed || peer.peers || peer.combined && !peer.combined.disposed
                || peer.policyStamp !== peers[0].policyStamp || peer.maxBytes !== peers[0].maxBytes)) throw Error('cem.checkpoint.combined.coverage');
        const epochs = peers.map(peer => peer.resumeEpoch);
        const members = peers.map(peer => [...peer.owners.values()]);
        const current = () => peers.every((peer, index) => !peer.disposed && !peer.blocked && !peer.capturing && !peer.admissions.size
            && peer.resumeEpoch === epochs[index] && peer.owners.size === members[index].length
            && members[index].every(owner => peer.owners.get(owner.id) === owner));
        const combined = new CemCheckpointPublicationCoordinator({ ...peers[0].options, runtimeId: crypto.randomUUID(), automatic: false,
            allowOwner: receipt => { const peer = peers.find(peer => peer.owners.has(receipt.instanceId)); return current() && peer?.allowOwner?.(receipt) === true && current(); } });
        const authorities = new Map<string, object>();
        for (const peer of peers) {
            if (combined.owners.size + peer.owners.size > MAX_OWNERS || combined.operations.size + peer.operations.size > MAX_OWNERS
                || combined.relationships.size + peer.relationships.size > MAX_OWNERS) throw Error('cem.checkpoint.limit');
            for (const [id, owner] of peer.owners) {
                if (combined.owners.has(id) || owner.publicationPolicy !== peer.policySequence) throw Error('cem.checkpoint.combined.coverage');
                combined.owners.set(id, owner); authorities.set(id, peer.resumeAuthority);
            }
            for (const [id, operation] of peer.operations) {
                if (combined.operations.has(id) || peer.retirement.size) throw Error('cem.checkpoint.combined.journal');
                combined.operations.set(id, operation);
            }
            for (const [id, relationship] of peer.relationships) {
                if (combined.relationships.has(id) || relationship.policy !== peer.policySequence) throw Error('cem.checkpoint.combined.coverage');
                combined.relationships.set(id, relationship);
            }
        }
        // Owner records retain their original coordinators' policy counters.
        // Reject mixed counters rather than weakening their publication checks.
        if (peers.some(peer => peer.policySequence !== peers[0].policySequence)) throw Error('cem.checkpoint.combined.policy');
        combined.policySequence = peers[0].policySequence;
        combined.peers = [...peers]; combined.peerCurrent = current; combined.ownerAuthorities = authorities;
        try {
            combined.renderingCoverage();
            if (!combined.ready()) throw Error('cem.checkpoint.combined.coverage');
        } catch (error) { combined.dispose(); throw error; }
        for (const peer of peers) peer.combined = combined;
        return combined;
    }

    /** Original descendants for trusted host orchestration, never authored data. */
    previewCoordinators(): readonly CemCheckpointPublicationCoordinator[] { return Object.freeze([...this.children]); }

    constructor(private readonly options: CemCheckpointPublicationOptions) {
        if (!options.runtimeId || !options.policyStamp || !Number.isSafeInteger(options.generation) || options.generation < 1) throw new Error('cem.checkpoint.identity');
        this.store = new CemCommittedCheckpointStore(options.runtimeId, options.maxBytes);
        this.policyStamp = options.policyStamp;
        this.allowOwner = options.allowOwner;
        // Copy host options: mutation of a caller's record is not a policy update.
        const { application, ...retainedOptions } = options;
        this.options = retainedOptions;
        if (application) this.application = new WeakRef(application);
    }

    get applicationScoped(): boolean { return !!this.application; }

    get maxBytes(): number { return this.store.maxBytes; }

    get lastError(): string | undefined { return this.error; }

    /** A runtime may serve owners outside this coordinator's release domain. */
    enrolls(instance: Element): boolean {
        if (!this.application) return true;
        const application = this.application.deref();
        if (!application?.contains(instance)) return false;
        try { return applicationResources(instance) === applicationResources(application); }
        catch { return false; }
    }

    private applicationRevision(): number | undefined {
        if (!this.application) return 0;
        const application = this.application.deref();
        try {
            if (!application?.isConnected || application.localName !== 'cem-application' || !applicationResources(application)?.live()) return;
            const census = applicationExecutableOwners(application);
            if (census?.owners.size === this.owners.size && [...this.owners.values()].every(owner => {
                const element = owner.endpoint?.host;
                return !!element && census.owners.get(element)?.publication === this && this.enrolls(element);
            })) return census.revision;
        } catch { /* Unavailable ownership cannot authorize release. */ }
        return undefined;
    }

    /** Child domains inherit the original privacy policy and independent owner
     * coverage. A trusted native source may supply its own native sealer. */
    fork(seal: CemCheckpointSealer = this.options.seal): CemCheckpointPublicationCoordinator {
        if (this.disposed) throw Error('cem.checkpoint.unavailable');
        const child = new CemCheckpointPublicationCoordinator({ ...this.options, seal,
            runtimeId: crypto.randomUUID(), policyStamp: this.policyStamp,
            allowOwner: owner => !this.disposed && this.allowOwner?.(owner) === true && !this.disposed });
        child.parent = this; this.children.add(child);
        return child;
    }

    /** Membership preparation only. Native closure, capture, source reimport
     * and original resume tickets remain separate mandatory lifecycle steps. */
    recoveryEnrollment(): { participants: readonly import('./internal/runtime-support/native-generation.js').CemNativeGenerationParticipant[]; coverage?: CemNativeGenerationCoverage; current: () => boolean } {
        if (this.combined && !this.combined.disposed) return this.combined.recoveryEnrollment();
        if (this.hasUnknownOperations()) throw Error('cem.checkpoint.recovery.unknown');
        if (!this.ready() || [...this.owners.values()].some(owner => !owner.endpoint?.resume)) throw Error('cem.checkpoint.recovery.unsupported');
        const participant = this.generationParticipant(), epoch = this.resumeEpoch;
        const current = () => !this.disposed && !this.blocked && epoch === this.resumeEpoch && !this.admissions.size && (!this.peerCurrent || this.peerCurrent());
        if (this.peers) this.combinedCoverage ??= registerNativeGenerationCoverage(participant, current);
        return Object.freeze({ participants: Object.freeze([participant]), coverage: this.combinedCoverage, current });
    }

    /** Read-only admission diagnostics, never a capture/retirement/resume proof.
     * Does not probe owners, export private islands or touch native runtimes. */
    inspectRecovery() {
        return Object.freeze({
            disposed: this.disposed, blocked: this.blocked, capturing: this.capturing,
            inFlightAdmissions: this.admissions.size,
            unknownOperations: [...this.operations.values()].filter(operation => operation.outcome === 'unknown').length,
            owners: Object.freeze([...this.owners.values()].map(owner => Object.freeze({
                instanceId: owner.id, tag: owner.endpoint?.host.localName ?? null,
                acknowledged: !!owner.receipt, adapterAvailable: !!owner.endpoint?.resume,
            }))),
        });
    }

    register(id: string, exportIsland: () => string | undefined | Promise<string | undefined>, current: () => boolean = () => true, initialEventSequence = 0, dependencies: () => CemCheckpointRelationship[] | undefined = () => [], endpoint?: CemCheckpointEndpointOwner): CemCheckpointPublicationOwner {
        if (this.disposed || this.owners.has(id) || endpoint && this.endpoints.has(endpoint.host) || !id || this.owners.size >= MAX_OWNERS
            || !Number.isSafeInteger(initialEventSequence) || initialEventSequence < 0) {
            // An unregistered owner must never disappear from the all-owner proof.
            this.blocked = true; this.invalidate(); throw new Error('cem.checkpoint.owners');
        }
        const owner: Owner = { id, exportIsland, current, nativeSeal: endpoint?.seal, sequence: initialEventSequence, dependencies, ...(endpoint ? { endpoint: { ...endpoint } } : {}) };
        if (owner.endpoint?.nativeClient && !this.application) {
            try { owner.stopNative = nativeCheckpointSubscribe(owner.endpoint.nativeClient, () => { this.invalidate(false); this.schedule(); }); }
            catch { this.blocked = true; this.invalidate(); throw new Error('cem.checkpoint.native-client'); }
        }
        this.owners.set(id, owner); if (owner.endpoint) this.endpoints.set(owner.endpoint.host, owner); this.invalidate();
        const acknowledged = () => !this.disposed && this.owners.get(id) === owner && !!owner.receipt;
        const active = () => { if (this.disposed || this.owners.get(id) !== owner) throw new Error('cem.checkpoint.stale'); };
        return {
            get acknowledged() { return acknowledged(); },
            invalidate: () => { if (this.disposed) return; active(); owner.receipt = undefined; this.invalidate(); },
            input: () => {
                if (this.disposed) return;
                active();
                if (!Number.isSafeInteger(owner.sequence + 1)) { this.blocked = true; throw new Error('cem.checkpoint.limit'); }
                owner.sequence++; owner.receipt = undefined; this.invalidate();
            },
            published: receipt => {
                if (this.disposed) return;
                active();
                if (receipt.instanceId !== id || !receipt.declarationIdentity || !receipt.dataRevision) throw new Error('cem.checkpoint.identity');
                owner.receipt = { ...receipt, acceptedEventSequence: owner.sequence };
                owner.publicationPolicy = this.policySequence;
                owner.publicationRuntime = owner.endpoint?.nativeClient ? nativeCheckpointIdentity(owner.endpoint.nativeClient) : undefined;
                this.invalidate(); this.schedule();
            },
            beginAction: () => {
                active();
                if (this.blocked || this.hasUnknownOperations()) throw Error('cem.checkpoint.recovery.unknown');
                return this.recordOperation(id);
            },
            resume: (context, nativeClient, seal) => {
                active();
                if (owner.rebinding) throw new Error('cem.checkpoint.resume.reentrant');
                owner.rebinding = true;
                try {
                    const previous = owner.endpoint?.nativeClient;
                    if (!owner.endpoint || !previous || owner.resumedContexts?.has(context)
                        || !checkpointResumeBelongsTo(context, this.resumeAuthority, id)
                        || nativeCheckpointGeneration(previous) !== context.previousRuntimeId || nativeCheckpointIdentity(previous)
                        || nativeCheckpointIdentity(nativeClient) !== context.runtimeId || typeof seal !== 'function')
                        throw new Error('cem.checkpoint.resume.binding');
                    active();
                    if (!checkpointResumeBelongsTo(context, this.resumeAuthority, id)) throw new Error('cem.checkpoint.resume.binding');
                    const stop = nativeCheckpointSubscribe(nativeClient, () => { this.invalidate(false); this.schedule(); });
                    owner.stopNative?.(); owner.stopNative = stop;
                    owner.endpoint.nativeClient = nativeClient; owner.nativeSeal = seal;
                    owner.resumedContexts ??= new WeakSet(); owner.resumedContexts.add(context);
                    owner.receipt = undefined; owner.publicationRuntime = undefined;
                    this.invalidate(); this.schedule();
                } finally { owner.rebinding = false; }
            },
            remove: () => {
                if (this.owners.get(id) !== owner) return;
                owner.stopNative?.(); owner.stopNative = undefined; owner.nativeSeal = undefined; this.owners.delete(id);
                if (owner.endpoint) this.endpoints.delete(owner.endpoint.host); owner.endpoint = undefined; this.invalidate(); this.schedule();
            },
        };
    }

    /** Resolve only through the nearest explicitly registered owner in this domain.
     * Full current()/receipt checks belong to the publication barrier: resolving an
     * owner's dependency while computing that same fingerprint must not recurse. */
    endpoint(element: HTMLElement): CheckpointEndpoint | undefined {
        if (this.disposed || this.blocked || !element.isConnected) return undefined;
        for (let host: HTMLElement | null = element; host; host = host.parentElement) {
            const owner = this.endpoints.get(host);
            if (owner) {
                if (this.owners.get(owner.id) !== owner) return undefined;
                const endpoint = owner.endpoint?.resolve(element);
                return endpoint?.instanceId === owner.id ? { ...endpoint } : undefined;
            }
            if (host.ownerDocument.defaultView?.customElements.get(host.localName)
                || Array.from(host.children).some(child => child.localName === 'template' && child.getAttribute('data-cem-island') === 'instance')) return undefined;
        }
        return undefined;
    }

    /** Trusted host registration of a complete dependency intent. This does not
     * admit unsupported widget owners or authorize a restored relationship.
     * Endpoint publication revisions and current host authority must still match. */
    relationship(descriptor: CemCheckpointRelationship, current: () => boolean, authority: CemCheckpointJournalAuthority): () => void {
        this.journalAuthority(authority);
        if (!descriptor.id || this.relationships.has(descriptor.id) || this.relationships.size >= 256) {
            this.blocked = true; this.invalidate(); throw new Error('cem.checkpoint.relationships.limit');
        }
        // Copy the named scalar contract, never retain the caller's mutable record.
        const record = { descriptor: { ...descriptor, requester: { ...descriptor.requester }, provider: { ...descriptor.provider } }, current, policy: this.policySequence };
        this.relationships.set(descriptor.id, record); this.invalidate(); this.schedule();
        return () => {
            if (this.relationships.get(record.descriptor.id) !== record) return;
            this.relationships.delete(record.descriptor.id); this.invalidate(); this.schedule();
        };
    }

    /** Record before delivering a host operation. No arguments, command names
     * or callbacks enter the journal, and no operation is ever retried. */
    operation(instanceId: string): CemCheckpointOperation {
        return this.recordOperation(instanceId);
    }

    /** Host read for portable app-state admission. A disposed journal cannot vouch for an owner. */
    hasUnsettledOperation(instanceId: string): boolean {
        return this.disposed || this.blocked || [...this.operations.values()].some(operation =>
            operation.instanceId === instanceId && operation.outcome === 'unknown');
    }

    private hasUnknownOperations(): boolean {
        return [...this.operations.values()].some(operation => operation.outcome === 'unknown');
    }

    private recordOperation(instanceId: string): CemCheckpointAction {
        const owner = this.owners.get(instanceId);
        if (this.disposed || !owner || this.operations.size >= 256 || !Number.isSafeInteger(this.operationSequence + 1)) {
            this.blocked = true; this.invalidate(); throw new Error('cem.checkpoint.operations.limit');
        }
        // Monotonic, host-issued identities need no unbounded retired-ID set.
        const operationId = `operation:${this.journalIdentity}:${++this.operationSequence}`;
        const record: CemCommitReceipt['operations'][number] = { instanceId, operationId, outcome: 'unknown' };
        this.operations.set(operationId, record); this.invalidate(); this.schedule();
        const source = new WeakRef(owner), policy = this.policySequence;
        const current = () => !this.disposed && this.policySequence === policy && this.owners.get(instanceId) === source.deref()
            && this.operations.get(operationId) === record && record.outcome === 'unknown';
        return Object.freeze({ operationId, current, acknowledge: () => {
            if (!current()) return;
            record.outcome = 'acknowledged'; this.invalidate(); this.schedule();
        } });
    }

    private journalAuthority(authority: CemCheckpointJournalAuthority): void {
        if (this.disposed || authority.runtimeId !== this.options.runtimeId || authority.generation !== this.options.generation
            || authority.policyStamp !== this.policyStamp) throw new Error('cem.checkpoint.operations.authority');
    }

    /** Trusted, owner-scoped read. No checkpoint, file data or execution capability is returned. */
    operationOutcome(instanceId: string, operationId: string, authority: CemCheckpointJournalAuthority) {
        this.journalAuthority(authority);
        const record = this.operations.get(operationId);
        return record?.instanceId === instanceId ? record.outcome : undefined;
    }

    /** Trusted host reconciliation after independently establishing the outcome.
     * Authored data and a late handler completion cannot supply this authority. */
    reconcileOperation(operationId: string, outcome: 'acknowledged' | 'not-applied', authority: CemCheckpointJournalAuthority): void {
        this.journalAuthority(authority);
        const record = this.operations.get(operationId);
        if (!record || !['acknowledged', 'not-applied'].includes(outcome)
            || record.outcome !== 'unknown' && record.outcome !== outcome) throw new Error('cem.checkpoint.operations.reconciliation');
        if (record.outcome === outcome) return;
        record.outcome = outcome; this.invalidate(); this.schedule();
    }

    /** Stage terminal records for retirement. Only the next successful complete
     * all-owner seal compacts the journal. Failures retain records and intent. */
    retireOperations(operationIds: readonly string[], authority: CemCheckpointJournalAuthority): void {
        this.journalAuthority(authority);
        if (!operationIds.length || operationIds.length > 256 || new Set(operationIds).size !== operationIds.length)
            throw new Error('cem.checkpoint.operations.retirement');
        for (const id of operationIds) {
            const record = this.operations.get(id);
            if (!record) throw new Error('cem.checkpoint.operations.retirement');
            if (record.outcome === 'unknown') throw new Error('cem.checkpoint.operations.unknown');
        }
        for (const id of operationIds) this.retirement.add(id);
        this.invalidate(); this.schedule();
    }

    /** Track preparation/host admissions, including superseded work until its
     * finally block drains. Refuse rather than buffer work beyond the ceiling. */
    admit(): () => void {
        if (this.disposed || this.admissions.size >= MAX_OWNERS) { this.blocked = true; this.invalidate(); throw new Error('cem.checkpoint.limit'); }
        const lease = {}; this.admissions.add(lease); this.invalidate();
        return () => { if (this.admissions.delete(lease)) this.schedule(); };
    }

    /** Policy boundaries erase older private bytes, including last-good exports. */
    setPolicy(stamp: string, allowOwner?: CemCheckpointPublicationOptions['allowOwner']): void {
        if (this.disposed || !stamp) throw new Error('cem.checkpoint.identity');
        this.combined?.dispose();
        this.invalidate(); this.store.dispose(); this.store = new CemCommittedCheckpointStore(this.options.runtimeId, this.options.maxBytes);
        this.policySequence++; this.retirement.clear();
        this.policyStamp = stamp; this.allowOwner = allowOwner;
        for (const owner of this.owners.values()) owner.receipt = undefined;
        for (const child of this.children) child.setPolicy(stamp,
            owner => !this.disposed && this.allowOwner?.(owner) === true && !this.disposed);
    }

    private invalidate(hostMutation = true): void {
        if (hostMutation) {
            this.resumeEpoch++;
            const ticket = this.resumeTicket; this.resumeTicket = undefined;
            if (ticket) revokeCheckpointResumeTicket(ticket);
        }
        this.epoch++; this.store.invalidate();
    }
    private nativeSnapshot() {
        if (this.application) {
            // Application handoffs describe portable owner state. The physical
            // generation and its other owners keep their existing authority.
            for (const owner of this.owners.values()) {
                const client = owner.endpoint?.nativeClient;
                const generation = client && nativeCheckpointIdentity(client);
                if (!generation || generation !== owner.publicationRuntime) return undefined;
                const proofs = owner.endpoint?.nativeSources?.();
                if (owner.endpoint?.nativeSources && !proofs) return undefined;
                if (proofs?.some(proof => !nativeCheckpointValidSourceProof(proof) || !proof.current())) return undefined;
            }
            return [];
        }
        const bindings = new Map<CemCheckpointNativeClient, string[]>();
        const sources = new Map<CemCheckpointNativeClient, Set<string>>();
        let managed = false;
        for (const owner of this.owners.values()) {
            const client = owner.endpoint?.nativeClient;
            if (!client) continue;
            managed = true;
            if (!owner.publicationRuntime || owner.publicationRuntime !== nativeCheckpointIdentity(client)) return undefined;
            const owners = bindings.get(client) ?? []; if (!owners.includes(owner.id)) owners.push(owner.id); bindings.set(client, owners);
            const proofs = owner.endpoint?.nativeSources?.();
            if (owner.endpoint?.nativeSources && !proofs) return undefined;
            for (const proof of proofs ?? []) {
                if (!nativeCheckpointValidSourceProof(proof) || !proof.current()) return undefined;
                const nativeOwners = bindings.get(proof.client) ?? [];
                if (!nativeOwners.includes(owner.id)) nativeOwners.push(owner.id);
                bindings.set(proof.client, nativeOwners);
                const resources = sources.get(proof.client) ?? new Set<string>(); resources.add(proof.resource); sources.set(proof.client, resources);
            }
        }
        // Logical-only callers retain transport compatibility. Once a managed
        // client participates, every owner and every physical peer must be covered.
        if (!managed) return [];
        if ([...this.owners.values()].some(owner => !owner.endpoint?.nativeClient)) return undefined;
        for (const [client, stop] of this.sourceClients) if (!sources.has(client)) { stop(); this.sourceClients.delete(client); }
        for (const client of sources.keys()) if (!this.sourceClients.has(client)) {
            try { this.sourceClients.set(client, nativeCheckpointSubscribe(client, () => { this.invalidate(false); this.schedule(); })); }
            catch { return undefined; }
        }
        return nativeCheckpointSnapshot(bindings, sources);
    }
    private dependencySnapshot(): CemCheckpointRelationship[] | undefined {
        const dependencies = [...this.relationships.values()].map(record => record.descriptor);
        for (const owner of this.owners.values()) {
            const next = owner.dependencies();
            if (!next || next.some(edge => edge.requester.instanceId !== owner.id)) return undefined;
            dependencies.push(...next); if (dependencies.length > 256) return undefined;
        }
        for (const edge of dependencies) for (const endpoint of [edge.requester, edge.provider]) {
            if (this.owners.get(endpoint.instanceId)?.receipt?.dataRevision !== endpoint.dataRevision) return undefined;
        }
        return dependencies;
    }
    private ready(): boolean {
        if (this.disposed || this.blocked || this.admissions.size || !this.owners.size || this.peerCurrent && !this.peerCurrent()) return false;
        for (const operation of this.operations.values()) if (!this.owners.has(operation.instanceId) && !this.retirement.has(operation.operationId)) return false;
        let acknowledged = true;
        for (const owner of this.owners.values()) {
            // A capability may have settled while a peer was unpublished. Retry
            // its acknowledgement without recursively evaluating endpoint owners
            // or starting another render while that owner's work is in flight.
            if (!owner.receipt) {
                if (owner.publicationPolicy === this.policySequence) owner.endpoint?.refresh?.();
                acknowledged = false;
            }
            else if (!owner.current()) acknowledged = false;
        }
        if (!acknowledged) { this.store.invalidate(); return false; }
        for (const relationship of this.relationships.values()) {
            if (relationship.policy !== this.policySequence || !relationship.current()) { this.store.invalidate(); return false; }
            for (const endpoint of [relationship.descriptor.requester, relationship.descriptor.provider]) {
                const owner = this.owners.get(endpoint.instanceId);
                if (!owner?.receipt || owner.receipt.dataRevision !== endpoint.dataRevision) { this.store.invalidate(); return false; }
            }
        }
        const dependencies = this.dependencySnapshot();
        const native = this.nativeSnapshot();
        const revision = this.applicationRevision();
        if (!dependencies || !native || revision === undefined) { this.store.invalidate(); return false; }
        const identity = JSON.stringify([dependencies, native, revision]);
        if (this.dependencyIdentity !== identity) { this.dependencyIdentity = identity; this.invalidate(); }
        return true;
    }

    async capture(signal?: AbortSignal): Promise<void> {
        if (this.capturing || signal?.aborted || !this.ready()) throw new Error('cem.checkpoint.unavailable');
        this.capturing = true;
        const epoch = this.epoch;
        const store = this.store;
        try {
            const sources = [...this.owners.values()];
            const retired = [...this.retirement];
            const dependencies = this.dependencySnapshot();
            if (!dependencies) throw new Error('cem.checkpoint.unavailable');
            const native = this.nativeSnapshot();
            if (!native) throw new Error('cem.checkpoint.unavailable');
            const dependencyIdentity = JSON.stringify([dependencies, native, this.applicationRevision()]);
            const dependenciesCurrent = () => JSON.stringify([this.dependencySnapshot(), this.nativeSnapshot(), this.applicationRevision()]) === dependencyIdentity;
            const receipt: CemCommitReceipt = { runtimeId: this.options.runtimeId, generation: this.options.generation,
                commitSequence: ++this.sequence, policyStamp: this.policyStamp,
                ...(this.options.maxBytes === undefined ? {} : { maxBytes: this.options.maxBytes }),
                ...(native.length ? { nativeRuntimes: native } : {}),
                owners: sources.map(owner => ({ ...owner.receipt! })),
                ...(dependencies.length ? { relationships: dependencies.map(descriptor => ({ ...descriptor, requester: { ...descriptor.requester }, provider: { ...descriptor.provider } })) } : {}), operations: [...this.operations.values()].filter(record => !this.retirement.has(record.operationId)).map(record => ({ ...record })) };
            const owners = [];
            let bytes = 0;
            // Export each original owner once. Input/native/policy changes are
            // fenced by the epoch between exports; full live-property/source
            // validation below rejects unobserved changes before any seal.
            // Scanning all owners around every export makes capture quadratic.
            for (const owner of sources) {
                if (epoch !== this.epoch) throw new Error('cem.checkpoint.stale');
                if (this.allowOwner?.(Object.freeze({ ...owner.receipt! })) !== true) throw new Error('cem.checkpoint.privacy');
                const exported = owner.exportIsland();
                const island = typeof exported === 'string' || exported === undefined ? exported : await exported;
                if (epoch !== this.epoch) throw new Error('cem.checkpoint.stale');
                if (typeof island !== 'string' || !island) throw new Error('cem.checkpoint.unavailable');
                bytes += island.length;
                if (bytes > this.maxBytes) throw new Error('cem.checkpoint.limit');
                owners.push({ instanceId: owner.id, island });
            }
            if (epoch !== this.epoch || !this.ready() || !dependenciesCurrent()) throw new Error('cem.checkpoint.stale');
            const candidate = JSON.stringify({ version: 'cem-committed-checkpoint/1', receipt, owners });
            if (candidate.length > this.maxBytes || new TextEncoder().encode(candidate).byteLength > this.maxBytes) throw new Error('cem.checkpoint.limit');
            store.acknowledge(receipt);
            await store.capture(candidate, async (candidateJson, receiptJson) => {
                const seal = sources.find(owner => owner.nativeSeal)?.nativeSeal ?? this.options.seal;
                const sealed = await seal(candidateJson, receiptJson);
                if (epoch !== this.epoch || !this.ready() || !dependenciesCurrent()) throw new Error('cem.checkpoint.stale');
                return sealed;
            }, signal);
            if (epoch !== this.epoch || !this.ready() || !dependenciesCurrent()) { store.invalidate(); throw new Error('cem.checkpoint.stale'); }
            for (const id of retired) { this.operations.delete(id); this.retirement.delete(id); }
            this.error = undefined;
        } finally {
            this.capturing = false;
            // At most one successor after newer publication, never an input queue.
            if (epoch !== this.epoch) this.schedule();
        }
    }

    current(): CemStoredCheckpoint | undefined { return this.ready() ? this.store.current() : undefined; }
    /** Prepare before retirement while current native publication is still
     * available. Native revocation invalidates capture, but only fresh host
     * witnesses plus this separate input/policy epoch can authorize resume. */
    prepareResume(): CemCheckpointResumeTicket {
        if (this.capturing || !this.ready()) throw new Error('cem.checkpoint.unavailable');
        const coverage = this.renderingCoverage();
        const client = coverage.bindings.keys().next().value;
        const runtimeId = client && nativeCheckpointIdentity(client);
        const saved = this.store.current();
        if (!runtimeId || !saved) throw new Error('cem.checkpoint.unavailable');
        const adapters = new Map<string, CemCheckpointResumeAdapter>();
        for (const owner of this.owners.values()) {
            if (!owner.endpoint?.resume) throw new Error('cem.checkpoint.resume.unsupported');
            adapters.set(owner.id, owner.endpoint.resume);
        }
        const epoch = this.resumeEpoch;
        const receipts = saved.receipt.owners.map(receipt => Object.freeze({ ...receipt }));
        const hostCurrent = () => !this.disposed && !this.blocked && !this.capturing && !this.admissions.size && epoch === this.resumeEpoch && (!this.peerCurrent || this.peerCurrent());
        const current = () => hostCurrent() && receipts.every(receipt => this.allowOwner?.(receipt) === true) && hostCurrent();
        if (this.resumeTicket) revokeCheckpointResumeTicket(this.resumeTicket);
        return this.resumeTicket = issueCheckpointResumeTicket(runtimeId, saved, current, adapters, this.resumeAuthority, this.ownerAuthorities);
    }

    /** Enroll the exact complete physical rendering generation before retirement. */
    generationParticipant(): import('./internal/runtime-support/native-generation.js').CemNativeGenerationParticipant {
        const coverage = this.renderingCoverage();
        const client = coverage.bindings.keys().next().value;
        if (!client) throw new Error('cem.runtime.retirement.coverage');
        return nativeGenerationParticipant(client);
    }
    /** The coordinator must be bound to this exact app and cover its live census. */
    applicationHandoff(application: Element) {
        if (application !== this.application?.deref()) throw new Error('cem.checkpoint.application.coverage');
        const handoff = this.handoff();
        const saved = this.store.current()!;
        const current = () => handoff.current() && saved.receipt.owners.every(owner =>
            this.allowOwner?.(Object.freeze({ ...owner })) === true) && handoff.current();
        if (!current()) throw new Error('cem.checkpoint.privacy');
        return Object.freeze({ current, retain: () => {
            if (!current()) throw new Error('cem.checkpoint.stale');
            return handoff.retain();
        } });
    }

    /** Shared lifecycle adapter; no app-local event interception or state serializer. */
    handoff(): import('./committed-checkpoint.js').CemCheckpointRetirementHandoff {
        if (this.capturing || !this.ready()) throw new Error('cem.checkpoint.unavailable');
        const epoch = this.epoch;
        const handoff = this.store.handoff();
        const current = () => !this.capturing && epoch === this.epoch && this.ready() && handoff.current();
        return Object.freeze({ current, retain: () => {
            if (!current()) throw new Error('cem.checkpoint.stale');
            return handoff.retain();
        } });
    }
    /** Close one complete physical rendering generation, then capture again
     * before retirement. Owned fallback also requires the original consent token;
     * multi-heap transactions and legacy fallback remain unsupported. */
    async closeRenderingGeneration(timeoutMs = 5000, consent?: CemFallbackRetirementConsent): Promise<CemNativeDrain> {
        const coverage = this.renderingCoverage();
        const client = coverage.bindings.keys().next().value;
        if (!client) throw new Error('cem.runtime.retirement.coverage');
        return closeNativeRenderingGeneration(client, timeoutMs, consent);
    }

    async retireRenderingGeneration(proof: CemNativeDrain, timeoutMs = 5000, consent?: CemFallbackRetirementConsent): Promise<import('./internal/runtime-support/checkpoint-domain.js').CemRetiredRenderingGeneration> {
        const coverage = this.renderingCoverage();
        try { return await retireNativeRenderingGeneration(coverage.bindings, coverage.sources, proof, this.handoff(), timeoutMs, consent); }
        catch (error) {
            const ticket = this.resumeTicket; this.resumeTicket = undefined;
            if (ticket) revokeCheckpointResumeTicket(ticket);
            throw error;
        }
    }

    private renderingCoverage() {
        if (this.application || this.disposed || this.blocked || !this.owners.size) throw new Error('cem.runtime.retirement.coverage');
        const bindings = new Map<CemCheckpointNativeClient, string[]>();
        const sources: CemCheckpointNativeSourceProof[] = [];
        const generations = new Set<string>();
        for (const owner of this.owners.values()) {
            const client = owner.endpoint?.nativeClient;
            const generation = client && nativeCheckpointIdentity(client);
            if (!client || !generation) throw new Error('cem.runtime.retirement.coverage');
            generations.add(generation);
            const owners = bindings.get(client) ?? []; owners.push(owner.id); bindings.set(client, owners);
            const proofs = owner.endpoint?.nativeSources?.();
            if (owner.endpoint?.nativeSources && !proofs) throw new Error('cem.runtime.retirement.coverage');
            for (const source of proofs ?? []) {
                sources.push(source);
                const owners = bindings.get(source.client) ?? [];
                if (!owners.includes(owner.id)) owners.push(owner.id);
                bindings.set(source.client, owners);
                const identity = nativeCheckpointIdentity(source.client);
                if (!identity) throw new Error('cem.runtime.retirement.coverage');
                generations.add(identity);
            }
        }
        if (generations.size !== 1) throw new Error('cem.runtime.retirement.multiple-generations');
        return { bindings, sources };
    }

    lastCommitted(): CemStoredCheckpoint | undefined { return this.store.lastCommitted(); }
    dispose(): void {
        if (this.disposed) return;
        this.combined?.dispose();
        this.parent?.children.delete(this); this.parent = undefined;
        for (const child of [...this.children]) child.dispose(); this.children.clear();
        this.disposed = true; this.invalidate(); this.store.dispose();
        if (this.peers) {
            for (const peer of this.peers) if (peer.combined === this) peer.combined = undefined;
            this.peers = undefined; this.peerCurrent = undefined; this.ownerAuthorities = undefined; this.combinedCoverage = undefined;
            this.allowOwner = undefined; this.options.allowOwner = undefined;
            for (const stop of this.sourceClients.values()) stop(); this.sourceClients.clear();
            this.owners.clear(); this.operations.clear(); this.relationships.clear(); return;
        }
        for (const stop of this.sourceClients.values()) stop(); this.sourceClients.clear();
        for (const owner of this.owners.values()) { owner.stopNative?.(); owner.stopNative = undefined; owner.nativeSeal = undefined; if (owner.endpoint) this.endpoints.delete(owner.endpoint.host); owner.endpoint = undefined; }
        this.owners.clear(); this.admissions.clear(); this.operations.clear(); this.retirement.clear(); this.relationships.clear();
    }
    private schedule(): void {
        if (!this.options.automatic || this.scheduled || this.capturing || this.disposed) return;
        this.scheduled = true;
        queueMicrotask(() => {
            this.scheduled = false;
            if (!this.ready()) return;
            void this.capture().catch(error => { this.error = error instanceof Error ? error.message : String(error); });
        });
    }
}
