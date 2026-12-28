import type {
    AccessibilitySnapshot,
    CanvasVideoResource,
    CanvasVideoState,
    InputEvents,
    InputLayout,
    TextControlProps,
    WebInputBridge,
} from '../types';
import type { WorkerBridgeRequest, WorkerVideoState } from './protocol';
import type { TextareaLayoutSnapshot } from '../components/Input/textarea-layout';

type BridgeEventHandler = (...args: unknown[]) => void;

export class WorkerInputBridge implements WebInputBridge {
    readonly deferImageErrors = true;
    readonly nativeEmailCaret = true;
    readonly requiresNumberStepperControls = true;
    private readonly inputEvents = new Map<string, InputEvents>();
    private readonly inputRevisions = new Map<string, number>();
    private readonly unchangedInputs = new Map<
        string,
        { props: TextControlProps; layout: InputLayout }
    >();
    private readonly focusedInputs = new Set<string>();
    private readonly fileCallbacks = new Map<number, (files: File[]) => void>();
    private readonly accessibilityCallbacks = new Map<number, BridgeEventHandler>();
    private readonly accessibilityCallbackIds = new Map<string, number>();
    private readonly videos = new Map<
        string,
        {
            resource: CanvasVideoResource;
            state: RemoteVideoState;
            onLoad: (error: Error | null, loadFailed?: boolean) => void;
            onTime: (currentTime: number, duration: number) => void;
            onFrame: (frame: CanvasImageSource, state: CanvasVideoState) => void;
            retiredFrames: ImageBitmap[];
            loaded: boolean;
        }
    >();
    private popupPointerHandler:
        | ((type: 'down' | 'move' | 'up' | 'cancel' | 'leave', event: PointerEvent) => void)
        | undefined;
    private nextRequestId = 1;
    private nextCallbackId = 1;
    private readonly post: (message: WorkerBridgeRequest) => void;

    constructor(post: (message: WorkerBridgeRequest) => void) {
        this.post = post;
    }

    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void {
        this.inputEvents.set(id, events);
        const serializable = serializableProps(props);
        this.rememberInput(id, serializable, layout);
        this.post({ type: 'bridge', method: 'mount', id, props: serializable, layout });
        return () => {
            this.inputEvents.delete(id);
            this.inputRevisions.delete(id);
            this.unchangedInputs.delete(id);
            this.focusedInputs.delete(id);
            this.post({ type: 'bridge', method: 'unmount', id });
        };
    }

    update(id: string, props: TextControlProps, layout: InputLayout): void {
        const serializable = serializableProps(props);
        const previous = this.unchangedInputs.get(id);
        if (
            previous &&
            !this.focusedInputs.has(id) &&
            sameInputProps(previous.props, serializable) &&
            sameInputLayout(previous.layout, layout)
        )
            return;
        this.rememberInput(id, serializable, layout);
        this.post({
            type: 'bridge',
            method: 'update',
            id,
            props: serializable,
            layout,
            inputRevision: this.inputRevisions.get(id) ?? 0,
        });
    }

    private rememberInput(id: string, props: TextControlProps, layout: InputLayout): void {
        if (
            (id.startsWith('input:') || id.startsWith('glassInput:')) &&
            Object.values(props).every(
                (value) =>
                    value === null || (typeof value !== 'object' && typeof value !== 'function'),
            )
        ) {
            this.unchangedInputs.set(id, {
                props: { ...props },
                layout: { ...layout, transform: [...layout.transform] },
            });
        } else this.unchangedInputs.delete(id);
    }

    focus(id: string): void {
        this.post({ type: 'bridge', method: 'focus', id });
    }

    focusControl(id: string): boolean {
        if (!this.inputEvents.has(id)) return false;
        this.focus(id);
        return true;
    }

