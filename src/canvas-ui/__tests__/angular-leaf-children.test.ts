import * as angular from '@angular/core';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import canvasSource from '../angular/Canvas.ts?raw';
import directivesSource from '../angular/node-directives.ts?raw';
import { isButtonKind } from '../components/shared';
import { reuseVirtualGrids } from '../engine/vnodes';
import type { VNode } from '../types';

// Vitest's Node transform preserves Angular's decorators, which Node cannot execute.
function loadAngularFile(
    source: string,
    imports: Record<string, unknown>,
): Record<string, unknown> {
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            experimentalDecorators: true,
        },
    });
    const exports: Record<string, unknown> = {};
    const requireModule = (name: string): unknown => {
        if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
        return imports[name];
    };
    new Function('require', 'exports', outputText)(requireModule, exports);
    return exports;
}

const directives = loadAngularFile(directivesSource, { '@angular/core': angular });
const canvasModule = loadAngularFile(canvasSource, {
    '@angular/core': angular,
    '../engine': {},
    '../canvas-handle': {},
    '../worker/client': { WorkerCanvasEngine: class {} },
    '../engine/vnodes': { reuseVirtualGrids },
    './node-directives': directives,
    '../components/shared': { isButtonKind },
});
const Canvas = canvasModule.Canvas as new (
    zone: Pick<angular.NgZone, 'run' | 'runOutsideAngular'>,
    changeDetector: Pick<angular.ChangeDetectorRef, 'markForCheck'>,
) => {
    compileFrom: (parent: ParentNode) => VNode[];
};
const zone = {
    run: <T>(fn: () => T): T => fn(),
    runOutsideAngular: <T>(fn: () => T): T => fn(),
};
const changeDetector = { markForCheck: vi.fn() };
const { Button, Group, Rect, Text } = directives as Record<
    'Button' | 'Group' | 'Rect' | 'Text',
    new (ref: angular.ElementRef<HTMLElement>) => { text?: string }
>;

describe('Angular pointer movement', () => {
    it('avoids change detection for hover while retaining drag and event callbacks', () => {
        const run = vi.fn();
        const runOutsideAngular = vi.fn();
        const markForCheck = vi.fn();
        const testZone = {
            run: <T>(fn: () => T): T => {
                run();
                return fn();
            },
            runOutsideAngular: <T>(fn: () => T): T => {
                runOutsideAngular();
                return fn();
            },
        };
        const canvas = new Canvas(testZone, { markForCheck }) as unknown as {
            canvasRef: { nativeElement: EventTarget };
            initializeEngine(): void;
            disposeEngine(): void;
            applyContainerStyle(): void;
            pointerMove(event: Event): void;
            onEvent?: () => void;
            ngAfterViewInit(): void;
            ngOnDestroy(): void;
        };
        const element = new EventTarget();
        canvas.canvasRef = { nativeElement: element };
        canvas.initializeEngine = vi.fn();
        canvas.disposeEngine = vi.fn();
        canvas.applyContainerStyle = vi.fn();
        canvas.pointerMove = vi.fn();
        canvas.ngAfterViewInit();
        expect(runOutsideAngular).toHaveBeenCalledOnce();

        const hover = Object.assign(new Event('pointermove'), { buttons: 0 });
        element.dispatchEvent(hover);
        expect(canvas.pointerMove).toHaveBeenCalledWith(hover);
        expect(run).not.toHaveBeenCalled();
        expect(markForCheck).not.toHaveBeenCalled();

        const drag = Object.assign(new Event('pointermove'), { buttons: 1 });
        element.dispatchEvent(drag);
        expect(canvas.pointerMove).toHaveBeenCalledWith(drag);
        expect(run).toHaveBeenCalledTimes(1);
        expect(markForCheck).toHaveBeenCalledTimes(1);

        canvas.onEvent = vi.fn();
        element.dispatchEvent(hover);
        expect(run).toHaveBeenCalledTimes(2);
        expect(markForCheck).toHaveBeenCalledTimes(2);

        canvas.ngOnDestroy();
        element.dispatchEvent(hover);
        expect(canvas.pointerMove).toHaveBeenCalledTimes(3);
    });
});

