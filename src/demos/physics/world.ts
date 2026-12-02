import { Box, Circle, Vec2, World } from 'planck';
import type { Body } from 'planck';

export const PIXELS_PER_METER = 50;

export interface BodySpec {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    type: 'dynamic' | 'static' | 'kinematic';
    density: number;
    friction: number;
    restitution: number;
    shape?: 'box' | 'circle';
}

export interface Pose {
    x: number;
    y: number;
    rotation: number;
}

export class PhysicsWorld {
    private readonly world: World;
    private readonly bodies = new Map<string, { body: Body; spec: BodySpec }>();

    constructor(gravity: readonly [number, number]) {
        this.world = new World(Vec2(gravity[0], gravity[1]));
    }

    setGravity(gravity: readonly [number, number]): void {
        this.world.setGravity(Vec2(gravity[0], gravity[1]));
    }

    sync(specs: BodySpec[]): void {
        const ids = new Set(specs.map((spec) => spec.id));
        for (const [id, entry] of this.bodies) {
            if (!ids.has(id)) {
                this.world.destroyBody(entry.body);
                this.bodies.delete(id);
            }
        }
        for (const spec of specs) {
            this.upsert(spec);
        }
    }

    upsert(spec: BodySpec): void {
        const previous = this.bodies.get(spec.id);
        if (previous && JSON.stringify(previous.spec) === JSON.stringify(spec)) return;
        if (previous) this.world.destroyBody(previous.body);
        const body = this.world.createBody({
            type: spec.type,
            position: Vec2(spec.x / PIXELS_PER_METER, spec.y / PIXELS_PER_METER),
        });
        const shape =
            spec.shape === 'circle'
                ? Circle(spec.width / (2 * PIXELS_PER_METER))
                : Box(spec.width / (2 * PIXELS_PER_METER), spec.height / (2 * PIXELS_PER_METER));
        body.createFixture(shape, {
            density: spec.density,
            friction: spec.friction,
            restitution: spec.restitution,
        });
        this.bodies.set(spec.id, { body, spec });
    }

    remove(id: string): void {
        const entry = this.bodies.get(id);
        if (!entry) return;
        this.world.destroyBody(entry.body);
        this.bodies.delete(id);
    }

    startDrag(id: string): void {
        const entry = this.bodies.get(id);
        if (!entry || entry.spec.type !== 'dynamic') return;
        entry.body.setType('kinematic');
        entry.body.setLinearVelocity(Vec2(0, 0));
        entry.body.setAngularVelocity(0);
    }

    moveDrag(id: string, x: number, y: number): void {
        const entry = this.bodies.get(id);
        if (!entry || entry.body.getType() !== 'kinematic') return;
        entry.body.setTransform(
            Vec2(x / PIXELS_PER_METER, y / PIXELS_PER_METER),
            entry.body.getAngle(),
        );
        entry.body.setAwake(true);
    }

    endDrag(id: string, velocityX: number, velocityY: number): void {
        const entry = this.bodies.get(id);
        if (!entry || entry.spec.type !== 'dynamic') return;
        entry.body.setType('dynamic');
        entry.body.setLinearVelocity(
            Vec2(velocityX / PIXELS_PER_METER, velocityY / PIXELS_PER_METER),
        );
        entry.body.setAwake(true);
    }

    step(seconds: number): void {
        this.world.step(seconds);
    }

    poses(): Record<string, Pose> {
        const result: Record<string, Pose> = {};
        for (const [id, { body }] of this.bodies) {
            const position = body.getPosition();
            result[id] = {
                x: position.x * PIXELS_PER_METER,
                y: position.y * PIXELS_PER_METER,
                rotation: body.getAngle(),
            };
        }
        return result;
    }
}
