import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebInputBridge } from '../input-bridge';
import type { InputEvents } from '../types';

class TestInput extends EventTarget {
    style: Record<string, string> = {};
    value = '';
    type = '';
    min = '';
    max = '';
    readOnly = false;
    disabled = false;
    placeholder = '';
    autocomplete = '';
    scrollLeft = 0;
    setAttribute = vi.fn();
    removeAttribute = vi.fn();
    reportValidity = vi.fn();
    remove = vi.fn();

    get selectionStart() {
        return this.type === 'email' || this.type === 'number' || this.type === 'date' ? null : 0;
    }

    get selectionEnd() {
        return this.selectionStart;
    }

    get validity() {
        return {
            rangeUnderflow: Boolean(this.value && this.min && this.value < this.min),
            rangeOverflow: Boolean(this.value && this.max && this.value > this.max),
            badInput: false,
        };
    }
}

describe('input bridge', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('exposes native textarea selection and caret while keeping its text transparent', () => {
        class TestTextarea extends TestInput {
            scrollTop = 0;
            scrollHeight = 96;
            clientHeight = 96;
            clientWidth = 200;
            wrap = '';
        }
        const element = new TestTextarea();
        const document = Object.assign(new EventTarget(), {
            activeElement: null,
            createElement: () => element,
        });
        const overlay = {
            ownerDocument: document,
            style: { display: '' },
            appendChild: vi.fn(),
        };
        vi.stubGlobal('document', document);
        vi.stubGlobal('HTMLInputElement', class {});
        vi.stubGlobal('HTMLTextAreaElement', TestTextarea);
        const nativeCaret = vi.fn();
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        bridge.mount(
            'textarea:test',
            { value: 'First\nSecond', color: '#123456' },
            { width: 200, height: 96, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            {
                input: vi.fn(),
                selection: vi.fn(),
                focus: vi.fn(),
                blur: vi.fn(),
                nativeCaret,
                scroll: vi.fn(),
            },
        );
        expect(element.style).toMatchObject({
            opacity: '1',
            color: 'transparent',
            webkitTextFillColor: 'transparent',
            caretColor: '#123456',
            scrollbarColor: 'transparent transparent',
        });
        expect(nativeCaret).toHaveBeenLastCalledWith(true);
        bridge.destroy();
    });

    it('defers invalid edits, restores the accepted value on blur and accepts later valid dates', () => {
        const element = new TestInput();
        const document = Object.assign(new EventTarget(), {
            activeElement: null,
            createElement: () => element,
        });
        const overlay = {
            ownerDocument: document,
            style: { display: '' },
            appendChild: vi.fn(),
        };
        vi.stubGlobal('document', document);
        vi.stubGlobal('HTMLInputElement', TestInput);
        vi.stubGlobal('HTMLTextAreaElement', class {});
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        const input = vi.fn();
        const events: InputEvents = {
            input,
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        bridge.mount(
            'datePicker:test',
            { value: '2024-06-15', minDate: '2024-01-01', maxDate: '2024-12-31' },
            { width: 200, height: 36, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            events,
        );
        element.value = '2025-01-01';
        element.dispatchEvent(new Event('input'));
        expect(input).not.toHaveBeenCalled();
        expect(element.value).toBe('2025-01-01');
        element.dispatchEvent(new Event('blur'));
        expect(element.reportValidity).toHaveBeenCalledOnce();
        expect(element.value).toBe('2024-06-15');

        element.value = '0020-12-31';
        element.dispatchEvent(new Event('input'));
        expect(input).not.toHaveBeenCalled();
        element.value = '2024-12-31';
        element.dispatchEvent(new Event('input'));
        expect(input).toHaveBeenLastCalledWith('2024-12-31', 10);
        element.value = '';
        element.dispatchEvent(new Event('input'));
        expect(input).toHaveBeenLastCalledWith('', 0);
        bridge.destroy();
    });

    it.each(['email', 'number'] as const)(
        'uses the native %s caret and reports horizontal scrolling',
        (type) => {
            const element = new TestInput();
            const document = Object.assign(new EventTarget(), {
                activeElement: null,
                createElement: () => element,
            });
            const overlay = {
                ownerDocument: document,
                style: { display: '' },
                appendChild: vi.fn(),
            };
            vi.stubGlobal('document', document);
            vi.stubGlobal('HTMLInputElement', TestInput);
            vi.stubGlobal('HTMLTextAreaElement', class {});
            const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
            const horizontalScroll = vi.fn();
            const nativeCaret = vi.fn();
            const events: InputEvents = {
                input: vi.fn(),
                selection: vi.fn(),
                focus: vi.fn(),
                blur: vi.fn(),
                nativeCaret,
                horizontalScroll,
                scroll: vi.fn(),
            };
            const layout = {
                width: 100,
                height: 36,
                visible: true,
                transform: [1, 0, 0, 1, 0, 0] as [number, number, number, number, number, number],
            };
            bridge.mount('input:test', { type, color: '#123456' }, layout, events);
            expect(element.style).toMatchObject({ opacity: '1', caretColor: '#123456' });
            expect(nativeCaret).toHaveBeenLastCalledWith(true);
            element.scrollLeft = 25;
            element.dispatchEvent(new Event('scroll'));
            expect(horizontalScroll).toHaveBeenLastCalledWith(25);
            bridge.update('input:test', { type: 'text' }, layout);
            expect(element.style).toMatchObject({ opacity: '1', caretColor: 'transparent' });
            expect(nativeCaret).toHaveBeenLastCalledWith(false);
            element.scrollLeft = 10;
            element.dispatchEvent(new Event('scroll'));
            expect(horizontalScroll).toHaveBeenLastCalledWith(10);
            Object.defineProperty(element, 'selectionStart', { get: () => null });
            bridge.update('input:test', { type: 'text' }, layout);
            expect(nativeCaret).toHaveBeenLastCalledWith(true);
            expect(element.style.opacity).toBe('1');
            bridge.destroy();
        },
    );

    it('reports both ends of a selection and clears it when the caret moves', () => {
        const element = new TestInput();
        const document = Object.assign(new EventTarget(), {
            activeElement: element,
            createElement: () => element,
        });
        const overlay = {
            ownerDocument: document,
            style: { display: '' },
            appendChild: vi.fn(),
        };
        vi.stubGlobal('document', document);
        vi.stubGlobal('HTMLInputElement', TestInput);
        vi.stubGlobal('HTMLTextAreaElement', class {});
        const selection = vi.fn();
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        bridge.mount(
            'input:test',
            { value: 'testing' },
            { width: 200, height: 36, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            {
                input: vi.fn(),
                selection,
                focus: vi.fn(),
                blur: vi.fn(),
                scroll: vi.fn(),
            },
        );
        Object.defineProperty(element, 'selectionStart', { get: () => 1 });
        Object.defineProperty(element, 'selectionEnd', { configurable: true, get: () => 5 });
        element.dispatchEvent(new Event('select'));
        expect(selection).toHaveBeenLastCalledWith(1, 5);
        Object.defineProperty(element, 'selectionEnd', { get: () => 1 });
        document.dispatchEvent(new Event('selectionchange'));
        expect(selection).toHaveBeenLastCalledWith(1, 1);
        bridge.destroy();
    });
});