describe('Angular leaf click bindings', () => {
    it('forwards assigned inputs, including falsy values and later updates', () => {
        const Directive = directives.Rect as new (ref: angular.ElementRef<HTMLElement>) => {
            key?: string | number;
            width?: number;
            visible?: boolean;
            color?: string;
            getProps(): Record<string, unknown>;
        };
        const rect = new Directive(new angular.ElementRef({} as HTMLElement));
        rect.key = 0;
        rect.width = 0;
        rect.visible = false;
        rect.color = '';
        expect(rect.getProps()).toMatchObject({ key: '0', width: 0, visible: false, color: '' });
        rect.width = 12;
        rect.color = undefined;
        expect(rect.getProps()).toMatchObject({ width: 12, visible: false });
        expect(rect.getProps()).not.toHaveProperty('color');
    });

    it('passes the Table compact input through to its props', () => {
        const Table = directives.Table as new (ref: angular.ElementRef<HTMLElement>) => {
            compact?: boolean;
            getProps(): Record<string, unknown>;
        };
        const table = new Table(new angular.ElementRef({} as HTMLElement));
        table.compact = true;
        expect(table.getProps().compact).toBe(true);
    });

    it('forwards character combat, swing, and weapon inputs', () => {
        const Character = directives.Character as new (ref: angular.ElementRef<HTMLElement>) => {
            combat?: boolean;
            animation?: { action: number; trigger: number };
            weapons?: { style: 'single_weapon' | 'two_handed_spear'; right: { src: string; width: number; height: number } };
            getProps(): Record<string, unknown>;
        };
        const character = new Character(new angular.ElementRef({} as HTMLElement));
        const animation = { action: 1, trigger: 1 };
        const weapons = { style: 'single_weapon' as const, right: { src: 'sword.png', width: 28, height: 96 } };
        character.combat = false;
        character.animation = animation;
        character.weapons = weapons;
        expect(character.getProps()).toMatchObject({
            combat: false,
            animation,
            weapons,
        });
        character.combat = true;
        character.weapons = { ...weapons, style: 'two_handed_spear' };
        expect(character.getProps().combat).toBe(true);
        expect(character.getProps().weapons).toMatchObject({ style: 'two_handed_spear' });
    });

    it.each(['Text', 'Image', 'Icon'])(
        'exposes a click callback only while %s has a listener or input',
        (name) => {
            const Directive = directives[name] as new (ref: angular.ElementRef<HTMLElement>) => {
                onClick?: () => void;
                click: angular.EventEmitter<void>;
                getProps(): Record<string, unknown>;
            };
            const directive = new Directive(new angular.ElementRef({} as HTMLElement));
            expect(directive.getProps().onClick).toBeUndefined();
            const listener = vi.fn();
            const callback = vi.fn();
            const subscription = directive.click.subscribe(listener);
            const dispatch = directive.getProps().onClick;
            expect(dispatch).toBeTypeOf('function');
            (dispatch as () => void)();
            expect(listener).toHaveBeenCalledOnce();
            directive.onClick = callback;
            (directive.getProps().onClick as () => void)();
            expect(callback).toHaveBeenCalledOnce();
            expect(listener).toHaveBeenCalledTimes(2);
            subscription.unsubscribe();
            directive.onClick = undefined;
            expect(directive.getProps().onClick).toBeUndefined();
            directive.onClick = listener;
            expect(directive.getProps().onClick).toBeTypeOf('function');
        },
    );
});

interface TestNode {
    nodeType: number;
    nodeValue?: string;
    childNodes?: TestNode[];
    parentNode?: TestNode;
    readonly textContent?: string;
}

function text(value: string): TestNode {
    return { nodeType: 3, nodeValue: value };
}

function comment(): TestNode {
    return { nodeType: 8, nodeValue: 'angular anchor' };
}