    focusedPopupLayer(): number | undefined {
        return undefined;
    }

    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: File[]) => void,
    ): void {
        const requestId = this.nextRequestId++;
        this.fileCallbacks.set(requestId, onChange);
        this.post({ type: 'bridge', method: 'pick-files', requestId, accept, multiple });
    }

    setOverlayVisible(visible: boolean): void {
        this.post({ type: 'bridge', method: 'overlay-visible', visible });
    }

    prepareAccessibility(dialogId: string | undefined): void {
        this.post({ type: 'bridge', method: 'prepare-accessibility', dialogId });
    }

    syncAccessibility(snapshot: AccessibilitySnapshot): void {
        const nextIds = new Map<string, number>();
        this.accessibilityCallbacks.clear();
        const serialize = (value: unknown, path: string[]): unknown => {
            if (typeof value === 'function') {
                const key = JSON.stringify(path);
                const id = this.accessibilityCallbackIds.get(key) ?? this.nextCallbackId++;
                nextIds.set(key, id);
                this.accessibilityCallbacks.set(id, value as BridgeEventHandler);
                return { __canvasWorkerCallback: id };
            }
            if (Array.isArray(value))
                return value.map((item, index) => {
                    const key =
                        typeof item === 'object' &&
                        item !== null &&
                        'id' in item &&
                        typeof item.id === 'string'
                            ? `id:${item.id}`
                            : `index:${index}`;
                    return serialize(item, [...path, key]);
                });
            if (typeof value !== 'object' || value === null) return value;
            const objectPath =
                'id' in value && typeof value.id === 'string' && !Array.isArray(value)
                    ? [...path, `id:${value.id}`]
                    : path;
            return Object.fromEntries(
                Object.entries(value).map(([key, item]) => [
                    key,
                    serialize(item, [...objectPath, key]),
                ]),
            );
        };
        const serialized = serialize(snapshot, []) as AccessibilitySnapshot;
        this.accessibilityCallbackIds.clear();
        for (const [key, id] of nextIds) this.accessibilityCallbackIds.set(key, id);
        this.post({
            type: 'bridge',
            method: 'sync-accessibility',
            snapshot: serialized,
        });
    }

    syncPopupOverlays(
        overlays: Array<{ x: number; y: number; width: number; height: number; layer: number }>,
        handlePointer: (
            type: 'down' | 'move' | 'up' | 'cancel' | 'leave',
            event: PointerEvent,
        ) => void,
    ): void {
        this.popupPointerHandler = handlePointer;
        this.post({ type: 'bridge', method: 'sync-popup-overlays', overlays });
    }

    mountVideo(
        id: string,
        src: string,
        onLoad: (error: Error | null, loadFailed?: boolean) => void,
        onTime: (currentTime: number, duration: number) => void,
        onFrame: (frame: CanvasImageSource, state: CanvasVideoState) => void,
    ): CanvasVideoResource {
        const state = new RemoteVideoState((command, value) =>
            this.post({ type: 'bridge', method: 'video-command', id, command, value }),
        );
        const resource: CanvasVideoResource = {
            src,
            video: state,
            frame: undefined,
            captureFrame: () =>
                this.post({
                    type: 'bridge',
                    method: 'video-command',
                    id,
                    command: 'capture',
                }),
            enterFullscreen: () => {
                if (resource.fullscreenCleanup) return;
                resource.fullscreenCleanup = () => {
                    this.post({
                        type: 'bridge',
                        method: 'video-command',
                        id,
                        command: 'fullscreen',
                        value: false,
                    });
                    resource.fullscreenCleanup = undefined;
                };
                this.post({
                    type: 'bridge',
                    method: 'video-command',
                    id,
                    command: 'fullscreen',
                    value: true,
                });
            },
            dispose: () => {
                this.videos.delete(id);
                this.post({ type: 'bridge', method: 'unmount-video', id });
            },
        };
        this.videos.set(id, {
            resource,
            state,
            onLoad,
            onTime,
            onFrame,
            retiredFrames: [],
            loaded: false,
        });
        this.post({ type: 'bridge', method: 'mount-video', id, src });
        return resource;
    }

    handleVideoState(id: string, value: WorkerVideoState & { error?: string }): void {
        const video = this.videos.get(id);
        if (!video) return;
        video.state.apply(value);
        if (!video.resource.pictureInPicture && value.pictureInPicture === true)
            video.resource.pictureInPicturePaused = value.paused;
        video.resource.pictureInPicture = value.pictureInPicture === true;
        if (value.pictureInPicture !== true) video.resource.pictureInPicturePaused = undefined;
        if (value.fullscreen === false) video.resource.fullscreenCleanup = undefined;
        if (value.error) {
            if (value.loadFailed) video.loaded = false;
            video.onLoad(new Error(value.error), value.loadFailed === true);
        } else if (!video.loaded && value.readyState >= 2) {
            video.loaded = true;
            video.onLoad(null);
        }
        video.onTime(value.currentTime, value.duration);
    }

    handleVideoFrame(id: string, frame: ImageBitmap, state: WorkerVideoState): void {
        const video = this.videos.get(id);
        if (!video) {
            frame.close();
            return;
        }
        video.state.apply(state);
        if (!video.resource.pictureInPicture && state.pictureInPicture === true)
            video.resource.pictureInPicturePaused = state.paused;
        video.resource.pictureInPicture = state.pictureInPicture === true;
        if (state.pictureInPicture !== true) video.resource.pictureInPicturePaused = undefined;
        if (video.resource.frame instanceof ImageBitmap)
            video.retiredFrames.push(video.resource.frame);
        video.resource.frame = frame;
        video.onFrame(frame, video.state);
    }

    afterRender(): void {
        for (const video of this.videos.values()) {
            video.retiredFrames.forEach((frame) => frame.close());
            video.retiredFrames.length = 0;
        }
    }

    handleEvent(id: string, event: string, value: unknown, revision?: number): void {
        if (id === 'accessibility') {
            const callback = this.accessibilityCallbacks.get(Number(event));
            if (callback) callback(...(Array.isArray(value) ? value : []));
            return;
        }
        if (id === 'popup') {
            if (!this.popupPointerHandler) return;
            const pointer = value as Record<string, unknown> | undefined;
            const type = event as 'down' | 'move' | 'up' | 'cancel' | 'leave';
            const synthetic = {
                clientX: Number(pointer?.clientX ?? 0),
                clientY: Number(pointer?.clientY ?? 0),
                pointerId: Number(pointer?.pointerId ?? 0),
                pointerType: String(pointer?.pointerType ?? ''),
                pressure: Number(pointer?.pressure ?? 0),
                isPrimary: pointer?.isPrimary === true,
                button: Number(pointer?.button ?? 0),
                buttons: Number(pointer?.buttons ?? 0),
                preventDefault: () => {},
            } as PointerEvent;
            this.popupPointerHandler(type, synthetic);
            return;
        }
        if (id.startsWith('video:')) {
            const video = this.videos.get(id.slice('video:'.length));
            if (video && event === 'state')
                this.handleVideoState(id.slice('video:'.length), value as WorkerVideoState);
            return;
        }
        const events = this.inputEvents.get(id);
        if (!events) return;
        if (event === 'focus') this.focusedInputs.add(id);
        else if (event === 'blur') {
            this.focusedInputs.delete(id);
            this.unchangedInputs.delete(id);
        } else if (event === 'input') {
            this.unchangedInputs.delete(id);
            if (revision !== undefined) this.inputRevisions.set(id, revision);
        }
        const payload = value as Record<string, unknown> | undefined;
        if (event === 'input')
            events.input(String(payload?.value ?? ''), Number(payload?.cursor ?? 0));
        else if (event === 'selection')
            events.selection(
                Number(payload?.cursor ?? 0),
                typeof payload?.selectionEnd === 'number' ? payload.selectionEnd : undefined,
            );
        else if (event === 'focus') events.focus();
        else if (event === 'blur') events.blur();
        else if (event === 'keyDown') events.keyDown?.(value as 'ArrowUp' | 'ArrowDown');
        else if (event === 'nativeCaret') events.nativeCaret?.(value === true);
        else if (event === 'horizontalScroll') events.horizontalScroll?.(Number(value));
        else if (event === 'textareaLayout')
            events.textareaLayout?.(value as TextareaLayoutSnapshot);
        else if (event === 'scroll') {
            events.scroll(
                Number(payload?.scrollTop ?? 0),
                Number(payload?.scrollHeight ?? 0),
                Number(payload?.clientHeight ?? 0),
                Number(payload?.clientWidth ?? 0),
            );
        }
    }

    handleFileResult(requestId: number, files: File[]): void {
        const callback = this.fileCallbacks.get(requestId);
        if (!callback) return;
        this.fileCallbacks.delete(requestId);
        callback(files);
    }

    destroy(): void {
        this.inputEvents.clear();
        this.inputRevisions.clear();
        this.unchangedInputs.clear();
        this.focusedInputs.clear();
        this.fileCallbacks.clear();
        this.accessibilityCallbacks.clear();
        this.accessibilityCallbackIds.clear();
        for (const video of this.videos.values()) video.resource.dispose();
        this.videos.clear();
        this.popupPointerHandler = undefined;
    }
}

