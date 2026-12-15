import React, { useEffect, useMemo, useReducer, useRef } from 'react';
import { attachForm, disposeForm, prepareForm, type FormState } from '../engine/forms';
import type { ComponentKind, VNode } from '../types';
import { compileChildren, kindSymbol, type MarkedComponent } from './components/shared';
import { Text } from './components/Text';

type Element = React.ReactElement<Record<string, unknown>>;

function equivalentChildren(left: React.ReactNode, right: React.ReactNode): boolean {
    if (Object.is(left, right)) return true;
    if (Array.isArray(left) && Array.isArray(right))
        return (
            left.length === right.length &&
            left.every((child, index) => equivalentChildren(child, right[index]))
        );
    if (!React.isValidElement(left) || !React.isValidElement(right)) return false;
    if (left.type !== right.type || left.key !== right.key) return false;
    const leftProps = left.props as Record<string, unknown>;
    const rightProps = right.props as Record<string, unknown>;
    const keys = Object.keys(leftProps);
    return (
        keys.length === Object.keys(rightProps).length &&
        keys.every(
            (key) =>
                Object.hasOwn(rightProps, key) &&
                (key === 'children'
                    ? equivalentChildren(
                          leftProps[key] as React.ReactNode,
                          rightProps[key] as React.ReactNode,
                      )
                    : (leftProps[key] === null || typeof leftProps[key] !== 'object') &&
                      Object.is(leftProps[key], rightProps[key])),
        )
    );
}

export function reuseNativeVirtualGrids(
    current: React.ReactNode,
    previous: React.ReactNode,
): React.ReactNode {
    if (Array.isArray(current)) {
        if (!Array.isArray(previous)) return current;
        const children = current.map((child, index) =>
            reuseNativeVirtualGrids(child, previous[index]),
        );
        return children.every((child, index) => child === current[index]) ? current : children;
    }
    if (!React.isValidElement(current) || !React.isValidElement(previous)) return current;
    if (current.type !== previous.type || current.key !== previous.key) return current;
    const element = current as Element;
    const old = previous as Element;
    const children = element.props.children as React.ReactNode;
    const oldChildren = old.props.children as React.ReactNode;
    const kind = (element.type as MarkedComponent<unknown>)[kindSymbol];
    if (
        kind === 'grid' &&
        element.props.virtual === true &&
        equivalentChildren(children, oldChildren)
    )
        return React.cloneElement(element, {}, oldChildren);
    if (children === undefined) return current;
    const nextChildren = reuseNativeVirtualGrids(children, oldChildren);
    return nextChildren === children ? current : React.cloneElement(element, {}, nextChildren);
}

/**
 * Adapt the native React tree to the shared form preparation pass before layout
 * flattens Form and FormItem containers.
 */
export class NativeForms {
    private readonly refresh: () => void;
    private readonly formDescendants = new WeakMap<React.ReactElement, boolean>();
    private readonly state = {
        forms: new Map<string, FormState>(),
        activeFormKeys: new Set<string>(),
    };

    constructor(refresh: () => void) {
        this.refresh = refresh;
    }

    private containsForm(element: React.ReactElement): boolean {
        const cached = this.formDescendants.get(element);
        if (cached !== undefined) return cached;
        const kind = (element.type as MarkedComponent<unknown>)[kindSymbol];
        let found = kind === 'form';
        if (!found) {
            const props = element.props as { children?: React.ReactNode };
            React.Children.forEach(props.children, (child) => {
                if (!found && React.isValidElement(child)) found = this.containsForm(child);
            });
        }
        this.formDescendants.set(element, found);
        return found;
    }

    prepare(children: React.ReactNode): React.ReactNode {
        this.state.activeFormKeys.clear();
        const source = new Map<number, Element>();
        let nextId = 0;
        const toNodes = (input: React.ReactNode): VNode[] => {
            const result: VNode[] = [];
            React.Children.forEach(input, (child) => {
                if (!React.isValidElement(child)) return;
                if (child.type === React.Fragment) {
                    result.push(
                        ...toNodes((child.props as { children?: React.ReactNode }).children),
                    );
                    return;
                }
                const element = child as Element;
                const kind = (element.type as MarkedComponent<unknown>)[kindSymbol];
                if (!kind) throw new Error('Unsupported component inside <Canvas>.');
                const id = nextId++;
                source.set(id, element);
                const { children: nested, ...props } = element.props;
                result.push({
                    type: kind as ComponentKind,
                    key: element.key === null ? null : String(element.key),
                    props: { ...props, _nativeFormSource: id },
                    children: toNodes(nested as React.ReactNode),
                });
            });
            return result;
        };
        const fromNode = (node: VNode): React.ReactNode => {
            const { _nativeFormSource, ...props } = node.props;
            const element = source.get(_nativeFormSource as number);
            if (!element) {
                return node.type === 'text'
                    ? React.createElement(Text, { ...props, key: node.key })
                    : null;
            }
            const children = node.children.map(fromNode);
            return node.children.length ||
                React.Children.toArray(element.props.children as React.ReactNode).some(
                    React.isValidElement,
                )
                ? React.cloneElement(element, props, ...children)
                : React.cloneElement(element, props);
        };
        const visit = (input: React.ReactNode, path: string): React.ReactNode =>
            React.Children.map(input, (child, index) => {
                if (!React.isValidElement(child)) return child;
                if (!this.containsForm(child)) return child;
                const element = child as Element;
                const kind = (element.type as MarkedComponent<unknown>)[kindSymbol];
                const childPath = JSON.stringify([path, element.key ?? index, kind ?? 'fragment']);
                if (kind === 'form') {
                    const [vnode] = toNodes(element);
                    const nodes = prepareForm(
                        { refreshVirtualGrids: this.refresh },
                        this.state,
                        vnode,
                        childPath,
                    );
                    return React.cloneElement(element, {}, ...nodes.map(fromNode));
                }
                if (element.props.children === undefined) return element;
                return React.cloneElement(
                    element,
                    {},
                    visit(element.props.children as React.ReactNode, childPath),
                );
            });
        return visit(children, 'canvas');
    }

    commit(): void {
        for (const [key, form] of this.state.forms) {
            if (!this.state.activeFormKeys.has(key)) {
                disposeForm(form);
                this.state.forms.delete(key);
            } else if (form.attachedController !== form.controller) {
                disposeForm(form);
            }
        }
        this.state.forms.forEach(attachForm);
    }

    dispose(): void {
        this.state.forms.forEach((form) => {
            form.revision++;
            disposeForm(form);
        });
    }
}

export function useNativeForms(children: React.ReactNode) {
    const [version, refresh] = useReducer((value: number) => value + 1, 0);
    const forms = useRef<NativeForms | null>(null);
    if (!forms.current) forms.current = new NativeForms(refresh);
    const manager = forms.current;
    const committedChildren = useRef<React.ReactNode>(null);
    const scene = useMemo(() => {
        const prepared = reuseNativeVirtualGrids(
            manager.prepare(children),
            committedChildren.current,
        );
        return { prepared, roots: compileChildren(prepared) };
    }, [children, manager, version]);
    useEffect(() => {
        committedChildren.current = scene.prepared;
        manager.commit();
    });
    useEffect(() => {
        manager.commit();
        return () => manager.dispose();
    }, [manager]);
    return scene.roots;
}
