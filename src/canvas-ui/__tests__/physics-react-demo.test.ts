import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Canvas, Rect } from '../react';
import { PhysicsProvider, RigidBody } from '../../demos/physics/react';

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