function element(...childNodes: TestNode[]): TestNode {
    const node: TestNode = {
        nodeType: 1,
        childNodes,
        get textContent() {
            return this.childNodes
                ?.map((child) => child.nodeValue ?? child.textContent ?? '')
                .join('');
        },
    };
    for (const child of childNodes) child.parentNode = node;
    return node;
}

function attach<T>(node: TestNode, Directive: new (ref: angular.ElementRef<HTMLElement>) => T): T {
    return new Directive(new angular.ElementRef(node as unknown as HTMLElement));
}

function compile(parent: TestNode): VNode[] {
    return new Canvas(zone, changeDetector).compileFrom(parent as unknown as ParentNode);
}

describe('Angular leaf children', () => {
    beforeEach(() => {
        vi.stubGlobal('Node', { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8 });
    });

    it('passes Switch state labels to the shared component', () => {
        const Switch = directives.Switch as new (ref: angular.ElementRef<HTMLElement>) => {
            onText: string;
            offText: string;
            onIcon: string;
            offIcon: string;
        };
        const switchNode = element();
        const control = attach(switchNode, Switch);
        control.onText = '开';
        control.offText = '关';
        control.onIcon = 'check';
        control.offIcon = 'close';
        expect(compile(element(switchNode))[0].props).toMatchObject({
            onText: '开',
            offText: '关',
            onIcon: 'check',
            offIcon: 'close',
        });
    });

    it('reuses unchanged virtual grids and invalidates their layout when content changes', () => {
        const gridNode = element();
        const textNode = element();
        gridNode.childNodes = [textNode];
        textNode.parentNode = gridNode;
        const Grid = directives.Grid as new (ref: angular.ElementRef<HTMLElement>) => {
            virtual: boolean;
        };
        const grid = attach(gridNode, Grid);
        grid.virtual = true;
        const label = attach(textNode, Text);
        label.text = 'first';
        const update = vi.fn();
        const canvas = new Canvas(zone, changeDetector) as unknown as {
            engine: { update: typeof update };
            sourceRef: { nativeElement: TestNode };
            ngAfterContentChecked(): void;
        };
        canvas.engine = { update };
        canvas.sourceRef = { nativeElement: element(gridNode) };
        canvas.ngAfterContentChecked();
        const first = (update.mock.lastCall?.[0] as VNode[])[0];
        canvas.ngAfterContentChecked();
        expect((update.mock.lastCall?.[0] as VNode[])[0]).toBe(first);
        label.text = 'second';
        (label as typeof label & { ngOnChanges(): void }).ngOnChanges();
        canvas.ngAfterContentChecked();
        const changed = (update.mock.lastCall?.[0] as VNode[])[0];
        expect(changed.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(changed.children[0].props.text).toBe('second');
    });

    it('compiles GlassInput and emits value changes', () => {
        const Directive = directives.GlassInput as new (ref: angular.ElementRef<HTMLElement>) => {
            placeholder: string;
            valueChange: angular.EventEmitter<string>;
            dispatchChange: (value: string) => void;
        };
        const inputNode = element();
        const control = attach(inputNode, Directive);
        control.placeholder = 'Name';
        const changed = vi.fn();
        control.valueChange.subscribe(changed);
        expect(compile(element(inputNode))[0]).toMatchObject({
            type: 'glassInput',
            props: { placeholder: 'Name' },
        });
        control.dispatchChange('Ada');
        expect(changed).toHaveBeenCalledExactlyOnceWith('Ada');
    });

    it.each([
        ['GlassRadio', 'glassRadio', 'B'],
        ['GlassCheckbox', 'glassCheckbox', ['A', 'B']],
    ] as const)('compiles %s and emits selection changes', (name, kind, value) => {
        const Directive = directives[name] as new (ref: angular.ElementRef<HTMLElement>) => {
            options: string[];
            change: angular.EventEmitter<string | string[]>;
            dispatchChange: (value: string | string[]) => void;
        };
        const choiceNode = element();
        const control = attach(choiceNode, Directive);
        control.options = ['A', 'B'];
        const changed = vi.fn();
        control.change.subscribe(changed);
        expect(compile(element(choiceNode))[0]).toMatchObject({
            type: kind,
            props: { options: ['A', 'B'] },
        });
        control.dispatchChange(typeof value === 'string' ? value : [...value]);
        expect(changed).toHaveBeenCalledExactlyOnceWith(value);
    });

    it('compiles GlassSwitch and emits checked changes', () => {
        const GlassSwitch = directives.GlassSwitch as new (
            ref: angular.ElementRef<HTMLElement>,
        ) => {
            checked: boolean;
            checkedChange: angular.EventEmitter<boolean>;
            dispatchChange: (value: boolean) => void;
        };
        const switchNode = element();
        const control = attach(switchNode, GlassSwitch);
        control.checked = false;
        const changed = vi.fn();
        control.checkedChange.subscribe(changed);
        expect(compile(element(switchNode))[0]).toMatchObject({
            type: 'glassSwitch',
            props: { checked: false },
        });
        control.dispatchChange(true);
        expect(changed).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('compiles GlassSlider and emits numeric value changes', () => {
        const GlassSlider = directives.GlassSlider as new (
            ref: angular.ElementRef<HTMLElement>,
        ) => {
            min: number;
            valueChange: angular.EventEmitter<number>;
            dispatchChange: (value: number) => void;
        };
        const sliderNode = element();
        const slider = attach(sliderNode, GlassSlider);
        slider.min = 10;
        const changed = vi.fn();
        slider.valueChange.subscribe(changed);
        expect(compile(element(sliderNode))[0]).toMatchObject({
            type: 'glassSlider',
            props: { min: 10 },
        });
        slider.dispatchChange(30);
        expect(changed).toHaveBeenCalledExactlyOnceWith(30);
    });

    it('compiles GlassCard and its nested components', () => {
        const GlassCard = directives.GlassCard as new (ref: angular.ElementRef<HTMLElement>) => {
            width?: number;
        };
        const child = element();
        attach(child, Rect);
        const parent = element(child);
        const card = attach(parent, GlassCard);
        card.width = 200;
        expect(compile(element(parent))).toMatchObject([
            { type: 'glassCard', props: { width: 200 }, children: [{ type: 'rect' }] },
        ]);
    });

    it('compiles GlassTabs and forwards its selected value', () => {
        const GlassTabs = directives.GlassTabs as new (ref: angular.ElementRef<HTMLElement>) => {
            options: string[];
            activeColor: string;
            fontWeight: 'normal' | 'bold';
            valueChange: angular.EventEmitter<string>;
            dispatchChange: (value: string) => void;
        };
        const tabsNode = element();
        const tabs = attach(tabsNode, GlassTabs);
        tabs.options = ['Day', 'Week'];
        tabs.activeColor = '#722ed1';
        tabs.fontWeight = 'bold';
        const changed = vi.fn();
        tabs.valueChange.subscribe(changed);
        expect(compile(element(tabsNode))[0]).toMatchObject({
            type: 'glassTabs',
            props: { options: ['Day', 'Week'], activeColor: '#722ed1', fontWeight: 'bold' },
        });
        tabs.dispatchChange('Week');
        expect(changed).toHaveBeenCalledExactlyOnceWith('Week');
    });

    it('compiles GlassButton labels and rejects nested components', () => {
        const GlassButton = directives.GlassButton as new (
            ref: angular.ElementRef<HTMLElement>,
        ) => { text?: string };
        const buttonNode = element(text('Save'));
        const button = attach(buttonNode, GlassButton);
        expect(compile(element(buttonNode))[0]).toMatchObject({
            type: 'glassButton',
            props: { text: 'Save' },
        });
        button.text = 'Override';
        expect(compile(element(buttonNode))[0].props.text).toBe('Override');
        const invalid = element(element());
        attach(invalid, GlassButton);
        expect(() => compile(element(invalid))).toThrow('GlassButton');
    });

    it('compiles table selection and pagination events with their complete values', () => {
        const Table = directives.Table as new (ref: angular.ElementRef<HTMLElement>) => {
            columns: Array<{ key: string; title: string; width: number }>;
            rows: Array<{ key: string; name: string }>;
            borderColor: string;
            borderWidth: number;
            showRowBorder: boolean;
            showVerticalBorder: boolean;
            selectionChange: angular.EventEmitter<string[]>;
        };
        const Pagination = directives.Pagination as new (ref: angular.ElementRef<HTMLElement>) => {
            total: number;
            pageSize: number;
            currentChange: angular.EventEmitter<number>;
            pageSizeChange: angular.EventEmitter<number>;
            pageChange: angular.EventEmitter<{ page: number; pageSize: number }>;
        };
        const tableNode = element();
        const table = attach(tableNode, Table);
        table.columns = [{ key: 'name', title: 'Name', width: 100 }];
        table.rows = [{ key: 'a', name: 'Alice' }];
        table.borderColor = '#123456';
        table.borderWidth = 3;
        table.showRowBorder = true;
        table.showVerticalBorder = false;
        const selected = vi.fn();
        table.selectionChange.subscribe(selected);
        const paginationNode = element();
        const pagination = attach(paginationNode, Pagination);
        pagination.total = 100;
        pagination.pageSize = 10;
        const current = vi.fn();
        const size = vi.fn();
        const page = vi.fn();
        pagination.currentChange.subscribe(current);
        pagination.pageSizeChange.subscribe(size);
        pagination.pageChange.subscribe(page);
        const [tableVNode, paginationVNode] = compile(element(tableNode, paginationNode));
        expect(tableVNode).toMatchObject({
            type: 'table',
            props: {
                columns: table.columns,
                rows: table.rows,
                borderColor: '#123456',
                borderWidth: 3,
                showRowBorder: true,
                showVerticalBorder: false,
            },
        });
        expect(paginationVNode).toMatchObject({ type: 'pagination', props: { total: 100 } });
        (tableVNode.props.onSelectionChange as (keys: string[]) => void)(['a']);
        (paginationVNode.props.onPageSizeChange as (value: number) => void)(20);
        (paginationVNode.props.onChange as (page: number, pageSize: number) => void)(1, 20);
        expect(selected).toHaveBeenCalledWith(['a']);
        expect(size).toHaveBeenCalledWith(20);
        expect(current).toHaveBeenCalledWith(1);
        expect(page).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
    });

    it('compiles Stack with its children and layout inputs', () => {
        const Stack = directives.Stack as new (ref: angular.ElementRef<HTMLElement>) => {
            direction?: string;
            align?: string;
            gap?: number;
        };
        const child = element();
        attach(child, Rect);
        const container = element(child);
        const stack = attach(container, Stack);
        stack.direction = 'horizontal';
        stack.align = 'center';
        stack.gap = 8;
        expect(compile(element(container))[0]).toMatchObject({
            type: 'stack',
            props: { direction: 'horizontal', align: 'center', gap: 8 },
            children: [{ type: 'rect' }],
        });
    });

    it('compiles Flex, wrapping and child sizing inputs', () => {
        const Flex = directives.Flex as new (ref: angular.ElementRef<HTMLElement>) => {
            width?: number;
            wrap?: boolean;
        };
        const child = element();
        const rect = attach(child, Rect) as { flexGrow?: number };
        rect.flexGrow = 1;
        const container = element(child);
        const flex = attach(container, Flex);
        flex.width = 200;
        flex.wrap = true;
        expect(compile(element(container))[0]).toMatchObject({
            type: 'flex',
            props: { width: 200, wrap: true },
            children: [{ type: 'rect', props: { flexGrow: 1 } }],
        });
    });

    it('compiles InputNumber and forwards nullable value changes', () => {
        const InputNumber = directives.InputNumber as new (
            ref: angular.ElementRef<HTMLElement>,
        ) => {
            value?: number | null;
            step?: number;
            valueChange: angular.EventEmitter<number | string | null>;
        };
        const input = element();
        const directive = attach(input, InputNumber);
        directive.value = null;
        directive.step = 0.5;
        const change = vi.fn();
        directive.valueChange.subscribe(change);
        const compiled = compile(element(input))[0];
        expect(compiled).toMatchObject({ type: 'inputNumber', props: { value: null, step: 0.5 } });
        const callback = compiled.props.onChange as (value: number | null) => void;
        callback(1.5);
        callback(null);
        expect(change.mock.calls).toEqual([[1.5], [null]]);
    });

    it('compiles Alert props and forwards its close event', () => {
        const Alert = directives.Alert as new (ref: angular.ElementRef<HTMLElement>) => {
            title?: string;
            closable?: boolean;
            closeLabel?: string;
            onClose?: () => void;
            close: angular.EventEmitter<void>;
        };
        const alertNode = element();
        const alert = attach(alertNode, Alert);
        alert.title = 'Saved';
        alert.closable = true;
        alert.closeLabel = 'Dismiss';
        const callback = vi.fn();
        const listener = vi.fn();
        alert.onClose = callback;
        alert.close.subscribe(listener);
        const tree = compile(element(alertNode));
        expect(tree[0]).toMatchObject({
            type: 'alert',
            props: { title: 'Saved', closable: true, closeLabel: 'Dismiss' },
        });
        (tree[0].props.onClose as () => void)();
        expect(callback).toHaveBeenCalledOnce();
        expect(listener).toHaveBeenCalledOnce();
    });

    it('compiles popover children and forwards visibility changes', () => {
        const Popover = directives.Popover as new (ref: angular.ElementRef<HTMLElement>) => {
            openChange: angular.EventEmitter<boolean>;
            onOpenChange?: (open: boolean) => void;
            getProps(): Record<string, unknown>;
        };
        const Content = directives.PopoverContent as new (ref: angular.ElementRef<HTMLElement>) => {
            width?: number;
            height?: number;
        };
        const trigger = element(text('Open'));
        const content = element();
        const wrapper = element(trigger, content);
        attach(trigger, Button);
        const panel = attach(content, Content);
        panel.width = 120;
        panel.height = 80;
        const popover = attach(wrapper, Popover);
        const callback = vi.fn();
        const listener = vi.fn();
        popover.onOpenChange = callback;
        popover.openChange.subscribe(listener);
        const tree = compile(element(wrapper));
        expect(tree[0].children.map((node) => node.type)).toEqual(['button', 'popoverContent']);
        (tree[0].props.onOpenChange as (open: boolean) => void)(true);
        expect(callback).toHaveBeenCalledWith(true);
        expect(listener).toHaveBeenCalledWith(true);
    });

    describe('Angular form components', () => {
        afterEach(() => vi.unstubAllGlobals());

        it('compiles nested form fields and forwards submit events', () => {
            vi.stubGlobal('Node', { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8 });
            const Form = directives.Form as new (ref: angular.ElementRef<HTMLElement>) => {
                formSubmit: angular.EventEmitter<unknown>;
                getProps(): Record<string, unknown>;
            };
            const FormItem = directives.FormItem as new (ref: angular.ElementRef<HTMLElement>) => {
                name?: string;
            };
            const Input = directives.Input as new (ref: angular.ElementRef<HTMLElement>) => {
                formItemControl?: boolean;
            };
            const inputNode = element();
            const itemNode = element(inputNode);
            const formNode = element(itemNode);
            attach(inputNode, Input).formItemControl = true;
            attach(itemNode, FormItem).name = 'email';
            const form = attach(formNode, Form);
            const listener = vi.fn();
            form.formSubmit.subscribe(listener);
            const compiled = compile(element(formNode));
            expect(compiled[0].children[0].children[0].type).toBe('input');
            expect(compiled[0].children[0].children[0].props.formItemControl).toBe(true);
            (form.getProps().onSubmit as (values: Record<string, string>) => void)({
                email: 'a@b',
            });

            expect(listener).toHaveBeenCalledWith({ email: 'a@b' });
            (
                form.getProps().onSubmit as (
                    values: Record<string, string>,
                    errors: Record<string, string>,
                ) => void
            )({ email: '' }, { email: 'Required' });
            expect(listener).toHaveBeenLastCalledWith({
                values: { email: '' },
                errors: { email: 'Required' },
            });
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('compiles a ScrollView and forwards its content height', () => {
        const ScrollView = directives.ScrollView as new (ref: angular.ElementRef<HTMLElement>) => {
            contentHeight?: number;
        };
        const container = element(element());
        const directive = attach(container, ScrollView);
        directive.contentHeight = 300;
        attach(container.childNodes![0], Rect);
        const tree = compile(element(container));
        expect(tree[0]).toMatchObject({
            type: 'scrollView',
            props: { contentHeight: 300 },
            children: [{ type: 'rect' }],
        });
    });

    it('accepts a Text prop but rejects nonempty text and elements even with that prop', () => {
        const node = element(text(' \n '), comment());
        const directive = attach(node, Text);
        directive.text = 'hello';
        expect(compile(element(node))[0].props.text).toBe('hello');
        node.childNodes?.push(text('dynamic'));
        expect(() => compile(element(node))).toThrow('Use the text prop instead');
        node.childNodes = [element()];
        expect(() => compile(element(node))).toThrow('does not accept children');
    });

    it('rejects text and elements on other leaves while ignoring whitespace and comments', () => {
        const node = element(text(' \n '), comment());
        attach(node, Rect);
        expect(compile(element(node))[0].children).toEqual([]);
        node.childNodes?.push(text('content'));
        expect(() => compile(element(node))).toThrow('<rect> does not accept children');
        node.childNodes = [element()];
        expect(() => compile(element(node))).toThrow('<rect> does not accept children');
    });

    it('keeps Button text and updates dynamically while the text prop takes precedence', () => {
        const dynamic = text('world');
        const node = element(text('Hello '), comment(), dynamic, text('!'));
        const directive = attach(node, Button);
        expect(compile(element(node))[0].props.text).toBe('Hello world!');
        dynamic.nodeValue = 'Angular';
        expect(compile(element(node))[0].props.text).toBe('Hello Angular!');
        directive.text = '';
        expect(compile(element(node))[0].props.text).toBe('');
        directive.text = 'explicit';
        expect(compile(element(node))[0].props.text).toBe('explicit');
        const child = element();
        attach(child, Rect);
        node.childNodes?.push(child);
        expect(() => compile(element(node))).toThrow('<Button> accepts only text children');
    });

    it('recompiles dynamic text during content checks', () => {
        const dynamic = text('first');
        const node = element(dynamic);
        const button = attach(node, Button) as { ngDoCheck(): void };
        const canvas = new Canvas(zone, changeDetector) as unknown as {
            sourceRef: angular.ElementRef<HTMLElement>;
            engine: { update: (children: VNode[]) => void };
            ngAfterContentChecked: () => void;
        };
        const update = vi.fn();
        canvas.sourceRef = new angular.ElementRef(element(node) as unknown as HTMLElement);
        canvas.engine = { update };
        button.ngDoCheck();
        canvas.ngAfterContentChecked();
        dynamic.nodeValue = 'second';
        button.ngDoCheck();
        canvas.ngAfterContentChecked();
        expect(update.mock.calls[0][0][0].props.text).toBe('first');
        expect(update.mock.calls[1][0][0].props.text).toBe('second');
    });

    it('preserves container children and discovers nodes through ordinary wrappers', () => {
        const leaf = element();
        attach(leaf, Rect);
        const container = element(text('\n'), comment(), element(leaf));
        attach(container, Group);
        const compiled = compile(element(container));
        expect(compiled[0].children.map((child) => child.type)).toEqual(['rect']);
    });
});
