import { choiceOptions } from '../components/ChoiceGroup/choiceGroup';
import type { NativeCanvasNode } from './scene';

export function nativeFormBlurTargets(nodes: readonly NativeCanvasNode[]): Map<string, () => void> {
    const targets = new Map<string, () => void>();
    const visit = (node: NativeCanvasNode) => {
        if (node.type === 'glassTabs' && typeof node.props._formBlur === 'function') {
            const blur = node.props._formBlur as () => void;
            const key = node.stateKey ?? node.key;
            for (const option of choiceOptions(node.props.options)) {
                targets.set(`${key}:tab:${option.value}`, blur);
            }
        }
        node.children?.forEach(visit);
    };
    nodes.forEach(visit);
    return targets;
}

export class NativeFormFocus {
    private focused: string | null = null;
    private targets: ReadonlyMap<string, () => void> = new Map();

    update(targets: ReadonlyMap<string, () => void>): void {
        this.targets = targets;
        if (this.focused && !targets.has(this.focused)) this.focused = null;
    }

    focus(key: string | null): void {
        const next = key && this.targets.has(key) ? key : null;
        if (this.focused === next) return;
        const previous = this.focused;
        this.focused = next;
        if (previous) this.targets.get(previous)?.();
    }

    blur(key: string): void {
        if (this.focused === key) this.focus(null);
    }
}

export class NativeFormTouchCoordinator {
    private readonly subscribers = new Set<NativeFormFocus>();
    private readonly owners = new WeakMap<object, NativeFormFocus>();

    subscribe(focus: NativeFormFocus): () => void {
        this.subscribers.add(focus);
        return () => this.subscribers.delete(focus);
    }

    begin(event: object): void {
        void Promise.resolve().then(() => {
            const owner = this.owners.get(event);
            this.owners.delete(event);
            for (const focus of this.subscribers) {
                if (focus !== owner) focus.focus(null);
            }
        });
    }

    inside(event: object, focus: NativeFormFocus): void {
        this.owners.set(event, focus);
    }
}

export function observeOutsidePointer(
    target: EventTarget,
    root: () => EventTarget | null,
    onOutside: () => void,
): () => void {
    const handler = (event: Event) => {
        const element = root();
        if (element && !event.composedPath().includes(element)) onOutside();
    };
    target.addEventListener('pointerdown', handler, { capture: true });
    return () => target.removeEventListener('pointerdown', handler, { capture: true });
}
