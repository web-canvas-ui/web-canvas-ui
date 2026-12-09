import { CanvasEngine } from '../../engine';
import { WebInputBridge } from '../../input-bridge';
import type { VNode } from '../../types';
import type { AlertType } from '../Alert';

export interface MessageOptions {
    /** Seconds before dismissal; 0 disables automatic dismissal. */
    duration?: number;
    closable?: boolean;
    closeLabel?: string;
    onClose?: () => void;
}

export interface MessageHandle {
    close(): void;
}

interface MessageEntry {
    id: string;
    type: AlertType;
    content: string;
    closable: boolean;
    closeLabel: string;
    onClose?: () => void;
    timer?: ReturnType<typeof setTimeout>;
}

const WIDTH = 320;
const HEIGHT = 44;
const GAP = 8;
const MARGIN = 16;
const MAX_TIMEOUT = 2147483647;

function skipNullishMessage(property: string, value: null | undefined): MessageHandle {
    console.error(`[canvas-ui] Skipped <Message>: property "${property}" is ${String(value)}.`);
    return { close: () => {} };
}

class MessageManager {
    private readonly entries: MessageEntry[] = [];
    private host: HTMLDivElement | null = null;
    private canvas: HTMLCanvasElement | null = null;
    private overlay: HTMLDivElement | null = null;
    private context: CanvasRenderingContext2D | null = null;
    private engine: CanvasEngine | null = null;
    private ratio = 1;
    private nextId = 0;

    show(type: AlertType, content: string, options: MessageOptions = {}): MessageHandle {
        if (content === null || content === undefined)
            return skipNullishMessage('content', content);
        if (typeof content !== 'string' || !content.trim())
            throw new TypeError('Message content must be a non-empty string.');
        if (options === null) return skipNullishMessage('options', options);
        if (typeof options !== 'object' || options === null || Array.isArray(options))
            throw new TypeError('Message options must be an object.');
        const duration = options.duration === undefined ? 3 : options.duration;
        if (duration === null) return skipNullishMessage('options.duration', duration);
        if (
            typeof duration !== 'number' ||
            !Number.isFinite(duration) ||
            duration < 0 ||
            duration * 1000 > MAX_TIMEOUT
        )
            throw new RangeError('Message duration must be between 0 and 2147483.647 seconds.');
        if (options.closable === null) return skipNullishMessage('options.closable', null);
        if (options.closable !== undefined && typeof options.closable !== 'boolean')
            throw new TypeError('Message closable must be a boolean.');
        if (options.closeLabel === null) return skipNullishMessage('options.closeLabel', null);
        if (options.closeLabel !== undefined && typeof options.closeLabel !== 'string')
            throw new TypeError('Message closeLabel must be a string.');
        if (options.onClose === null) return skipNullishMessage('options.onClose', null);
        if (options.onClose !== undefined && typeof options.onClose !== 'function')
            throw new TypeError('Message onClose must be a function.');
        this.ensureHost();
        const entry: MessageEntry = {
            id: `message-${++this.nextId}`,
            type,
            content,
            closable: options.closable ?? true,
            closeLabel: options.closeLabel ?? 'Close message',
            onClose: options.onClose,
        };
        this.entries.push(entry);
        const removed = this.trim();
        this.sync();
        if (duration > 0) entry.timer = setTimeout(() => this.close(entry.id), duration * 1000);
        removed.forEach((item) => item.onClose?.());
        return { close: () => this.close(entry.id) };
    }

    destroy(): void {
        const removed = this.entries.splice(0);
        for (const entry of removed) if (entry.timer !== undefined) clearTimeout(entry.timer);
        this.teardown();
        removed.forEach((entry) => entry.onClose?.());
    }

