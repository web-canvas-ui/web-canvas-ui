import React, {
    useCallback,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    AccessibilityInfo,
    Animated,
    BackHandler,
    PixelRatio,
    Platform,
    Pressable,
    Image as NativeImage,
    ScrollView as NativeScrollView,
    Text as NativeText,
    TextInput as NativeTextInput,
    View,
    type GestureResponderEvent,
    type KeyboardTypeOptions,
    type LayoutChangeEvent,
    type PointerEvent as NativePointerEvent,
    type TextStyle,
    type ViewStyle,
} from 'react-native';
import {
    Canvas as WebGPUCanvas,
    useDevice,
    type CanvasRef,
    type RNCanvasContext,
} from 'react-native-webgpu';
import type { CanvasProps, InputProps } from './components';
import { useNativeForms } from './forms';
import { NativeFormFocus, nativeFormBlurTargets, observeOutsidePointer } from './form-focus';
import { NativeFormTouchContext } from './CanvasTouchRoot';
import { checkboxSelection, radioSelection } from '../components/ChoiceGroup/logic';
import { number } from '../components/draw-utils';
import { gridScrollbarMetrics } from '../engine/vnodes';
import { scrollbarThumbVisual } from '../components/Scrollbar';
import { stepNumber } from '../components/InputNumber/logic';
import { NumberInputOverlay } from './NumberInputOverlay';
import { VideoOverlay } from './VideoOverlay';
import { UploadOverlay } from './UploadOverlay';
import { DropdownOverlay } from './DropdownOverlay';
import { DatePickerOverlay } from './DatePickerOverlay';
import { activeNativeDialog, cancelNativeDialog } from './dialog';
import { NativeTooltipOverlay, useNativeTooltips } from './NativeTooltip';
import { useNativePopovers } from './NativePopover';
import type { NativePopover } from './popover';
import { Group } from './components/Group';
import { applyNativeTheme, nativePalette, nativeThemeFromClassName } from './theme';
import { expandNativeComposites, type CompositeState, type NativeAutoplay } from './composites';
import { createNativeCarouselBindings, NativeCarouselMotion } from './carousel';
import {
    nativeCarouselTouchDelta,
    nativeCarouselTouchDirection,
    startNativeCarouselTouch,
    type NativeCarouselTouch,
} from './touch';
import { glassRegions, nativeClipScissor, nativeFrameDamage, nativeVertexUpdates } from './damage';
import { stepGlassHover } from '../glass-components/spring';
import { advanceLenses, type LensSprings } from './lens-motion';
import {
    nativeGlassTabsDragPoint,
    nativeGlassTabsDragPosition,
    nativeGlassTabsDropIndex,
    startNativeGlassTabsDrag,
    type NativeGlassTabsDrag,
} from './glass-tabs';
import { nativeImageBounds } from './image';
import { nativeAlphabeticTextTranslation, nativeWebTextBaselineOffset } from './text-baseline';
import { NativeFrameScene } from './frame';
import { characterAnimationDuration } from '../components/Character';
import {
    advanceCharacterSwing,
    canBufferCharacterSwing,
    syncCharacterAnimation,
    type CharacterPlayback,
} from '../components/Character/logic';
import type {
    CharacterAnimation,
    CharacterWeapons,
} from '../components/Character';
import { NativeGuides } from './guides';
import { hitNativeCanvas, NativeEventSequence } from './events';
import {
    expandNativePagination,
    reconcileNativePagination,
    type NativePaginationState,
} from './pagination';
import { expandNativeCounter, reconcileNativeCounter, type NativeCounterState } from './counter';
import {
    createNativeCanvasFrame,
    hitTestNativeButton,
    hitTestNativeChoice,
    hitTestNativeSlider,
    hitTestNativeSwitch,
    isInsideNativeInput,
    nativeSliderValueAt,
    type NativeCanvasFrame,
    type NativeCanvasNode,
    type NativeClip,
    type NativeTextLayer,
    nativeTextLayersEqual,
} from './scene';
import { nativeContentHeight, nativeGridViewportBounds, nativeScrollbarPaint } from './scroll-view';
import { nativeLocalPoint } from './transform';
import type { CanvasRenderStats, Transform } from '../types';
import type { CanvasHandle } from '../canvas-handle';

declare const process: { env: { NODE_ENV?: string } };

const TransformedLayerContext = React.createContext(false);
const ComponentBoundsContext = React.createContext(false);
const TouchEnabledContext = React.createContext(false);

function developmentGuidesAvailable(): boolean {
    return typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV === 'development';
}

function layerTransform(layer: { x: number; y: number; transform?: Transform }): ViewStyle {
    if (!layer.transform) return {};
    const [a, b, c, d, e, f] = layer.transform;
    const tx = a * layer.x + c * layer.y + e - layer.x;
    const ty = b * layer.x + d * layer.y + f - layer.y;
    return {
        transformOrigin: [0, 0, 0],
        transform: [
            {
                matrix:
                    Platform.OS === 'web'
                        ? [a, b, c, d, tx, ty]
                        : [a, b, 0, 0, c, d, 0, 0, 0, 0, 1, 0, tx, ty, 0, 1],
            },
        ],
    };
}

function clippedOverlay(
    element: React.ReactElement,
    clip: NativeClip | undefined,
    width: number,
    height: number,
): React.ReactElement {
    if (!clip) return element;
    return (
        <View
            key={element.key}
            pointerEvents="box-none"
            style={{
                position: 'absolute',
                left: clip.x,
                top: clip.y,
                width: clip.width,
                height: clip.height,
                overflow: 'hidden',
            }}
        >
            <View
                pointerEvents="box-none"
                style={{
                    position: 'absolute',
                    left: -clip.x,
                    top: -clip.y,
                    width,
                    height,
                }}
            >
                {element}
            </View>
        </View>
    );
}

function CarouselTimer({ timer }: { timer: NativeAutoplay }) {
    const next = useRef(timer.next);
    useEffect(() => {
        next.current = timer.next;
    }, [timer.next]);
    useEffect(() => {
        const handle = setInterval(() => next.current(), timer.interval);
        return () => clearInterval(handle);
    }, [timer.interval, timer.index]);
    return null;
}

function NativeImageLayer({ image }: { image: NativeCanvasFrame['images'][number] }) {
    const [size, setSize] = useState<{ width: number; height: number }>();
    const reportImageError = (reason: unknown) => {
        const error = new Error(`Canvas image failed to load: ${image.src}: ${String(reason)}`);
        if (image.onError) image.onError(error);
        else console.error('[web-canvas-ui/react-native]', error);
    };
    const updateSize = (width: number, height: number) => {
        if (width > 0 && height > 0) setSize({ width, height });
        else reportImageError(new Error('Image dimensions must be positive.'));
    };
    const bounds =
        size && size.width > 0 && size.height > 0
            ? nativeImageBounds(
                  image.width,
                  image.height,
                  size.width,
                  size.height,
                  image.objectFit,
                  image.objectPosition,
              )
            : { left: 0, top: 0, width: image.width, height: image.height };
    return (
        <View
            pointerEvents="none"
            style={{
                position: 'absolute',
                left: image.x,
                top: image.y,
                width: image.width,
                height: image.height,
                overflow: 'hidden',
                ...layerTransform(image),
            }}
        >
            <NativeImage
                accessible={false}
                source={{ uri: image.src }}
                resizeMode={size ? 'stretch' : 'contain'}
                onLoad={(event) => {
                    if (Platform.OS === 'web') {
                        NativeImage.getSize(image.src, updateSize, reportImageError);
                    } else {
                        const { width, height } = event.nativeEvent.source;
                        updateSize(width, height);
                    }
                }}
                onError={(event) => reportImageError(event.nativeEvent.error)}
                style={{ position: 'absolute', ...bounds }}
            />
        </View>
    );
}

function useGlassHover() {
    const [hover, setHover] = useState<{ key: string; value: number; velocity: number }>();
    const spring = useRef({ key: '', value: 0, velocity: 0, target: 0 });
    const handle = useRef<number | null>(null);
    useEffect(
        () => () => {
            if (handle.current !== null) cancelAnimationFrame(handle.current);
        },
        [],
    );
    const animate = useCallback((key: string, active: boolean) => {
        const state = spring.current;
        if (!active && state.key !== key) return;
        if (state.key !== key) Object.assign(state, { key, value: 0, velocity: 0 });
        state.target = active ? 1 : 0;
        if (handle.current !== null) return;
        let last = performance.now();
        function tick(now: number) {
            const done = stepGlassHover(state, Math.max(0, Math.min((now - last) / 1000, 1 / 30)));
            last = now;
            setHover(done && !state.target ? undefined : { ...state });
            handle.current = done ? null : requestAnimationFrame(tick);
        }
        handle.current = requestAnimationFrame(tick);
    }, []);
    return { hover, animate };
}

interface GPUResources {
    context: RNCanvasContext;
    pipeline: GPURenderPipeline;
    clearPipeline: GPURenderPipeline;
    retained: GPUTexture | null;
    backdrop: GPUTexture | null;
    binding: GPUBindGroup | null;
    previous: Float32Array | null;
    previousBatches: NativeCanvasFrame['batches'];
    device: GPUDevice;
    vertexBuffer: GPUBuffer | null;
    vertexCapacity: number;
}

interface LayoutSize {
    width: number;
    height: number;
}

const SHADER = `
@group(0) @binding(0) var backdrop: texture_2d<f32>;
@group(0) @binding(1) var linearSampler: sampler;

struct VertexInput {
    @location(0) position: vec2f,
    @location(1) color: vec4f,
    @location(2) localPosition: vec2f,
    @location(3) size: vec2f,
    @location(4) radius: f32,
    @location(5) glassEffect: f32,
}

struct VertexOutput {
    @builtin(position) position: vec4f,
    @location(0) color: vec4f,
    @location(1) localPosition: vec2f,
    @location(2) size: vec2f,
    @location(3) radius: f32,
    @location(4) glassEffect: f32,
}

@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
    var output: VertexOutput;
    output.position = vec4f(input.position, 0.0, 1.0);
    output.color = input.color;
    output.localPosition = input.localPosition;
    output.size = input.size;
    output.radius = input.radius;
    output.glassEffect = input.glassEffect;
    return output;
}

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let halfSize = input.size * 0.5;
    let distanceFromCorner = abs(input.localPosition - halfSize) - (halfSize - vec2f(input.radius));
    let shapeDistance = length(max(distanceFromCorner, vec2f(0.0))) +
        min(max(distanceFromCorner.x, distanceFromCorner.y), 0.0) - input.radius;
    let edge = max(fwidth(shapeDistance) * 0.5, 0.001);
    let pixel = max(fwidth(input.localPosition), vec2f(0.0001));
    let localDx = dpdx(input.localPosition);
    let localDy = dpdy(input.localPosition);
    let coverage = select(1.0, 1.0 - smoothstep(-edge, edge, shapeDistance), input.radius > 0.0);
    if (input.glassEffect == -2000.0 || input.glassEffect == -2001.0) {
        return vec4f(input.color.rgb, input.color.a * coverage);
    }
    if (input.glassEffect <= -1000.0) {
        let progress = clamp(-input.glassEffect - 1000.0, 0.0, 1.0);
        let stroke = input.radius;
        let cap = input.size.y;
        let ringRadius = (input.size.x - stroke) * 0.5;
        let point = input.localPosition - vec2f(input.size.x * 0.5);
        let sweep = progress * 6.28318530718;
        var angle = atan2(point.x, -point.y);
        if (angle < 0.0) { angle += 6.28318530718; }
        let ringDistance = abs(length(point) - ringRadius) - stroke * 0.5;
        var distance = ringDistance;
        if (progress < 1.0 && angle > sweep) {
            distance = 1000000.0;
            if (cap > 0.0) {
                let startDelta = point - vec2f(0.0, -ringRadius);
                let endNormal = vec2f(sin(sweep), -cos(sweep));
                let endTangent = vec2f(cos(sweep), sin(sweep));
                let endDelta = point - endNormal * ringRadius;
                let startLocal = vec2f(startDelta.x, -startDelta.y);
                let endLocal = vec2f(dot(endDelta, endTangent), dot(endDelta, endNormal));
                let corner = vec2f(cap, stroke * 0.5);
                let qStart = abs(startLocal) - corner + vec2f(cap);
                let qEnd = abs(endLocal) - corner + vec2f(cap);
                let startDistance = length(max(qStart, vec2f(0.0))) +
                    min(max(qStart.x, qStart.y), 0.0) - cap;
                let endDistance = length(max(qEnd, vec2f(0.0))) +
                    min(max(qEnd.x, qEnd.y), 0.0) - cap;
                distance = max(ringDistance, min(startDistance, endDistance));
            }
        }
        let ringEdge = max(max(pixel.x, pixel.y) * 0.5, 0.001);
        return vec4f(input.color.rgb, input.color.a * (1.0 - smoothstep(-ringEdge, ringEdge, distance)));
    }
    if (input.radius < 0.0) {
        let left = clamp(input.localPosition.x / pixel.x + 0.5, 0.0, 1.0);
        let right = clamp((input.size.x - input.localPosition.x) / pixel.x + 0.5, 0.0, 1.0);
        return vec4f(input.color.rgb, input.color.a * min(left, right));
    }
    if (input.glassEffect < 0.0) {
        let strokeWidth = -input.glassEffect;
        let strokeCoverage = coverage * smoothstep(-strokeWidth - edge, -strokeWidth + edge, shapeDistance);
        return vec4f(input.color.rgb, input.color.a * strokeCoverage);
    }
    if (input.glassEffect > 0.5) {
        let offset = input.localPosition - halfSize;
        let frosted = (u32(input.glassEffect) - 1u) % 4u >= 2u;
        if (shapeDistance > edge) {
            if (frosted) { return vec4f(0.0); }
            let reach = min(11.0, input.size.y * 0.30);
            let below = clamp(offset.y / halfSize.y, -1.0, 1.0);
            let falloff = max(0.0, 1.0 - shapeDistance / reach);
            let shade = (0.125 + 0.065 * below) * falloff * falloff;
            return vec4f(0.03, 0.04, 0.06, shade);
        }
        let radial = offset / halfSize;
        let corner = max(distanceFromCorner, vec2f(0.0));
        let side = select(vec2f(0.0, 1.0), vec2f(1.0, 0.0), distanceFromCorner.x > distanceFromCorner.y);
        let normal = sign(offset) * select(side, corner / max(length(corner), 0.001), length(corner) > 0.001);
        let depth = max(0.0, -shapeDistance);
        let thickness = clamp(min(halfSize.x, halfSize.y) * 0.64, 1.0, 26.0);
        let bevel = 1.0 - smoothstep(0.0, thickness, depth);
        // Refract through a rounded meniscus with a flatter magnifying center.
        let slope = clamp(1.0 - depth / thickness, 0.0, 0.999);
        let ray = refract(vec3f(0, 0, -1), vec3f(normal * slope, sqrt(1.0 - slope * slope)), 0.72);
        let localBend = (-ray.xy * 1.55 + radial * 0.14) * thickness;
        var bend = localBend / pixel;
        let spreadAmount = 0.45 + 0.8 * bevel;
        let spread = spreadAmount / pixel;
        var blur1 = spread;
        var blur2 = vec2f(spread.x, -spread.y);
        let rotated = u32(input.glassEffect) % 2u == 0u;
        let gradient = input.glassEffect >= 5.0;
        if (rotated) {
            let det = localDx.x * localDy.y - localDy.x * localDx.y;
            let safeDet = select(-0.000001, 0.000001, det >= 0.0);
            let inverseDet = 1.0 / select(safeDet, det, abs(det) > 0.000001);
            let axisX = vec2f(localDy.y, -localDx.y) * inverseDet;
            let axisY = vec2f(-localDy.x, localDx.x) * inverseDet;
            bend = axisX * localBend.x + axisY * localBend.y;
            blur1 = (axisX + axisY) * spreadAmount;
            blur2 = (axisX - axisY) * spreadAmount;
        }
        let dims = vec2f(textureDimensions(backdrop));
        var center = input.position.xy - bend;
        if (frosted) { center = input.position.xy; }
        let split = bend * 0.039;
        let blur = (textureSampleLevel(backdrop, linearSampler, (center + blur1) / dims, 0.0) +
                    textureSampleLevel(backdrop, linearSampler, (center - blur1) / dims, 0.0) +
                    textureSampleLevel(backdrop, linearSampler, (center + blur2) / dims, 0.0) +
                    textureSampleLevel(backdrop, linearSampler, (center - blur2) / dims, 0.0)) * 0.25;
        let base = textureSampleLevel(backdrop, linearSampler, center / dims, 0.0);
        let red = textureSampleLevel(backdrop, linearSampler, (center + split) / dims, 0.0);
        let blue = textureSampleLevel(backdrop, linearSampler, (center - split) / dims, 0.0);
        var sampleAlpha = mix(base.a, blur.a, 0.38);
        var refracted = mix(vec3f(red.r, base.g, blue.b), blur.rgb, 0.38) / max(sampleAlpha, 0.001);
        if (frosted) {
            let axis1 = (blur1 + blur2) * (3.0 / spreadAmount);
            let axis2 = (blur1 - blur2) * (3.0 / spreadAmount);
            let soft = (base +
                textureSampleLevel(backdrop, linearSampler, (center + axis1) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center - axis1) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center + axis2) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center - axis2) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center + axis1 + axis2) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center + axis1 - axis2) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center - axis1 + axis2) / dims, 0.0) +
                textureSampleLevel(backdrop, linearSampler, (center - axis1 - axis2) / dims, 0.0)) / 9.0;
            sampleAlpha = soft.a;
            refracted = soft.rgb / max(soft.a, 0.001);
        }
        let light = dot(normal, vec2f(-0.56, -0.828));
        let rim = 1.0 - smoothstep(0.2, 1.45, depth);
        let glint = pow(abs(light), 5.0);
        let caustic = exp(-pow(abs(depth - 2.1) * 0.82, 2.0)) * max(-light, 0.0);
        let shine = rim * (0.27 + 0.72 * abs(light)) + bevel * glint * 0.3 + caustic * 0.29;
        let tint = input.color.a * select(0.52, 1.0, gradient);
        let body = mix(refracted, input.color.rgb, tint);
        let shadow = select(0.06 * bevel + 0.26 * exp(-depth * 0.58) * (1.0 - glint), 0.0, frosted);
        let glass = mix(body * (1.0 - shadow), vec3f(1.0), min(shine, 1.0));
        return vec4f(glass, coverage * max(select(base.a, sampleAlpha, frosted), min(1.0, tint + shine)));
    }
    return vec4f(input.color.rgb, input.color.a * coverage);
}
`;

