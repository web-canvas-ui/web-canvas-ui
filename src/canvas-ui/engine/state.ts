import type { SceneNode } from '../scene';
import type { CanvasRenderer } from '../renderer';
import type {
    CanvasFrameHandler,
    CanvasFrameNodeTransform,
    CanvasEventTarget,
    CanvasUIEvent,
    InputLayout,
    TextControlProps,
    VNode,
    WebInputBridge,
} from '../types';
import type { ManagedVideo } from '../video-assets';
import type { VirtualGridLayout } from './vnodes';
import type { FormState } from './forms';
import type { UploadFileInfo } from '../components/Upload/upload';

/** A text input/date/textarea currently mirrored into the DOM overlay bridge. */
export interface MountedTextControl {
    node: SceneNode;
    dispose: () => void;
    layout: InputLayout;
    clear: () => void;
    step?: (direction: 1 | -1) => void;
}

export interface NumberInputState {
    value: number | null;
    draft: string;
    external: number | null | undefined;
    pending: number | null | undefined;
    resetVersion: unknown;
}

/** A text control discovered during the `prepare` pass, awaiting sync. */
export interface TextControlDescription {
    id: string;
    props: TextControlProps;
    layout: InputLayout;
}

export interface CarouselTransition {
    from: number;
    to: number;
    direction: -1 | 1;
    startedAt: number;
    duration: number;
}

export interface PointerSequence {
    target: SceneNode | null;
    x: number;
    y: number;
    eligible: boolean;
}

export interface GridScrollGesture {
    node: SceneNode;
    pointerId: number;
    pointerY: number;
    scrollTop: number;
}

/** Per-video-node tracker of the last observed playback position, for dirty scheduling. */
export interface VideoFrameTracker {
    src: string;
    time: number;
    duration: number;
    playing: boolean;
}

/**
 * Immutable services and configuration shared by every engine behaviour module:
 * the scene graph, renderer, canvas context, DOM input bridge and callbacks.
 * {@link CanvasEngine} owns exactly one of these for its lifetime.
 */
export interface EngineCore {
    readonly scene: SceneNode;
    readonly renderer: CanvasRenderer;
    readonly context: CanvasRenderingContext2D;
    readonly inputBridge: WebInputBridge<File | UploadFileInfo>;
    pixelRatio: number;
    readonly onFrame?: CanvasFrameHandler;
    readonly onEvent?: (event: CanvasUIEvent) => void;
    readonly refreshVirtualGrids: () => void;
    readonly refreshVirtualGrid?: (node: SceneNode) => boolean;
    readonly refreshTableWindow?: (node: SceneNode) => void;
    readonly refreshTableSelection?: (
        path: string,
        selected: readonly string[],
        all: boolean,
    ) => void;
    readonly refreshPagination?: (path: string) => void;
}

/**
 * All engine-mutable state that survives across frames and pointer events.
 * Extracted from the former {@link CanvasEngine} private fields so behaviour
 * modules can operate on it explicitly instead of via a God-class `this`.
 */
