import * as angular from '@angular/core';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import canvasSource from '../angular/Canvas.ts?raw';
import directivesSource from '../angular/node-directives.ts?raw';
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
    '../input-bridge': {},
    './node-directives': directives,
});
const Canvas = canvasModule.Canvas as new () => {
    compileFrom: (parent: ParentNode) => VNode[];
};
const { Button, Group, Rect, Text } = directives as Record<
    'Button' | 'Group' | 'Rect' | 'Text',
    new (ref: angular.ElementRef<HTMLElement>) => { text?: string }
>;

describe('Angular leaf click bindings', () => {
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
}

function text(value: string): TestNode {
    return { nodeType: 3, nodeValue: value };
}

function comment(): TestNode {
    return { nodeType: 8, nodeValue: 'angular anchor' };
}

function element(...childNodes: TestNode[]): TestNode {
    return { nodeType: 1, childNodes };
}

function attach<T>(node: TestNode, Directive: new (ref: angular.ElementRef<HTMLElement>) => T): T {
    return new Directive(new angular.ElementRef(node as unknown as HTMLElement));
}

function compile(parent: TestNode): VNode[] {
    return new Canvas().compileFrom(parent as unknown as ParentNode);
}

describe('Angular leaf children', () => {
    beforeEach(() => {
        vi.stubGlobal('Node', { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8 });
    });

    describe('Angular form components', () => {
        afterEach(() => vi.unstubAllGlobals());

        it('compiles nested form fields and forwards submit events', () => {
            vi.stubGlobal('Node', { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8 });
            const Form = directives.Form as new (ref: angular.ElementRef<HTMLElement>) => {
                formSubmit: angular.EventEmitter<Record<string, string>>;
                getProps(): Record<string, unknown>;
            };
            const FormItem = directives.FormItem as new (ref: angular.ElementRef<HTMLElement>) => {
                name?: string;
            };
            const Input = directives.Input as new (ref: angular.ElementRef<HTMLElement>) => object;
            const inputNode = element();
            const itemNode = element(inputNode);
            const formNode = element(itemNode);
            attach(inputNode, Input);
            attach(itemNode, FormItem).name = 'email';
            const form = attach(formNode, Form);
            const listener = vi.fn();
            form.formSubmit.subscribe(listener);
            const compiled = compile(element(formNode));
            expect(compiled[0].children[0].children[0].type).toBe('input');
            (form.getProps().onSubmit as (values: Record<string, string>) => void)({
                email: 'a@b',
            });
            expect(listener).toHaveBeenCalledWith({ email: 'a@b' });
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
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
        attach(node, Button);
        const canvas = new Canvas() as unknown as {
            sourceRef: angular.ElementRef<HTMLElement>;
            engine: { update: (children: VNode[]) => void };
            ngAfterContentChecked: () => void;
        };
        const update = vi.fn();
        canvas.sourceRef = new angular.ElementRef(element(node) as unknown as HTMLElement);
        canvas.engine = { update };
        canvas.ngAfterContentChecked();
        dynamic.nodeValue = 'second';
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