function createPipeline(device: GPUDevice, format: GPUTextureFormat): GPURenderPipeline {
    const shader = device.createShaderModule({ code: SHADER });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: {
            module: shader,
            entryPoint: 'vertexMain',
            buffers: [
                {
                    arrayStride: 48,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: 'float32x2' },
                        { shaderLocation: 1, offset: 8, format: 'float32x4' },
                        { shaderLocation: 2, offset: 24, format: 'float32x2' },
                        { shaderLocation: 3, offset: 32, format: 'float32x2' },
                        { shaderLocation: 4, offset: 40, format: 'float32' },
                        { shaderLocation: 5, offset: 44, format: 'float32' },
                    ],
                },
            ],
        },
        fragment: {
            module: shader,
            entryPoint: 'fragmentMain',
            targets: [
                {
                    format,
                    blend: {
                        color: {
                            srcFactor: 'src-alpha',
                            dstFactor: 'one-minus-src-alpha',
                            operation: 'add',
                        },
                        alpha: {
                            srcFactor: 'one',
                            dstFactor: 'one-minus-src-alpha',
                            operation: 'add',
                        },
                    },
                },
            ],
        },
        primitive: { topology: 'triangle-list' },
    });
}

function createClearPipeline(device: GPUDevice, format: GPUTextureFormat) {
    const module = device.createShaderModule({
        code: `
        @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
            let corners = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
            return vec4f(corners[i], 0, 1);
        }
        @fragment fn fs() -> @location(0) vec4f { return vec4f(0); }
    `,
    });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    });
}

function nextBufferCapacity(required: number): number {
    let capacity = 256;
    while (capacity < required) capacity *= 2;
    return capacity;
}

function drawFrame(
    resources: GPUResources,
    frame: NativeCanvasFrame,
    logicalWidth: number,
    logicalHeight: number,
    staticCache: boolean,
): Omit<CanvasRenderStats, 'renderId'> | null {
    const started = performance.now();
    let drawCalls = 0;
    const { context, device, pipeline } = resources;
    const dirty = resources.retained
        ? nativeFrameDamage(
              resources.previous
                  ? { vertices: resources.previous, batches: resources.previousBatches }
                  : null,
              frame,
              logicalWidth,
              logicalHeight,
              resources.retained.width,
              resources.retained.height,
          )
        : undefined;
    if (dirty === null) return null;
    const target = context.getCurrentTexture();
    // The surface can round fractional pixel ratios differently from the layout.
    if (resources.retained?.width !== target.width || resources.retained.height !== target.height) {
        resources.retained?.destroy();
        resources.retained = device.createTexture({
            size: [target.width, target.height],
            format: target.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        });
        resources.previous = null;
    }
    const retained = resources.retained;
    const damage =
        resources.previous && dirty
            ? dirty
            : { x: 0, y: 0, width: target.width, height: target.height };
    const lenses = glassRegions(frame.vertices, target.width, target.height, damage);
    const partial = damage.width !== retained.width || damage.height !== retained.height;
    const backdropWidth = lenses.length ? target.width : 1;
    const backdropHeight = lenses.length ? target.height : 1;
    if (
        !resources.backdrop ||
        resources.backdrop.width < backdropWidth ||
        resources.backdrop.height < backdropHeight
    ) {
        resources.backdrop?.destroy();
        resources.backdrop = device.createTexture({
            size: [backdropWidth, backdropHeight],
            format: target.format,
            usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
        });
        resources.binding = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: resources.backdrop.createView() },
                {
                    binding: 1,
                    resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }),
                },
            ],
        });
    }
    if (frame.vertexCount > 0) {
        const required = frame.vertices.byteLength;
        let previous = staticCache ? resources.previous : null;
        if (resources.vertexCapacity < required) {
            resources.vertexBuffer?.destroy();
            resources.vertexCapacity = nextBufferCapacity(required);
            resources.vertexBuffer = device.createBuffer({
                size: resources.vertexCapacity,
                usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
            });
            previous = null;
        }
        const vertexBuffer = resources.vertexBuffer;
        if (!vertexBuffer) throw new Error('React Native WebGPU vertex buffer is unavailable.');
        for (const update of nativeVertexUpdates(previous, frame.vertices)) {
            device.queue.writeBuffer(
                vertexBuffer,
                update.start * Float32Array.BYTES_PER_ELEMENT,
                frame.vertices.subarray(update.start, update.end),
            );
        }
    }

    const encoder = device.createCommandEncoder();
    const begin = (load: boolean) =>
        encoder.beginRenderPass({
            colorAttachments: [
                {
                    view: retained.createView(),
                    clearValue: { r: 0, g: 0, b: 0, a: 0 },
                    loadOp: load ? 'load' : 'clear',
                    storeOp: 'store',
                },
            ],
        });
    let pass = begin(partial);
    if (partial) {
        // Clear old pixels inside the scissor before replaying overlapping translucent layers.
        pass.setScissorRect(damage.x, damage.y, damage.width, damage.height);
        pass.setPipeline(resources.clearPipeline);
        pass.draw(3);
        drawCalls++;
    }
    let first = 0;
    let batchIndex = 0;
    function drawUntil(end: number) {
        while (first < end) {
            const batch = frame.batches[batchIndex];
            if (!batch) throw new Error('React Native WebGPU draw batch is missing.');
            const batchEnd = Math.min(end, batch.start + batch.count);
            const scissor = nativeClipScissor(
                batch.clip,
                logicalWidth,
                logicalHeight,
                retained.width,
                retained.height,
                damage,
            );
            if (scissor) {
                pass.setScissorRect(scissor.x, scissor.y, scissor.width, scissor.height);
                pass.setPipeline(pipeline);
                pass.setBindGroup(0, resources.binding);
                pass.setVertexBuffer(0, resources.vertexBuffer);
                pass.draw(batchEnd - first, 1, first);
                drawCalls++;
            }
            first = batchEnd;
            if (first === batch.start + batch.count) batchIndex++;
        }
    }
    for (const lens of lenses) {
        drawUntil(lens.first);
        pass.end();
        const origin = { x: lens.x, y: lens.y };
        encoder.copyTextureToTexture(
            { texture: retained, origin },
            { texture: resources.backdrop, origin },
            [lens.width, lens.height],
        );
        pass = begin(true);
    }
    drawUntil(frame.vertexCount);
    pass.end();
    encoder.copyTextureToTexture({ texture: retained }, { texture: target }, [
        retained.width,
        retained.height,
    ]);
    device.queue.submit([encoder.finish()]);
    context.present();
    resources.previous = frame.vertices;
    resources.previousBatches = frame.batches;
    return {
        mode: partial ? 'partial' : 'full',
        duration: performance.now() - started,
        paintPixels: damage.width * damage.height,
        canvasPixels: retained.width * retained.height,
        drawCalls,
    };
}

function textStyle(layer: NativeCanvasFrame['textLayers'][number]): TextStyle {
    return {
        width: layer.width,
        fontSize: layer.fontSize,
        fontFamily: layer.fontFamily,
        fontWeight: layer.fontWeight,
        color: layer.color,
        textAlign: layer.textAlign,
        // React Native Web also accepts the CSS overline combinations in the shared contract.
        textDecorationLine: layer.textDecoration as TextStyle['textDecorationLine'],
        includeFontPadding: false,
        lineHeight: layer.lineHeight,
        transform:
            layer.textOffsetY === undefined ? undefined : [{ translateY: layer.textOffsetY }],
    };
}

function NativeTextContent({
    layer,
    accessibility,
}: {
    layer: NativeCanvasFrame['textLayers'][number];
    accessibility: boolean;
}): React.ReactElement {
    const [fontVersion, setFontVersion] = useState(0);
    const [measurement, setMeasurement] = useState<{ key: string; translation: number } | null>(
        null,
    );
    const isWeb = Platform.OS === 'web';
    const baseline = isWeb ? layer.baseline : undefined;
    const nativeAlphabetic = !isWeb && layer.baseline === 'alphabetic';
    const measurementKey = JSON.stringify([
        layer.text,
        layer.width,
        layer.fontFamily,
        layer.fontSize,
        layer.fontWeight,
        layer.lineHeight,
        layer.numberOfLines,
    ]);
    useEffect(() => {
        if (!baseline || baseline === 'top' || typeof document === 'undefined' || !document.fonts)
            return;
        const update = () => setFontVersion((version) => version + 1);
        document.fonts.addEventListener('loadingdone', update);
        return () => document.fonts.removeEventListener('loadingdone', update);
    }, [baseline]);
    const offset = useMemo(() => {
        if (!baseline || baseline === 'top') return 0;
        if (typeof document === 'undefined')
            throw new Error('Canvas text baseline measurement requires a document.');
        const context = document.createElement('canvas').getContext('2d');
        if (!context) throw new Error('Canvas text baseline measurement is unavailable.');
        return nativeWebTextBaselineOffset(context, layer);
    }, [baseline, layer.fontFamily, layer.fontSize, layer.fontWeight, fontVersion]);
    const pending = nativeAlphabetic && layer.text !== '' && measurement?.key !== measurementKey;
    const nativeTranslation =
        measurement?.key === measurementKey ? measurement.translation : layer.textOffsetY;
    return (
        <NativeText
            pointerEvents="none"
            selectable={false}
            aria-hidden={accessibility && (layer.button || layer.accessibilityHidden)}
            accessibilityElementsHidden={
                accessibility && (layer.button || layer.accessibilityHidden)
            }
            importantForAccessibility={
                accessibility && (layer.button || layer.accessibilityHidden)
                    ? 'no-hide-descendants'
                    : 'auto'
            }
            numberOfLines={layer.numberOfLines}
            ellipsizeMode={layer.ellipsizeMode ?? 'tail'}
            onTextLayout={
                nativeAlphabetic
                    ? (event) => {
                          const line = event.nativeEvent.lines[0];
                          if (!line && layer.text === '') return;
                          let translation = layer.textOffsetY ?? 0;
                          if (
                              !line ||
                              !Number.isFinite(line.y) ||
                              !Number.isFinite(line.ascender) ||
                              line.ascender < 0
                          ) {
                              console.error(
                                  '[web-canvas-ui/react-native]',
                                  new Error('React Native text baseline measurement is invalid.'),
                              );
                          } else translation = nativeAlphabeticTextTranslation(line);
                          setMeasurement((current) =>
                              current?.key === measurementKey && current.translation === translation
                                  ? current
                                  : { key: measurementKey, translation },
                          );
                      }
                    : undefined
            }
            style={[
                textStyle(layer),
                offset ? { transform: [{ translateY: (layer.textOffsetY ?? 0) + offset }] } : null,
                nativeAlphabetic
                    ? {
                          opacity: pending ? 0 : 1,
                          transform:
                              nativeTranslation === undefined
                                  ? undefined
                                  : [{ translateY: nativeTranslation }],
                      }
                    : null,
            ]}
        >
            {layer.text}
        </NativeText>
    );
}

