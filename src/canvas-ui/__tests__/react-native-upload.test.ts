import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    matchesNativeUploadAccept,
    nativeUploadChange,
    removeNativeUploadFile,
    resolveNativeUploadSelection,
    selectNativeUploadFiles,
} from '../react-native/upload';
import { assertNativeUploadProps } from '../react-native/upload-props';
import { matchesUploadAccept, validateUploadFiles } from '../components/Upload/validation';
import { pickWebUploadFiles } from '../react-native/upload-web';

const file = (name: string, type: string, size: number) => ({
    name,
    type,
    size,
    path: `content://${name}`,
});

describe('React Native upload selection', () => {
    it('uses the same validation for browser File and native file info', () => {
        expect(matchesNativeUploadAccept).toBe(matchesUploadAccept);
        const browserFile = new File(['abc'], 'a.txt', { type: 'text/plain' });
        const nativeFile = file('b.txt', 'text/plain', 3);
        expect(validateUploadFiles([browserFile, nativeFile], '.txt', 3)).toEqual({
            valid: [browserFile, nativeFile],
            rejected: [],
        });
        expect(selectNativeUploadFiles([browserFile, nativeFile], [], { accept: '.pdf' })).toEqual({
            next: undefined,
            rejected: [
                { file: browserFile, reason: 'type' },
                { file: nativeFile, reason: 'type' },
            ],
        });
    });

    it('matches shared extension, MIME, wildcard and native type rules', () => {
        expect(matchesNativeUploadAccept(file('PHOTO.JPG', '', 1), '.png, IMAGE/JPEG')).toBe(true);
        expect(matchesNativeUploadAccept(file('photo.png', 'image/png', 1), 'image/*')).toBe(true);
        expect(matchesNativeUploadAccept(file('photo.jpg', 'image', 1), 'image/jpeg')).toBe(true);
        expect(matchesNativeUploadAccept(file('photo.jpg', 'image/jpeg', 1), '.png')).toBe(false);
        expect(matchesNativeUploadAccept(file('any', '', 1), ' , ')).toBe(true);
    });

    it('rejects type before size, appends or replaces valid files, and retains input arrays', () => {
        const existing = [file('old.png', 'image/png', 1)];
        const good = file('new.png', 'image/png', 10);
        const badType = file('bad.txt', 'text/plain', 20);
        const tooLarge = file('big.png', 'image/png', 11);
        const result = selectNativeUploadFiles([badType, tooLarge, good], existing, {
            accept: 'image/*',
            maxSize: 10,
            multiple: true,
        });
        expect(result).toEqual({
            next: [existing[0], good],
            rejected: [
                { file: badType, reason: 'type' },
                { file: tooLarge, reason: 'size' },
            ],
        });
        expect(existing).toHaveLength(1);
        expect(selectNativeUploadFiles([good, good], existing, {}).next).toEqual([good]);
        expect(
            selectNativeUploadFiles([badType], existing, { accept: '.png' }).next,
        ).toBeUndefined();
        for (const maxSize of [-1, NaN, Infinity]) {
            expect(() => selectNativeUploadFiles([], existing, { maxSize })).toThrow(RangeError);
        }
    });

    it('removes by position without changing the original and ignores invalid indexes', () => {
        const files = [file('a', '', 0), file('a', '', 0)];
        expect(removeNativeUploadFile(files, 0)).toEqual([files[1]]);
        expect(files).toHaveLength(2);
        expect(removeNativeUploadFile(files, -1)).toBeUndefined();
        expect(removeNativeUploadFile(files, 0.5)).toBeUndefined();
        expect(removeNativeUploadFile(files, 2)).toBeUndefined();
    });

    it('updates uncontrolled values, preserves controlled values, and blocks disabled changes', () => {
        const previous = [file('old', '', 1)];
        const next = [file('new', '', 1)];
        expect(nativeUploadChange(next, undefined, false)).toEqual({
            displayed: next,
            emitted: next,
            uncontrolled: next,
        });
        const controlled = nativeUploadChange(next, previous, false);
        expect(controlled).toEqual({ displayed: previous, emitted: next, uncontrolled: undefined });
        expect(controlled?.emitted).not.toBe(next);
        expect(nativeUploadChange(next, previous, true)).toBeUndefined();
        expect(nativeUploadChange([], undefined, false)?.uncontrolled).toEqual([]);
    });

    it('converts native results, ignores cancellation, and preserves real errors', async () => {
        const result = { uri: 'content://abc', name: 'a.txt', size: 2, type: null, error: null };
        expect(await resolveNativeUploadSelection(async () => [result])).toEqual([
            { name: 'a.txt', path: 'content://abc', size: 2, type: '' },
        ]);
        expect(
            await resolveNativeUploadSelection(async () => {
                throw { code: 'OPERATION_CANCELED' };
            }),
        ).toEqual([]);
        const failure = new Error('picker failed');
        await expect(
            resolveNativeUploadSelection(async () => {
                throw failure;
            }),
        ).rejects.toBe(failure);
        await expect(
            resolveNativeUploadSelection(async () => [{ ...result, size: null }]),
        ).rejects.toThrow('metadata');
    });
});

