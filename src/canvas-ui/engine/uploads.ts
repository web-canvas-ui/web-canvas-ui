import { UPLOAD_ROW_HEIGHT } from '../components/Upload';
import { number } from '../components/draw-utils';
import { validateUploadFiles, validateUploadMaxSize } from '../components/Upload/validation';
import type { SceneNode } from '../scene';
import type { EngineCore } from './state';
import type { UploadFileInfo } from '../components/Upload/upload';

type UploadFile = File | UploadFileInfo;

function filesOf(node: SceneNode): UploadFile[] {
    return Array.isArray(node.props.value) ? node.props.value : [];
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
    validateUploadMaxSize(maxSize);
    core.inputBridge.pickFiles(accept || undefined, Boolean(node.props.multiple), (selected) => {
        if (!node.parent || node.props.disabled) return;
        const { valid, rejected } = validateUploadFiles(selected, accept, maxSize);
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