const NativeTextOverlay = React.memo(
    function NativeTextOverlay({
        layer,
        accessibility,
        width,
        height,
    }: {
        layer: NativeTextLayer;
        accessibility: boolean;
        width: number;
        height: number;
    }) {
        return clippedOverlay(
            <View
                key={layer.key}
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: layer.x,
                    top: layer.y,
                    width: layer.width,
                    height: layer.height,
                    justifyContent:
                        layer.button || layer.centerVertically ? 'center' : 'flex-start',
                    overflow: layer.accessibilityHidden ? 'hidden' : 'visible',
                    ...layerTransform(layer),
                }}
            >
                <NativeTextContent layer={layer} accessibility={accessibility} />
            </View>,
            layer.clip,
            width,
            height,
        );
    },
    (before, after) => {
        return (
            before.accessibility === after.accessibility &&
            before.width === after.width &&
            before.height === after.height &&
            nativeTextLayersEqual(before.layer, after.layer)
        );
    },
);

function nativeKeyboardType(type: InputProps['type']): KeyboardTypeOptions {
    switch (type) {
        case 'number':
            return 'decimal-pad';
        case 'email':
            return 'email-address';
        case 'tel':
            return 'phone-pad';
        case 'url':
            return 'url';
        case 'search':
            return 'web-search';
        default:
            return 'default';
    }
}

function NativeInputOverlay({
    input,
    values,
    tooltipHint,
    onTooltipFocus,
    accessibility,
}: {
    input: NativeCanvasFrame['inputs'][number];
    values: React.MutableRefObject<Record<string, string>>;
    tooltipHint?: string;
    onTooltipFocus: (focused: boolean) => void;
    accessibility: boolean;
}): React.ReactElement {
    const [focused, setFocused] = useState(false);
    const [, refresh] = useState(0);
    const currentValue = input.value ?? values.current[input.key] ?? input.defaultValue;
    const change = (value: string) => {
        if (input.value === undefined) {
            values.current[input.key] = value;
            refresh((version) => version + 1);
        }
        input.onChange?.(value);
    };
    return (
        <>
            <NativeTextInput
                accessible={accessibility}
                aria-hidden={!accessibility}
                importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                tabIndex={accessibility ? 0 : -1}
                accessibilityLabel={input.ariaLabel}
                accessibilityHint={tooltipHint}
                aria-disabled={input.disabled}
                // React Native Web treats even aria-readonly={false} as read-only.
                aria-readonly={input.readOnly || undefined}
                {...(Platform.OS === 'web' ? { disabled: input.disabled } : {})}
                value={currentValue}
                onChangeText={change}
                onFocus={() => {
                    setFocused(true);
                    onTooltipFocus(true);
                    input.onFocus?.();
                }}
                onBlur={() => {
                    setFocused(false);
                    onTooltipFocus(false);
                    input.onBlur?.();
                }}
                placeholder={input.placeholder}
                placeholderTextColor={input.placeholderColor}
                keyboardType={nativeKeyboardType(input.type)}
                secureTextEntry={input.type === 'password'}
                multiline={input.multiline}
                editable={!input.disabled && !input.readOnly}
                readOnly={input.disabled || input.readOnly}
                focusable={accessibility && !input.disabled}
                maxLength={input.maxLength}
                style={{
                    position: 'absolute',
                    zIndex: 1,
                    display: input.hidden ? 'none' : 'flex',
                    left: input.x,
                    top: input.y,
                    width: input.width,
                    height: input.height,
                    borderWidth: 1,
                    borderColor: focused ? input.focusBorderColor : input.borderColor,
                    borderRadius: input.borderRadius,
                    paddingLeft: input.padding,
                    paddingRight: input.clearable ? 34 : input.padding,
                    paddingVertical: input.multiline ? input.padding : 0,
                    backgroundColor: input.backgroundColor,
                    color: input.color,
                    fontSize: input.fontSize,
                    fontFamily: input.fontFamily,
                    textAlignVertical: input.multiline ? 'top' : 'center',
                    includeFontPadding: false,
                    opacity: input.disabled ? 0.55 : 1,
                    ...layerTransform(input),
                }}
            />
            {input.clearable && currentValue.length > 0 && !input.disabled && !input.readOnly ? (
                <Pressable
                    accessible={accessibility}
                    aria-hidden={!accessibility}
                    importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                    tabIndex={accessibility ? 0 : -1}
                    accessibilityRole="button"
                    accessibilityLabel="Clear input"
                    onPress={() => change('')}
                    style={{
                        position: 'absolute',
                        zIndex: 1,
                        display: input.hidden ? 'none' : 'flex',
                        left: input.x + input.width - 34,
                        top: input.y,
                        width: 30,
                        height: input.height,
                        alignItems: 'center',
                        justifyContent: 'center',
                        ...layerTransform({ ...input, x: input.x + input.width - 34 }),
                    }}
                >
                    <NativeText selectable={false} style={{ color: '#64748b' }}>
                        ×
                    </NativeText>
                </Pressable>
            ) : null}
        </>
    );
}

export const Canvas = React.forwardRef<CanvasHandle, CanvasProps>(function Canvas(props, ref) {
    return (
        <TouchEnabledContext.Provider value={props.touchEnabled === true}>
            <ComponentBoundsContext.Provider
                value={developmentGuidesAvailable() && props.showComponentBounds === true}
            >
                <CanvasImpl {...props} canvasHandleRef={ref} />
            </ComponentBoundsContext.Provider>
        </TouchEnabledContext.Provider>
    );
});

function useReducedMotion(): boolean {
    const [reduced, setReduced] = useState(
        () =>
            Platform.OS === 'web' &&
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    useEffect(() => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
            const query = window.matchMedia('(prefers-reduced-motion: reduce)');
            const update = () => setReduced(query.matches);
            update();
            query.addEventListener('change', update);
            return () => query.removeEventListener('change', update);
        }
        let mounted = true;
        let changed = false;
        const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
            changed = true;
            setReduced(value);
        });
        AccessibilityInfo.isReduceMotionEnabled().then(
            (value) => {
                if (mounted && !changed) setReduced(value);
            },
            (error: unknown) => console.error('[web-canvas-ui/react-native]', error),
        );
        return () => {
            mounted = false;
            subscription.remove();
        };
    }, []);
    return reduced;
}