export class EngineState {
    readonly textControls = new Map<string, MountedTextControl>();
    readonly inputValues = new Map<string, string>();
    readonly numberInputs = new Map<string, NumberInputState>();
    readonly imageSubscriptions = new Map<string, () => void>();
    readonly characterAnimations = new Map<
        SceneNode,
        {
            action: string;
            elapsed: number;
            animationName?: string;
            animationHand?: string;
            animationTrigger?: string | number;
            animationElapsed: number;
        }
    >();
    /** Dedicated video element per scene node, so same-src nodes stay independently controllable. */
    readonly videoElements = new Map<SceneNode, ManagedVideo>();
    readonly videoFrames = new Map<SceneNode, VideoFrameTracker>();
    /** Video nodes with a usable `src`, collected by the last `syncVideos` pass, so the
     * per-frame advance loop walks this cache instead of traversing the whole scene. */
    readonly videoNodes: SceneNode[] = [];
    readonly tabSelections = new Map<string, string>();
    readonly menuExpandedKeys = new Map<string, Set<string>>();
    readonly menuSelectedKeys = new Map<string, string>();
    readonly menuScrollPositions = new Map<string, number>();
    readonly carouselSelections = new Map<string, number>();
    readonly carouselFrameTimes = new Map<string, number>();
    readonly carouselTransitions = new Map<string, CarouselTransition>();
    readonly collapseSelections = new Map<string, Set<string>>();
    readonly gridScrollPositions = new Map<string, number>();
    readonly scrollViewPositions = new Map<string, number>();
    readonly requestedScrollPositions = new Map<string, number>();
    readonly scrollAnimations = new Map<
        string,
        { from: number; to: number; duration: number; elapsed: number }
    >();
    readonly activeRequestedScrollKeys = new Set<string>();
    readonly tableSelections = new Map<string, string[]>();
    readonly tableWindows = new Map<string, (scrollTop: number) => VNode[]>();
    readonly activeTableKeys = new Set<string>();
    readonly paginationStates = new Map<string, { current: number; pageSize: number }>();
    readonly paginationWindows = new Map<string, () => VNode[]>();
    readonly activePaginationKeys = new Set<string>();
    readonly counterValues = new Map<string, number>();
    readonly activeCounterKeys = new Set<string>();
    readonly closedAlerts = new Set<string>();
    readonly popupOpen = new Map<string, boolean>();
    readonly activePopupKeys = new Set<string>();
    readonly popupFocus = new Set<string>();
    readonly popupCloseTimers = new Map<string, ReturnType<typeof setTimeout>>();
    readonly hoveredPopups = new Set<string>();
    restoringPopupFocus = false;
    readonly activeScrollViewKeys = new Set<string>();
    readonly activeStackKeys = new Set<string>();
    readonly activeFlexKeys = new Set<string>();
    readonly virtualGridLayouts = new Map<string, VirtualGridLayout>();
    readonly activeVirtualGridKeys = new Set<string>();
    readonly forms = new Map<string, FormState>();
    readonly activeFormKeys = new Set<string>();
    readonly keyedNodes = new Map<string, SceneNode>();
    readonly nodeTransformOverrides = new Map<SceneNode, CanvasFrameNodeTransform>();
    readonly pointerSequences = new Map<number, PointerSequence>();
    activeSlider: SceneNode | null = null;
    activeSliderPointerId: number | null = null;
    activeButton: SceneNode | null = null;
    hoveredGlassButton: SceneNode | null = null;
    glassTabsPointer: { node: SceneNode; x: number; y: number } | null = null;
    readonly glassButtonHoverSprings = new Map<
        SceneNode,
        { value: number; velocity: number; target: number }
    >();
    readonly glassSliderDragSprings = new Map<
        SceneNode,
        { value: number; velocity: number; target: number }
    >();
    reducedMotion = false;
    activeGlassTabs: { node: SceneNode; pointerId: number; x: number; moved: boolean } | null =
        null;
    activeGridScroll: GridScrollGesture | null = null;
    activeDropdownScroll: {
        node: SceneNode;
        pointerId: number;
        pointerY: number;
        scrollTop: number;
        moved: boolean;
    } | null = null;
    activeMenuScroll: {
        node: SceneNode;
        pointerId: number;
        pointerY: number;
        scrollTop: number;
        scrollRatio: number;
        onScrollbar: boolean;
        moved: boolean;
    } | null = null;
    hoveredDropdown: SceneNode | null = null;
    hoveredMenu: SceneNode | null = null;
    hoveredTable: {
        background: SceneNode;
        canvas: CanvasEventTarget;
        clientX: number;
        clientY: number;
    } | null = null;
    /** The video node whose seek track is being scrubbed, mirroring the slider drag gesture. */
    activeVideo: SceneNode | null = null;
    hoveredVideo: SceneNode | null = null;
    currentFrameTime = 0;
}
