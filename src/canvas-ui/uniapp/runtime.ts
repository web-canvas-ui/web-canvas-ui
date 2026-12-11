import type {
    AccessibilitySnapshot,
    CanvasVideoResource,
    CanvasVideoState,
    InputEvents,
    InputLayout,
    TextControlProps,
    WebInputBridge,
} from '../types';

export interface UniCanvasElement {
    width: number;
    height: number;
}

export interface CanvasContext {
    getContext(type: '2d'): (CanvasRenderingContext2D & { canvas: UniCanvasElement }) | null;
    requestAnimationFrame?(callback: FrameRequestCallback): number;
    cancelAnimationFrame?(handle: number): void;
}

export interface UniCanvasContextOptions {
    id: string;
    component: unknown;
    success(context: CanvasContext | null): void;
    fail?(error: unknown): void;
}

export interface UniTouchPoint {
    identifier?: number;
    clientX?: number;
    clientY?: number;
    pageX?: number;
    pageY?: number;
    x?: number;
    y?: number;
    force?: number;
}

export interface UniTouchEvent {
    touches?: UniTouchPoint[];
    changedTouches?: UniTouchPoint[];
    currentTarget?: {
        getBoundingClientRect?(): { left: number; top: number; width?: number; height?: number };
    };
    preventDefault?(): void;
}

export interface UniAppRuntime {
    createCanvasContextAsync(options: UniCanvasContextOptions): void;
    getElementById?(id: string): UniCanvasElement | null;
    getDeviceInfo(): { devicePixelRatio?: number };
    createVideoContext?(id: string): UniVideoContext | null;
}

export interface UniVideoContext {
    play(): void;
    pause(): void;
    seek(position: number): void;
    stop?(): void;
    requestFullScreen?(options?: { direction?: number }): void;
}

export interface UniVideoEntry {
    id: string;
    src: string;
    resource: CanvasVideoResource;
    state: CanvasVideoState & {
        workerProxy: true;
        update(entry: Partial<UniVideoRuntimeState>): void;
    };
    onLoad(error: Error | null, loadFailed?: boolean): void;
    onTime(currentTime: number, duration: number): void;
    onFrame(frame: CanvasImageSource, state: CanvasVideoState): void;
}

interface UniVideoRuntimeState {
    readyState: number;
    currentTime: number;
    duration: number;
    videoWidth: number;
    videoHeight: number;
    paused: boolean;
    ended: boolean;
    muted: boolean;
    loop: boolean;
}

export interface UniInputEntry {
    id: string;
    props: TextControlProps & { cursorPos?: number; _selectionEnd?: number };
    layout: InputLayout;
    events: InputEvents;
    focus: boolean;
}

export class UniInputBridge implements WebInputBridge {
    readonly deferImageErrors = false;
    readonly nativeEmailCaret = true;
    private visible = true;
    private readonly mounted = new Map<string, UniInputEntry>();
    private readonly videos = new Map<string, UniVideoEntry>();
    private accessibility: AccessibilitySnapshot = { controls: [], order: [] };

    constructor(private readonly onChange: () => void = () => {}) {}

    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void {
        this.mounted.set(id, { id, props, layout, events, focus: false });
        if (
            id.startsWith('input:') ||
            id.startsWith('glassInput:') ||
            id.startsWith('inputNumber:') ||
            id.startsWith('textarea:')
        ) {
            events.nativeCaret?.(true);
        }
        this.onChange();
        return () => this.unmount(id);
    }

