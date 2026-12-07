import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebInputBridge } from '../input-bridge';
import type { AccessibilitySnapshot, InputEvents } from '../types';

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

    it('hides pointer focus rings for controls that opt into it', () => {
        class TestElement extends EventTarget {
            style: Record<string, string> = {};
            children: TestElement[] = [];
            parentElement: TestElement | null = null;
            attributes = new Map<string, string>();
            type = '';

            get nextElementSibling() {
                return null;
            }

            appendChild(child: TestElement) {
                child.parentElement = this;
                this.children.push(child);
                return child;
            }

            insertBefore(child: TestElement, _next: TestElement | null) {
                return this.appendChild(child);
            }

            remove() {
                this.parentElement?.children.splice(this.parentElement.children.indexOf(this), 1);
                this.parentElement = null;
            }

            setAttribute(name: string, value: string) {
                this.attributes.set(name, value);
            }

            getAttribute(name: string) {
                return this.attributes.get(name) ?? null;
            }

            removeAttribute(name: string) {
                this.attributes.delete(name);
            }
        }
        class TestButton extends TestElement {}
        class TestInput extends TestElement {}
        class TestSelect extends TestElement {}
        const document = Object.assign(new EventTarget(), {
            activeElement: null as TestElement | null,
            createElement: (tag: string) =>
                tag === 'button' ? new TestButton() : new TestElement(),
        });
        const overlay = {
            ownerDocument: document,
            style: { display: '' },
            children: [] as TestElement[],
            appendChild(child: TestElement) {
                child.parentElement = this as unknown as TestElement;
                this.children.push(child);
                return child;
            },
            insertBefore(child: TestElement, _next: TestElement | null) {
                return this.appendChild(child);
            },
        };
        vi.stubGlobal('HTMLButtonElement', TestButton);
        vi.stubGlobal('HTMLInputElement', TestInput);
        vi.stubGlobal('HTMLSelectElement', TestSelect);
        vi.stubGlobal('HTMLElement', TestElement);
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        const snapshot: AccessibilitySnapshot = {
            controls: [
                {
                    id: 'button',
                    kind: 'button',
                    label: 'Action',
                    disabled: false,
                    hidePointerFocusRing: true,
                    layout: { width: 20, height: 20, visible: true, transform: [1, 0, 0, 1, 0, 0] },
                },
            ],
            order: ['button'],
        };
        bridge.syncAccessibility(snapshot);
        const ring = overlay.children[1];
        const button = overlay.children[2];

        document.dispatchEvent(new Event('pointerdown'));
        document.activeElement = button;
        button.dispatchEvent(new Event('focus'));
        expect(ring.style.display).toBe('none');

        document.dispatchEvent(new Event('keydown'));
        expect(ring.style.display).toBe('block');
        bridge.destroy();
    });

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

    it('does not commit intermediate IME text and keeps composition intact during updates', () => {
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
        const layout = {
            width: 200,
            height: 36,
            visible: true,
            transform: [1, 0, 0, 1, 0, 0] as [number, number, number, number, number, number],
        };
        bridge.mount('input:test', { value: '' }, layout, {
            input,
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        });

        element.dispatchEvent(new Event('compositionstart'));
        element.value = 'ni';
        const composingInput = new Event('input');
        Object.defineProperty(composingInput, 'isComposing', { value: true });
        element.dispatchEvent(composingInput);
        expect(input).not.toHaveBeenCalled();

        bridge.update('input:test', { value: '' }, layout);
        expect(element.value).toBe('ni');

        element.value = '你';
        element.dispatchEvent(new Event('compositionend'));
        expect(input).toHaveBeenCalledOnce();
        expect(input).toHaveBeenLastCalledWith('你', 0);

        bridge.update('input:test', { value: '你' }, layout);
        element.dispatchEvent(new Event('input'));
        expect(input).toHaveBeenCalledOnce();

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