function CanvasImpl({
    width,
    height,
    style,
    className,
    ariaLabel = 'Canvas',
    accessibility = false,
    staticCache = false,
    showGridGuides = false,
    showComponentBounds = false,
    onReady,
    onFrame,
    onEvent,
    children,
    inDialog = false,
    registerDialogEscape,
    onContentHeight,
    passthrough = false,
    canvasHandleRef,
}: CanvasProps & {
    inDialog?: boolean;
    registerDialogEscape?: (handler: (() => boolean) | null) => void;
    onContentHeight?: (height: number) => void;
    passthrough?: boolean;
    canvasHandleRef?: React.Ref<CanvasHandle>;
}): React.ReactElement {
    const { device } = useDevice();
    const inTransformedLayer = React.useContext(TransformedLayerContext);
    const touchEnabled = React.useContext(TouchEnabledContext);
    const inheritedComponentBounds = React.useContext(ComponentBoundsContext);
    const componentBoundsEnabled =
        developmentGuidesAvailable() && (showComponentBounds || inheritedComponentBounds);
    const rootRef = useRef<View>(null);
    const canvasRef = useRef<CanvasRef>(null);
    const resourcesRef = useRef<GPUResources | null>(null);
    const frameScene = useRef(new NativeFrameScene()).current;
    const frameStats = useRef<CanvasRenderStats | null>(null);
    const renderId = useRef(0);
    const onFrameRef = useRef(onFrame);
    onFrameRef.current = onFrame;
    const onEventRef = useRef(onEvent);
    onEventRef.current = onEvent;
    const eventSequence = useRef(new NativeEventSequence()).current;
    const [frameVersion, setFrameVersion] = useState(0);
    useImperativeHandle(
        canvasHandleRef,
        () => ({
            getCanvas: () =>
                Platform.OS === 'web' && rootRef.current instanceof HTMLElement
                    ? rootRef.current.querySelector('canvas')
                    : null,
            requestRender: () => {
                if (resourcesRef.current) resourcesRef.current.previous = null;
                setFrameVersion((version) => version + 1);
            },
            toDataURL: () => {
                throw new Error('React Native Canvas image export is not supported.');
            },
            toBlob: () =>
                Promise.reject(new Error('React Native Canvas image export is not supported.')),
        }),
        [],
    );
    const readyRef = useRef(false);
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const pressedControlRef = useRef<string | null>(null);
    const pressedChoiceRef = useRef<{ key: string; index: number; value: string } | null>(null);
    const glassTabsDragRef = useRef<NativeGlassTabsDrag | null>(null);
    const carouselTouchRef = useRef<NativeCarouselTouch | null>(null);
    const activeSliderRef = useRef<string | null>(null);
    const lastSliderValueRef = useRef<number | null>(null);
    const closedAlertsRef = useRef(new Set<string>());
    const [layout, setLayout] = useState<LayoutSize>({ width: 0, height: 0 });
    const [pressedKey, setPressedKey] = useState<string | null>(null);
    const { hover, animate } = useGlassHover();
    const lensSprings = useRef<LensSprings>(new Map());
    const inputValues = useRef<Record<string, string>>({});
    const [switchValues, setSwitchValues] = useState<Record<string, boolean>>({});
    const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
    const [choiceValues, setChoiceValues] = useState<Record<string, string | string[]>>({});
    const [choiceLabelWidths, setChoiceLabelWidths] = useState<Record<string, number>>({});
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [openDatePicker, setOpenDatePicker] = useState<string | null>(null);
    const openDatePickerRef = useRef<NativeCanvasFrame['datePickers'][number] | null>(null);
    const [alertVersion, setAlertVersion] = useState(0);
    const [mediaSizes, setMediaSizes] = useState<
        Readonly<Record<string, { width: number; height: number }>>
    >({});
    const [paginationStates, setPaginationStates] = useState<
        ReadonlyMap<string, NativePaginationState>
    >(() => new Map());
    const [counterStates, setCounterStates] = useState<ReadonlyMap<string, NativeCounterState>>(
        () => new Map(),
    );
    const [compositeStates, setCompositeStates] = useState<ReadonlyMap<string, CompositeState>>(
        new Map(),
    );
    const carouselMotion = useRef(new NativeCarouselMotion()).current;
    const [carouselMotionVersion, setCarouselMotionVersion] = useState(0);
    const reducedMotion = useReducedMotion();
    const hasFrameHandler = Boolean(onFrame);
    const hasEventHandler = Boolean(onEvent);
    const frameChildren = useMemo(
        () =>
            hasFrameHandler || hasEventHandler || frameScene.hasOverrides()
                ? frameScene.prepare(children, hasEventHandler)
                : children,
        [children, frameScene, frameVersion, hasEventHandler, hasFrameHandler],
    );
    const roots = useNativeForms(frameChildren);
    useEffect(() => {
        if (!onFrame) return;
        let last: number | undefined;
        let handle: number;
        const tick = (time: number) => {
            const delta = last === undefined ? 0 : Math.min(100, Math.max(0, time - last));
            last = time;
            onFrameRef.current?.(time, frameScene.context(delta, frameStats.current));
            const changes = frameScene.consumeChanges();
            if (changes.redraw && resourcesRef.current) resourcesRef.current.previous = null;
            if (changes.changed || changes.redraw) setFrameVersion((version) => version + 1);
            handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(handle);
    }, [frameScene, hasFrameHandler]);
    const formFocus = useRef(new NativeFormFocus()).current;
    const formTouch = React.useContext(NativeFormTouchContext);
    const formBlurTargets = useMemo(() => nativeFormBlurTargets(roots), [roots]);
    formFocus.update(formBlurTargets);
    useEffect(() => {
        if (Platform.OS === 'web' || !formTouch || formBlurTargets.size === 0) return;
        return formTouch.subscribe(formFocus);
    }, [formFocus, formTouch, formBlurTargets.size]);
    useEffect(() => {
        if (formBlurTargets.size === 0 || Platform.OS !== 'web' || typeof document === 'undefined')
            return;
        return observeOutsidePointer(
            document,
            () => (rootRef.current instanceof Element ? rootRef.current : null),
            () => formFocus.focus(null),
        );
    }, [formFocus, formBlurTargets.size]);
    const theme = useMemo(() => nativeThemeFromClassName(className), [className]);
    const {
        nodes: compiled,
        autoplay,
        present,
        carouselBindings,
        initialCarouselStates,
        carousels,
        touchCarousels,
    } = useMemo(
        () =>
            expandNativeComposites(
                roots,
                compositeStates,
                (key, patch) =>
                    setCompositeStates((previous) =>
                        new Map(previous).set(key, { ...previous.get(key), ...patch }),
                    ),
                nativePalette(theme),
                carouselMotion.transitions,
                (key, from, to, direction) => carouselMotion.request(key, from, to, direction),
                touchEnabled,
            ),
        [roots, compositeStates, theme, carouselMotion, carouselMotionVersion, touchEnabled],
    );
    const characterAnimations = useRef(new Map<string, CharacterPlayback>()).current;
    const [characterVersion, setCharacterVersion] = useState(0);
    useEffect(() => {
        const characters = compiled.filter((node) => node.type === 'character');
        const presentKeys = new Set(characters.map((node) => node.key));
        for (const key of characterAnimations.keys()) {
            if (!presentKeys.has(key)) characterAnimations.delete(key);
        }
        for (const node of characters) {
            const action = typeof node.props.action === 'string' ? node.props.action : 'idle';
            const request = node.props.animation as CharacterAnimation | undefined;
            const duration = characterAnimationDuration(
                node.props.weapons as CharacterWeapons | undefined,
                request,
            );
            let playback = characterAnimations.get(node.key);
            if (!playback) {
                playback = { action, elapsed: 0, animationElapsed: 0 };
                characterAnimations.set(node.key, playback);
            } else if (playback.action !== action) {
                playback.action = action;
                playback.elapsed = 0;
            }
            syncCharacterAnimation(playback, request, duration);
        }
        const active = characters.filter((node) => {
            const playback = characterAnimations.get(node.key);
            const locomotion = node.props.action === 'walk' || node.props.action === 'run';
            const duration = characterAnimationDuration(
                node.props.weapons as CharacterWeapons | undefined,
                node.props.animation as CharacterAnimation | undefined,
            );
            const oneShot =
                playback?.animationAction !== undefined &&
                duration > 0 &&
                playback.animationElapsed < duration;
            return (
                !node.hidden &&
                node.props.visible !== false &&
                node.props.paused !== true &&
                node.props.speed !== 0 &&
                (locomotion || oneShot)
            );
        });
        if (active.length === 0) return;
        let last: number | undefined;
        let handle: number;
        const tick = (time: number) => {
            const delta = last === undefined ? 0 : Math.min(100, Math.max(0, time - last));
            last = time;
            for (const node of active) {
                const playback = characterAnimations.get(node.key);
                if (!playback) continue;
                const speed = typeof node.props.speed === 'number' ? node.props.speed : 1;
                const duration = characterAnimationDuration(
                    node.props.weapons as CharacterWeapons | undefined,
                    node.props.animation as CharacterAnimation | undefined,
                );
                if (node.props.action === 'walk' || node.props.action === 'run')
                    playback.elapsed = (playback.elapsed + delta * speed) % (Math.PI * 1000);
                advanceCharacterSwing(playback, duration, delta, speed);
            }
            if (delta > 0) setCharacterVersion((version) => version + 1);
            handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(handle);
    }, [compiled, characterAnimations]);
    useLayoutEffect(() => {
        if (carouselMotion.sync(carousels, performance.now(), reducedMotion))
            setCarouselMotionVersion((version) => version + 1);
    }, [carouselMotion, carousels, reducedMotion]);
    const carouselAnimating = carouselMotion.transitions.size > 0;
    useEffect(() => {
        if (!carouselAnimating) return;
        let handle: number;
        const tick = (now: number) => {
            carouselMotion.advance(now);
            setCarouselMotionVersion((version) => version + 1);
            if (carouselMotion.transitions.size > 0) handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(handle);
    }, [carouselMotion, carouselAnimating]);
    const carouselControllers = useRef<ReturnType<typeof createNativeCarouselBindings> | null>(
        null,
    );
    if (!carouselControllers.current) carouselControllers.current = createNativeCarouselBindings();
    const carouselManager = carouselControllers.current;
    useEffect(() => {
        carouselManager.sync(carouselBindings);
    }, [carouselManager, carouselBindings]);
    useEffect(() => () => carouselManager.dispose(), [carouselManager]);
    useEffect(() => {
        if (initialCarouselStates.size === 0) return;
        setCompositeStates((previous) => {
            const next = new Map(previous);
            for (const [key, index] of initialCarouselStates) {
                if (next.get(key)?.index === undefined) next.set(key, { ...next.get(key), index });
            }
            return next;
        });
    }, [initialCarouselStates]);
    useEffect(() => {
        if ([...compositeStates.keys()].some((key) => !present.has(key))) {
            setCompositeStates(
                (previous) => new Map([...previous].filter(([key]) => present.has(key))),
            );
        }
    }, [present, compositeStates]);
    useEffect(() => {
        setPaginationStates((previous) => reconcileNativePagination(compiled, previous));
    }, [compiled]);
    useEffect(() => {
        setCounterStates((previous) => reconcileNativeCounter(compiled, previous));
    }, [compiled]);
    const updatePagination = useCallback((key: string, value: NativePaginationState) => {
        setPaginationStates((previous) => new Map(previous).set(key, value));
    }, []);
    const nodes = useMemo(() => {
        const withPagination = expandNativePagination(compiled, paginationStates, updatePagination);
        const expanded = expandNativeCounter(withPagination, counterStates, (key, value) =>
            setCounterStates((previous) => new Map(previous).set(key, value)),
        );
        const animated = expanded.map((node) => {
            if (node.type !== 'character') return node;
            const animation = characterAnimations.get(node.key);
            const action = typeof node.props.action === 'string' ? node.props.action : 'idle';
            const request = node.props.animation as CharacterAnimation | undefined;
            const duration = characterAnimationDuration(
                node.props.weapons as CharacterWeapons | undefined,
                request,
            );
            const sameAnimation =
                animation?.animationAction === request?.action &&
                animation?.animationHand === (request ? (request.hand ?? 'right') : undefined) &&
                (animation?.animationTrigger === request?.trigger ||
                    (animation !== undefined &&
                        canBufferCharacterSwing(animation, request, duration)));
            return {
                ...node,
                props: {
                    ...node.props,
                    _characterTime: animation?.action === action ? animation.elapsed : 0,
                    _characterAnimationTime: sameAnimation ? animation.animationElapsed : 0,
                },
            };
        });
        return theme ? applyNativeTheme(animated, theme) : animated;
    }, [
        compiled,
        theme,
        paginationStates,
        updatePagination,
        counterStates,
        characterAnimations,
        characterVersion,
    ]);
    useEffect(() => {
        const measured = nodes.map((node) => {
            const size = mediaSizes[node.key];
            return (node.type === 'upload' || node.type === 'video') && size
                ? {
                      ...node,
                      props: {
                          ...node.props,
                          ...size,
                          ...(node.type === 'upload' ? { value: [] } : {}),
                      },
                  }
                : node;
        });
        onContentHeight?.(nativeContentHeight(measured));
    }, [nodes, mediaSizes, onContentHeight]);
    useEffect(() => {
        const present = new Set(
            nodes
                .filter((node) => node.type === 'upload' || node.type === 'video')
                .map((node) => node.key),
        );
        setMediaSizes((current) => {
            const entries = Object.entries(current).filter(([key]) => present.has(key));
            return entries.length === Object.keys(current).length
                ? current
                : Object.fromEntries(entries);
        });
    }, [nodes]);
    const setMediaSize = useCallback((key: string, width: number, height: number) => {
        setMediaSizes((current) =>
            current[key]?.width === width && current[key]?.height === height
                ? current
                : { ...current, [key]: { width, height } },
        );
    }, []);
    const dialog = activeNativeDialog(nodes, layout.width, layout.height);
    if (inDialog && dialog) {
        throw new Error('React Native Dialog does not support nested dialogs.');
    }
    if (inTransformedLayer && dialog) {
        throw new Error('React Native Dialog cannot be nested inside a transformed canvas layer.');
    }
    const dialogKey = dialog?.node.stateKey ?? dialog?.node.key;
    const popover = useNativePopovers(
        nodes,
        layout.width,
        layout.height,
        inDialog || !!dialog || openDropdown !== null || openDatePicker !== null,
        rootRef,
    );
    const tooltip = useNativeTooltips(
        nodes,
        inDialog ||
            !!dialog ||
            openDropdown !== null ||
            openDatePicker !== null ||
            popover.visible.length > 0,
    );
    const setPopupFocus = (key: string, focused: boolean) => {
        tooltip.setFocus(key, focused);
        popover.setFocus(key, focused);
    };
    const handleCloseAlert = useCallback((key: string, callback?: () => void) => {
        if (closedAlertsRef.current.has(key)) return;
        closedAlertsRef.current.add(key);
        setAlertVersion((version) => version + 1);
        callback?.();
    }, []);
    const eventNodes = useMemo(() => nodes.filter((node) => node.type !== 'dialog'), [nodes]);
    const frame = useMemo(
        () =>
            createNativeCanvasFrame(
                eventNodes,
                layout.width,
                layout.height,
                pressedKey,
                switchValues,
                sliderValues,
                choiceValues,
                choiceLabelWidths,
                closedAlertsRef.current,
                handleCloseAlert,
                hover,
            ),
        [
            eventNodes,
            layout,
            pressedKey,
            switchValues,
            sliderValues,
            choiceValues,
            choiceLabelWidths,
            alertVersion,
            handleCloseAlert,
            hover,
        ],
    );
    const eventState = useRef({ nodes: eventNodes, frame, layout });
    eventState.current = { nodes: eventNodes, frame, layout };
    const emitPointer = useCallback(
        (
            type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
            pointerId: number,
            x: number,
            y: number,
        ) => {
            const callback = onEventRef.current;
            if (!callback) return;
            const current = eventState.current;
            eventSequence.pointer(
                type,
                pointerId,
                x,
                y,
                hitNativeCanvas(current.nodes, current.frame, x, y),
                callback,
            );
        },
        [eventSequence],
    );
    const handleNativePointer = useCallback(
        (
            type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
            event: NativePointerEvent,
        ) => {
            const root = rootRef.current;
            if (!root || !onEventRef.current || Platform.OS === 'web') return;
            const { pageX, pageY, pointerId } = event.nativeEvent;
            root.measureInWindow((left, top) => {
                if (rootRef.current === root)
                    emitPointer(type, pointerId, pageX - left, pageY - top);
            });
        },
        [emitPointer],
    );
    useEffect(() => {
        const element = rootRef.current;
        if (Platform.OS !== 'web' || !onEvent || !(element instanceof HTMLElement)) return;
        const activePointers = new Set<number>();
        const pointer = (event: PointerEvent) => {
            if (event.type === 'pointerdown') activePointers.add(event.pointerId);
            const rect = element.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const current = eventState.current;
            const x = ((event.clientX - rect.left) * current.layout.width) / rect.width;
            const y = ((event.clientY - rect.top) * current.layout.height) / rect.height;
            if (
                event.type === 'pointerdown' ||
                event.type === 'pointermove' ||
                event.type === 'pointerup' ||
                event.type === 'pointercancel'
            )
                emitPointer(event.type, event.pointerId, x, y);
            if (event.type === 'pointerup' || event.type === 'pointercancel')
                activePointers.delete(event.pointerId);
        };
        const outside = (event: PointerEvent) => {
            if (
                activePointers.has(event.pointerId) &&
                event.target instanceof Node &&
                !element.contains(event.target)
            )
                pointer(event);
        };
        const wheel = (event: WheelEvent) => {
            const rect = element.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const current = eventState.current;
            const x = ((event.clientX - rect.left) * current.layout.width) / rect.width;
            const y = ((event.clientY - rect.top) * current.layout.height) / rect.height;
            const hit = hitNativeCanvas(current.nodes, current.frame, x, y);
            onEventRef.current?.({
                type: 'wheel',
                x,
                y,
                target: hit ? { type: hit.target.type, key: hit.target.key } : null,
                localX: hit?.localX,
                localY: hit?.localY,
                deltaY:
                    event.deltaY *
                    (event.deltaMode === 1
                        ? 16
                        : event.deltaMode === 2
                          ? current.layout.height
                          : 1),
            });
        };
        const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
        const outsideTypes = ['pointermove', 'pointerup', 'pointercancel'];
        types.forEach((type) => element.addEventListener(type, pointer as EventListener, true));
        outsideTypes.forEach((type) =>
            document.addEventListener(type, outside as EventListener, true),
        );
        element.addEventListener('wheel', wheel, true);
        return () => {
            types.forEach((type) =>
                element.removeEventListener(type, pointer as EventListener, true),
            );
            outsideTypes.forEach((type) =>
                document.removeEventListener(type, outside as EventListener, true),
            );
            element.removeEventListener('wheel', wheel, true);
            eventSequence.clear();
        };
    }, [emitPointer, eventSequence, hasEventHandler]);
    useEffect(() => {
        const present = new Set(
            nodes.filter((node) => node.type === 'alert').map((node) => node.stateKey ?? node.key),
        );
        for (const key of closedAlertsRef.current) {
            if (!present.has(key)) closedAlertsRef.current.delete(key);
        }
    }, [nodes]);
    const reportError = useCallback((error: Error) => {
        console.error('[web-canvas-ui/react-native]', error);
    }, []);
    const hasOpenDropdown = frame.dropdowns.some(
        (dropdown) => dropdown.key === openDropdown && !dropdown.disabled && !dropdown.hidden,
    );
    const activeDatePicker = frame.datePickers.find(
        (picker) => picker.key === openDatePicker && !picker.disabled && !picker.hidden,
    );
    if (activeDatePicker) openDatePickerRef.current = activeDatePicker;

    const closeDatePicker = useCallback(() => {
        const picker = openDatePickerRef.current;
        if (picker) {
            openDatePickerRef.current = null;
            setOpenDatePicker(null);
            picker.onBlur?.();
        }
    }, []);

    useEffect(() => {
        if (openDropdown !== null && !hasOpenDropdown) setOpenDropdown(null);
    }, [hasOpenDropdown, openDropdown]);
    useEffect(() => {
        if (openDatePicker !== null && !activeDatePicker) closeDatePicker();
    }, [activeDatePicker, closeDatePicker, openDatePicker]);
    useEffect(() => {
        if (dialogKey !== undefined) {
            setOpenDropdown(null);
            closeDatePicker();
        }
    }, [dialogKey, closeDatePicker]);
    useEffect(() => {
        if (!registerDialogEscape) return;
        registerDialogEscape(() => {
            if (hasOpenDropdown) {
                setOpenDropdown(null);
                return true;
            }
            if (activeDatePicker) {
                closeDatePicker();
                return true;
            }
            return popover.dismiss() || tooltip.dismiss();
        });
        return () => registerDialogEscape(null);
    }, [
        registerDialogEscape,
        hasOpenDropdown,
        activeDatePicker,
        closeDatePicker,
        tooltip.dismiss,
        popover.dismiss,
    ]);

    const handleLayout = useCallback((event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setLayout((current) =>
            current.width === width && current.height === height ? current : { width, height },
        );
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!device || !canvas || !(layout.width > 0) || !(layout.height > 0)) return;
        const context = canvas.getContext('webgpu');
        if (!context) {
            reportError(new Error('React Native WebGPU could not create a canvas context.'));
            return;
        }

        let pipeline: GPURenderPipeline;
        let clearPipeline: GPURenderPipeline;
        let format: GPUTextureFormat;
        try {
            const nativeCanvas = canvas.getNativeSurface();
            const ratio = PixelRatio.get();
            nativeCanvas.width = Math.round(layout.width * ratio);
            nativeCanvas.height = Math.round(layout.height * ratio);
            format = navigator.gpu.getPreferredCanvasFormat();
            context.configure({
                device,
                format,
                alphaMode: 'premultiplied',
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST,
            });
            pipeline = createPipeline(device, format);
            clearPipeline = createClearPipeline(device, format);
        } catch (error) {
            context.unconfigure();
            reportError(error instanceof Error ? error : new Error(String(error)));
            return;
        }
        const resources: GPUResources = {
            context,
            pipeline,
            clearPipeline,
            retained: null,
            backdrop: null,
            binding: null,
            previous: null,
            previousBatches: [],
            device,
            vertexBuffer: null,
            vertexCapacity: 0,
        };
        resourcesRef.current = resources;
        return () => {
            resources.vertexBuffer?.destroy();
            resources.retained?.destroy();
            resources.backdrop?.destroy();
            context.unconfigure();
            if (resourcesRef.current === resources) resourcesRef.current = null;
        };
    }, [device, layout, reportError]);

    useEffect(() => {
        const resources = resourcesRef.current;
        if (!resources) return;
        let handle: number | undefined;
        let last = performance.now();
        const render = (now: number) => {
            const animated = advanceLenses(
                frame,
                lensSprings.current,
                Math.max(0, Math.min((now - last) / 1000, 1 / 30)),
            );
            last = now;
            try {
                const stats = drawFrame(
                    resources,
                    animated,
                    layout.width,
                    layout.height,
                    staticCache,
                );
                if (stats) frameStats.current = { ...stats, renderId: ++renderId.current };
            } catch (error) {
                reportError(error instanceof Error ? error : new Error(String(error)));
                return;
            }
            if (!readyRef.current) {
                readyRef.current = true;
                onReadyRef.current?.();
            }
            if (animated !== frame) handle = requestAnimationFrame(render);
        };
        render(last);
        return () => {
            if (handle !== undefined) cancelAnimationFrame(handle);
        };
    }, [device, frame, frameVersion, reportError, staticCache]);

    const handleSwitchChange = useCallback((toggle: NativeCanvasFrame['switches'][number]) => {
        const checked = !toggle.checked;
        if (!toggle.controlled) {
            setSwitchValues((current) => ({ ...current, [toggle.key]: checked }));
        }
        toggle.onChange?.(checked);
    }, []);

    const changeSlider = useCallback(
        (slider: NativeCanvasFrame['sliders'][number], value: number) => {
            if (slider.disabled) return;
            if (!slider.controlled) {
                setSliderValues((current) => ({ ...current, [slider.key]: value }));
            }
            slider.onChange?.(value);
        },
        [],
    );

    const updateSlider = useCallback(
        (slider: NativeCanvasFrame['sliders'][number], x: number, y?: number) => {
            const value = nativeSliderValueAt(slider, x, y);
            if (value === undefined || value === lastSliderValueRef.current) return;
            lastSliderValueRef.current = value;
            changeSlider(slider, value);
        },
        [changeSlider],
    );

    const handleChoiceChange = useCallback((choice: NativeCanvasFrame['choices'][number]) => {
        if (choice.disabled) return;
        if (choice.kind === 'radio') {
            const value = radioSelection(choice.selected, choice.option);
            if (value === undefined) return;
            if (!choice.controlled) {
                setChoiceValues((current) => ({ ...current, [choice.key]: value }));
            }
            choice.onChange?.(value);
        } else {
            const value = checkboxSelection(choice.selected, choice.option);
            if (!choice.controlled) {
                setChoiceValues((current) => ({ ...current, [choice.key]: value }));
            }
            choice.onChange?.(value);
        }
    }, []);

    const moveGlassTabs = useCallback((event: GestureResponderEvent, update: boolean) => {
        const drag = glassTabsDragRef.current;
        if (!drag || drag.identifier !== event.nativeEvent.identifier) return false;
        const point = nativeGlassTabsDragPoint(
            drag,
            event.nativeEvent.pageX,
            event.nativeEvent.pageY,
        );
        if (!point) return false;
        if (Math.abs(point.x - drag.startX) > 4) drag.moved = true;
        if (drag.moved && update) {
            const position = nativeGlassTabsDragPosition(drag, point.x);
            setCompositeStates((previous) => {
                if (previous.get(drag.tab.key)?.dragPosition === position) return previous;
                return new Map(previous).set(drag.tab.key, {
                    ...previous.get(drag.tab.key),
                    dragPosition: position,
                });
            });
        }
        return drag.moved;
    }, []);

    const clearGlassTabs = useCallback(() => {
        const drag = glassTabsDragRef.current;
        glassTabsDragRef.current = null;
        if (!drag?.moved) return;
        setCompositeStates((previous) => {
            if (previous.get(drag.tab.key)?.dragPosition === undefined) return previous;
            return new Map(previous).set(drag.tab.key, {
                ...previous.get(drag.tab.key),
                dragPosition: undefined,
            });
        });
    }, []);

    const handleResponderGrant = useCallback(
        (event: GestureResponderEvent) => {
            if (carouselTouchRef.current?.active) return;
            if (glassTabsDragRef.current?.moved) {
                moveGlassTabs(event, true);
                return;
            }
            const slider = hitTestNativeSlider(
                frame.sliders,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            if (slider) {
                activeSliderRef.current = slider.key;
                lastSliderValueRef.current = slider.value;
                updateSlider(slider, event.nativeEvent.locationX, event.nativeEvent.locationY);
                return;
            }
            const choice = hitTestNativeChoice(
                frame.choices,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            if (choice) {
                pressedChoiceRef.current = {
                    key: choice.key,
                    index: choice.index,
                    value: choice.option.value,
                };
                return;
            }
            const button = hitTestNativeButton(
                frame.buttons,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            const toggle = hitTestNativeSwitch(
                frame.switches,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            if (button?.glassTab) {
                const point = nativeLocalPoint(
                    event.nativeEvent.locationX,
                    event.nativeEvent.locationY,
                    button.transform,
                );
                if (point) {
                    glassTabsDragRef.current = startNativeGlassTabsDrag(
                        button,
                        point.x,
                        point.y,
                        event.nativeEvent.pageX,
                        event.nativeEvent.pageY,
                        event.nativeEvent.identifier,
                    );
                }
            }
            pressedControlRef.current = button?.key ?? toggle?.key ?? null;
            setPressedKey(pressedControlRef.current);
        },
        [frame, moveGlassTabs, updateSlider],
    );

    const handleResponderMove = useCallback(
        (event: GestureResponderEvent) => {
            if (carouselTouchRef.current?.active) return;
            if (glassTabsDragRef.current) {
                moveGlassTabs(event, true);
                return;
            }
            const slider = frame.sliders.find((item) => item.key === activeSliderRef.current);
            if (slider && !slider.disabled)
                updateSlider(slider, event.nativeEvent.locationX, event.nativeEvent.locationY);
        },
        [frame.sliders, moveGlassTabs, updateSlider],
    );

    const handleResponderRelease = useCallback(
        (event: GestureResponderEvent) => {
            const carouselTouch = carouselTouchRef.current;
            if (carouselTouch?.active) {
                if (carouselTouch.identifier !== event.nativeEvent.identifier) return;
                carouselTouchRef.current = null;
                const direction = nativeCarouselTouchDirection(
                    carouselTouch,
                    event.nativeEvent.pageX,
                    event.nativeEvent.pageY,
                );
                const current = touchCarousels.find(
                    (region) => region.key === carouselTouch.region.key,
                );
                if (direction && current) current.step(direction);
                return;
            }
            const drag = glassTabsDragRef.current;
            if (drag) {
                if (drag.identifier !== event.nativeEvent.identifier) return;
                const point = nativeGlassTabsDragPoint(
                    drag,
                    event.nativeEvent.pageX,
                    event.nativeEvent.pageY,
                );
                clearGlassTabs();
                if (drag.moved) {
                    pressedControlRef.current = null;
                    setPressedKey(null);
                    const index = point
                        ? nativeGlassTabsDropIndex(drag, point.x, point.y)
                        : undefined;
                    const target = frame.buttons.find(
                        (button) =>
                            button.glassTab?.key === drag.tab.key &&
                            button.glassTab.index === index,
                    );
                    if (target && !target.disabled) target.onClick?.();
                    return;
                }
            }
            if (activeSliderRef.current !== null) {
                const slider = frame.sliders.find((item) => item.key === activeSliderRef.current);
                if (slider && !slider.disabled)
                    updateSlider(slider, event.nativeEvent.locationX, event.nativeEvent.locationY);
                activeSliderRef.current = null;
                lastSliderValueRef.current = null;
                return;
            }
            if (pressedChoiceRef.current) {
                const pressed = pressedChoiceRef.current;
                pressedChoiceRef.current = null;
                const choice = hitTestNativeChoice(
                    frame.choices,
                    event.nativeEvent.locationX,
                    event.nativeEvent.locationY,
                );
                if (
                    !choice ||
                    choice.key !== pressed.key ||
                    choice.index !== pressed.index ||
                    choice.option.value !== pressed.value
                )
                    return;
                handleChoiceChange(choice);
                return;
            }
            const button = hitTestNativeButton(
                frame.buttons,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            const toggle = hitTestNativeSwitch(
                frame.switches,
                event.nativeEvent.locationX,
                event.nativeEvent.locationY,
            );
            const pressedKeyAtStart = pressedControlRef.current;
            pressedControlRef.current = null;
            pressedChoiceRef.current = null;
            setPressedKey(null);
            if (button?.key === pressedKeyAtStart) button.onClick?.();
            else if (toggle?.key === pressedKeyAtStart) handleSwitchChange(toggle);
        },
        [
            frame,
            clearGlassTabs,
            handleChoiceChange,
            handleSwitchChange,
            updateSlider,
            touchCarousels,
        ],
    );

    const clearPressedButton = useCallback(() => {
        carouselTouchRef.current = null;
        clearGlassTabs();
        pressedControlRef.current = null;
        pressedChoiceRef.current = null;
        activeSliderRef.current = null;
        lastSliderValueRef.current = null;
        setPressedKey(null);
    }, [clearGlassTabs]);

    const overlayOrders = new Map<string, number>();
    const overlayClips = new Map<string, NativeClip>();
    for (const button of frame.buttons) {
        overlayOrders.set(`a11y:button:${button.key}`, button.order);
        if (button.clip) overlayClips.set(`a11y:button:${button.key}`, button.clip);
    }
    for (const toggle of frame.switches) {
        overlayOrders.set(`a11y:switch:${toggle.key}`, toggle.order);
        if (toggle.clip) overlayClips.set(`a11y:switch:${toggle.key}`, toggle.clip);
    }
    for (const choice of frame.choices) {
        overlayOrders.set(`a11y:choice:${choice.key}:${choice.index}`, choice.order);
        if (choice.clip) overlayClips.set(`a11y:choice:${choice.key}:${choice.index}`, choice.clip);
    }
    for (const slider of frame.sliders) {
        overlayOrders.set(`a11y:slider:${slider.key}`, slider.order);
        if (slider.clip) overlayClips.set(`a11y:slider:${slider.key}`, slider.clip);
    }
    for (const alert of frame.alerts) {
        overlayOrders.set(`a11y:alert:${alert.key}`, alert.order);
        if (alert.clip) overlayClips.set(`a11y:alert:${alert.key}`, alert.clip);
    }
    for (const input of frame.inputs) {
        overlayOrders.set(`input:${input.key}`, input.order);
        if (input.clip) overlayClips.set(`input:${input.key}`, input.clip);
    }
    for (const dropdown of frame.dropdowns) {
        overlayOrders.set(`dropdown:${dropdown.key}`, dropdown.order);
        if (dropdown.clip) overlayClips.set(`dropdown:${dropdown.key}`, dropdown.clip);
    }
    for (const picker of frame.datePickers) {
        overlayOrders.set(`datePicker:${picker.key}`, picker.order);
        if (picker.clip) overlayClips.set(`datePicker:${picker.key}`, picker.clip);
    }
    nodes.forEach((node, order) => {
        if (node.type === 'scrollView' || node.transformedGroup) {
            overlayOrders.set(`scrollView:${node.key}`, order);
            if (node.clip) overlayClips.set(`scrollView:${node.key}`, node.clip);
        }
        if (node.type === 'video') {
            overlayOrders.set(`video:${node.key}`, order);
            if (node.clip) overlayClips.set(`video:${node.key}`, node.clip);
        }
        if (node.type === 'upload') {
            overlayOrders.set(`upload:${node.key}`, order);
            if (node.clip) overlayClips.set(`upload:${node.key}`, node.clip);
        }
    });
    const orderOf = (element: React.ReactElement): number => {
        const order = element.key === null ? undefined : overlayOrders.get(element.key);
        if (order === undefined)
            throw new Error('React Native overlay is missing its scene order.');
        return order;
    };

    return (
        <View
            ref={rootRef}
            pointerEvents={passthrough ? 'box-none' : 'auto'}
            style={[style, { position: 'relative', overflow: 'hidden', width, height }]}
            onLayout={handleLayout}
            onPointerDownCapture={(event) => handleNativePointer('pointerdown', event)}
            onPointerMoveCapture={(event) => handleNativePointer('pointermove', event)}
            onPointerUpCapture={(event) => {
                handleNativePointer('pointerup', event);
                if (!glassTabsDragRef.current?.moved) clearGlassTabs();
            }}
            onPointerCancelCapture={(event) => {
                handleNativePointer('pointercancel', event);
                carouselTouchRef.current = null;
                clearGlassTabs();
            }}
            onPointerMove={(event) => {
                if (!dialog) {
                    tooltip.onPointerMove(event, rootRef.current);
                    popover.onPointerMove(event, rootRef.current);
                }
            }}
            onPointerLeave={() => {
                tooltip.onPointerLeave();
                popover.onPointerLeave();
            }}
            onPointerUp={(event) => {
                if (!dialog) {
                    tooltip.onPointerUp(event, rootRef.current);
                    popover.onPointerUp(event, rootRef.current);
                }
            }}
            onStartShouldSetResponderCapture={(event) => {
                if (Platform.OS !== 'web') formTouch?.inside(event.nativeEvent, formFocus);
                carouselTouchRef.current = null;
                if (
                    touchEnabled &&
                    touchCarousels.length > 0 &&
                    !dialog &&
                    !passthrough &&
                    (Platform.OS !== 'web' || (event.nativeEvent.touches?.length ?? 0) > 0)
                ) {
                    const {
                        locationX: x,
                        locationY: y,
                        pageX,
                        pageY,
                        identifier,
                    } = event.nativeEvent;
                    if (
                        !hitTestNativeButton(frame.buttons, x, y) &&
                        !hitTestNativeSwitch(frame.switches, x, y) &&
                        !hitTestNativeSlider(frame.sliders, x, y) &&
                        !hitTestNativeChoice(frame.choices, x, y) &&
                        !isInsideNativeInput(frame.inputs, x, y)
                    ) {
                        const hit = hitNativeCanvas(eventNodes, frame, x, y);
                        if (!hit || ['carousel', 'text', 'image', 'icon'].includes(hit.target.type))
                            carouselTouchRef.current = startNativeCarouselTouch(
                                touchCarousels,
                                x,
                                y,
                                pageX,
                                pageY,
                                identifier,
                            );
                    }
                }
                return false;
            }}
            onStartShouldSetResponder={(event) => {
                if (dialog || passthrough) return false;
                const { locationX: x, locationY: y } = event.nativeEvent;
                formFocus.focus(hitTestNativeButton(frame.buttons, x, y)?.key ?? null);
                return (
                    !isInsideNativeInput(frame.inputs, x, y) &&
                    (hitTestNativeButton(frame.buttons, x, y) !== null ||
                        hitTestNativeSwitch(frame.switches, x, y) !== null ||
                        hitTestNativeSlider(frame.sliders, x, y) !== null ||
                        hitTestNativeChoice(frame.choices, x, y) !== null)
                );
            }}
            onMoveShouldSetResponderCapture={(event) => {
                if (moveGlassTabs(event, false)) return true;
                const touch = carouselTouchRef.current;
                if (!touch || touch.identifier !== event.nativeEvent.identifier) return false;
                const delta = nativeCarouselTouchDelta(
                    touch,
                    event.nativeEvent.pageX,
                    event.nativeEvent.pageY,
                );
                if (!delta || Math.hypot(delta.primary, delta.cross) <= 5) return false;
                if (Math.abs(delta.primary) <= Math.abs(delta.cross)) {
                    carouselTouchRef.current = null;
                    return false;
                }
                touch.active = true;
                return true;
            }}
            onResponderGrant={handleResponderGrant}
            onResponderMove={handleResponderMove}
            onResponderRelease={handleResponderRelease}
            onResponderTerminate={clearPressedButton}
            onResponderTerminationRequest={() => false}
        >
            <View
                pointerEvents={dialog ? 'none' : passthrough ? 'box-none' : 'auto'}
                accessibilityElementsHidden={!!dialog}
                importantForAccessibility={dialog ? 'no-hide-descendants' : 'auto'}
                aria-hidden={!!dialog}
                style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
            >
                {autoplay.map((timer) => (
                    <CarouselTimer key={timer.key} timer={timer} />
                ))}
                <WebGPUCanvas
                    ref={canvasRef}
                    accessible
                    accessibilityLabel={ariaLabel}
                    pointerEvents="none"
                    style={{ width: '100%', height: '100%' }}
                />
                {frame.choiceLabels.map((label) => (
                    <View
                        key={`measure:${label.key}`}
                        pointerEvents="none"
                        aria-hidden
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            width: 10000,
                            opacity: 0,
                            flexDirection: 'row',
                        }}
                    >
                        <NativeText
                            selectable={false}
                            numberOfLines={1}
                            onLayout={(event) => {
                                const measured = event.nativeEvent.layout.width;
                                if (!Number.isFinite(measured) || measured < 0) {
                                    reportError(
                                        new Error(
                                            'React Native choice label measurement is invalid.',
                                        ),
                                    );
                                    return;
                                }
                                setChoiceLabelWidths((current) =>
                                    current[label.key] === measured
                                        ? current
                                        : { ...current, [label.key]: measured },
                                );
                            }}
                            style={{
                                fontSize: label.fontSize,
                                fontFamily: 'sans-serif',
                                includeFontPadding: false,
                            }}
                        >
                            {label.text}
                        </NativeText>
                    </View>
                ))}
                {frame.images.map((image) =>
                    clippedOverlay(
                        <NativeImageLayer key={`${image.key}:${image.src}`} image={image} />,
                        image.clip,
                        layout.width,
                        layout.height,
                    ),
                )}
                {frame.textLayers.map((layer) => (
                    <NativeTextOverlay
                        key={layer.key}
                        layer={layer}
                        accessibility={accessibility}
                        width={layout.width}
                        height={layout.height}
                    />
                ))}
                {[
                    ...(accessibility
                        ? frame.alerts.map((alert) => (
                              <View
                                  key={`a11y:alert:${alert.key}`}
                                  accessible
                                  pointerEvents="none"
                                  role={alert.assertive ? 'alert' : 'status'}
                                  accessibilityLabel={alert.text}
                                  accessibilityLiveRegion={alert.assertive ? 'assertive' : 'polite'}
                                  aria-live={alert.assertive ? 'assertive' : 'polite'}
                                  style={{
                                      position: 'absolute',
                                      left: alert.x,
                                      top: alert.y,
                                      width: alert.width,
                                      height: alert.height,
                                      ...layerTransform(alert),
                                  }}
                              />
                          ))
                        : []),
                    ...(accessibility || passthrough
                        ? frame.buttons.map((button) => (
                              <Pressable
                                  key={`a11y:button:${button.key}`}
                                  accessible={accessibility}
                                  aria-hidden={!accessibility}
                                  tabIndex={accessibility ? 0 : -1}
                                  accessibilityRole={button.radio ? 'radio' : 'button'}
                                  accessibilityLabel={button.label}
                                  accessibilityHint={tooltip.hint(button.key)}
                                  accessibilityState={{
                                      disabled: button.disabled,
                                      ...(button.radio ? { checked: button.checked } : {}),
                                  }}
                                  aria-disabled={button.disabled}
                                  aria-checked={button.radio ? button.checked : undefined}
                                  disabled={button.disabled}
                                  onFocus={() => {
                                      formFocus.focus(button.key);
                                      setPopupFocus(button.key, true);
                                  }}
                                  onBlur={() => {
                                      formFocus.blur(button.key);
                                      setPopupFocus(button.key, false);
                                  }}
                                  onHoverIn={
                                      button.glass ? () => animate(button.key, true) : undefined
                                  }
                                  onHoverOut={
                                      button.glass ? () => animate(button.key, false) : undefined
                                  }
                                  onStartShouldSetResponderCapture={(event) => {
                                      if (button.glassTab && !glassTabsDragRef.current) {
                                          glassTabsDragRef.current = startNativeGlassTabsDrag(
                                              button,
                                              button.x + event.nativeEvent.locationX,
                                              button.y + event.nativeEvent.locationY,
                                              event.nativeEvent.pageX,
                                              event.nativeEvent.pageY,
                                              event.nativeEvent.identifier,
                                          );
                                      }
                                      return false;
                                  }}
                                  onPressIn={() => {
                                      formFocus.focus(button.key);
                                      setPressedKey(button.key);
                                  }}
                                  onPressOut={() => {
                                      if (!glassTabsDragRef.current?.moved) clearGlassTabs();
                                      setPressedKey(null);
                                  }}
                                  onPress={() => button.onClick?.()}
                                  style={{
                                      position: 'absolute',
                                      left: button.x,
                                      top: button.y,
                                      width: button.width,
                                      height: button.height,
                                      ...(Platform.OS === 'web' && button.glassTab
                                          ? { touchAction: 'pan-y' as const }
                                          : {}),
                                      ...layerTransform(button),
                                  }}
                              />
                          ))
                        : []),
                    ...(accessibility || passthrough
                        ? frame.switches.map((toggle) => (
                              <Pressable
                                  key={`a11y:switch:${toggle.key}`}
                                  accessible={accessibility}
                                  aria-hidden={!accessibility}
                                  tabIndex={accessibility ? 0 : -1}
                                  accessibilityRole="switch"
                                  accessibilityLabel={toggle.label}
                                  accessibilityHint={tooltip.hint(toggle.key)}
                                  accessibilityState={{
                                      checked: toggle.checked,
                                      disabled: toggle.disabled,
                                  }}
                                  aria-checked={toggle.checked}
                                  aria-disabled={toggle.disabled}
                                  disabled={toggle.disabled}
                                  onFocus={() => setPopupFocus(toggle.key, true)}
                                  onBlur={() => setPopupFocus(toggle.key, false)}
                                  onPress={() => handleSwitchChange(toggle)}
                                  style={{
                                      position: 'absolute',
                                      left: toggle.x,
                                      top: toggle.y,
                                      width: toggle.width,
                                      height: toggle.height,
                                      ...layerTransform(toggle),
                                  }}
                              />
                          ))
                        : []),
                    ...(accessibility || passthrough
                        ? frame.choices.map((choice) => (
                              <Pressable
                                  key={`a11y:choice:${choice.key}:${choice.index}`}
                                  accessible={accessibility}
                                  aria-hidden={!accessibility}
                                  tabIndex={accessibility ? 0 : -1}
                                  accessibilityRole={choice.kind}
                                  accessibilityLabel={choice.label}
                                  accessibilityHint={tooltip.hint(choice.key)}
                                  accessibilityState={{
                                      disabled: choice.disabled,
                                      checked:
                                          choice.kind === 'radio'
                                              ? choice.selected === choice.option.value
                                              : choice.selected.includes(choice.option.value),
                                  }}
                                  aria-checked={
                                      choice.kind === 'radio'
                                          ? choice.selected === choice.option.value
                                          : choice.selected.includes(choice.option.value)
                                  }
                                  aria-disabled={choice.disabled}
                                  disabled={choice.disabled}
                                  onFocus={() => setPopupFocus(choice.key, true)}
                                  onBlur={() => setPopupFocus(choice.key, false)}
                                  onPress={() => handleChoiceChange(choice)}
                                  style={{
                                      position: 'absolute',
                                      left: choice.x,
                                      top: choice.y,
                                      width: choice.width,
                                      height: choice.height,
                                      ...layerTransform(choice),
                                  }}
                              />
                          ))
                        : []),
                    ...(accessibility || passthrough
                        ? frame.sliders.map((slider) => {
                              const step = (direction: 1 | -1) =>
                                  setAccessibleSliderValue(
                                      stepNumber(
                                          slider.value,
                                          Math.max(Number.EPSILON, slider.step),
                                          direction,
                                          slider.min,
                                          slider.max,
                                      ),
                                  );
                              const setAccessibleSliderValue = (value: number) => {
                                  if (value !== slider.value) changeSlider(slider, value);
                              };
                              const webKeyboard =
                                  Platform.OS === 'web'
                                      ? {
                                            onKeyDown: (event: React.KeyboardEvent) => {
                                                if (
                                                    event.key === 'ArrowUp' ||
                                                    event.key === 'ArrowRight'
                                                ) {
                                                    event.preventDefault();
                                                    step(1);
                                                } else if (
                                                    event.key === 'ArrowDown' ||
                                                    event.key === 'ArrowLeft'
                                                ) {
                                                    event.preventDefault();
                                                    step(-1);
                                                } else if (
                                                    event.key === 'Home' ||
                                                    event.key === 'End'
                                                ) {
                                                    event.preventDefault();
                                                    setAccessibleSliderValue(
                                                        event.key === 'Home'
                                                            ? slider.min
                                                            : slider.max,
                                                    );
                                                }
                                            },
                                        }
                                      : {};
                              return (
                                  <View
                                      key={`a11y:slider:${slider.key}`}
                                      accessible={accessibility}
                                      aria-hidden={!accessibility}
                                      pointerEvents={passthrough ? 'auto' : 'none'}
                                      onStartShouldSetResponder={
                                          passthrough ? () => !slider.disabled : undefined
                                      }
                                      onResponderGrant={
                                          passthrough
                                              ? (event) => {
                                                    lastSliderValueRef.current = slider.value;
                                                    updateSlider(
                                                        slider,
                                                        slider.x + event.nativeEvent.locationX,
                                                    );
                                                }
                                              : undefined
                                      }
                                      onResponderMove={
                                          passthrough
                                              ? (event) =>
                                                    updateSlider(
                                                        slider,
                                                        slider.x + event.nativeEvent.locationX,
                                                    )
                                              : undefined
                                      }
                                      onResponderRelease={
                                          passthrough
                                              ? () => {
                                                    lastSliderValueRef.current = null;
                                                }
                                              : undefined
                                      }
                                      onResponderTerminate={
                                          passthrough
                                              ? () => {
                                                    lastSliderValueRef.current = null;
                                                }
                                              : undefined
                                      }
                                      focusable={accessibility && !slider.disabled}
                                      accessibilityRole="adjustable"
                                      accessibilityLabel={slider.label}
                                      accessibilityHint={tooltip.hint(slider.key)}
                                      onFocus={() => setPopupFocus(slider.key, true)}
                                      onBlur={() => setPopupFocus(slider.key, false)}
                                      accessibilityState={{ disabled: slider.disabled }}
                                      aria-disabled={slider.disabled}
                                      accessibilityValue={{
                                          min: slider.min,
                                          max: slider.max,
                                          now: Math.max(
                                              slider.min,
                                              Math.min(slider.max, slider.value),
                                          ),
                                      }}
                                      aria-valuemin={slider.min}
                                      aria-valuemax={slider.max}
                                      aria-valuenow={Math.max(
                                          slider.min,
                                          Math.min(slider.max, slider.value),
                                      )}
                                      accessibilityActions={[
                                          { name: 'increment' },
                                          { name: 'decrement' },
                                      ]}
                                      onAccessibilityAction={(event) => {
                                          if (event.nativeEvent.actionName === 'increment') step(1);
                                          else if (event.nativeEvent.actionName === 'decrement')
                                              step(-1);
                                      }}
                                      {...webKeyboard}
                                      style={{
                                          position: 'absolute',
                                          left: slider.x,
                                          top: slider.y,
                                          width: slider.width,
                                          height: slider.height,
                                          ...layerTransform(slider),
                                      }}
                                  />
                              );
                          })
                        : []),
                    ...frame.inputs.map((input) => {
                        if (input.number) {
                            return (
                                <NumberInputOverlay
                                    key={`input:${input.key}`}
                                    input={input}
                                    number={input.number}
                                    tooltipHint={tooltip.hint(input.key)}
                                    onTooltipFocus={(focused) => setPopupFocus(input.key, focused)}
                                    accessibility={accessibility}
                                />
                            );
                        }
                        return (
                            <NativeInputOverlay
                                key={`input:${input.key}`}
                                input={input}
                                values={inputValues}
                                tooltipHint={tooltip.hint(input.key)}
                                onTooltipFocus={(focused) => setPopupFocus(input.key, focused)}
                                accessibility={accessibility}
                            />
                        );
                    }),
                    ...frame.dropdowns.map((dropdown) => (
                        <DropdownOverlay
                            key={`dropdown:${dropdown.key}`}
                            dropdown={dropdown}
                            tooltipHint={tooltip.hint(dropdown.key)}
                            onTooltipFocus={(focused) => setPopupFocus(dropdown.key, focused)}
                            accessibility={accessibility}
                            open={
                                openDropdown === dropdown.key &&
                                !dropdown.disabled &&
                                !dropdown.hidden
                            }
                            onOpenChange={(open) => setOpenDropdown(open ? dropdown.key : null)}
                        />
                    )),
                    ...frame.datePickers.map((picker) => (
                        <DatePickerOverlay
                            key={`datePicker:${picker.key}`}
                            picker={picker}
                            tooltipHint={tooltip.hint(picker.key)}
                            onTooltipFocus={(focused) => setPopupFocus(picker.key, focused)}
                            open={activeDatePicker?.key === picker.key}
                            canvasWidth={layout.width}
                            canvasHeight={layout.height}
                            accessibility={accessibility}
                            onOpenChange={(open) => {
                                if (open) {
                                    setOpenDropdown(null);
                                    openDatePickerRef.current = picker;
                                    setOpenDatePicker(picker.key);
                                    picker.onFocus?.();
                                } else {
                                    closeDatePicker();
                                }
                            }}
                        />
                    )),
                    ...nodes
                        .filter((node) => node.type === 'video' && !node.transformedGroup)
                        .map((node) => (
                            <VideoOverlay
                                key={`video:${node.key}`}
                                node={node}
                                onSizeChange={(width, height) =>
                                    setMediaSize(node.key, width, height)
                                }
                                transformStyle={layerTransform({
                                    x: number(node.props.x, 0),
                                    y: number(node.props.y, 0),
                                    transform: node.transform,
                                })}
                            />
                        )),
                    ...nodes
                        .filter((node) => node.type === 'upload' && !node.transformedGroup)
                        .map((node) => (
                            <UploadOverlay
                                key={`upload:${node.key}`}
                                node={node}
                                tooltipHint={tooltip.hint(node.key)}
                                onTooltipFocus={(focused) => setPopupFocus(node.key, focused)}
                                onHeightChange={(height) =>
                                    setMediaSize(node.key, number(node.props.width, 120), height)
                                }
                                transformStyle={layerTransform({
                                    x: number(node.props.x, 0),
                                    y: number(node.props.y, 0),
                                    transform: node.transform,
                                })}
                            />
                        )),
                    ...nodes
                        .filter((node) => node.type === 'scrollView' || node.transformedGroup)
                        .map((node) =>
                            node.unboundedGrid || node.transformedGroup ? (
                                <NativeUnboundedTransformOverlay
                                    key={`scrollView:${node.key}`}
                                    node={node}
                                    viewportWidth={layout.width}
                                    viewportHeight={layout.height}
                                    className={className}
                                    accessibility={accessibility}
                                />
                            ) : (
                                <NativeScrollViewOverlay
                                    key={`scrollView:${node.key}`}
                                    node={node}
                                    className={className}
                                    accessibility={accessibility}
                                />
                            ),
                        ),
                ]
                    .sort((a, b) => orderOf(a) - orderOf(b))
                    .map((element) =>
                        clippedOverlay(
                            element,
                            element.key === null ? undefined : overlayClips.get(element.key),
                            layout.width,
                            layout.height,
                        ),
                    )}
                {hasOpenDropdown || activeDatePicker ? (
                    <Pressable
                        accessible={false}
                        onPress={() => {
                            setOpenDropdown(null);
                            closeDatePicker();
                        }}
                        style={{
                            position: 'absolute',
                            zIndex: 3,
                            left: 0,
                            top: 0,
                            right: 0,
                            bottom: 0,
                        }}
                    />
                ) : null}
                {popover.popovers.map((item) => (
                    <NativePopoverOverlay
                        key={item.key}
                        item={item}
                        open={popover.isOpen(item)}
                        position={popover.position(item)}
                        className={className}
                        accessibility={accessibility}
                        onFocusChange={(focused) => popover.setPanelFocus(item.key, focused)}
                    />
                ))}
                {tooltip.visible.map((item) => (
                    <NativeTooltipOverlay
                        key={item.key}
                        tooltip={item}
                        canvasWidth={layout.width}
                        canvasHeight={layout.height}
                        backgroundColor={nativePalette(theme)['--canvas-ui-tooltip-background']}
                        color={nativePalette(theme)['--canvas-ui-tooltip-color']}
                    />
                ))}
            </View>
            {dialog ? (
                <NativeDialogOverlay
                    key={dialog.node.stateKey ?? dialog.node.key}
                    dialog={dialog}
                    className={className}
                    accessibility={accessibility}
                />
            ) : null}
            <NativeGuides
                width={layout.width}
                height={layout.height}
                grid={developmentGuidesAvailable() && showGridGuides}
                bounds={componentBoundsEnabled}
                nodes={dialog ? [] : nodes}
                frame={frame}
                mediaSizes={mediaSizes}
            />
        </View>
    );
}

const NativeUnboundedTransformOverlay = React.memo(function NativeUnboundedTransformOverlay({
    node,
    viewportWidth,
    viewportHeight,
    className,
    accessibility,
}: {
    node: NativeCanvasNode;
    viewportWidth: number;
    viewportHeight: number;
    className?: string;
    accessibility: boolean;
}) {
    const { device } = useDevice();
    const x = number(node.props.x, 0);
    const y = number(node.props.y, 0);
    const rotation = number(node.props.rotation, 0);
    const scaleX = number(node.props.scaleX, 1);
    const scaleY = number(node.props.scaleY, 1);
    const bounds = nativeGridViewportBounds(
        viewportWidth,
        viewportHeight,
        x,
        y,
        rotation,
        scaleX,
        scaleY,
    );
    const maxDimension = device?.limits.maxTextureDimension2D;
    const tooLarge =
        !!bounds &&
        (!Number.isFinite(bounds.x) ||
            !Number.isFinite(bounds.y) ||
            !Number.isFinite(bounds.width) ||
            !Number.isFinite(bounds.height) ||
            (maxDimension !== undefined &&
                Math.max(bounds.width, bounds.height) * PixelRatio.get() > maxDimension));
    useEffect(() => {
        if (tooLarge)
            console.error(
                '[web-canvas-ui/react-native]',
                new Error('Transformed canvas layer exceeds the device WebGPU texture size limit.'),
            );
    }, [tooLarge]);
    if (!bounds || !viewportWidth || !viewportHeight || tooLarge) return null;
    return (
        <View
            pointerEvents={node.hidden ? 'none' : 'box-none'}
            accessibilityElementsHidden={node.hidden}
            importantForAccessibility={node.hidden ? 'no-hide-descendants' : 'auto'}
            style={{
                position: 'absolute',
                display: node.hidden ? 'none' : 'flex',
                left: x + bounds.x,
                top: y + bounds.y,
                width: bounds.width,
                height: bounds.height,
                transformOrigin: [-bounds.x, -bounds.y, 0],
                transform: [{ rotate: `${rotation}rad` }, { scaleX }, { scaleY }],
            }}
        >
            <TransformedLayerContext.Provider value>
                <CanvasImpl
                    width={bounds.width}
                    height={bounds.height}
                    className={className}
                    accessibility={accessibility}
                    passthrough
                >
                    <Group x={-bounds.x} y={-bounds.y}>
                        {node.scrollChildren}
                    </Group>
                </CanvasImpl>
            </TransformedLayerContext.Provider>
        </View>
    );
});

const NativeScrollViewOverlay = React.memo(function NativeScrollViewOverlay({
    node,
    className,
    accessibility,
}: {
    node: NativeCanvasNode;
    className?: string;
    accessibility: boolean;
}) {
    const [measuredHeight, setMeasuredHeight] = useState(0);
    const [contentReady, setContentReady] = useState(false);
    const [animatingScroll, setAnimatingScroll] = useState(false);
    const inTransformedLayer = React.useContext(TransformedLayerContext);
    const touchEnabled = React.useContext(TouchEnabledContext);
    const reducedMotion = useReducedMotion();
    const thumbExpansion = useRef(new Animated.Value(0)).current;
    const thumbPressed = useRef(false);
    const [scrollTop, setScrollTop] = useState(0);
    const scrollRef = useRef<NativeScrollView>(null);
    const thumbRef = useRef<View>(null);
    const scrollPosition = useRef(0);
    const appliedScrollTop = useRef<number | undefined>(undefined);
    const programmaticScroll = useRef<number | null>(null);
    const scrollAnimation = useRef<number | null>(null);
    const scrollLimit = useRef(0);
    const drag = useRef<{ pageY: number; scrollTop: number; ratio: number } | null>(null);
    const { x, y, width, height, contentHeight, showScrollbar, onScroll } = node.props;
    if (typeof width !== 'number' || typeof height !== 'number')
        throw new Error('ScrollView requires width and height.');
    const canvasHeight = Math.max(
        height,
        typeof contentHeight === 'number' ? contentHeight : measuredHeight,
    );
    scrollLimit.current = canvasHeight - height;
    useEffect(
        () => () => {
            if (scrollAnimation.current !== null) cancelAnimationFrame(scrollAnimation.current);
            thumbExpansion.stopAnimation();
        },
        [thumbExpansion],
    );
    useEffect(() => {
        if (!touchEnabled || reducedMotion) {
            thumbExpansion.stopAnimation();
            if (!touchEnabled) thumbPressed.current = false;
            thumbExpansion.setValue(thumbPressed.current ? 1 : 0);
        }
    }, [touchEnabled, reducedMotion, thumbExpansion]);
    useLayoutEffect(() => {
        const requested = node.props.scrollTop;
        if (typeof requested !== 'number') {
            appliedScrollTop.current = undefined;
            if (scrollAnimation.current !== null) {
                cancelAnimationFrame(scrollAnimation.current);
                scrollAnimation.current = null;
                setAnimatingScroll(false);
            }
            return;
        }
        if (appliedScrollTop.current === requested) return;
        if (!contentReady || (contentHeight === undefined && measuredHeight === 0)) return;
        const next = Math.max(0, Math.min(canvasHeight - height, requested));
        appliedScrollTop.current = requested;
        if (scrollAnimation.current !== null) cancelAnimationFrame(scrollAnimation.current);
        scrollAnimation.current = null;
        const from = scrollPosition.current;
        const duration = number(node.props.scrollDuration, 0);
        if (duration > 0 && from !== next) {
            const started = performance.now();
            programmaticScroll.current = null;
            setAnimatingScroll(true);
            const tick = (time: number) => {
                const progress = Math.min(1, Math.max(0, (time - started) / duration));
                const target = Math.min(scrollLimit.current, requested);
                const top =
                    Math.min(scrollLimit.current, from) * (1 - progress) + target * progress;
                scrollPosition.current = top;
                setScrollTop(top);
                scrollRef.current?.scrollTo({ y: top, animated: false });
                if (progress < 1) scrollAnimation.current = requestAnimationFrame(tick);
                else {
                    scrollAnimation.current = null;
                    programmaticScroll.current = target;
                    setAnimatingScroll(false);
                }
            };
            scrollAnimation.current = requestAnimationFrame(tick);
            return;
        }
        setAnimatingScroll(false);
        programmaticScroll.current = scrollPosition.current === next ? null : next;
        scrollPosition.current = next;
        setScrollTop(next);
        scrollRef.current?.scrollTo({ y: next, animated: false });
    }, [
        node.props.scrollTop,
        node.props.scrollDuration,
        canvasHeight,
        height,
        contentHeight,
        measuredHeight,
        contentReady,
    ]);
    const visibleScrollTop = Math.max(0, Math.min(canvasHeight - height, scrollTop));
    const metrics = gridScrollbarMetrics({
        ...node.props,
        _gridContentHeight: canvasHeight,
        _scrollTop: visibleScrollTop,
    });
    const radius = Math.max(
        0,
        Math.min(number(node.props.scrollbarRadius, 3), metrics.trackWidth / 2),
    );
    const inset = Math.max(
        0,
        Math.min(number(node.props.scrollbarThumbInset, 1), metrics.trackWidth / 2),
    );
    const thumbWidth = Math.max(0, metrics.trackWidth - inset * 2);
    useEffect(() => {
        if (showScrollbar === false || node.hidden || metrics.maxScroll <= 0 || thumbWidth <= 0) {
            thumbPressed.current = false;
            thumbExpansion.stopAnimation();
            thumbExpansion.setValue(0);
        }
    }, [showScrollbar, node.hidden, metrics.maxScroll, thumbWidth, thumbExpansion]);
    const thumbBase = scrollbarThumbVisual(metrics, node.props);
    const thumbExpanded = scrollbarThumbVisual(metrics, node.props, 1);
    const thumbTransform = (from: number, to: number) =>
        thumbExpansion.interpolate({
            inputRange: [0, 1],
            outputRange: [from, to],
            extrapolate: 'clamp',
        });
    const animateThumb = (pressed: boolean) => {
        thumbExpansion.stopAnimation();
        if (reducedMotion) {
            thumbExpansion.setValue(pressed ? 1 : 0);
            return;
        }
        Animated.spring(thumbExpansion, {
            toValue: pressed ? 1 : 0,
            stiffness: 280,
            damping: 24,
            mass: 1,
            useNativeDriver: Platform.OS !== 'web',
        }).start();
    };
    const palette = nativePalette(nativeThemeFromClassName(className));
    const trackPaint = nativeScrollbarPaint(
        node.props.scrollbarTrackColor,
        palette['--canvas-ui-scrollbar-track'],
        metrics.trackWidth,
        height,
    );
    const thumbPaint = nativeScrollbarPaint(
        node.props.scrollbarThumbColor,
        palette['--canvas-ui-scrollbar-thumb'],
        thumbWidth,
        metrics.thumbHeight,
    );
    const paintStyle = (paint: { color?: string; gradient?: string }) =>
        paint.gradient
            ? Platform.OS === 'web'
                ? { backgroundImage: paint.gradient }
                : { experimental_backgroundImage: paint.gradient }
            : { backgroundColor: paint.color };
    const moveTo = (top: number) => {
        if (scrollAnimation.current !== null) return;
        const next = Math.max(0, Math.min(metrics.maxScroll, top));
        scrollPosition.current = next;
        scrollRef.current?.scrollTo({
            y: next,
            animated: false,
        });
    };
    useEffect(() => {
        if (Platform.OS !== 'web' || metrics.maxScroll <= 0 || thumbWidth <= 0) return;
        const element = thumbRef.current;
        if (!(element instanceof HTMLElement)) return;
        const onWheel = (event: WheelEvent) => {
            if (scrollAnimation.current !== null) {
                event.preventDefault();
                return;
            }
            const delta =
                event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
            const current = Math.max(0, Math.min(metrics.maxScroll, scrollPosition.current));
            const next = Math.max(0, Math.min(metrics.maxScroll, current + delta));
            if (next !== current) {
                event.preventDefault();
                scrollPosition.current = next;
                scrollRef.current?.scrollTo({ y: next, animated: false });
            }
        };
        element.addEventListener('wheel', onWheel, { passive: false });
        return () => element.removeEventListener('wheel', onWheel);
    }, [height, metrics.maxScroll, thumbWidth]);
    const keyboard =
        Platform.OS === 'web'
            ? {
                  onKeyDown: (event: React.KeyboardEvent) => {
                      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                          event.preventDefault();
                          moveTo(scrollPosition.current + (event.key === 'ArrowDown' ? 40 : -40));
                      }
                  },
              }
            : {};
    return (
        <View
            accessibilityElementsHidden={node.hidden}
            importantForAccessibility={node.hidden ? 'no-hide-descendants' : 'auto'}
            style={{
                position: 'absolute',
                display: node.hidden ? 'none' : 'flex',
                left: typeof x === 'number' ? x : 0,
                top: typeof y === 'number' ? y : 0,
                width,
                height,
                ...(node.gridViewport ||
                node.props.rotation !== undefined ||
                node.props.scaleX !== undefined ||
                node.props.scaleY !== undefined
                    ? {
                          transformOrigin: [0, 0, 0] as [number, number, number],
                          transform: [
                              { rotate: `${number(node.props.rotation, 0)}rad` },
                              { scaleX: number(node.props.scaleX, 1) },
                              { scaleY: number(node.props.scaleY, 1) },
                          ],
                      }
                    : {}),
            }}
        >
            <NativeScrollView
                ref={scrollRef}
                nestedScrollEnabled
                scrollEnabled={!animatingScroll}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => setContentReady(true)}
                scrollEventThrottle={16}
                onScroll={(event) => {
                    if (scrollAnimation.current !== null) return;
                    const top = Math.max(
                        0,
                        Math.min(canvasHeight - height, event.nativeEvent.contentOffset.y),
                    );
                    scrollPosition.current = top;
                    setScrollTop(top);
                    if (programmaticScroll.current !== null) {
                        const requested = programmaticScroll.current;
                        programmaticScroll.current = null;
                        if (Math.abs(top - requested) < 0.5) return;
                    }
                    if (typeof onScroll === 'function') onScroll(top);
                }}
                style={{ width, height }}
            >
                <TransformedLayerContext.Provider
                    value={
                        inTransformedLayer ||
                        number(node.props.rotation, 0) !== 0 ||
                        number(node.props.scaleX, 1) !== 1 ||
                        number(node.props.scaleY, 1) !== 1
                    }
                >
                    {node.scrollChildrenAt ? (
                        <View style={{ width, height: canvasHeight }}>
                            <View style={{ position: 'absolute', top: visibleScrollTop, left: 0 }}>
                                <CanvasImpl
                                    width={width}
                                    height={height}
                                    className={className}
                                    accessibility={accessibility}
                                >
                                    {node.scrollChildrenAt(visibleScrollTop)}
                                </CanvasImpl>
                            </View>
                        </View>
                    ) : (
                        <CanvasImpl
                            width={width}
                            height={canvasHeight}
                            className={className}
                            accessibility={accessibility}
                            onContentHeight={
                                typeof contentHeight === 'number' ? undefined : setMeasuredHeight
                            }
                        >
                            {node.scrollChildren}
                        </CanvasImpl>
                    )}
                </TransformedLayerContext.Provider>
            </NativeScrollView>
            {showScrollbar !== false && metrics.maxScroll > 0 ? (
                <View
                    pointerEvents="box-none"
                    style={[
                        {
                            position: 'absolute',
                            right: 0,
                            top: 0,
                            width: metrics.trackWidth,
                            height,
                            borderRadius: radius,
                        },
                        paintStyle(trackPaint),
                    ]}
                >
                    {thumbWidth > 0 ? (
                        <Animated.View
                            {...keyboard}
                            ref={thumbRef}
                            role="scrollbar"
                            accessibilityRole="scrollbar"
                            accessibilityLabel="Scroll"
                            accessibilityValue={{
                                min: 0,
                                max: metrics.maxScroll,
                                now: Math.max(0, Math.min(metrics.maxScroll, scrollTop)),
                            }}
                            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                            onAccessibilityAction={(event) => {
                                if (event.nativeEvent.actionName === 'increment')
                                    moveTo(scrollPosition.current + 40);
                                else if (event.nativeEvent.actionName === 'decrement')
                                    moveTo(scrollPosition.current - 40);
                            }}
                            aria-label="Scroll"
                            aria-orientation="vertical"
                            aria-valuemin={0}
                            aria-valuemax={metrics.maxScroll}
                            aria-valuenow={Math.max(0, Math.min(metrics.maxScroll, scrollTop))}
                            tabIndex={0}
                            onStartShouldSetResponder={() => scrollAnimation.current === null}
                            onResponderGrant={(event) => {
                                drag.current = {
                                    pageY: event.nativeEvent.pageY,
                                    scrollTop: scrollPosition.current,
                                    ratio:
                                        height > metrics.thumbHeight
                                            ? metrics.maxScroll / (height - metrics.thumbHeight)
                                            : 0,
                                };
                                if (
                                    touchEnabled &&
                                    (Platform.OS !== 'web' ||
                                        (event.nativeEvent.touches?.length ?? 0) > 0)
                                ) {
                                    thumbPressed.current = true;
                                    animateThumb(true);
                                }
                            }}
                            onResponderMove={(event) => {
                                const start = drag.current;
                                if (start)
                                    moveTo(
                                        start.scrollTop +
                                            (event.nativeEvent.pageY - start.pageY) * start.ratio,
                                    );
                            }}
                            onResponderRelease={() => {
                                drag.current = null;
                                if (thumbPressed.current) {
                                    thumbPressed.current = false;
                                    animateThumb(false);
                                }
                            }}
                            onResponderTerminate={() => {
                                drag.current = null;
                                if (thumbPressed.current) {
                                    thumbPressed.current = false;
                                    animateThumb(false);
                                }
                            }}
                            style={[
                                {
                                    position: 'absolute',
                                    left: inset,
                                    top: metrics.thumbY,
                                    width: thumbWidth,
                                    height: metrics.thumbHeight,
                                    borderRadius: Math.max(0, radius - inset),
                                    transform: [
                                        {
                                            translateX: thumbTransform(
                                                0,
                                                thumbExpanded.x +
                                                    thumbExpanded.width / 2 -
                                                    thumbBase.x -
                                                    thumbBase.width / 2,
                                            ),
                                        },
                                        {
                                            translateY: thumbTransform(
                                                0,
                                                thumbExpanded.y +
                                                    thumbExpanded.height / 2 -
                                                    thumbBase.y -
                                                    thumbBase.height / 2,
                                            ),
                                        },
                                        {
                                            scaleX: thumbTransform(
                                                1,
                                                thumbBase.width > 0
                                                    ? thumbExpanded.width / thumbBase.width
                                                    : 1,
                                            ),
                                        },
                                        {
                                            scaleY: thumbTransform(
                                                1,
                                                thumbBase.height > 0
                                                    ? thumbExpanded.height / thumbBase.height
                                                    : 1,
                                            ),
                                        },
                                    ],
                                },
                                paintStyle(thumbPaint),
                            ]}
                        />
                    ) : null}
                </View>
            ) : null}
        </View>
    );
});

function NativePopoverOverlay({
    item,
    open,
    position,
    className,
    accessibility,
    onFocusChange,
}: {
    item: NativePopover;
    open: boolean;
    position: { x: number; y: number };
    className?: string;
    accessibility: boolean;
    onFocusChange: (focused: boolean) => void;
}) {
    const palette = nativePalette(nativeThemeFromClassName(className));
    const mounted = useRef(open);
    if (open) mounted.current = true;
    if (!mounted.current) return null;
    return (
        <View
            onFocus={() => onFocusChange(true)}
            onBlur={() => onFocusChange(false)}
            accessibilityElementsHidden={!open}
            importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!open}
            style={{
                position: 'absolute',
                display: open ? 'flex' : 'none',
                zIndex: 4,
                left: position.x,
                top: position.y,
                width: item.width,
                height: item.height,
                backgroundColor: item.backgroundColor ?? palette['--canvas-ui-popover-background'],
                borderColor: item.borderColor ?? palette['--canvas-ui-popover-border'],
                borderWidth: 1,
                borderRadius: 6,
                overflow: 'hidden',
            }}
        >
            <CanvasImpl
                width={item.width}
                height={item.height}
                className={className}
                accessibility={accessibility}
            >
                {item.node.popoverChildren}
            </CanvasImpl>
        </View>
    );
}

function NativeDialogOverlay({
    dialog,
    className,
    accessibility,
}: {
    dialog: NonNullable<ReturnType<typeof activeNativeDialog>>;
    className?: string;
    accessibility: boolean;
}) {
    const { node, x, y, width, height, bodyWidth, bodyHeight } = dialog;
    const palette = nativePalette(nativeThemeFromClassName(className));
    const props = node.props;
    const headerHeight = props.title == null ? 0 : 56;
    const dialogBackground =
        typeof props.backgroundColor === 'string'
            ? props.backgroundColor
            : palette['--canvas-ui-dialog-background'];
    const dialogBorder =
        typeof props.borderColor === 'string'
            ? props.borderColor
            : palette['--canvas-ui-dialog-border'];
    const onCancel =
        typeof props.onCancel === 'function' ? (props.onCancel as () => void) : undefined;
    const onConfirm =
        typeof props.onConfirm === 'function' ? (props.onConfirm as () => void) : undefined;
    const cancelRef = useRef(onCancel);
    cancelRef.current = onCancel;
    const overlayRef = useRef<View>(null);
    const dismissContentRef = useRef<(() => boolean) | null>(null);
    const registerDialogEscape = useCallback((handler: (() => boolean) | null) => {
        dismissContentRef.current = handler;
    }, []);

    useEffect(() => {
        if (Platform.OS !== 'web') {
            const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
                if (!dismissContentRef.current?.()) cancelRef.current?.();
                return true;
            });
            return () => subscription.remove();
        }
        const element = overlayRef.current;
        if (!(element instanceof HTMLElement)) return;
        const previous = document.activeElement;
        const focusable = () =>
            Array.from(
                element.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
            ).filter((item) => item.offsetParent !== null);
        focusable()[0]?.focus();
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!element.contains(document.activeElement)) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                if (!dismissContentRef.current?.()) cancelRef.current?.();
            } else if (event.key === 'Tab') {
                const items = focusable();
                const first = items[0];
                const last = items[items.length - 1];
                if (first && last && event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (first && last && !event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('keydown', handleKeyDown, true);
            if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
        };
    }, []);

    return (
        <View
            ref={overlayRef}
            accessibilityViewIsModal
            style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 4 }}
        >
            <Pressable
                accessible={false}
                tabIndex={-1}
                onPress={() => cancelNativeDialog(props, true)}
                style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
            />
            <View
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                    transformOrigin: [0, 0, 0],
                    transform: [
                        { translateX: number(props.x, 0) },
                        { translateY: number(props.y, 0) },
                        { rotate: `${number(props.rotation, 0)}rad` },
                        { scaleX: number(props.scaleX, 1) },
                        { scaleY: number(props.scaleY, 1) },
                    ],
                }}
            >
                <Pressable
                    accessible={false}
                    tabIndex={-1}
                    onPress={() => cancelNativeDialog(props, true)}
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.45)',
                    }}
                />
                <View
                    role="dialog"
                    aria-modal
                    aria-label={props.title == null ? 'Dialog' : String(props.title)}
                    style={{
                        position: 'absolute',
                        left: x,
                        top: y,
                        width,
                        height,
                        backgroundColor: dialogBackground,
                        borderColor: dialogBorder,
                        borderWidth: 1,
                        borderRadius: 8,
                        overflow: 'hidden',
                    }}
                >
                    {props.title != null ? (
                        <>
                            <NativeText
                                numberOfLines={1}
                                style={{
                                    position: 'absolute',
                                    left: 24,
                                    top: 0,
                                    width: Math.max(0, width - 48),
                                    height: 56,
                                    lineHeight: 56,
                                    color: palette['--canvas-ui-text-color'],
                                    fontSize: 16,
                                    fontWeight: '600',
                                }}
                            >
                                {String(props.title)}
                            </NativeText>
                            <View
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    right: 0,
                                    top: 56,
                                    height: 1,
                                    backgroundColor: dialogBorder,
                                }}
                            />
                        </>
                    ) : null}
                    {bodyWidth > 0 && bodyHeight > 0 ? (
                        <View
                            style={{
                                position: 'absolute',
                                left: 12,
                                top: headerHeight,
                                width: bodyWidth,
                                height: bodyHeight,
                                overflow: 'hidden',
                            }}
                        >
                            <CanvasImpl
                                width={bodyWidth}
                                height={bodyHeight}
                                className={className}
                                accessibility={accessibility}
                                inDialog
                                registerDialogEscape={registerDialogEscape}
                            >
                                <Group x={12} y={8}>
                                    {node.dialogChildren}
                                </Group>
                            </CanvasImpl>
                        </View>
                    ) : null}
                    {props.footer !== null ? (
                        <>
                            <View
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    right: 0,
                                    top: height - 56,
                                    height: 1,
                                    backgroundColor: dialogBorder,
                                }}
                            />
                            {[
                                ...(props.hideCancelButton === true
                                    ? []
                                    : [
                                          {
                                              label: String(props.cancelText ?? 'Cancel'),
                                              action: () => cancelNativeDialog(props, false),
                                              right: 116,
                                          },
                                      ]),
                                {
                                    label: String(props.confirmText ?? 'OK'),
                                    action: onConfirm,
                                    right: 24,
                                },
                            ].map(({ label, action, right }) => (
                                <Pressable
                                    key={right}
                                    accessibilityRole="button"
                                    accessibilityLabel={label}
                                    onPress={action}
                                    style={{
                                        position: 'absolute',
                                        right,
                                        bottom: 12,
                                        width: 80,
                                        height: 32,
                                        borderRadius: 6,
                                        borderWidth: 1,
                                        borderColor:
                                            right === 24
                                                ? palette['--canvas-ui-button-background']
                                                : palette['--canvas-ui-dropdown-border'],
                                        backgroundColor:
                                            right === 24
                                                ? palette['--canvas-ui-button-background']
                                                : palette['--canvas-ui-dialog-background'],
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <NativeText
                                        numberOfLines={1}
                                        style={{
                                            color:
                                                right === 24
                                                    ? palette['--canvas-ui-button-color']
                                                    : palette['--canvas-ui-text-color'],
                                            fontSize: 14,
                                        }}
                                    >
                                        {label}
                                    </NativeText>
                                </Pressable>
                            ))}
                        </>
                    ) : null}
                </View>
            </View>
        </View>
    );
}