    update(id: string, props: TextControlProps, layout: InputLayout): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        const shouldUpdate =
            mounted.props.value !== props.value ||
            mounted.layout.visible !== layout.visible ||
            mounted.layout.width !== layout.width ||
            mounted.layout.height !== layout.height ||
            mounted.layout.popupLayer !== layout.popupLayer ||
            mounted.layout.description !== layout.description ||
            mounted.layout.expanded !== layout.expanded ||
            mounted.layout.transform.some(
                (value, index) => value !== layout.transform[index],
            ) === true ||
            Object.keys(props).some((key) => {
                if (key === 'cursorPos' || key === '_selectionEnd') return false;
                const previous = (mounted.props as unknown as Record<string, unknown>)[key];
                const next = (props as unknown as Record<string, unknown>)[key];
                return typeof next !== 'function' && previous !== next;
            });
        this.mounted.set(id, {
            ...mounted,
            props: mounted.focus
                ? {
                      ...props,
                      cursorPos: mounted.props.cursorPos,
                      _selectionEnd: mounted.props._selectionEnd,
                  }
                : props,
            layout,
        });
        if (shouldUpdate) this.onChange();
    }

    focus(id: string): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        this.mounted.set(id, { ...mounted, focus: true });
        this.onChange();
    }

    focusControl(id: string): boolean {
        if (!this.mounted.has(id)) return false;
        this.focus(id);
        return true;
    }

    entries(): readonly UniInputEntry[] {
        return [...this.mounted.values()];
    }

    accessibilitySnapshot(): AccessibilitySnapshot {
        return this.accessibility;
    }

    entry(id: string): UniInputEntry | undefined {
        return this.mounted.get(id);
    }

    videoEntries(): readonly UniVideoEntry[] {
        return [...this.videos.values()];
    }

    scroll(
        id: string,
        scrollTop: number,
        scrollHeight: number,
        clientHeight: number,
        clientWidth: number,
        horizontalScroll?: number,
    ): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        if (horizontalScroll !== undefined)
            mounted.events.horizontalScroll?.(horizontalScroll);
        mounted.events.scroll(scrollTop, scrollHeight, clientHeight, clientWidth);
    }

    textareaLayout(
        id: string,
        snapshot: Parameters<NonNullable<InputEvents['textareaLayout']>>[0],
    ): void {
        this.mounted.get(id)?.events.textareaLayout?.(snapshot);
    }

    input(id: string, value: string, cursor: number): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        this.mounted.set(id, {
            ...mounted,
            props: {
                ...mounted.props,
                value,
                cursorPos: cursor,
                _selectionEnd: undefined,
            },
        });
        mounted.events.input(value, cursor);
    }

    selection(id: string, cursor: number, selectionEnd?: number): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        this.mounted.set(id, {
            ...mounted,
            props: {
                ...mounted.props,
                cursorPos: cursor,
                _selectionEnd: selectionEnd,
            },
        });
        mounted.events.selection(cursor, selectionEnd);
    }

    didFocus(id: string): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        this.mounted.set(id, { ...mounted, focus: true });
        mounted.events.focus();
    }

    didBlur(id: string): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        this.mounted.set(id, { ...mounted, focus: false });
        mounted.events.blur();
        this.onChange();
    }

    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: File[]) => void,
    ): void {
        const runtime = (
            globalThis as typeof globalThis & {
                uni?: {
                    chooseFile(options: {
                        count: number;
                        type?: 'image' | 'video' | 'audio' | 'all';
                        extension?: string[];
                        success(result: {
                            tempFiles: Array<
                                | File
                                | {
                                      name: string;
                                      path: string;
                                      size: number;
                                      type: string;
                                  }
                            >;
                        }): void;
                        fail(error: unknown): void;
                    }): void;
                };
            }
        ).uni;
        if (!runtime || typeof runtime.chooseFile !== 'function') {
            throw new Error(
                'File selection is not configured for UniApp (runtime chooseFile is unavailable). Provide an inputBridge implementation.',
            );
        }
        runtime.chooseFile({
            count: multiple ? 100 : 1,
            type: chooseFileType(accept),
            extension: accept
                ?.split(',')
                .map((value) => value.trim())
                .filter((value) => value.startsWith('.') && value.length > 1)
                .map((value) => value.slice(1))
                .filter(Boolean),
            success: ({ tempFiles }) => {
                onChange(tempFiles.map(uniFile));
            },
            fail: (error) => {
                console.error('[canvas-ui/uniapp] Failed to choose files.', error);
            },
        });
    }

    mountVideo(
        id: string,
        src: string,
        onLoad: UniVideoEntry['onLoad'],
        onTime: UniVideoEntry['onTime'],
        onFrame: UniVideoEntry['onFrame'],
    ): CanvasVideoResource {
        const runtime = getUniRuntime();
        const state: UniVideoEntry['state'] = {
            workerProxy: true,
            readyState: 0,
            seeking: false,
            videoWidth: 0,
            videoHeight: 0,
            currentTime: 0,
            duration: 0,
            paused: true,
            ended: false,
            muted: false,
            loop: false,
            play: () => {
                state.paused = false;
                runtime.createVideoContext?.(id)?.play();
                return Promise.resolve();
            },
            pause: () => {
                state.paused = true;
                runtime.createVideoContext?.(id)?.pause();
            },
            update: (next) => Object.assign(state, next),
        };
        Object.defineProperty(state, 'currentTime', {
            get: () => currentTime,
            set: (value: number) => {
                currentTime = value;
                runtime.createVideoContext?.(id)?.seek(value);
            },
            configurable: true,
        });
        let currentTime = 0;
        const entry: UniVideoEntry = {
            id,
            src,
            state,
            onLoad,
            onTime,
            onFrame,
            resource: {
                src,
                video: state,
                frame: undefined,
                captureFrame: () => onLoad(null),
                enterFullscreen: () =>
                    runtime.createVideoContext?.(id)?.requestFullScreen?.({ direction: 90 }),
                dispose: () => {
                    runtime.createVideoContext?.(id)?.stop?.();
                    this.videos.delete(id);
                    this.onChange();
                },
            },
        };
        this.videos.set(id, entry);
        this.onChange();
        return entry.resource;
    }

    setOverlayVisible(visible: boolean): void {
        this.visible = visible;
    }

    isOverlayVisible(): boolean {
        return this.visible;
    }

    syncAccessibility(snapshot: AccessibilitySnapshot): void {
        this.accessibility = snapshot;
        this.onChange();
    }

    destroy(): void {
        this.visible = false;
        this.mounted.clear();
        for (const video of this.videos.values()) video.resource.dispose();
        this.videos.clear();
        this.accessibility = { controls: [], order: [] };
        this.onChange();
    }

    private unmount(id: string): void {
        if (!this.mounted.delete(id)) return;
        this.onChange();
    }
}