class RemoteVideoState implements CanvasVideoState {
    readonly workerProxy = true;
    readyState = 0;
    seeking = false;
    videoWidth = 0;
    videoHeight = 0;
    duration = 0;
    paused = true;
    ended = false;
    private time = 0;
    private isMuted = true;
    private isLooping = false;
    pictureInPicture = false;
    private readonly send: (
        command: 'play' | 'pause' | 'seek' | 'muted' | 'loop' | 'capture' | 'fullscreen',
        value?: number | boolean,
    ) => void;

    constructor(
        send: (
            command: 'play' | 'pause' | 'seek' | 'muted' | 'loop' | 'capture' | 'fullscreen',
            value?: number | boolean,
        ) => void,
    ) {
        this.send = send;
    }

    get currentTime(): number {
        return this.time;
    }

    set currentTime(value: number) {
        if (this.time === value) return;
        this.time = value;
        this.send('seek', value);
    }

    get muted(): boolean {
        return this.isMuted;
    }

    set muted(value: boolean) {
        if (this.isMuted === value) return;
        this.isMuted = value;
        this.send('muted', value);
    }

    get loop(): boolean {
        return this.isLooping;
    }

    set loop(value: boolean) {
        if (this.isLooping === value) return;
        this.isLooping = value;
        this.send('loop', value);
    }

