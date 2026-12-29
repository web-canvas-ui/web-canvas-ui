import type {
    AccessibilitySnapshot,
    CanvasRenderStats,
    InputLayout,
    TextControlProps,
    VNode,
} from '../types';
import type { HitSnapshot } from '../engine/hit-test';
import type { CarouselDrawProps } from '../components/Carousel';

export interface WorkerVideoState {
    readyState: number;
    seeking: boolean;
    videoWidth: number;
    videoHeight: number;
    currentTime: number;
    duration: number;
    paused: boolean;
    ended: boolean;
    muted: boolean;
    loop: boolean;
    fullscreen?: boolean;
    pictureInPicture?: boolean;
    error?: string;
    loadFailed?: boolean;
}

export interface WorkerCallbackReference {
    __canvasWorkerCallback: number;
    kind?: 'custom-hit-test';
}

export interface WorkerFormControllerReference {
    __canvasWorkerFormController: string;
}

export interface WorkerCarouselControllerReference {
    __canvasWorkerCarouselController: string;
}

export interface WorkerSerializedVNode {
    type: VNode['type'];
    key: VNode['key'];
    props: Record<string, unknown>;
    children: WorkerVNode[];
    gridCacheId?: number;
}

export type WorkerVNode = WorkerSerializedVNode | { type: 'grid-reference'; gridCacheId: number };

export type WorkerRequest =
    | {
          type: 'init';
          width: number;
          height: number;
          pixelRatio: number;
          accessibility?: boolean;
          reducedMotion?: boolean;
          showComponentBounds?: boolean;
          touchEnabled?: boolean;
          canvas: OffscreenCanvas;
          tree: WorkerVNode[];
      }
    | { type: 'resize'; width: number; height: number; pixelRatio: number }
    | { type: 'motion-preference'; reduced: boolean }
    | { type: 'set-accessibility'; enabled: boolean }
    | { type: 'set-touch-enabled'; enabled: boolean }
    | { type: 'update'; tree: WorkerVNode[]; refreshId?: number }
    | {
          type: 'pointer';
          action: 'down' | 'move' | 'up' | 'cancel' | 'leave';
          event: WorkerPointer;
          gestureId?: number;
      }
    | {
          type: 'popup-event';
          action: 'down' | 'move' | 'leave' | 'outside-down' | 'escape';
          event?: WorkerPointer;
      }
    | { type: 'wheel'; x: number; y: number; deltaY: number }
    | { type: 'callback-result'; requestId: number; value?: unknown; error?: string }
    | { type: 'bridge-event'; id: string; event: string; value?: unknown; revision?: number }
    | { type: 'file-result'; requestId: number; files: File[] }
    | { type: 'video-state'; id: string; state: WorkerVideoState }
    | { type: 'video-frame'; id: string; frame: ImageBitmap; state: WorkerVideoState }
    | { type: 'image-fallback-error'; id: string; src: string }
    | { type: 'form-set-field'; id: string; name: string; value: unknown }
    | {
          type: 'carousel-command';
          id: string;
          action: 'previous' | 'next' | 'go-to';
          index?: number;
      }
    | { type: 'set-theme-colors'; colors: Record<string, string> }
    | { type: 'set-static-cache'; enabled: boolean }
    | { type: 'set-component-guides'; enabled: boolean }
    | { type: 'request-render' }
    | { type: 'set-transform'; key: string; transform: Record<string, unknown> }
    | { type: 'set-transforms'; updates: Record<string, Record<string, unknown>> }
    | { type: 'clear-transform'; key: string }
    | { type: 'pointer-capture'; pointerId: number; captured: boolean }
    | { type: 'dispose' }
    | WorkerBridgeRequest;

export interface WorkerPointer {
    x: number;
    y: number;
    pointerId: number;
    captureGestureId?: number;
    pointerType?: string;
    pressure?: number;
    isPrimary?: boolean;
    button?: number;
    buttons?: number;
    hitSnapshotRevision?: number;
    hitTargetKey?: string;
    customHitResults: Record<number, boolean>;
}

export type WorkerBridgeRequest =
    | { type: 'bridge'; method: 'mount'; id: string; props: TextControlProps; layout: InputLayout }
    | {
          type: 'bridge';
          method: 'update';
          id: string;
          props: TextControlProps;
          layout: InputLayout;
          inputRevision?: number;
      }
    | { type: 'bridge'; method: 'unmount'; id: string }
    | { type: 'bridge'; method: 'focus'; id: string }
    | {
          type: 'bridge';
          method: 'pick-files';
          requestId: number;
          accept: string | undefined;
          multiple: boolean;
      }
    | { type: 'bridge'; method: 'overlay-visible'; visible: boolean }
    | { type: 'bridge'; method: 'prepare-accessibility'; dialogId: string | undefined }
    | { type: 'bridge'; method: 'sync-accessibility'; snapshot: AccessibilitySnapshot }
    | {
          type: 'bridge';
          method: 'sync-popup-overlays';
          overlays: Array<{ x: number; y: number; width: number; height: number; layer: number }>;
      }
    | { type: 'bridge'; method: 'mount-video'; id: string; src: string }
    | {
          type: 'bridge';
          method: 'video-command';
          id: string;
          command: 'play' | 'pause' | 'seek' | 'muted' | 'loop' | 'capture' | 'fullscreen';
          value?: number | boolean;
      }
    | { type: 'bridge'; method: 'unmount-video'; id: string };

export type WorkerResponse =
    | { type: 'error'; message: string }
    | { type: 'ready' }
    | { type: 'refresh-complete'; id: number }
    | { type: 'pointer-down-result'; gestureId: number; pointerId: number; coalescible: boolean }
    | { type: 'pointer-move-result'; gestureId: number; pointerId: number }
    | { type: 'callback'; requestId: number; callbackId: number; args: unknown[] }
    | { type: 'frame'; time: number; deltaTime: number; renderStats: CanvasRenderStats | null }
    | { type: 'event'; event: unknown }
    | { type: 'form-state'; id: string; values: Record<string, unknown> }
    | { type: 'hit-snapshot'; snapshot: HitSnapshot }
    | { type: 'media-layout'; items: WorkerMediaLayout[] }
    | WorkerBridgeRequest
    | {
          type: 'bridge';
          method: 'pointer-capture';
          pointerId: number;
          captureGestureId?: number;
          captured: boolean;
      }
    | { type: 'custom-hit-descriptors'; descriptors: CustomHitDescriptor[] };

export interface WorkerMediaLayout {
    id: string;
    type: 'image' | 'video';
    src: string;
    layout: InputLayout;
    objectFit: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
    objectPosition?: { x?: number; y?: number };
    opacity: number;
    controlsVisible: boolean;
    carouselControls?: Array<{
        transform: InputLayout['transform'];
        props: Pick<
            CarouselDrawProps,
            | 'width'
            | 'height'
            | '_activeIndex'
            | '_itemCount'
            | 'showArrows'
            | 'showDots'
            | 'arrowColor'
            | 'dotColor'
            | 'activeDotColor'
        >;
    }>;
}

export interface CustomHitDescriptor {
    callbackId: number;
    transform: readonly [number, number, number, number, number, number];
    width: number;
    height: number;
    scrollTop?: number;
    maxScroll?: number;
    clips?: Array<{
        transform: readonly [number, number, number, number, number, number];
        width: number;
        height: number;
    }>;
}
