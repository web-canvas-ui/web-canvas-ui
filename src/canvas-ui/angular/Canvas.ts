import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  ViewChild,
  isDevMode,
} from '@angular/core';
import type {
  AfterContentChecked,
  AfterViewInit,
  OnChanges,
  OnDestroy,
  SimpleChanges,
} from '@angular/core';
import { WorkerCanvasEngine } from '../worker/client';
import {
  createExportCanvas,
  exportCanvasBlob,
  exportCanvasDataURL,
  getDevicePixelRatio,
  normalizeExportOptions,
} from '../canvas-handle';
import type { CanvasExportOptions, CanvasHandle } from '../canvas-handle';
import type { CanvasFrameHandler, CanvasPointerEvent, CanvasUIEvent, VNode } from '../types';
import { getCanvasNodeSubtreeRevision, readCanvasNode } from './node-directives';
import { isButtonKind } from '../components/shared';
import { reuseVirtualGrids } from '../engine/vnodes';

let nextGridCacheToken = 1;

@Component({
  selector: 'canvas-ui',
  standalone: true,
  exportAs: 'canvasUi',
  styles: [':host { display: block; }'],
  template: `
    <div
      [class]="className ?? ''"
      [style.position]="'relative'"
      [style.width.px]="width"
      [style.height.px]="height"
      (wheel)="wheel($event)"
    >
      <canvas
        #canvas
        [attr.aria-label]="ariaLabel"
        [style.display]="'block'"
        [style.width]="'100%'"
        [style.height]="'100%'"
        (pointerdown)="pointerDown($event)"
        (pointerleave)="pointerLeave($event)"
        (pointerup)="pointerUp($event)"
        (pointercancel)="pointerCancel($event)"
      ></canvas>
      <div
        #overlay
        [style.position]="'absolute'"
        [style.inset]="'0'"
        [style.overflow]="'hidden'"
        [style.pointerEvents]="'none'"
      ></div>
      <div #source [style.display]="'none'"><ng-content></ng-content></div>
    </div>
  `,
})
export class Canvas
  implements CanvasHandle, AfterContentChecked, AfterViewInit, OnChanges, OnDestroy
{
  @Input({ required: true }) width!: number;
  @Input({ required: true }) height!: number;
  @Input() className?: string;
  @Input() style?: Record<string, string | number | null | undefined>;
  @Input() ariaLabel = 'Canvas';
  @Input() accessibility = false;
  @Input() staticCache = false;
  @Input() touchEnabled = false;
  @Input() showGridGuides = false;
  @Input() showComponentBounds = false;
  @Input() onReady?: () => void;
  @Input() onFrame?: CanvasFrameHandler;
  @Input() onEvent?: (event: CanvasUIEvent) => void;

  @ViewChild('canvas') private canvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('overlay') private overlayRef?: ElementRef<HTMLDivElement>;
  @ViewChild('source') private sourceRef?: ElementRef<HTMLDivElement>;

  private engine: WorkerCanvasEngine | null = null;
  private ratio = 1;
  private initialized = false;
  private renderedTree: VNode[] = [];
  private compiledTree: VNode[] | null = null;
  private readonly compiledChildren = new WeakMap<
    ParentNode,
    { revision: number; nodes: VNode[] }
  >();
  private appliedStyleKeys = new Set<string>();
  private readonly zone: NgZone;
  private readonly changeDetector: ChangeDetectorRef;

  constructor(zone: NgZone, changeDetector: ChangeDetectorRef) {
    this.zone = zone;
    this.changeDetector = changeDetector;
  }

  ngAfterViewInit(): void {
    this.initialized = true;
    this.applyContainerStyle();
    this.zone.runOutsideAngular(() => {
      this.canvasRef?.nativeElement.addEventListener('pointermove', this.handlePointerMove);
    });
    this.initializeEngine();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['style'] && this.initialized) this.applyContainerStyle();
    if (changes['accessibility']) this.engine?.setAccessibilityEnabled(this.accessibility);
    if (changes['staticCache']) this.engine?.setStaticCacheEnabled(this.staticCache);
    if (changes['touchEnabled']) this.engine?.setTouchEnabled(this.touchEnabled);
    if (changes['showGridGuides']) this.engine?.setGridGuides(this.showGridGuides);
    if (changes['showComponentBounds']) this.engine?.setComponentBounds(this.showComponentBounds);
    if (this.initialized && (changes['width'] || changes['height'])) {
      this.initializeEngine();
    }
  }

  ngAfterContentChecked(): void {
    this.updateScene();
  }

  ngOnDestroy(): void {
    this.initialized = false;
    this.canvasRef?.nativeElement.removeEventListener('pointermove', this.handlePointerMove);
    this.disposeEngine();
  }

  getCanvas(): HTMLCanvasElement | null {
    return this.canvasRef?.nativeElement ?? null;
  }

  requestRender(): void {
    this.engine?.requestRender();
  }

  toDataURL(optionsOrType: CanvasExportOptions | string = {}, quality?: number): string {
    const canvas = this.getCanvas();
    if (!canvas) throw new Error('Canvas is not mounted.');
    const options = normalizeExportOptions(optionsOrType, quality);
    return exportCanvasDataURL(
      createExportCanvas(canvas, this.engine, options, this.ratio),
      options.type,
      options.quality,
    );
  }

  toBlob(optionsOrType: CanvasExportOptions | string = {}, quality?: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const canvas = this.getCanvas();
      if (!canvas) {
        reject(new Error('Canvas is not mounted.'));
        return;
      }
      const options = normalizeExportOptions(optionsOrType, quality);
      exportCanvasBlob(
        createExportCanvas(canvas, this.engine, options, this.ratio),
        options.type,
        options.quality,
      ).then(resolve, reject);
    });
  }

  pointerDown(event: PointerEvent): void {
    const normalized = this.normalizePointerEvent(event);
    if (normalized) this.engine?.pointerDown(normalized);
  }

  pointerMove(event: PointerEvent): void {
    const normalized = this.normalizePointerEvent(event);
    if (normalized) this.engine?.pointerMove(normalized);
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.buttons !== 0 || this.onEvent) {
      this.zone.run(() => {
        this.pointerMove(event);
        this.changeDetector.markForCheck();
      });
    } else {
      this.pointerMove(event);
    }
  };

  pointerLeave(event: PointerEvent): void {
    this.engine?.pointerLeave(event.pointerType);
  }

  pointerUp(event: PointerEvent): void {
    const normalized = this.normalizePointerEvent(event);
    if (normalized) this.engine?.pointerUp(normalized);
  }

  pointerCancel(event: PointerEvent): void {
    const normalized = this.normalizePointerEvent(event);
    if (normalized) this.engine?.pointerUp(normalized, true);
  }

  wheel(event: WheelEvent): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    this.engine?.wheel({
      currentTarget: canvas,
      clientX: event.clientX,
      clientY: event.clientY,
      deltaY: event.deltaY,
      preventDefault: () => event.preventDefault(),
    });
  }

  private initializeEngine(): void {
    const canvas = this.canvasRef?.nativeElement;
    const overlay = this.overlayRef?.nativeElement;
    if (!canvas || !overlay) return;

    const ratio = getDevicePixelRatio();
    if (this.engine) {
      this.ratio = ratio;
      this.engine.resize(this.width, this.height, ratio);
      return;
    }
    this.ratio = ratio;
    canvas.width = Math.round(this.width * this.ratio);
    canvas.height = Math.round(this.height * this.ratio);
    this.engine = new WorkerCanvasEngine({
      canvas,
      overlay,
      width: this.width,
      height: this.height,
      pixelRatio: this.ratio,
      accessibility: this.accessibility,
      touchEnabled: this.touchEnabled,
      development: isDevMode(),
      showGridGuides: this.showGridGuides,
      showComponentBounds: this.showComponentBounds,
      onReady: () => this.onReady?.(),
      onFrame: (time, frameContext) => this.onFrame?.(time, frameContext),
      onEvent: (event) => this.onEvent?.(event),
    });
    this.engine.setStaticCacheEnabled(this.staticCache);
    this.updateScene();
    this.engine.start();
  }

  private updateScene(): void {
    if (!this.engine) return;
    const tree = this.compileChildren();
    if (tree === this.compiledTree) return;
    this.compiledTree = tree;
    this.renderedTree = reuseVirtualGrids(tree, this.renderedTree);
    this.engine.update(this.renderedTree);
  }

  private disposeEngine(): void {
    this.engine?.destroy();
    this.engine = null;
    this.renderedTree = [];
  }

  private compileChildren(): VNode[] {
    const source = this.sourceRef?.nativeElement;
    if (!source) return [];
    return this.compileFrom(source);
  }

  private compileFrom(parent: ParentNode): VNode[] {
    const revision = getCanvasNodeSubtreeRevision(parent);
    const cached = this.compiledChildren.get(parent);
    if (cached?.revision === revision) return cached.nodes;

    const result: VNode[] = [];
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const element = child as HTMLElement;
      const directive = readCanvasNode(element);
      if (!directive) {
        result.push(...this.compileFrom(element));
        continue;
      }

      const props = directive.getProps();
      const keyValue = props['key'];
      delete props['key'];
      if (directive.kind === 'grid' && props['virtual'] === true)
        props['_gridCacheToken'] = nextGridCacheToken++;
      const hasChildren =
        directive.kind === 'group' ||
        directive.kind === 'glassCard' ||
        directive.kind === 'form' ||
        directive.kind === 'formItem' ||
        directive.kind === 'grid' ||
        directive.kind === 'scrollView' ||
        directive.kind === 'stack' ||
        directive.kind === 'flex' ||
        directive.kind === 'gridItem' ||
        directive.kind === 'character' ||
        directive.kind === 'dialog' ||
        directive.kind === 'tooltip' ||
        directive.kind === 'popover' ||
        directive.kind === 'popoverContent' ||
        directive.kind === 'tabs' ||
        directive.kind === 'tabItem' ||
        directive.kind === 'collapse' ||
        directive.kind === 'collapseItem' ||
        directive.kind === 'carousel' ||
        directive.kind === 'carouselItem';
      if (!hasChildren) {
        let text = '';
        for (const node of Array.from(element.childNodes)) {
          if (node.nodeType === Node.COMMENT_NODE) continue;
          if (node.nodeType === Node.TEXT_NODE) {
            const content = node.nodeValue ?? '';
            if (isButtonKind(directive.kind)) {
              text += content;
              continue;
            }
            if (!content.trim()) continue;
          }
          throw new Error(
            isButtonKind(directive.kind)
              ? `<${directive.kind === 'button' ? 'Button' : 'GlassButton'}> accepts only text children; components and elements are not supported.`
              : `<${directive.kind}> does not accept children.${directive.kind === 'text' ? ' Use the text prop instead.' : ''}`,
          );
        }
        if (isButtonKind(directive.kind) && props['text'] === undefined && text.trim()) {
          props['text'] = text.trim();
        }
      }
      result.push({
        type: directive.kind,
        key: keyValue === undefined ? null : String(keyValue),
        props,
        children: hasChildren ? this.compileFrom(element) : [],
      });
    }
    this.compiledChildren.set(parent, {
      revision: getCanvasNodeSubtreeRevision(parent),
      nodes: result,
    });
    return result;
  }

  private normalizePointerEvent(event: PointerEvent): CanvasPointerEvent | null {
    const currentTarget = this.canvasRef?.nativeElement;
    if (!currentTarget) return null;
    return {
      currentTarget,
      clientX: event.clientX,
      clientY: event.clientY,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      pressure: event.pressure,
      isPrimary: event.isPrimary,
      button: event.button,
      buttons: event.buttons,
      preventDefault: () => event.preventDefault(),
    };
  }

  private applyContainerStyle(): void {
    const container = this.canvasRef?.nativeElement.parentElement;
    if (!container) return;
    for (const key of this.appliedStyleKeys) {
      if (!(key in (this.style ?? {}))) {
        (container.style as unknown as Record<string, string>)[key] = '';
      }
    }
    this.appliedStyleKeys.clear();
    for (const [key, value] of Object.entries(this.style ?? {})) {
      if (value === null || value === undefined) continue;
      (container.style as unknown as Record<string, string>)[key] = String(value);
      this.appliedStyleKeys.add(key);
    }
    container.style.position = 'relative';
    container.style.width = `${this.width}px`;
    container.style.height = `${this.height}px`;
  }
}
