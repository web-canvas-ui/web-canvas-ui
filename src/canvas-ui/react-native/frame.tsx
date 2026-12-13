import React from 'react';
import type {
    CanvasFrameContext,
    CanvasFrameNode,
    CanvasFrameNodeTransform,
    CanvasRenderStats,
} from '../types';
import { kindSymbol, type MarkedComponent } from './components/shared';

type Element = React.ReactElement<Record<string, unknown>>;
type Override = Partial<CanvasFrameNodeTransform>;

interface FrameNode {
    identity: string;
    type: CanvasFrameNode['type'];
    props: Record<string, unknown>;
    children: FrameNode[];
}

const transformKeys = ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'visible'] as const;

export class NativeFrameScene {
    private readonly overrides = new Map<string, Override>();
    private readonly keyed = new Map<string, FrameNode>();
    private changed = false;
    private redraw = false;

    hasOverrides(): boolean {
        return this.overrides.size > 0;
    }

    prepare(children: React.ReactNode, events = false): React.ReactNode {
        this.keyed.clear();
        const present = new Set<string>();
        const visit = (
            input: React.ReactNode,
            parent: readonly (string | number | null)[],
            index: number,
        ): { element: React.ReactNode; nodes: FrameNode[] } => {
            if (Array.isArray(input)) {
                const results = input.map((child, childIndex) => visit(child, parent, childIndex));
                return {
                    element: results.map((result) => result.element),
                    nodes: results.flatMap((result) => result.nodes),
                };
            }
            if (!React.isValidElement(input)) return { element: input, nodes: [] };
            const element = input as Element;
            const kind = (element.type as MarkedComponent<unknown>)[kindSymbol];
            const part = element.key === null ? ['index', index] : ['key', String(element.key)];
            const path = [...parent, ...part, kind ?? 'fragment'];
            const identity = JSON.stringify(path);
            if (element.type === React.Fragment) {
                const nested = visit(element.props.children as React.ReactNode, path, 0);
                return {
                    element: React.cloneElement(element, {}, nested.element),
                    nodes: nested.nodes,
                };
            }
            if (!kind) return { element, nodes: [] };
            present.add(identity);
            const { children: _children, ...props } = element.props;
            const node: FrameNode = { identity, type: kind, props, children: [] };
            if (element.key !== null) this.keyed.set(String(element.key), node);
            const nested = visit(element.props.children as React.ReactNode, path, 0);
            node.children = nested.nodes;
            const patch = this.overrides.get(identity);
            const updated =
                patch || events
                    ? React.cloneElement(element, {
                          ...patch,
                          ...(events
                              ? { _nativeEventTarget: { type: kind, key: element.key, identity } }
                              : {}),
                      })
                    : element;
            return {
                element:
                    element.props.children === undefined
                        ? updated
                        : React.cloneElement(updated, {}, nested.element),
                nodes: [node],
            };
        };
        const result = visit(children, ['canvas'], 0).element;
        for (const identity of this.overrides.keys()) {
            if (!present.has(identity)) this.overrides.delete(identity);
        }
        return result;
    }

    private snapshot(node: FrameNode): CanvasFrameNode {
        return {
            type: node.type,
            props: { ...node.props, ...this.overrides.get(node.identity) },
            children: node.children.map((child) => this.snapshot(child)),
        };
    }

    context(deltaTime: number, renderStats: CanvasRenderStats | null): CanvasFrameContext {
        return {
            deltaTime,
            renderStats,
            getNode: (key) => {
                const node = this.keyed.get(key);
                return node && this.snapshot(node);
            },
            setNodeTransform: (key, transform) => this.setTransform(key, transform),
            setNodeTransforms: (updates) => {
                for (const [key, transform] of Object.entries(updates))
                    this.setTransform(key, transform);
            },
            clearNodeTransform: (key) => {
                const node = this.keyed.get(key);
                if (!node) return false;
                if (this.overrides.delete(node.identity)) this.changed = true;
                return true;
            },
            requestRender: () => {
                this.redraw = true;
            },
        };
    }

    consumeChanges(): { changed: boolean; redraw: boolean } {
        const result = { changed: this.changed, redraw: this.redraw };
        this.changed = false;
        this.redraw = false;
        return result;
    }

    private setTransform(key: string, transform: Override): boolean {
        const node = this.keyed.get(key);
        if (!node) return false;
        const previous = this.overrides.get(node.identity) ?? {};
        const next: Override = { ...previous };
        for (const name of transformKeys) {
            const value = transform[name];
            if (value === undefined) continue;
            if (!Object.is(previous[name] ?? node.props[name], value)) this.changed = true;
            Object.assign(next, { [name]: value });
        }
        if (Object.keys(next).length > 0) this.overrides.set(node.identity, next);
        return true;
    }
}
