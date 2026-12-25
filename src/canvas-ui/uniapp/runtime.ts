import type {
    AccessibilitySnapshot,
    CanvasVideoResource,
    CanvasVideoState,
    InputEvents,
    InputLayout,
    TextControlProps,
    WebInputBridge,
} from '../types';
import type { UploadFileInfo } from '../components/Upload/upload';
import { registerGlassSurfaceFactory } from '../glass-components/GlassButton/logic';
import { createUniOffscreenCanvas, isUniOffscreenCanvasSupported } from './offscreen-canvas';
import { createUniGlassShadowRenderer } from './glass-shadow';

let nextWCanvasId = 1;

export function createWCanvasId(): string {
    return `web-canvas-ui-mp-${++nextWCanvasId}`;
}

/** Web returns File objects; native platforms return local temp-file metadata. */
export type UniAppFile = File | UploadFileInfo;

export interface UniCanvasElement {
    width: number;
    height: number;
    getBoundingClientRect?(): UniCanvasBounds;
}

export interface UniCanvasBounds {
    left: number;
    top: number;
    width: number;
    height: number;
}

export interface UniSelectorQuery {
    in(component: unknown): UniSelectorQuery;
    select(selector: string): {
        boundingClientRect(callback: (bounds: UniCanvasBounds | null) => void): UniSelectorQuery;
    };
    exec(): void;
}

export interface CanvasContext {
    getContext(type: '2d'): (CanvasRenderingContext2D & { canvas: UniCanvasElement }) | null;
    toDataURL?(): string;
    toBlob?(callback: (blob: Blob | null) => void, type?: string, quality?: number): void;
    createImage?(): HTMLImageElement;
    requestAnimationFrame?(callback: FrameRequestCallback): number;
    cancelAnimationFrame?(handle: number): void;
}

export function createUniFrameScheduler(canvasContext: CanvasContext): {
    requestAnimationFrame?: (callback: FrameRequestCallback) => number;
    cancelAnimationFrame?: (handle: number) => void;
} {
    const requestFrame = canvasContext.requestAnimationFrame;
    const cancelFrame = canvasContext.cancelAnimationFrame;
    if (!requestFrame || !cancelFrame) return {};
    return {
        requestAnimationFrame: (callback) =>
            requestFrame.call(canvasContext, (time) =>
                callback(typeof time === 'number' && Number.isFinite(time) ? time : Date.now()),
            ),
        cancelAnimationFrame: (handle) => cancelFrame.call(canvasContext, handle),
    };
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

export interface UniAppThemeInfo {
    hostTheme?: string;
    appTheme?: string;
    theme?: string;
}

export interface UniAppRuntime {
    createCanvasContextAsync(options: UniCanvasContextOptions): void;
    getElementById?(id: string): UniCanvasElement | null;
    createSelectorQuery?(): UniSelectorQuery;
    getAppBaseInfo?(): UniAppThemeInfo;
    getDeviceInfo?(): { devicePixelRatio?: number | string | null; osTheme?: string };
    getWindowInfo?(): { pixelRatio?: number | null };
    getSystemInfoSync?(): { pixelRatio?: number | null; uniPlatform?: string; platform?: string };
    createOffscreenCanvas?(options: { type: '2d'; width: number; height: number }): OffscreenCanvas;
    onHostThemeChange?(callback: (result: { hostTheme?: string }) => void): void;
    offHostThemeChange?(callback: (result: { hostTheme?: string }) => void): void;
    onAppThemeChange?(callback: (result: { appTheme?: string }) => void): void;
    offAppThemeChange?(callback: (result: { appTheme?: string }) => void): void;
    onOsThemeChange?(callback: (result: { osTheme?: string }) => void): void;
    offOsThemeChange?(callback: (result: { osTheme?: string }) => void): void;
    createVideoContext?(id: string, component?: unknown): UniVideoContext | null;
    chooseFile?(options: {
        count: number;
        type?: 'image' | 'video' | 'audio' | 'all';
        extension?: string[];
        success(result: { tempFiles: UniAppFile[] }): void;
        fail(error: unknown): void;
    }): void;
    chooseImage?(options: {
        count: number;
        success(result: {
            tempFiles: Array<{ path: string; size: number; name?: string; type?: string }>;
        }): void;
        fail(error: unknown): void;
    }): void;
}

declare const uni: UniAppRuntime;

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
    focusRequested: boolean;
}

export class UniInputBridge implements WebInputBridge<UniAppFile> {
    readonly deferImageErrors = false;
    readonly nativeEmailCaret = true;
    readonly requiresFunctionalControls = true;

    get nativeTextareaWordWrap(): boolean {
        return isUniMiniProgram();
    }
    get nativeTextControls(): boolean {
        return isUniNativeTextPlatform();
    }
    private visible = true;
    private readonly mounted = new Map<string, UniInputEntry>();
    private readonly videos = new Map<string, UniVideoEntry>();
    private accessibility: AccessibilitySnapshot = { controls: [], order: [] };
    private readonly onChange: () => void;
    private readonly component?: unknown;

