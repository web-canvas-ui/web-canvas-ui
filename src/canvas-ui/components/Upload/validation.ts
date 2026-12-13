import type { UploadFileInfo, UploadRejection } from './upload';

type UploadFile = File | UploadFileInfo;

const nativeFileMimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    pdf: 'application/pdf',
    txt: 'text/plain',
};

export function matchesUploadAccept(file: UploadFile, accept: string): boolean {
    const entries = accept
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);
    if (!entries.length) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    const extension = name.split('.').pop();
    const nativeMime =
        extension && !type.includes('/') ? nativeFileMimeTypes[extension] : undefined;
    return entries.some((entry) =>
        entry.startsWith('.')
            ? name.endsWith(entry)
            : entry.endsWith('/*')
              ? type.startsWith(entry.slice(0, -1)) || type === entry.slice(0, -2)
              : type === entry ||
                nativeMime === entry ||
                (entry.startsWith(`${type}/`) &&
                    (entry.slice(type.length + 1) === extension ||
                        (entry === 'image/jpeg' && extension === 'jpg'))),
    );
}

export function validateUploadMaxSize(maxSize: unknown): asserts maxSize is number | undefined {
    if (
        maxSize !== undefined &&
        (typeof maxSize !== 'number' || !Number.isFinite(maxSize) || maxSize < 0)
    )
        throw new RangeError('Upload maxSize must be a non-negative finite number of bytes.');
}

export function validateUploadFiles<T extends UploadFile>(
    selected: T[],
    accept: string,
    maxSize: number | undefined,
): { valid: T[]; rejected: UploadRejection<T>[] } {
    validateUploadMaxSize(maxSize);
    const valid: T[] = [];
    const rejected: UploadRejection<T>[] = [];
    for (const file of selected) {
        if (!matchesUploadAccept(file, accept)) rejected.push({ file, reason: 'type' });
        else if (maxSize !== undefined && file.size > maxSize)
            rejected.push({ file, reason: 'size' });
        else valid.push(file);
    }
    return { valid, rejected };
}
