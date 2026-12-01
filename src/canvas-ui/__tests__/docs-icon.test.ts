import { describe, expect, it } from 'vitest';
import iconBundle from '../../../docs/assets/icon-demo.js?raw';
import { drawIcon, ICON_NAMES, type IconName, type IconVariant } from '../components/Icon';

const demo = new Function(`${iconBundle}\nreturn CanvasUIIconDemo;`)() as {
    ICON_NAMES: typeof ICON_NAMES;
    drawIcon: typeof drawIcon;
};

function recordIcon(draw: typeof drawIcon, name: IconName, variant: IconVariant) {
    const calls: unknown[][] = [];
    const makeContext = (): CanvasRenderingContext2D => {
        const context = {
            canvas: {
                ownerDocument: {
                    createElement: () => ({ getContext: makeContext }),
                },
            },
            getTransform: () => ({ a: 2, b: 0, c: 0, d: 2 }),
        };
        return new Proxy(context, {
            get(target, property) {
                if (property in target) return Reflect.get(target, property);
                if (property === 'drawImage') {
                    return (_image: unknown, ...args: unknown[]) => calls.push([property, ...args]);
                }
                return (...args: unknown[]) => calls.push([property, ...args]);
            },
            set(target, property, value) {
                calls.push([property, value]);
                return Reflect.set(target, property, value);
            },
        }) as unknown as CanvasRenderingContext2D;
    };
    draw(makeContext(), { name, variant, size: 24, color: '#123456' });
    return calls;
}

describe('documentation icon renderer', () => {
    it('matches the component for every icon and variant', () => {
        expect(demo.ICON_NAMES).toEqual(ICON_NAMES);
        for (const name of ICON_NAMES) {
            for (const variant of ['outline', 'solid'] as const) {
                expect(recordIcon(demo.drawIcon, name, variant), `${name} ${variant}`).toEqual(
                    recordIcon(drawIcon, name, variant),
                );
            }
        }
    });
});
