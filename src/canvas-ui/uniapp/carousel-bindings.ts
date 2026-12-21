import type { CanvasEngine } from '../engine';
import {
    bindCarouselController,
    isCarouselController,
    unbindCarouselController,
    type CarouselController,
} from '../components/Carousel/controller';
import type { SceneNode } from '../scene';
import type { VNode } from '../types';

export function createUniCarouselBindings(canvasId: string, getEngine: () => CanvasEngine | null) {
    let bindings = new Map<string, CarouselController>();
    return {
        sync(nodes: readonly VNode[]) {
            const engine = getEngine();
            if (!engine) return;
            const nextBindings = new Map<string, CarouselController>();
            const carousels: SceneNode[] = [];
            engine.scene.traverse((node) => {
                if (node.type === 'carousel') carousels.push(node);
            });
            let carouselIndex = 0;
            const visit = (children: readonly VNode[], path: string) => {
                children.forEach((node, index) => {
                    const nodePath = `${path}/${index}`;
                    if (node.type === 'carousel' && isCarouselController(node.props.controller)) {
                        const controller = node.props.controller;
                        const owner = `${canvasId}:${nodePath}`;
                        carousels[carouselIndex]?.setProps({ _workerCarouselControllerId: owner });
                        bindCarouselController(controller, {
                            owner,
                            previous: () => getEngine()?.controlCarousel(owner, 'previous'),
                            next: () => getEngine()?.controlCarousel(owner, 'next'),
                            goTo: (index) => getEngine()?.controlCarousel(owner, 'go-to', index),
                        });
                        nextBindings.set(owner, controller);
                    }
                    if (node.type === 'carousel') carouselIndex++;
                    visit(node.children, nodePath);
                });
            };
            visit(nodes, 'root');
            for (const [owner, controller] of bindings)
                if (nextBindings.get(owner) !== controller)
                    unbindCarouselController(controller, owner);
            bindings = nextBindings;
        },
        destroy() {
            for (const [owner, controller] of bindings) unbindCarouselController(controller, owner);
            bindings.clear();
        },
    };
}