function chooseFileType(
        accept: string | undefined,
    ): 'image' | 'video' | 'audio' | 'all' | undefined {
        if (!accept) return undefined;
        const types = accept
            .split(',')
            .map((item) => item.trim().toLowerCase().split('/')[0])
            .filter(Boolean);
        const type = types[0];
        return types.length > 0 && types.every((item) => item === type) &&
            (type === 'image' || type === 'video' || type === 'audio')
            ? type
            : 'all';
    }

    function uniFile(
        file:
            | File
            | {
                  name: string;
                  path: string;
                  size: number;
                  type: string;
              },
    ): File {
        if (typeof File === 'function' && file instanceof File) return file;
        const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
        const mimeTypes: Record<string, string> = {
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            png: 'image/png',
            gif: 'image/gif',
            webp: 'image/webp',
            mp4: 'video/mp4',
            mov: 'video/quicktime',
            mp3: 'audio/mpeg',
            wav: 'audio/wav',
            pdf: 'application/pdf',
        };
        const result =
            typeof File === 'function'
                ? new File([], file.name, { type: mimeTypes[extension] ?? file.type })
                : ({ name: file.name, size: file.size, type: mimeTypes[extension] ?? file.type } as File);
        Object.defineProperties(result, {
            path: { value: file.path, enumerable: true },
            size: { value: file.size, configurable: true },
        });
        return result;
}

export function getUniRuntime(): UniAppRuntime {
    const runtime = (globalThis as typeof globalThis & { uni?: UniAppRuntime }).uni;
    if (!runtime) throw new Error('UniApp runtime is not available.');
    return runtime;
}

export function getTouchPoint(event: UniTouchEvent): UniTouchPoint | undefined {
    return event.changedTouches?.[0] ?? event.touches?.[0];
}

export function touchCoordinates(point: UniTouchPoint): { x: number; y: number } {
    return {
        x: point.clientX ?? point.pageX ?? point.x ?? 0,
        y: point.clientY ?? point.pageY ?? point.y ?? 0,
    };
}
