import { UPLOAD_ROW_HEIGHT, type UploadRejection } from '../components/Upload';
import { number } from '../components/draw-utils';
import type { SceneNode } from '../scene';
import type { EngineCore } from './state';
import type { UploadFileInfo } from '../components/Upload/upload';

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

function filesOf(node: SceneNode): UploadFile[] {
    return Array.isArray(node.props.value) ? node.props.value : [];
}

function matchesAccept(file: UploadFile, accept: string): boolean {
    const entries = accept
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);
    if (!entries.length) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    const extension = name.split('.').pop();
    const nativeMime = extension && !type.includes('/') ? nativeFileMimeTypes[extension] : undefined;
    return entries.some((entry) =>
        entry.startsWith('.')
            ? name.endsWith(entry)
            : entry.endsWith('/*')
              ? type.startsWith(entry.slice(0, -1)) || type === entry.slice(0, -2)
              : type === entry || nativeMime === entry ||
                (entry.startsWith(`${type}/`) &&
                    (entry.slice(type.length + 1) === extension ||
                        (entry === 'image/jpeg' && extension === 'jpg'))),
    );
}

function update(node: SceneNode, core: EngineCore, files: UploadFile[]): void {
    if (node.props.value === undefined || node.props._controlledValue !== true)
        node.setProps({ value: files });
    const callback = node.props.onChange;
    if (typeof callback === 'function') callback([...files]);
    core.refreshVirtualGrids();
}

export function chooseUploadFiles(node: SceneNode, core: EngineCore): void {
    if (node.props.disabled) return;
    const accept = typeof node.props.accept === 'string' ? node.props.accept : '';
    const maxSize = node.props.maxSize;
    if (
        maxSize !== undefined &&
        (typeof maxSize !== 'number' || !Number.isFinite(maxSize) || maxSize < 0)
    )
        throw new RangeError('Upload maxSize must be a non-negative finite number of bytes.');
    core.inputBridge.pickFiles(accept || undefined, Boolean(node.props.multiple), (selected) => {
        if (!node.parent || node.props.disabled) return;
        const valid: UploadFile[] = [];
        const rejected: UploadRejection<UploadFile>[] = [];
        for (const file of selected) {
            if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
            else if (typeof maxSize === 'number' && file.size > maxSize)
                rejected.push({ file, reason: 'size' });
            else valid.push(file);
        }
        node.setProps({
            _uploadError: rejected.length ? 'Some files have an invalid type or size.' : undefined,
        });
        const onReject = node.props.onReject;
        if (valid.length) {
            const next = node.props.multiple ? [...filesOf(node), ...valid] : [valid[0]];
            update(node, core, next);
        } else core.refreshVirtualGrids();
        if (rejected.length && typeof onReject === 'function') onReject(rejected);
    });
}

export function removeUploadFile(node: SceneNode, core: EngineCore, index: number): void {
    if (node.props.disabled) return;
    const files = filesOf(node);
    if (index < 0 || index >= files.length) return;
    node.setProps({ _uploadError: undefined });
    update(
        node,
        core,
        files.filter((_, position) => position !== index),
    );
}

export function uploadRowAt(node: SceneNode, x: number, y: number): number | undefined {
    const height = number(node.props.height, 40);
    const width = number(node.props.width, 120);
    const index = Math.floor((y - height) / UPLOAD_ROW_HEIGHT);
    return x >= width - 24 && x <= width && y >= height && index < filesOf(node).length
        ? index
        : undefined;
}