    play(): Promise<void> {
        this.paused = false;
        this.send('play');
        return Promise.resolve();
    }

    pause(): void {
        this.paused = true;
        this.send('pause');
    }

    apply(state: WorkerVideoState): void {
        this.readyState = state.readyState;
        this.seeking = state.seeking;
        this.videoWidth = state.videoWidth;
        this.videoHeight = state.videoHeight;
        this.time = state.currentTime;
        this.duration = state.duration;
        this.paused = state.paused;
        this.ended = state.ended;
        this.isMuted = state.muted;
        this.isLooping = state.loop;
        this.pictureInPicture = state.pictureInPicture === true;
    }
}

function serializableProps(props: TextControlProps): TextControlProps {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(props)) {
        if (typeof value !== 'function') result[key] = value;
    }
    return result as TextControlProps;
}

function sameInputProps(left: TextControlProps, right: TextControlProps): boolean {
    const keys = Object.keys(left);
    return (
        keys.length === Object.keys(right).length &&
        keys.every(
            (key) =>
                Object.prototype.hasOwnProperty.call(right, key) &&
                Object.is(Reflect.get(left, key), Reflect.get(right, key)),
        )
    );
}

function sameInputLayout(left: InputLayout, right: InputLayout): boolean {
    return (
        left.width === right.width &&
        left.height === right.height &&
        left.visible === right.visible &&
        left.clipPath === right.clipPath &&
        left.popupLayer === right.popupLayer &&
        left.description === right.description &&
        left.expanded === right.expanded &&
        left.transform.every((value, index) => value === right.transform[index])
    );
}
