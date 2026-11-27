import { describe, expect, it } from 'vitest';
import { PhysicsWorld } from '../../demos/physics/world';
import type { BodySpec } from '../../demos/physics/world';

const ground: BodySpec = {
    id: 'ground',
    x: 400,
    y: 580,
    width: 800,
    height: 40,
    type: 'static',
    density: 1,
    friction: 0.5,
    restitution: 0,
};
const box: BodySpec = {
    ...ground,
    id: 'box',
    x: 400,
    y: 100,
    width: 50,
    height: 50,
    type: 'dynamic',
};

describe('physics demo', () => {
    it('drops a box onto a static floor in canvas pixel coordinates', () => {
        const world = new PhysicsWorld([0, 10]);
        world.sync([ground, box]);
        for (let i = 0; i < 300; i++) world.step(1 / 60);
        const poses = world.poses();
        expect(poses.ground.y).toBe(580);
        expect(poses.box.y).toBeGreaterThan(530);
        expect(poses.box.y).toBeLessThan(537);
        expect(poses.box.x).toBeCloseTo(400, 0);
    });

    it('preserves unchanged bodies and removes missing ones', () => {
        const world = new PhysicsWorld([0, 10]);
        world.sync([ground, box]);
        for (let i = 0; i < 60; i++) world.step(1 / 60);
        const y = world.poses().box.y;
        world.sync([box]);
        expect(world.poses().box.y).toBe(y);
        expect(world.poses().ground).toBeUndefined();
    });
});
