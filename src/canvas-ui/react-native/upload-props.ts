import { ICON_NAMES } from '../components/Icon/icon';
import type { UploadProps } from '../components/Upload/upload';
import { validateUploadMaxSize } from '../components/Upload/validation';
import type { NativeUploadFile } from './upload';

function isUploadFile(value: unknown): value is NativeUploadFile {
    if (typeof value !== 'object' || value === null) return false;
    if (
        !('name' in value) ||
        typeof value.name !== 'string' ||
        !('type' in value) ||
        typeof value.type !== 'string' ||
        !('size' in value) ||
        typeof value.size !== 'number' ||
        !Number.isFinite(value.size) ||
        value.size < 0
    )
        return false;
    if ('path' in value && typeof value.path === 'string') return true;
    if (typeof File !== 'undefined' && value instanceof File) return true;
    return (
        Object.prototype.toString.call(value) === '[object File]' &&
        'lastModified' in value &&
        typeof value.lastModified === 'number' &&
        Number.isFinite(value.lastModified) &&
        'arrayBuffer' in value &&
        typeof value.arrayBuffer === 'function' &&
        'slice' in value &&
        typeof value.slice === 'function' &&
        'stream' in value &&
        typeof value.stream === 'function' &&
        'text' in value &&
        typeof value.text === 'function'
    );
}

export function assertNativeUploadProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & UploadProps<NativeUploadFile> {
    for (const key of [
        'x',
        'y',
        'rotation',
        'scaleX',
        'scaleY',
        'flexGrow',
        'flexShrink',
        'width',
        'height',
        'iconSize',
        'borderRadius',
        'fontSize',
    ] as const) {
        const value = props[key];
        if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value)))
            throw new TypeError(`Upload ${key} must be a finite number.`);
        if (
            typeof value === 'number' &&
            value < 0 &&
            (key === 'width' ||
                key === 'height' ||
                key === 'iconSize' ||
                key === 'borderRadius' ||
                key === 'fontSize')
        )
            throw new RangeError(`Upload ${key} must be non-negative.`);
    }
    for (const key of [
        'text',
        'accept',
        'backgroundColor',
        'textColor',
        'borderColor',
        'ariaLabel',
    ] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'string')
            throw new TypeError(`Upload ${key} must be a string.`);
    }
    for (const key of ['multiple', 'disabled', 'visible', 'formItemControl'] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'boolean')
            throw new TypeError(`Upload ${key} must be a boolean.`);
    }
    for (const key of ['onChange', 'onReject'] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'function')
            throw new TypeError(`Upload ${key} must be a function.`);
    }
    if (
        props.icon !== undefined &&
        (typeof props.icon !== 'string' || !ICON_NAMES.some((name) => name === props.icon))
    )
        throw new TypeError('Upload icon must be a known icon name.');
    validateUploadMaxSize(props.maxSize);
    for (const key of ['value', 'defaultValue'] as const) {
        const files = props[key];
        if (files === undefined) continue;
        if (!Array.isArray(files)) throw new TypeError(`Upload ${key} must be an array of files.`);
        for (const file of files) {
            if (!isUploadFile(file)) throw new TypeError(`Upload ${key} must contain valid files.`);
        }
    }
}
