import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Canvas, Rect } from '../react';
import { PhysicsProvider, RigidBody } from '../../demos/physics/react';
import { PhysicsWorld, type BodySpec } from '../../demos/physics/world';

describe('physics demo React integration', () => {
    it('converts rigid body declarations before Canvas compiles its children', () => {
        const canvas = createElement(
            Canvas,
            { width: 800, height: 600 },
            createElement(RigidBody, {
                x: 400,
                y: 580,
                width: 800,
                height: 40,
                type: 'static',
                children: createElement(Rect, { width: 800, height: 40 }),
            }),
            createElement(RigidBody, {
                x: 100,
                y: 100,
                width: 50,
                height: 50,
                children: createElement(Rect, { width: 50, height: 50 }),
            }),
        );
        const html = renderToStaticMarkup(
            createElement(PhysicsProvider, { gravity: [0, 10], children: canvas }),
        );
        expect(html).toContain('<canvas');
    });

    describe('physics playground world', () => {
        const body = (id: string, x: number, y: number): BodySpec => ({
            id,
            x,
            y,
            width: 20,
            height: 20,
            type: 'dynamic',
            density: 1,
            friction: 0.3,
            restitution: 0.4,
        });

        it('adds and removes individual bodies without replacing the rest', () => {
            const world = new PhysicsWorld([0, 10]);
            world.upsert(body('one', 20, 20));
            world.step(1 / 60);
            const position = world.poses().one.y;
            world.upsert(body('two', 100, 20));
            expect(world.poses().one.y).toBe(position);
            expect(Object.keys(world.poses())).toEqual(['one', 'two']);
            world.remove('two');
            expect(Object.keys(world.poses())).toEqual(['one']);
            expect(world.poses().one.y).toBe(position);
        });

        it('moves and releases a body without removing other bodies', () => {
            const world = new PhysicsWorld([0, 0]);
            world.upsert(body('one', 20, 20));
            world.upsert(body('two', 120, 20));
            world.startDrag('one');
            world.moveDrag('one', 50, 60);
            expect(world.poses().one).toMatchObject({ x: 50, y: 60 });
            world.endDrag('one', 100, 0);
            world.step(1 / 60);
            expect(world.poses().one.x).toBeGreaterThan(50);
            expect(world.poses().two.x).toBe(120);
        });

        it('uses circular collision geometry for round bodies', () => {
            const world = new PhysicsWorld([0, 0]);
            world.upsert({ ...body('obstacle', 50, 50), type: 'static', width: 40, height: 40 });
            world.upsert({ ...body('round', 75, 75), width: 12, height: 12, shape: 'circle' });
            for (let i = 0; i < 10; i++) world.step(1 / 60);
            expect(world.poses().round.x).toBeCloseTo(75);
            expect(world.poses().round.y).toBeCloseTo(75);
        });
    });

    it('rejects invalid body dimensions', () => {
        const body = createElement(RigidBody, {
            x: 0,
            y: 0,
            width: 0,
            height: 50,
            children: createElement(Rect, {}),
        });
        const canvas = createElement(Canvas, { width: 100, height: 100 }, body);
        expect(() =>
            renderToStaticMarkup(createElement(PhysicsProvider, { children: canvas })),
        ).toThrow('width and height must be positive');
    });
});