    constructor(onChange: () => void = () => {}, component?: unknown) {
        this.onChange = onChange;
        this.component = component;
    }

    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void {
        this.mounted.set(id, {
            id,
            props,
            layout,
            events,
            focus: false,
            focusRequested: false,
        });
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
            mounted.layout.transform.some((value, index) => value !== layout.transform[index]) ===
                true ||
            Object.keys(props).some((key) => {
                if (key === 'cursorPos' || key === '_selectionEnd') return false;
                const previous = (mounted.props as unknown as Record<string, unknown>)[key];
                const next = (props as unknown as Record<string, unknown>)[key];
                return typeof next !== 'function' && previous !== next;
            }) ||
            Object.keys(mounted.props).some((key) => {
                if (key === 'cursorPos' || key === '_selectionEnd') return false;
                const previous = (mounted.props as unknown as Record<string, unknown>)[key];
                return (
                    typeof previous !== 'function' &&
                    !Object.prototype.hasOwnProperty.call(props, key)
                );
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
        this.mounted.set(id, { ...mounted, focus: true, focusRequested: true });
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
        if (horizontalScroll !== undefined) mounted.events.horizontalScroll?.(horizontalScroll);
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
        this.mounted.set(id, { ...mounted, focus: false, focusRequested: false });
        mounted.events.blur();
        this.onChange();
    }

    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: UniAppFile[]) => void,
    ): void {
        const runtime = typeof uni === 'undefined' ? undefined : uni;
        if (chooseFileType(accept) === 'image' && runtime?.chooseImage) {
            runtime.chooseImage({
                count: multiple ? 9 : 1,
                success: ({ tempFiles }) => {
                    onChange(
                        tempFiles.map((file) => {
                            const name = file.name || file.path.split(/[\\/]/).pop() || 'image';
                            const extension = name.match(/\.([^.]+)$/)?.[1].toLowerCase();
                            const subtype = extension === 'jpg' ? 'jpeg' : extension || 'unknown';
                            return {
                                path: file.path,
                                size: file.size,
                                name,
                                type: file.type || `image/${subtype}`,
                            };
                        }),
                    );
                },
                fail: (error) =>
                    console.error('[canvas-ui/uniapp] Failed to choose images.', error),
            });
            return;
        }
        if (!runtime?.chooseFile) {
            throw new Error(
                'File selection is not configured for UniApp (runtime chooseFile is unavailable). Provide an inputBridge implementation.',
            );
        }
        runtime.chooseFile({
            count: multiple ? 100 : 1,
            type: chooseFileType(accept),
            extension: chooseFileExtensions(accept),
            success: ({ tempFiles }) => {
                onChange(tempFiles);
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
        let currentTime = 0;
        const videoContext = () => uni.createVideoContext?.(id, this.component);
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
                videoContext()?.play();
                return Promise.resolve();
            },
            pause: () => {
                state.paused = true;
                videoContext()?.pause();
            },
            update: ({ currentTime: nextTime, ...next }) => {
                if (nextTime !== undefined) currentTime = nextTime;
                Object.assign(state, next);
            },
        };
        Object.defineProperty(state, 'currentTime', {
            get: () => currentTime,
            set: (value: number) => {
                currentTime = value;
                videoContext()?.seek(value);
            },
            configurable: true,
        });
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
                enterFullscreen: () => videoContext()?.requestFullScreen?.({ direction: 90 }),
                dispose: () => {
                    videoContext()?.stop?.();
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
    return types.length > 0 &&
        types.every((item) => item === type) &&
        (type === 'image' || type === 'video' || type === 'audio')
        ? type
        : 'all';
}

function chooseFileExtensions(accept: string | undefined): string[] | undefined {
    const entries = accept
        ?.split(',')
        .map((value) => value.trim())
        .filter(Boolean);
    if (!entries?.length || entries.some((value) => !value.startsWith('.') || value.length < 2))
        return undefined;
    return entries;
}

export function getUniPixelRatio(): number {
    const deviceRatio = uni.getDeviceInfo?.().devicePixelRatio;
    const ratio = Number(deviceRatio);
    if (Number.isFinite(ratio) && ratio > 0) return ratio;

    const windowRatio = uni.getWindowInfo?.().pixelRatio;
    if (typeof windowRatio === 'number' && Number.isFinite(windowRatio) && windowRatio > 0)
        return windowRatio;

    const systemRatio = uni.getSystemInfoSync?.().pixelRatio;
    if (typeof systemRatio === 'number' && Number.isFinite(systemRatio) && systemRatio > 0)
        return systemRatio;

    const browserRatio = globalThis.devicePixelRatio;
    if (typeof browserRatio === 'number' && Number.isFinite(browserRatio) && browserRatio > 0)
        return browserRatio;

    console.warn('[canvas-ui/uniapp] Device pixel ratio is unavailable; using 1.');
    return 1;
}

export function isUniMiniProgram(): boolean {
    if (typeof uni === 'undefined') return false;
    return uni.getSystemInfoSync?.().uniPlatform?.startsWith('mp-') ?? false;
}

export function isUniWeixinGlassSupported(): boolean {
    return isUniOffscreenCanvasSupported();
}

export function registerUniGlassSurface(
    context: CanvasRenderingContext2D,
): (() => void) | undefined {
    if (!isUniWeixinGlassSupported()) return undefined;
    return registerGlassSurfaceFactory(
        context,
        () => createUniOffscreenCanvas(1, 1),
        createUniGlassShadowRenderer(context),
    );
}

export function isUniNativeTextPlatform(): boolean {
    if (typeof uni === 'undefined') return false;
    const platform = uni.getSystemInfoSync?.().uniPlatform;
    return platform?.startsWith('mp-') === true || platform?.startsWith('app') === true;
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
