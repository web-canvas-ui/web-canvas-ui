import {
    bindCarouselController,
    unbindCarouselController,
    type CarouselController,
} from '../components/Carousel/controller';
import { carouselIndex } from '../components/Carousel/logic';
import type { CarouselTransition } from '../engine/state';

export interface NativeCarouselInfo {
    key: string;
    index: number;
    count: number;
    duration: number;
    visible: boolean;
}

export type NativeCarouselTransition = CarouselTransition & { progress: number };

export class NativeCarouselMotion {
    private readonly indices = new Map<string, number>();
    private readonly requests = new Map<string, { from: number; to: number; direction: -1 | 1 }>();
    readonly transitions = new Map<string, NativeCarouselTransition>();

    request(key: string, from: number, to: number, direction: -1 | 1): void {
        this.requests.set(key, { from, to, direction });
    }

    sync(carousels: readonly NativeCarouselInfo[], now: number, reducedMotion = false): boolean {
        const present = new Set(carousels.map((carousel) => carousel.key));
        let changed = false;
        for (const key of this.indices.keys()) {
            if (!present.has(key)) {
                this.indices.delete(key);
                this.requests.delete(key);
                changed = this.transitions.delete(key) || changed;
            }
        }
        for (const carousel of carousels) {
            const previous = this.indices.get(carousel.key);
            const request = this.requests.get(carousel.key);
            this.indices.set(carousel.key, carousel.index);
            const active = this.transitions.get(carousel.key);
            if (
                active &&
                (!carousel.visible ||
                    active.from >= carousel.count ||
                    active.to >= carousel.count ||
                    reducedMotion ||
                    carousel.duration <= 0)
            ) {
                this.transitions.delete(carousel.key);
                changed = true;
            }
            if (previous === undefined || previous === carousel.index) continue;
            this.requests.delete(carousel.key);
            if (
                !carousel.visible ||
                reducedMotion ||
                carousel.duration <= 0 ||
                previous >= carousel.count
            ) {
                changed = this.transitions.delete(carousel.key) || changed;
                continue;
            }
            const direction =
                request?.from === previous && request.to === carousel.index
                    ? request.direction
                    : carousel.index > previous
                      ? 1
                      : -1;
            this.transitions.set(carousel.key, {
                from: previous,
                to: carousel.index,
                direction,
                startedAt: now,
                duration: carousel.duration,
                progress: 0,
            });
            changed = true;
        }
        return changed;
    }

    advance(now: number): void {
        for (const [key, transition] of this.transitions) {
            const progress = Math.max(
                0,
                Math.min(1, (now - transition.startedAt) / transition.duration),
            );
            if (progress === 1) this.transitions.delete(key);
            else transition.progress = progress;
        }
    }
}

export interface NativeCarouselBinding {
    key: string;
    controller: CarouselController;
    index: number;
    change: (index: number) => void;
}

export function nativeCarouselIndex(
    props: Record<string, unknown>,
    selected: number | undefined,
    count: number,
): number {
    const controlled = props.activeIndex;
    const requested =
        typeof controlled === 'number' && Number.isInteger(controlled)
            ? controlled
            : (selected ??
              (typeof props.defaultActiveIndex === 'number' ? props.defaultActiveIndex : 0));
    return carouselIndex(requested, 0, count, false);
}

let nextOwner = 0;

/** Reconcile after commit; dispose when the owning Canvas unmounts. */
export function createNativeCarouselBindings() {
    const prefix = `native-carousel:${++nextOwner}:`;
    const bound = new Map<string, CarouselController>();
    return {
        sync(bindings: readonly NativeCarouselBinding[]) {
            const current = new Map(bindings.map((binding) => [binding.key, binding.controller]));
            for (const [key, controller] of bound) {
                if (current.get(key) !== controller) {
                    unbindCarouselController(controller, prefix + key);
                    bound.delete(key);
                }
            }
            for (const binding of bindings) {
                bindCarouselController(binding.controller, {
                    owner: prefix + binding.key,
                    previous: () => binding.change(binding.index - 1),
                    next: () => binding.change(binding.index + 1),
                    goTo: binding.change,
                });
                bound.set(binding.key, binding.controller);
            }
        },
        dispose() {
            for (const [key, controller] of bound)
                unbindCarouselController(controller, prefix + key);
            bound.clear();
        },
    };
}