describe('React Native upload props', () => {
    it('accepts valid upload props, including native files and browser File objects', () => {
        expect(() =>
            assertNativeUploadProps({
                x: -1,
                width: 120,
                height: 40,
                icon: 'upload',
                multiple: false,
                disabled: false,
                accept: '.txt',
                maxSize: 0,
                value: [new File(['a'], 'a.txt'), file('b', '', 0)],
                defaultValue: [],
                onChange: () => {},
                onReject: () => {},
            }),
        ).not.toThrow();
    });

    it.each([
        [{ width: '120' }, 'width'],
        [{ height: -1 }, 'height'],
        [{ iconSize: NaN }, 'iconSize'],
        [{ disabled: 'false' }, 'disabled'],
        [{ accept: null }, 'accept'],
        [{ icon: 'unknown' }, 'icon'],
        [{ maxSize: -1 }, 'maxSize'],
        [{ onChange: true }, 'onChange'],
        [{ onReject: null }, 'onReject'],
        [{ value: {} }, 'value'],
        [{ value: [null] }, 'value'],
        [{ defaultValue: [file('a', '', -1)] }, 'defaultValue'],
        [{ value: [{ name: 'a', type: '', size: 1 }] }, 'value'],
        [{ value: Array(1) }, 'value'],
    ])('rejects invalid props %j', (props, field) => {
        expect(() => assertNativeUploadProps(props)).toThrow(field);
    });
});

describe('web upload picker', () => {
    afterEach(() => vi.unstubAllGlobals());

    function setup() {
        class FakeInput extends EventTarget {
            type = '';
            style = { display: '' };
            multiple = false;
            accept = '';
            files: File[] = [];
            click = vi.fn();
            remove = vi.fn();
        }
        const input = new FakeInput();
        const appendChild = vi.fn();
        vi.stubGlobal('document', { createElement: () => input, body: { appendChild } });
        return { input, appendChild };
    }

    it('opens synchronously and returns the original File objects', async () => {
        const { input, appendChild } = setup();
        const controller = new AbortController();
        const result = pickWebUploadFiles('.txt', true, controller.signal);
        expect(input.click).toHaveBeenCalledOnce();
        expect(appendChild).toHaveBeenCalledWith(input);
        expect([input.type, input.accept, input.multiple]).toEqual(['file', '.txt', true]);
        const selected = new File(['abc'], 'a.txt', { type: 'text/plain' });
        input.files = [selected];
        input.dispatchEvent(new Event('change'));
        expect(await result).toEqual([selected]);
        expect((await result)[0]).toBe(selected);
        expect(input.remove).toHaveBeenCalledOnce();
    });

    it('cleans up cancellation and abort without reporting a selection', async () => {
        const { input } = setup();
        const controller = new AbortController();
        const result = pickWebUploadFiles(undefined, false, controller.signal);
        input.dispatchEvent(new Event('cancel'));
        expect(await result).toEqual([]);
        expect(input.remove).toHaveBeenCalledOnce();
        const next = setup().input;
        const aborted = pickWebUploadFiles(undefined, false, controller.signal);
        controller.abort();
        expect(await aborted).toEqual([]);
        expect(next.remove).toHaveBeenCalledOnce();
    });
});
