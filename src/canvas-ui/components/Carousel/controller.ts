export interface CarouselController {
    previous(): void;
    next(): void;
    goTo(index: number): void;
}

interface CarouselControllerBinding {
    owner: string;
    previous(): void;
    next(): void;
    goTo(index: number): void;
}

const carouselControllers = new WeakMap<CarouselController, CarouselControllerBinding | null>();

export function createCarouselController(): CarouselController {
    const binding = () => {
        const current = carouselControllers.get(controller);
        if (!current) throw new Error('Carousel controller is not attached to a mounted Carousel.');
        return current;
    };
    const controller: CarouselController = {
        previous: () => binding().previous(),
        next: () => binding().next(),
        goTo: (index) => {
            if (!Number.isInteger(index)) throw new TypeError('Carousel index must be an integer.');
            binding().goTo(index);
        },
    };
    carouselControllers.set(controller, null);
    return controller;
}

export function isCarouselController(value: unknown): value is CarouselController {
    return (
        typeof value === 'object' &&
        value !== null &&
        carouselControllers.has(value as CarouselController)
    );
}

export function bindCarouselController(
    controller: CarouselController,
    binding: CarouselControllerBinding,
): void {
    if (!carouselControllers.has(controller))
        throw new TypeError('Use createCarouselController() to create a Carousel controller.');
    const current = carouselControllers.get(controller);
    if (current && current.owner !== binding.owner)
        throw new Error('A Carousel controller can only be attached to one Carousel.');
    carouselControllers.set(controller, binding);
}

export function unbindCarouselController(controller: CarouselController, owner: string): void {
    if (carouselControllers.get(controller)?.owner === owner)
        carouselControllers.set(controller, null);
}
