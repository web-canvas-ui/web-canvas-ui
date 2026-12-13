import type { UploadFileInfo, UploadRejection } from '../components/Upload/upload';
import {
    matchesUploadAccept,
    validateUploadFiles,
    validateUploadMaxSize,
} from '../components/Upload/validation';

export type NativeUploadFile = File | UploadFileInfo;

export {
    matchesUploadAccept as matchesNativeUploadAccept,
    validateUploadMaxSize as validateNativeUploadSize,
};

export function selectNativeUploadFiles<T extends NativeUploadFile>(
    selected: T[],
    current: T[],
    options: { accept?: string; maxSize?: number; multiple?: boolean },
): { next: T[] | undefined; rejected: UploadRejection<T>[] } {
    const { valid, rejected } = validateUploadFiles(
        selected,
        options.accept ?? '',
        options.maxSize,
    );
    return {
        next: valid.length ? (options.multiple ? [...current, ...valid] : [valid[0]]) : undefined,
        rejected,
    };
}

export function removeNativeUploadFile<T>(files: T[], index: number): T[] | undefined {
    if (!Number.isInteger(index) || index < 0 || index >= files.length) return undefined;
    return files.filter((_, position) => position !== index);
}

export function nativeUploadChange<T>(
    next: T[],
    value: T[] | undefined,
    disabled: boolean,
): { displayed: T[]; emitted: T[]; uncontrolled?: T[] } | undefined {
    if (disabled) return undefined;
    return {
        displayed: value ?? next,
        emitted: [...next],
        uncontrolled: value === undefined ? next : undefined,
    };
}

export function nativeUploadFileInfo(file: {
    uri: string;
    name: string | null;
    size: number | null;
    type: string | null;
    error: string | null;
}): UploadFileInfo {
    if (file.error || file.size === null || !Number.isFinite(file.size) || file.size < 0)
        throw new Error(`Unable to read selected file metadata: ${file.error ?? file.uri}`);
    return {
        name: file.name ?? file.uri.split('/').pop() ?? '',
        path: file.uri,
        size: file.size,
        type: file.type ?? '',
    };
}

export function isNativeUploadCancellation(error: unknown): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'OPERATION_CANCELED'
    );
}

export async function resolveNativeUploadSelection(
    pick: () => Promise<
        {
            uri: string;
            name: string | null;
            size: number | null;
            type: string | null;
            error: string | null;
        }[]
    >,
): Promise<UploadFileInfo[]> {
    try {
        return (await pick()).map(nativeUploadFileInfo);
    } catch (error) {
        if (isNativeUploadCancellation(error)) return [];
        throw error;
    }
}