    private ensureHost(): void {
        if (this.host) return;
        if (typeof document === 'undefined' || !document.body || !document.defaultView)
            throw new Error('Message requires a browser document with a body.');
        const host = document.createElement('div');
        const canvas = document.createElement('canvas');
        const overlay = document.createElement('div');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Message requires a Canvas 2D context.');
        host.dataset.canvasUiMessages = '';
        Object.assign(host.style, {
            position: 'fixed',
            top: `${MARGIN}px`,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 'var(--canvas-ui-message-z-index, 1000)',
            pointerEvents: 'none',
        });
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
            display: 'block',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
        });
        Object.assign(overlay.style, {
            position: 'absolute',
            inset: '0',
            overflow: 'hidden',
            pointerEvents: 'none',
        });
        host.append(canvas, overlay);
        document.body.appendChild(host);
        this.host = host;
        this.canvas = canvas;
        this.overlay = overlay;
        this.context = context;
        this.ratio = Math.max(1, document.defaultView.devicePixelRatio || 1);
        try {
            this.engine = new CanvasEngine(
                context,
                new WebInputBridge(overlay),
                undefined,
                this.ratio,
            );
            this.engine.start();
            document.defaultView.addEventListener('resize', this.handleResize);
        } catch (error) {
            this.teardown();
            throw error;
        }
    }

    private trim(): MessageEntry[] {
        const view = this.host?.ownerDocument.defaultView;
        if (!view) return [];
        const available = Math.max(1, view.innerHeight - MARGIN * 2);
        const limit = Math.max(1, Math.floor((available + GAP) / (HEIGHT + GAP)));
        const removed = this.entries.splice(0, Math.max(0, this.entries.length - limit));
        for (const entry of removed) if (entry.timer !== undefined) clearTimeout(entry.timer);
        return removed;
    }

    private sync(): void {
        const { host, canvas, context, engine } = this;
        const view = host?.ownerDocument.defaultView;
        if (!host || !canvas || !context || !engine || !view)
            throw new Error('Message Canvas is not initialized.');
        const width = Math.min(WIDTH, Math.max(1, view.innerWidth - MARGIN * 2));
        const top = view.innerHeight >= HEIGHT + MARGIN * 2 ? MARGIN : 0;
        const height = Math.min(
            Math.max(1, view.innerHeight - top),
            this.entries.length * (HEIGHT + GAP) - GAP,
        );
        host.style.top = `${top}px`;
        host.style.width = `${width}px`;
        host.style.height = `${height}px`;
        const bitmapWidth = Math.max(1, Math.round(width * this.ratio));
        const bitmapHeight = Math.max(1, Math.round(height * this.ratio));
        if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
            canvas.width = bitmapWidth;
            canvas.height = bitmapHeight;
            context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
        }
        const nodes: VNode[] = this.entries.map((entry, index) => ({
            type: 'alert',
            key: entry.id,
            props: {
                y: index * (HEIGHT + GAP),
                width,
                height: HEIGHT,
                type: entry.type,
                title: entry.content,
                closable: entry.closable,
                closeLabel: entry.closeLabel,
                onClose: () => this.close(entry.id),
            },
            children: [],
        }));
        engine.update(nodes);
        engine.requestRender();
    }

    private close(id: string): void {
        const index = this.entries.findIndex((entry) => entry.id === id);
        if (index < 0) return;
        const [entry] = this.entries.splice(index, 1);
        if (entry.timer !== undefined) clearTimeout(entry.timer);
        if (this.entries.length) this.sync();
        else this.teardown();
        entry.onClose?.();
    }

    private readonly handleResize = (): void => {
        const view = this.host?.ownerDocument.defaultView;
        if (!view || !this.context || !this.overlay) return;
        const ratio = Math.max(1, view.devicePixelRatio || 1);
        if (ratio !== this.ratio) {
            this.engine?.destroy();
            this.ratio = ratio;
            this.engine = new CanvasEngine(
                this.context,
                new WebInputBridge(this.overlay),
                undefined,
                ratio,
            );
            this.engine.start();
        }
        const removed = this.trim();
        this.sync();
        removed.forEach((entry) => entry.onClose?.());
    };

    private teardown(): void {
        this.host?.ownerDocument.defaultView?.removeEventListener('resize', this.handleResize);
        this.engine?.destroy();
        this.host?.remove();
        this.host = null;
        this.canvas = null;
        this.overlay = null;
        this.context = null;
        this.engine = null;
    }
}

const manager = new MessageManager();

export const message = {
    info: (content: string, options?: MessageOptions) => manager.show('info', content, options),
    success: (content: string, options?: MessageOptions) =>
        manager.show('success', content, options),
    warning: (content: string, options?: MessageOptions) =>
        manager.show('warning', content, options),
    error: (content: string, options?: MessageOptions) => manager.show('error', content, options),
    destroy: () => manager.destroy(),
};
