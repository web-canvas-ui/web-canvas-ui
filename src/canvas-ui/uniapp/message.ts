import type { AlertType } from '../components/Alert';
import type { MessageHandle, MessageOptions } from '../components/Message';

interface UniAppMessageEntry {
    id: string;
    type: AlertType;
    content: string;
    closable: boolean;
    closeLabel: string;
    onClose?: () => void;
    timer?: ReturnType<typeof setTimeout>;
}

const MAX_TIMEOUT = 2147483647;

class UniAppMessageManager {
    private readonly entries: UniAppMessageEntry[] = [];
    private readonly hosts: string[] = [];
    private readonly hostCapacities = new Map<string, number>();
    private readonly listeners = new Set<() => void>();
    private nextId = 0;

    show(type: AlertType, content: string, options: MessageOptions = {}): MessageHandle {
        if (typeof content !== 'string' || !content.trim())
            throw new TypeError('Message content must be a non-empty string.');
        if (typeof options !== 'object' || options === null || Array.isArray(options))
            throw new TypeError('Message options must be an object.');
        const duration = options.duration ?? 3;
        if (
            typeof duration !== 'number' ||
            !Number.isFinite(duration) ||
            duration < 0 ||
            duration * 1000 > MAX_TIMEOUT
        )
            throw new RangeError('Message duration must be between 0 and 2147483.647 seconds.');
        if (options.closable !== undefined && typeof options.closable !== 'boolean')
            throw new TypeError('Message closable must be a boolean.');
        if (options.closeLabel !== undefined && typeof options.closeLabel !== 'string')
            throw new TypeError('Message closeLabel must be a string.');
        if (options.onClose !== undefined && typeof options.onClose !== 'function')
            throw new TypeError('Message onClose must be a function.');

        const entry: UniAppMessageEntry = {
            id: `message-${++this.nextId}`,
            type,
            content,
            closable: options.closable ?? true,
            closeLabel: options.closeLabel ?? 'Close message',
            onClose: options.onClose,
        };
        this.entries.push(entry);
        if (duration > 0) entry.timer = setTimeout(() => this.close(entry.id), duration * 1000);
        const removed = this.trimToCapacity();
        this.notify();
        removed.forEach((item) => item.onClose?.());
        return { close: () => this.close(entry.id) };
    }

    destroy(): void {
        const removed = this.entries.splice(0);
        for (const entry of removed) if (entry.timer !== undefined) clearTimeout(entry.timer);
        this.notify();
        removed.forEach((entry) => entry.onClose?.());
    }

    registerHost(id: string, capacity = Number.POSITIVE_INFINITY): () => void {
        if (!this.hosts.includes(id)) this.hosts.push(id);
        this.hostCapacities.set(id, capacity);
        const removed = this.trimToCapacity();
        this.notify();
        removed.forEach((entry) => entry.onClose?.());
        return () => {
            const index = this.hosts.indexOf(id);
            if (index < 0) return;
            this.hosts.splice(index, 1);
            this.hostCapacities.delete(id);
            const removedEntries = this.trimToCapacity();
            this.notify();
            removedEntries.forEach((entry) => entry.onClose?.());
        };
    }

    setHostCapacity(id: string, capacity: number): void {
        if (!this.hosts.includes(id) || this.hostCapacities.get(id) === capacity) return;
        this.hostCapacities.set(id, capacity);
        if (this.hosts[0] !== id) return;
        const removed = this.trimToCapacity();
        this.notify();
        removed.forEach((entry) => entry.onClose?.());
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    snapshot(hostId: string): readonly UniAppMessageEntry[] {
        return this.hosts[0] === hostId ? this.entries : [];
    }

    close(id: string): void {
        const index = this.entries.findIndex((entry) => entry.id === id);
        if (index < 0) return;
        const [entry] = this.entries.splice(index, 1);
        if (entry.timer !== undefined) clearTimeout(entry.timer);
        this.notify();
        entry.onClose?.();
    }

    private trimToCapacity(): UniAppMessageEntry[] {
        const host = this.hosts[0];
        const capacity = host
            ? (this.hostCapacities.get(host) ?? Number.POSITIVE_INFINITY)
            : Infinity;
        const removed = this.entries.splice(0, Math.max(0, this.entries.length - capacity));
        for (const entry of removed) if (entry.timer !== undefined) clearTimeout(entry.timer);
        return removed;
    }

    private notify(): void {
        for (const listener of this.listeners) listener();
    }
}

const manager = new UniAppMessageManager();

export const closeUniAppMessage = (id: string) => manager.close(id);

export const uniAppMessage = {
    info: (content: string, options?: MessageOptions) => manager.show('info', content, options),
    success: (content: string, options?: MessageOptions) =>
        manager.show('success', content, options),
    warning: (content: string, options?: MessageOptions) =>
        manager.show('warning', content, options),
    error: (content: string, options?: MessageOptions) => manager.show('error', content, options),
    destroy: () => manager.destroy(),
};

export const registerUniAppMessageHost = (id: string, capacity?: number) =>
    manager.registerHost(id, capacity);
export const setUniAppMessageHostCapacity = (id: string, capacity: number) =>
    manager.setHostCapacity(id, capacity);
export const subscribeUniAppMessages = (listener: () => void) => manager.subscribe(listener);
export const uniAppMessages = (hostId: string) => manager.snapshot(hostId);
