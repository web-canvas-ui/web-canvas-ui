import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebInputBridge } from '../input-bridge';
import * as textareaLayout from '../components/Input/textarea-layout';
import { canvasFont } from '../components/draw-utils';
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

    it('isolates radio groups belonging to different Canvas instances', () => {
        class Element extends EventTarget {
            style: Record<string, string> = {};
            parentElement: Element | null = null;
            children: Element[] = [];
            setAttribute() {}
            removeAttribute() {}
            appendChild(child: Element) {
                child.parentElement = this;
                this.children.push(child);
                return child;
            }
            insertBefore(child: Element) {
                return this.appendChild(child);
            }
            remove() {}
            get nextElementSibling() {
                return null;
            }
        }
        class Input extends Element {
            name = '';
            type = '';
            checked = false;
        }
        const inputs: Input[] = [];
        const document = Object.assign(new EventTarget(), {
            createElement: (tag: string) => {
                if (tag !== 'input') return new Element();
                const input = new Input();
                inputs.push(input);
                return input;
            },
        });
        vi.stubGlobal('HTMLButtonElement', class extends Element {});
        vi.stubGlobal('HTMLInputElement', Input);
        vi.stubGlobal('HTMLSelectElement', class extends Element {});
        vi.stubGlobal('HTMLElement', Element);
        const makeBridge = () => {
            const overlay = Object.assign(new Element(), { ownerDocument: document });
            return new WebInputBridge(overlay as unknown as HTMLElement);
        };
        const first = makeBridge();
        const second = makeBridge();
        const snapshot: AccessibilitySnapshot = {
            controls: ['a', 'b'].map((id) => ({
                id,
                kind: 'radio',
                group: 'shared',
                label: id,
                disabled: false,
                layout: { width: 20, height: 20, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            })),
            order: ['a', 'b'],
        };
        first.syncAccessibility(snapshot);
        second.syncAccessibility(snapshot);
        expect(inputs[0].name).toBe(inputs[1].name);
        expect(inputs[2].name).toBe(inputs[3].name);
        expect(inputs[0].name).not.toBe(inputs[2].name);
        first.destroy();
        second.destroy();
    });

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
        expect(overlay.children[0]).toHaveProperty(
            'textContent',
            expect.stringContaining('background: var(--canvas-ui-input-focus-border, #1677ff)'),
        );
        expect(overlay.children[0]).toHaveProperty(
            'textContent',
            expect.stringContaining('[data-canvas-ui-pressed-feedback]:not(:disabled):active'),
        );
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

    it('does not focus controls when a dialog opens', () => {
        class TestElement extends EventTarget {
            style: Record<string, string> = {};
            children: TestElement[] = [];
            parentElement: TestElement | null = null;
            focus = vi.fn();

            get nextElementSibling() {
                return null;
            }

            appendChild(child: TestElement) {
                child.parentElement = this;
                this.children.push(child);
                return child;
            }

            insertBefore(child: TestElement) {
                return this.appendChild(child);
            }

            remove() {
                this.parentElement?.children.splice(this.parentElement.children.indexOf(this), 1);
                this.parentElement = null;
            }

            setAttribute() {}
            removeAttribute() {}

            querySelectorAll() {
                return this.children.filter((child) => child instanceof TestButton);
            }
        }
        class TestButton extends TestElement {}
        const document = Object.assign(new EventTarget(), {
            activeElement: null,
            createElement: (tag: string) =>
                tag === 'button' ? new TestButton() : new TestElement(),
        });
        const overlay = Object.assign(new TestElement(), { ownerDocument: document });
        vi.stubGlobal('HTMLButtonElement', TestButton);
        vi.stubGlobal('HTMLInputElement', class extends TestElement {});
        vi.stubGlobal('HTMLSelectElement', class extends TestElement {});
        vi.stubGlobal('HTMLElement', TestElement);
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        bridge.syncAccessibility({
            controls: [
                {
                    id: 'dialog:confirm',
                    kind: 'button',
                    label: 'OK',
                    disabled: false,
                    layout: { width: 80, height: 32, visible: true, transform: [1, 0, 0, 1, 0, 0] },
                },
            ],
            order: ['dialog:confirm'],
            dialog: { id: 'dialog', label: 'Confirm', cancel: vi.fn() },
        });

        const button = overlay.children.find((child) => child instanceof TestButton);
        expect(button?.focus).not.toHaveBeenCalled();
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

    it('reports textarea browser wrapping after edits, scrollbar changes, and font loads', async () => {
        class TestTextarea extends TestInput {
            scrollTop = 0;
            scrollHeight = 96;
            clientHeight = 96;
            clientWidth = 200;
            wrap = '';
        }
        const element = new TestTextarea();
        const fonts = new EventTarget();
        const document = Object.assign(new EventTarget(), {
            activeElement: null,
            createElement: () => element,
            fonts,
        });
        const overlay = {
            ownerDocument: document,
            style: { display: '' },
            appendChild: vi.fn(),
        };
        vi.stubGlobal('document', document);
        vi.stubGlobal('HTMLInputElement', class {});
        vi.stubGlobal('HTMLTextAreaElement', TestTextarea);
        const layout = { lines: [], caret: { row: 0, x: 0 } };
        const measure = vi.spyOn(textareaLayout, 'measureTextareaLayout').mockReturnValue(layout);
        const reported = vi.fn();
        const bridge = new WebInputBridge(overlay as unknown as HTMLElement);
        try {
            bridge.mount(
                'textarea:test',
                { value: 'abc-def', fontSize: 24 },
                { width: 200, height: 96, visible: true, transform: [1, 0, 0, 1, 0, 0] },
                {
                    input: vi.fn(),
                    selection: vi.fn(),
                    focus: vi.fn(),
                    blur: vi.fn(),
                    scroll: vi.fn(),
                    textareaLayout: reported,
                },
            );
            expect(reported).toHaveBeenLastCalledWith({
                text: 'abc-def',
                font: canvasFont(24),
                width: 184,
                cursor: 0,
                layout,
            });
            element.value = 'abc-def-ghi';
            element.clientWidth = 185;
            element.dispatchEvent(new Event('input'));
            expect(reported).toHaveBeenLastCalledWith({
                text: 'abc-def-ghi',
                font: canvasFont(24),
                width: 169,
                cursor: 0,
                layout,
            });
            element.dispatchEvent(new Event('scroll'));
            expect(reported).toHaveBeenCalledTimes(2);
            fonts.dispatchEvent(new Event('loadingdone'));
            await Promise.resolve();
            expect(reported).toHaveBeenCalledTimes(3);
        } finally {
            bridge.destroy();
            measure.mockRestore();
        }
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

    it.each(['input:test', 'glassInput:test'])(
        'keeps composition intact during updates for %s',
        (id) => {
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
            bridge.mount(id, { value: '' }, layout, {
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

            bridge.update(id, { value: '' }, layout);
            expect(element.value).toBe('ni');

            element.value = '你';
            element.dispatchEvent(new Event('compositionend'));
            expect(input).toHaveBeenCalledOnce();
            expect(input).toHaveBeenLastCalledWith('你', 0);

            bridge.update(id, { value: '你' }, layout);
            element.dispatchEvent(new Event('input'));
            expect(input).toHaveBeenCalledOnce();

            bridge.destroy();
        },
    );

    it.each([
        ['input:test', 'text'],
        ['input:test', 'number'],
        ['datePicker:test', 'date'],
    ] as const)('keeps an empty value empty on blur for %s (%s)', (id, type) => {
        const element = new TestInput();
        element.type = type;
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
        bridge.mount(
            id,
            type === 'date' ? { value: '' } : { type, value: '' },
            { width: 200, height: 36, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            { input: vi.fn(), selection: vi.fn(), focus: vi.fn(), blur: vi.fn(), scroll: vi.fn() },
        );
        element.dispatchEvent(new Event('blur'));
        expect(element.value).toBe('');
        bridge.destroy();
    });

    it.each([
        ['input:test', 'text'],
        ['input:test', 'password'],
        ['input:test', 'email'],
        ['input:test', 'number'],
        ['glassInput:test', 'text'],
        ['glassInput:test', 'email'],
        ['glassInput:test', 'number'],
    ] as const)(
        'uses the native caret and reports horizontal scrolling for %s (%s)',
        (id, type) => {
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
            bridge.mount(id, { type, color: '#123456' }, layout, events);
            expect(element.style).toMatchObject({ opacity: '1', caretColor: '#123456' });
            expect(nativeCaret).toHaveBeenLastCalledWith(true);
            element.scrollLeft = 25;
            element.dispatchEvent(new Event('scroll'));
            expect(horizontalScroll).toHaveBeenLastCalledWith(25);
            bridge.update(id, { type: 'text' }, layout);
            expect(element.style).toMatchObject({
                opacity: '1',
                caretColor: 'var(--canvas-ui-input-color, #333)',
            });
            expect(nativeCaret).toHaveBeenLastCalledWith(true);
            element.scrollLeft = 10;
            element.dispatchEvent(new Event('scroll'));
            expect(horizontalScroll).toHaveBeenLastCalledWith(10);
            Object.defineProperty(element, 'selectionStart', { get: () => null });
            bridge.update(id, { type: 'text' }, layout);
            expect(nativeCaret).toHaveBeenLastCalledWith(true);
            expect(element.style.opacity).toBe('1');
            element.value = '-  abc';
            element.scrollLeft = 12;
            element.dispatchEvent(new Event('input'));
            expect(horizontalScroll).toHaveBeenLastCalledWith(12);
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
