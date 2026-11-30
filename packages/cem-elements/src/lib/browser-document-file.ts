import type { CemCommandDocument, CemDocumentWrite, CemWriteReceipt } from './application-command.js';

type PickDestination = (options: { suggestedName?: string }) => Promise<FileSystemFileHandle>;
type SavedDocument = Readonly<{ handle: FileSystemFileHandle; revision: CemCommandDocument['revision'] }>;

function accessFailure(error: unknown, picking: boolean): 'cancelled' | 'unavailable' | 'failed' {
    const name = (error as { name?: unknown } | null)?.name;
    if (picking && name === 'AbortError') return 'cancelled';
    return name === 'NotAllowedError' || name === 'SecurityError' ? 'unavailable' : 'failed';
}

/** Create within the granted host service. Only that service retains handles. */
export function createCemBrowserSaveAs(pick: PickDestination | undefined) {
    const saved = new Map<string, SavedDocument>();
    return {
        requiresUserActivation: true,
        saved(documentId: string) { return saved.get(documentId); },
        async write({ operationId, document, parameters }: CemDocumentWrite): Promise<CemWriteReceipt> {
            if (!pick) return { operationId, outcome: 'not-applied', status: 'unavailable' };
            let handle: FileSystemFileHandle;
            try { handle = await pick(parameters.suggestedName ? { suggestedName: parameters.suggestedName } : {}); }
            catch (error) { return { operationId, outcome: 'not-applied', status: accessFailure(error, true) }; }

            let stream: FileSystemWritableFileStream;
            try { stream = await handle.createWritable({ keepExistingData: false }); }
            catch (error) { return { operationId, outcome: 'not-applied', status: accessFailure(error, false) }; }
            try {
                await stream.write(new Blob([document.content], { type: parameters.contentType }));
                await stream.close();
            } catch {
                // The browser stages writes until close succeeds. Release any remaining writer.
                await stream.abort().catch(() => undefined);
                return { operationId, outcome: 'not-applied', status: 'failed' };
            }
            saved.set(document.id, Object.freeze({ handle, revision: document.revision }));
            return { operationId, outcome: 'acknowledged' };
        },
    };
}

/** Register on a separately labelled Download a copy command in the owning document. */
export function createCemDownloadCopy(ownerDocument: Document) {
    return {
        requiresUserActivation: true,
        async write({ operationId, document, parameters }: CemDocumentWrite): Promise<CemWriteReceipt> {
            const view = ownerDocument.defaultView;
            if (!view) return { operationId, outcome: 'not-applied', status: 'unavailable' };
            const link = ownerDocument.createElement('a');
            const url = view.URL.createObjectURL(new view.Blob([document.content], { type: parameters.contentType }));
            try {
                link.href = url;
                link.download = parameters.suggestedName ?? '';
                link.click();
                return { operationId, outcome: 'download-requested' };
            } finally {
                view.setTimeout(() => view.URL.revokeObjectURL(url), 0);
            }
        },
    };
}
