import { describe, expect, it, vi } from 'vitest';
import {
    CHARACTER_SWING_DURATION,
    characterPose,
    characterLayers,
    characterSources,
    drawCharacter,
    validateCharacter,
} from '../components/Character';
import type {
    CharacterAnimation,
    CharacterPart,
    CharacterParts,
    CharacterProps,
    CharacterWeapon,
    CharacterWeapons,
} from '../components/Character';
import { registerCanvasImageProvider } from '../image-assets';
import { prepare } from '../engine/layout';
import { advanceCharacters } from '../engine/character';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';
import { SceneNode } from '../scene';
import { createNativeCanvasFrame } from '../react-native/scene';
import type { VNode } from '../types';

const part: CharacterPart = {
    src: 'part.png',
    x: 10,
    y: 20,
    width: 12,
    height: 24,
    pivotX: 6,
    pivotY: 2,
};
const parts: CharacterParts = {
    head: part,
    body: part,
    backUpperArm: part,
    backLowerArm: part,
    frontUpperArm: part,
    frontLowerArm: part,
    backUpperLeg: part,
    backLowerLeg: part,
    frontUpperLeg: part,
    frontLowerLeg: part,
};
const props: CharacterProps = { parts, width: 100, height: 150, action: 'walk' };
const weapon: CharacterWeapon = {
    src: 'sword.png',
    width: 28,
    height: 96,
    rotation: 0.5,
};
const shield: CharacterWeapon = {
    type: 'shield',
    src: 'shield.png',
    width: 40,
    height: 48,
};
const weapons: CharacterWeapons = { left: shield, right: weapon };

describe('Character', () => {
    it('reverses the gait for backward movement without changing the root position', () => {
        const forward = characterPose('walk', 200, 'forward');
        const backward = characterPose('walk', 200, 'backward');
        expect(forward.frontLeg).toBeCloseTo(-backward.frontLeg);
        expect(forward.frontArm).toBeCloseTo(-backward.frontArm);
        expect(characterPose('run', 200).frontLeg).not.toBe(forward.frontLeg);
        expect(characterPose('jump', 0)).not.toEqual(characterPose('idle', 0));
        const walking = characterPose('walk', 200);
        expect(Math.abs(walking.backKnee)).toBeGreaterThan(0.1);
        expect(Math.abs(characterPose('walk', 700).frontKnee)).toBeGreaterThan(0.1);
        expect(() => validateCharacter({ ...props, weapons: { style: 'dual_wield' } })).not.toThrow();
        expect(() => validateCharacter({ ...props, weapons: { style: 'spear' } })).toThrow(/style/);
        expect(() => validateCharacter({ ...props, combatStyle: 'dual_wield' })).toThrow(/combatStyle/);
    });

    it('swings the foreground arm forward during jump and fall on either facing', () => {
        const sword = { ...weapon, rotation: Math.PI / 2 };
        for (const facing of ['left', 'right'] as const) {
            const hand = facing === 'right' ? 'right' : 'left';
            const equipped = { [hand]: sword };
            for (const combat of [false, true]) {
                const swordAt = (action: 'idle' | 'jump' | 'fall') => {
                    const layers = characterLayers(
                        parts,
                        characterPose(action, 0),
                        equipped,
                        facing,
                        undefined,
                        0,
                        undefined,
                        combat,
                        action,
                    );
                    const layer = layers.find((item) => item.part.src === sword.src);
                    if (!layer) throw new Error('Missing sword layer');
                    return layer;
                };
                const idle = swordAt('idle');
                for (const action of ['jump', 'fall'] as const) {
                    const jumping = swordAt(action);
                    const angle = jumping.transforms.reduce((sum, item) => sum + item.rotation, 0);
                    expect(jumping.transforms[0].rotation).toBeLessThan(
                        idle.transforms[0].rotation,
                    );
                    expect(jumping.transforms[1].rotation).toBeLessThan(0);
                    expect(jumping.transforms[2].rotation).toBeCloseTo(Math.PI / 2);
                    expect(Math.sin(angle)).toBeGreaterThan(0);
                    expect(Math.cos(angle)).toBeGreaterThan(0);
                }
            }
        }
    });

    it('bends the foreground forearm forward while keeping the walking and running gait', () => {
        for (const action of ['walk', 'run'] as const) {
            for (const direction of ['forward', 'backward'] as const) {
                for (const time of [150, 450, 700]) {
                    const pose = characterPose(action, time, direction);
                    expect(pose.frontElbow).toBeLessThan(0);
                    expect(pose.frontArm).toBeCloseTo(-pose.frontLeg);
                    for (const facing of ['left', 'right'] as const) {
                        for (const combat of [false, true]) {
                            const layers = characterLayers(
                                parts,
                                pose,
                                undefined,
                                facing,
                                undefined,
                                0,
                                undefined,
                                combat,
                                action,
                            );
                            expect(layers[9].transforms[1].rotation).toBeLessThan(0);
                        }
                    }
                }
            }
        }
    });

    it('validates part dimensions and deduplicates shared image sources', () => {
        expect(characterSources(parts)).toEqual(['part.png']);
        expect(characterSources(parts, weapons)).toEqual(['part.png', 'shield.png', 'sword.png']);
        expect(() => validateCharacter({ ...props, speed: -1 })).toThrow(/speed/);
        expect(() =>
            validateCharacter({
                ...props,
                parts: { ...parts, frontLowerArm: { ...part, width: 0 } },
            }),
        ).toThrow(/frontLowerArm.width/);
        expect(() => validateCharacter({ ...props, action: 'fly' })).toThrow(/action/);
        expect(() =>
            validateCharacter({ ...props, weapons: { right: { ...weapon, gripY: 25 } } }),
        ).toThrow(/grip point/);
        expect(() =>
            validateCharacter({ ...props, weapons: { left: { ...shield, type: 'cape' } } }),
        ).toThrow(/type/);
        expect(() => validateCharacter({ ...props, weapons: { center: weapon } })).toThrow(/entry/);
    });

    it('uses numbered actions for each weapon mode and ignores unconfigured actions', () => {
        for (const style of ['single_weapon', 'dual_wield', 'sword_shield', 'two_handed_spear'] as const) {
            const equipped: CharacterWeapons = { style, right: weapon };
            const pose = characterPose('idle', 0);
            for (const facing of ['left', 'right'] as const) {
                const layers = (animation?: CharacterAnimation) =>
                    characterLayers(parts, pose, equipped, facing, animation, 190, undefined, true);
                expect(layers({ action: 1, trigger: 1 })).not.toEqual(layers());
                expect(layers({ action: 2, trigger: 1 })).toEqual(layers());
            }
        }
        for (const action of [0, -1, 1.5, NaN, Infinity, '1']) {
            expect(() => validateCharacter({ ...props, animation: { action, trigger: 1 } })).toThrow(
                /action/,
            );
        }
        expect(() => validateCharacter({ ...props, animation: { action: 2, trigger: 1 } })).not.toThrow();
        expect(() =>
            validateCharacter({ ...props, animation: { name: 'swing', trigger: 1 } }),
        ).toThrow(/animation.name/);
    });

    it('defaults body coordinates independently from character dimensions', () => {
        const joint = { src: part.src, width: 12, height: 24 };
        const defaultParts: CharacterParts = {
            ...parts,
            body: joint,
            head: joint,
            backUpperArm: joint,
            frontUpperArm: joint,
            backUpperLeg: joint,
            frontUpperLeg: joint,
        };
        const size = { width: 80, height: 210 };
        expect(() => validateCharacter({ ...props, ...size, parts: defaultParts })).not.toThrow();
        const layers = characterLayers(
            defaultParts,
            characterPose('idle', 0),
            undefined,
            undefined,
            undefined,
            undefined,
            size,
        );
        expect(layers[6].part).toMatchObject({ x: 40, y: 84 });
        expect(layers[7].part).toMatchObject({ x: 40, y: 84 });
        expect(layers[0].part.x).toBe(40);
        expect(layers[0].part.y).toBeCloseTo(86.4);
        expect(layers[2].part).toMatchObject({ x: 40, y: 108 });

        for (const [body, expected] of [
            [
                { ...joint, x: 0 },
                { x: 0, y: 84 },
            ],
            [
                { ...joint, y: 0 },
                { x: 40, y: 0 },
            ],
            [
                { ...joint, x: 12, y: 18 },
                { x: 12, y: 18 },
            ],
        ] as const) {
            const result = characterLayers(
                { ...defaultParts, body },
                characterPose('idle', 0),
                undefined,
                undefined,
                undefined,
                undefined,
                size,
            );
            expect(result[6].part).toMatchObject(expected);
        }
        expect(() =>
            validateCharacter({ ...props, parts: { ...defaultParts, body: { ...joint, x: NaN } } }),
        ).toThrow(/body.x/);
    });

    it('uses the default body position for canvas and native rendering', () => {
        const defaultParts: CharacterParts = {
            ...parts,
            body: { src: part.src, width: 12, height: 24 },
        };
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const dispose = registerCanvasImageProvider(context, {
            get: () => ({}) as CanvasImageSource,
            subscribe: () => () => {},
        });
        drawCharacter(context, { ...props, parts: defaultParts });
        expect(context.translate).toHaveBeenCalledWith(50, 84);
        dispose();

        const frame = createNativeCanvasFrame(
            [{ type: 'character', key: 'player', props: { ...props, parts: defaultParts } }],
            320,
            200,
        );
        expect(frame.images[6].transform).toEqual([1, 0, 0, 1, 44, 60]);
    });

    it('defaults unspecified head, shoulder and hip joints from the body bounds', () => {
        const unpositionedPart = {
            src: part.src,
            width: part.width,
            height: part.height,
            pivotX: part.pivotX,
            pivotY: part.pivotY,
        };
        const partsWithDefaultJoints: CharacterParts = {
            ...parts,
            head: unpositionedPart,
            backUpperArm: unpositionedPart,
            frontUpperArm: unpositionedPart,
            backUpperLeg: unpositionedPart,
            frontUpperLeg: unpositionedPart,
        };
        expect(() => validateCharacter({ ...props, parts: partsWithDefaultJoints })).not.toThrow();

        const layers = characterLayers(partsWithDefaultJoints, characterPose('idle', 0));
        expect(layers[0].part.x).toBe(10);
        expect(layers[0].part.y).toBeCloseTo(20.4);
        expect(layers[8].part.x).toBe(10);
        expect(layers[8].part.y).toBeCloseTo(20.4);
        expect(layers[2].part).toMatchObject({ x: 10, y: 42 });
        expect(layers[4].part).toMatchObject({ x: 10, y: 42 });
        expect(layers[7].part).toMatchObject({ x: 10, y: 18 });
    });

    it('defaults image pivots for the head, body, and limbs', () => {
        const unpivotedJoint = { src: part.src, width: part.width, height: part.height };
        const unpivotedPart = { ...unpivotedJoint, x: part.x, y: part.y };
        const partsWithoutPivots: CharacterParts = {
            head: unpivotedJoint,
            body: unpivotedPart,
            backUpperArm: unpivotedJoint,
            backLowerArm: unpivotedJoint,
            frontUpperArm: unpivotedJoint,
            frontLowerArm: unpivotedJoint,
            backUpperLeg: unpivotedJoint,
            backLowerLeg: unpivotedJoint,
            frontUpperLeg: unpivotedJoint,
            frontLowerLeg: unpivotedJoint,
        };
        expect(() => validateCharacter({ ...props, parts: partsWithoutPivots })).not.toThrow();

        const layers = characterLayers(partsWithoutPivots, characterPose('idle', 0));
        expect(layers[0].part.pivotX).toBe(6);
        expect(layers[0].part.pivotY).toBeCloseTo(2.4);
        expect(layers[1].part.pivotX).toBe(6);
        expect(layers[1].part.pivotY).toBe(0);
        expect(layers[1].transforms[1].x).toBe(0);
        expect(layers[1].transforms[1].y).toBeCloseTo(21.6);
        expect(layers[6].part).toMatchObject({ pivotX: 6, pivotY: 0 });
        expect(layers[7].part).toMatchObject({ pivotX: 6, pivotY: 24 });
    });

    it('aligns the lower-arm top-center pivot with the upper-arm end center', () => {
        const partsWithElbowPivots: CharacterParts = {
            ...parts,
            backUpperArm: { ...part, pivotY: 2 },
            backLowerArm: {
                src: part.src,
                width: part.width,
                height: part.height,
            },
        };
        const [upperArm, lowerArm] = characterLayers(
            partsWithElbowPivots,
            characterPose('idle', 0),
        );
        const upperEndX = upperArm.transforms[0].x + upperArm.part.width / 2 - upperArm.part.pivotX;
        const upperEndY = upperArm.transforms[0].y + upperArm.part.height - upperArm.part.pivotY;
        const lowerTopX =
            lowerArm.transforms[0].x +
            lowerArm.transforms[1].x +
            lowerArm.part.width / 2 -
            lowerArm.part.pivotX;
        const lowerTopY =
            lowerArm.transforms[0].y + lowerArm.transforms[1].y - lowerArm.part.pivotY;

        expect(lowerTopX).toBeCloseTo(upperEndX);
        expect(lowerTopY).toBeCloseTo(upperEndY);
        expect(lowerArm.part.pivotX).toBe(upperArm.part.width / 2);
        expect(lowerArm.part.pivotY).toBe(0);
    });

    it('keeps both elbow endpoints together during rotation and facing changes', () => {
        const jointParts: CharacterParts = {
            ...parts,
            backUpperArm: { src: part.src, width: 17, height: 24, pivotX: 6, pivotY: 3 },
            backLowerArm: { src: part.src, width: 13, height: 21 },
            frontUpperArm: { src: part.src, width: 21, height: 30, pivotX: 8, pivotY: 4 },
            frontLowerArm: { src: part.src, width: 15, height: 26 },
        };
        const worldPoint = (
            layer: ReturnType<typeof characterLayers>[number],
            x: number,
            y: number,
            facing: 'left' | 'right',
        ) => {
            let point = { x: x - layer.part.pivotX, y: y - layer.part.pivotY };
            for (const transform of [...layer.transforms].reverse()) {
                const cosine = Math.cos(transform.rotation);
                const sine = Math.sin(transform.rotation);
                point = {
                    x: transform.x + point.x * cosine - point.y * sine,
                    y: transform.y + point.x * sine + point.y * cosine,
                };
            }
            return { x: facing === 'left' ? props.width - point.x : point.x, y: point.y };
        };

        for (const facing of ['left', 'right'] as const) {
            for (const time of [0, 100, 190, 310, 450]) {
                const layers = characterLayers(
                    jointParts,
                    characterPose('run', time),
                    undefined,
                    facing,
                    { action: 1, hand: 'right', trigger: 1 },
                    time,
                );
                for (const [upper, lower] of [
                    [layers[0], layers[1]],
                    [layers[8], layers[9]],
                ]) {
                    const upperEnd = worldPoint(
                        upper,
                        upper.part.width / 2,
                        upper.part.height,
                        facing,
                    );
                    const lowerStart = worldPoint(lower, lower.part.width / 2, 0, facing);
                    expect(lowerStart.x).toBeCloseTo(upperEnd.x);
                    expect(lowerStart.y).toBeCloseTo(upperEnd.y);
                }
            }
        }
    });

    it('keeps the selected anatomical hand across facing changes', () => {
        const layers = characterLayers(parts, characterPose('idle', 0), { right: weapon }, 'right');
        expect(layers).toHaveLength(11);
        expect(layers[8].part.src).toBe('sword.png');
        expect(layers[8].part).toMatchObject({ pivotX: 14, pivotY: 81.6 });
        expect(layers[8].transforms[2]).toMatchObject({
            x: 0,
            y: 22,
            rotation: weapon.rotation,
        });
        expect(layers[10].part).toMatchObject(parts.frontLowerArm);

        const turnedLayers = characterLayers(
            parts,
            characterPose('idle', 0),
            { right: weapon },
            'left',
        );
        expect(turnedLayers[1].part.src).toBe('sword.png');
        expect(turnedLayers[2].part).toMatchObject(parts.backLowerArm);
        expect(turnedLayers[3].part).toMatchObject({
            x: parts.backUpperLeg.x,
            y: parts.backUpperLeg.y,
        });
        expect(turnedLayers[7].part).toMatchObject(parts.body);

        expect(
            characterLayers(parts, characterPose('idle', 0), { left: weapon }, 'right')[1].part.src,
        ).toBe('sword.png');
        expect(
            characterLayers(parts, characterPose('idle', 0), { left: weapon }, 'left')[8].part.src,
        ).toBe('sword.png');

        const dualLayers = characterLayers(parts, characterPose('idle', 0), weapons, 'right');
        expect(dualLayers).toHaveLength(12);
        expect(dualLayers[0].part.src).toBe('shield.png');
        expect(dualLayers[0].part).toMatchObject({ pivotX: 20, pivotY: 24 });
        expect(dualLayers[0].transforms[2]).toMatchObject({ x: 0, y: 22 });
        expect(dualLayers[1].part).toMatchObject(parts.backUpperArm);
        expect(dualLayers[2].part).toMatchObject(parts.backLowerArm);
        expect(dualLayers[9].part.src).toBe('sword.png');
        expect(dualLayers[11].part).toMatchObject(parts.frontLowerArm);
    });

    it('defaults weapons to a right angle from the forearm without rotating shields', () => {
        const defaultWeapon: CharacterWeapon = {
            src: weapon.src,
            width: weapon.width,
            height: weapon.height,
        };
        const weaponLayers = characterLayers(
            parts,
            characterPose('idle', 0),
            { right: defaultWeapon },
            'right',
        );
        const shieldLayers = characterLayers(
            parts,
            characterPose('idle', 0),
            { right: shield },
            'right',
        );

        expect(weaponLayers[8].transforms[2].rotation).toBeCloseTo(Math.PI / 2);
        expect(shieldLayers[10].transforms[2].rotation).toBe(0);
    });

    it('defaults grip angles by combat style and anatomical hand, allowing explicit overrides', () => {
        const item = { src: 'item.png', width: 28, height: 96 };
        for (const [style, leftAngle, rightAngle] of [
            ['single_weapon', Math.PI / 2, Math.PI / 2],
            ['dual_wield', Math.PI / 2, Math.PI / 2],
            ['sword_shield', (10 * Math.PI) / 18, (10 * Math.PI) / 18],
            ['two_handed_spear', Math.PI / 12, Math.PI / 18],
        ] as const) {
            for (const facing of ['left', 'right'] as const) {
                for (const [hand, expected] of [
                    ['left', leftAngle],
                    ['right', rightAngle],
                ] as const) {
                    for (const rotation of [undefined, 0, -0.3]) {
                        const layers = characterLayers(
                            parts,
                            characterPose('idle', 0),
                            { [hand]: { ...item, rotation } },
                            facing,
                            { action: 1, hand, trigger: 1 },
                            100,
                            undefined,
                            false,
                            'idle',
                            style,
                        );
                        const layer = layers.find((candidate) => candidate.part.src === item.src);
                        expect(layer?.transforms[2].rotation).toBeCloseTo(rotation ?? expected);
                    }
                    const shieldLayers = characterLayers(
                        parts,
                        characterPose('idle', 0),
                        { [hand]: { ...item, type: 'shield' } },
                        facing,
                        undefined,
                        0,
                        undefined,
                        false,
                        'idle',
                        style,
                    );
                    expect(
                        shieldLayers.find((candidate) => candidate.part.src === item.src)
                            ?.transforms[2].rotation,
                    ).toBe(0);
                }
            }
        }

        const inferred = characterLayers(parts, characterPose('idle', 0), {
            left: { ...item, src: 'shield.png', type: 'shield' },
            right: item,
        });
        expect(
            inferred.find((layer) => layer.part.src === item.src)?.transforms[2].rotation,
        ).toBeCloseTo((10 * Math.PI) / 18);
    });

    it('draws the foreground hand above its weapon and the body on either facing', () => {
        const distinctParts: CharacterParts = {
            ...parts,
            head: { ...parts.head, src: 'head.png' },
            body: { ...parts.body, src: 'body.png' },
            frontUpperArm: { ...parts.frontUpperArm, src: 'upper-arm.png' },
            backLowerArm: { ...parts.backLowerArm, src: 'back-hand.png' },
            frontLowerArm: { ...parts.frontLowerArm, src: 'hand.png' },
            backUpperLeg: { ...parts.backUpperLeg, src: 'back-upper-leg.png' },
            backLowerLeg: { ...parts.backLowerLeg, src: 'back-lower-leg.png' },
            frontUpperLeg: { ...parts.frontUpperLeg, src: 'front-upper-leg.png' },
            frontLowerLeg: { ...parts.frontLowerLeg, src: 'front-lower-leg.png' },
        };
        const rightFacing = characterLayers(
            distinctParts,
            characterPose('idle', 0),
            { right: weapon },
            'right',
        );
        expect(rightFacing.slice(-4).map(({ part: layer }) => layer.src)).toEqual([
            'head.png',
            'sword.png',
            'upper-arm.png',
            'hand.png',
        ]);

        const leftFacing = characterLayers(
            distinctParts,
            characterPose('idle', 0),
            { left: weapon },
            'left',
        );
        expect(leftFacing.slice(-4).map(({ part: layer }) => layer.src)).toEqual([
            'head.png',
            'sword.png',
            'upper-arm.png',
            'hand.png',
        ]);

        for (const facing of ['left', 'right'] as const) {
            const layers = characterLayers(
                distinctParts,
                characterPose('idle', 0),
                weapons,
                facing,
            );
            const frame = createNativeCanvasFrame(
                [
                    {
                        type: 'character',
                        key: 'player',
                        props: { ...props, parts: distinctParts, facing, weapons },
                    },
                ],
                320,
                200,
            );
            for (const sources of [
                layers.map(({ part: layer }) => layer.src),
                frame.images.map((image) => image.src),
            ]) {
                const bodyIndex = sources.indexOf('body.png');
                for (const leg of [
                    'back-upper-leg.png',
                    'back-lower-leg.png',
                    'front-upper-leg.png',
                    'front-lower-leg.png',
                ]) {
                    expect(sources.indexOf(leg)).toBeGreaterThanOrEqual(0);
                    expect(sources.indexOf(leg)).toBeLessThan(bodyIndex);
                }
            }
        }
    });

    it('overlays a one-shot swing on the selected arm and optional weapon', () => {
        const animation: CharacterAnimation = { action: 1, hand: 'right', trigger: 1 };
        expect(() => validateCharacter({ ...props, animation })).not.toThrow();
        expect(() =>
            validateCharacter({
                ...props,
                animation: { name: 'punch', hand: 'right', trigger: 1 },
            }),
        ).toThrow(/animation/);

        const armed = characterLayers(
            parts,
            characterPose('idle', 0),
            { right: weapon },
            'right',
            animation,
            190,
        );
        const windup = characterLayers(
            parts,
            characterPose('idle', 0),
            { right: weapon },
            'right',
            animation,
            100,
        );
        expect(armed[9].transforms[0].rotation - windup[9].transforms[0].rotation).toBeGreaterThan(
            1,
        );
        const windupSwordAngle = windup[8].transforms.reduce(
            (rotation, transform) => rotation + transform.rotation,
            0,
        );
        expect(armed[8].transforms[1].rotation).toBeGreaterThan((-5 * Math.PI) / 18);
        expect(armed[8].transforms[1].rotation).toBeLessThan((-5 * Math.PI) / 18 + Math.PI / 18);
        expect(armed[8].transforms[2].rotation).toBeCloseTo(weapon.rotation!);
        const swordAngle = armed[8].transforms.reduce(
            (rotation, transform) => rotation + transform.rotation,
            0,
        );
        expect(swordAngle - windupSwordAngle).toBeGreaterThan(1.5);

        const unarmed = characterLayers(
            parts,
            characterPose('idle', 0),
            undefined,
            'right',
            animation,
            190,
        );
        expect(unarmed[8].transforms[0].rotation).toBeCloseTo(armed[9].transforms[0].rotation);
    });

    it('raises the sword and bends the elbow upward before slashing forward and down', () => {
        const sword = { ...weapon, rotation: Math.PI / 2 };
        for (const facing of ['left', 'right'] as const) {
            for (const hand of ['left', 'right'] as const) {
                const animation: CharacterAnimation = { action: 1, hand, trigger: 1 };
                const equipped = { [hand]: sword };
                const getSwordTransforms = (time: number) => {
                    const layers = characterLayers(
                        parts,
                        characterPose('idle', 0),
                        equipped,
                        facing,
                        animation,
                        time,
                    );
                    return layers.find((layer) => layer.part.src === sword.src)!.transforms;
                };
                const windup = getSwordTransforms(100);
                const strike = getSwordTransforms(190);
                const angle = (transforms: typeof strike) =>
                    transforms.reduce((sum, transform) => sum + transform.rotation, 0);

                expect(windup[1].rotation).toBeLessThan(0);
                expect(strike[1].rotation).toBeLessThan(0);
                expect(windup[1].rotation).toBeGreaterThan((-5 * Math.PI) / 18);
                expect(windup[1].rotation).toBeGreaterThan(strike[1].rotation);
                expect(strike[1].rotation).toBeGreaterThan((-5 * Math.PI) / 18);
                expect(Math.abs(strike[1].rotation - windup[1].rotation)).toBeLessThan(Math.PI / 9);
                expect(Math.abs(angle(windup))).toBeLessThan(Math.PI / 18);
                expect(Math.cos(angle(strike))).toBeLessThan(0);
                expect(Math.sin(angle(strike))).toBeGreaterThan(0);
                expect(angle(strike) - angle(windup)).toBeLessThan(Math.PI * 0.6);
                expect(strike[2].rotation).toBeCloseTo(sword.rotation);
            }
        }
    });

    it('raises the sword before slashing forward and down during movement', () => {
        const sword = { ...weapon, rotation: Math.PI / 2 };
        for (const action of ['walk', 'run', 'jump', 'fall'] as const) {
            for (const elapsed of [150, 450]) {
                for (const direction of ['forward', 'backward'] as const) {
                    for (const facing of ['left', 'right'] as const) {
                        for (const hand of ['left', 'right'] as const) {
                            for (const combat of [false, true]) {
                                const angleAt = (time: number) => {
                                    const layers = characterLayers(
                                        parts,
                                        characterPose(action, elapsed, direction),
                                        { [hand]: sword },
                                        facing,
                                        { action: 1, hand, trigger: 1 },
                                        time,
                                        undefined,
                                        combat,
                                        action,
                                    );
                                    const layer = layers.find(
                                        (item) => item.part.src === sword.src,
                                    );
                                    if (!layer) throw new Error('Missing sword layer');
                                    return layer.transforms.reduce(
                                        (sum, transform) => sum + transform.rotation,
                                        0,
                                    );
                                };
                                const windup = angleAt(100);
                                const strike = angleAt(190);
                                expect(Math.abs(windup)).toBeLessThan(Math.PI / 12);
                                expect(Math.sin(strike)).toBeGreaterThan(0);
                                expect(Math.cos(strike)).toBeLessThan(0);
                            }
                        }
                    }
                }
            }
        }
    });

    it('draws the left dual-wield arm slightly farther back without changing its grip', () => {
        const equipped: CharacterWeapons = {
            left: { ...weapon, src: 'left-sword.png', rotation: Math.PI / 2 },
            right: { ...weapon, src: 'right-sword.png', rotation: Math.PI / 2 },
        };
        for (const facing of ['left', 'right'] as const) {
            for (const style of ['auto', 'dual_wield'] as const) {
                const layers = characterLayers(
                    parts,
                    characterPose('idle', 0),
                    equipped,
                    facing,
                    undefined,
                    0,
                    undefined,
                    true,
                    'idle',
                    style,
                );
                const left = layers.find((layer) => layer.part.src === 'left-sword.png');
                const right = layers.find((layer) => layer.part.src === 'right-sword.png');
                if (!left || !right) throw new Error('Missing dual-wield weapons');
                expect(left.transforms[0].rotation).toBeGreaterThan(0);
                expect(right.transforms[0].rotation).toBeLessThan(0);
                expect(left.transforms[0].rotation - right.transforms[0].rotation).toBeCloseTo(
                    0.55,
                );
                expect(left.transforms[1].rotation).toBeCloseTo(right.transforms[1].rotation);
                expect(left.transforms[2].rotation).toBeCloseTo(Math.PI / 2);
                expect(right.transforms[2].rotation).toBeCloseTo(Math.PI / 2);
            }
        }
    });

    it('swings dual-wield weapons one after the other and returns to the current pose', () => {
        const equipped: CharacterWeapons = {
            left: { ...weapon, src: 'left-sword.png', rotation: Math.PI / 2 },
            right: { ...weapon, src: 'right-sword.png', rotation: Math.PI / 2 },
        };
        for (const facing of ['left', 'right'] as const) {
            for (const hand of ['left', 'right'] as const) {
                for (const combat of [false, true]) {
                    for (const action of ['idle', 'walk'] as const) {
                        const pose = characterPose(action, 250);
                        const animation: CharacterAnimation = { action: 1, hand, trigger: 1 };
                        const layersAt = (time: number) =>
                            characterLayers(
                                { ...parts, head: { ...part, src: 'head.png' } },
                                pose,
                                equipped,
                                facing,
                                animation,
                                time * 2,
                                undefined,
                                combat,
                                action,
                                'dual_wield',
                            );
                        const initial = layersAt(0);
                        const windup = layersAt(90);
                        const strike = layersAt(160);
                        const secondWindup = layersAt(300);
                        const secondStrike = layersAt(360);
                        expect(layersAt(CHARACTER_SWING_DURATION)).toEqual(initial);
                        const sword = (layers: typeof initial, side: 'left' | 'right') => {
                            const layer = layers.find(
                                (item) => item.part.src === `${side}-sword.png`,
                            );
                            if (!layer) throw new Error('Missing dual-wield weapon');
                            expect(layer.transforms[2].rotation).toBeCloseTo(Math.PI / 2);
                            const head = layers.find((item) => item.part.src === 'head.png');
                            if (!head) throw new Error('Missing head');
                            return layer.transforms[0].rotation - head.transforms[0].rotation;
                        };
                        const other = hand === 'right' ? 'left' : 'right';
                        expect(sword(strike, hand) - sword(windup, hand)).toBeGreaterThan(1);
                        expect(sword(windup, other)).toBeCloseTo(sword(initial, other));
                        expect(sword(strike, other)).toBeCloseTo(sword(initial, other));
                        expect(sword(secondWindup, other)).toBeLessThan(sword(strike, other) - 0.8);
                        expect(
                            sword(secondStrike, other) - sword(secondWindup, other),
                        ).toBeGreaterThan(1);
                        const followThrough = layersAt(380);
                        const followingWeapon = followThrough.find(
                            (layer) => layer.part.src === `${other}-sword.png`,
                        );
                        if (!followingWeapon) throw new Error('Missing following weapon');
                        const angle = followingWeapon.transforms.reduce(
                            (sum, transform) => sum + transform.rotation,
                            0,
                        );
                        expect(Math.cos(angle)).toBeLessThan(-0.2);
                        expect(sword(followThrough, other)).toBeGreaterThan(
                            sword(secondStrike, other),
                        );
                        expect(sword(layersAt(420), other)).toBeLessThan(
                            sword(followThrough, other),
                        );
                        expect(sword(secondWindup, hand)).toBeCloseTo(sword(initial, hand));
                        expect(sword(secondStrike, hand)).toBeCloseTo(sword(initial, hand));
                        expect(sword(followThrough, hand)).toBeCloseTo(sword(initial, hand));
                        const backHand = facing === 'right' ? 'left' : 'right';
                        const weaponIndex = (layers: typeof initial, side: 'left' | 'right') =>
                            layers.findIndex((layer) => layer.part.src === `${side}-sword.png`);
                        const frontHand = backHand === 'left' ? 'right' : 'left';
                        for (const time of [0, 1, 90, 160, 210, 211, 300, 360, 380, 449, 450]) {
                            const layers = layersAt(time);
                            const headIndex = layers.findIndex(
                                (layer) => layer.part.src === 'head.png',
                            );
                            expect(weaponIndex(layers, backHand)).toBeLessThan(headIndex);
                            expect(weaponIndex(layers, frontHand)).toBeGreaterThan(headIndex);
                        }
                    }
                }
            }
        }
    });

    it('raises each dual-wield sword above the head in turn', () => {
        const sprite = (src: string, width: number, height: number) => ({ src, width, height });
        const demoParts: CharacterParts = {
            head: sprite('head', 48, 58),
            body: sprite('body', 39, 38),
            backUpperArm: sprite('back-upper-arm', 17, 24),
            backLowerArm: sprite('back-lower-arm', 17, 24),
            frontUpperArm: sprite('front-upper-arm', 17, 24),
            frontLowerArm: sprite('front-lower-arm', 17, 24),
            backUpperLeg: sprite('back-upper-leg', 20, 27),
            backLowerLeg: sprite('back-lower-leg', 20, 27),
            frontUpperLeg: sprite('front-upper-leg', 20, 27),
            frontLowerLeg: sprite('front-lower-leg', 20, 27),
        };
        const swords: CharacterWeapons = {
            left: { src: 'left-sword', width: 28, height: 96 },
            right: { src: 'right-sword', width: 28, height: 96 },
        };
        for (const facing of ['left', 'right'] as const) {
            for (const [time, src] of [
                [90, 'right-sword'],
                [300, 'left-sword'],
            ] as const) {
                const layers = characterLayers(
                    demoParts,
                    characterPose('idle', 0),
                    swords,
                    facing,
                    { action: 1, hand: 'right', trigger: 1 },
                    time * 2,
                    { width: 180, height: 150 },
                    true,
                    'idle',
                    'dual_wield',
                );
                const pointY = (layer: (typeof layers)[number], x: number, y: number) => {
                    let point = { x: x - layer.part.pivotX, y: y - layer.part.pivotY };
                    for (const transform of [...layer.transforms].reverse()) {
                        const cos = Math.cos(transform.rotation);
                        const sin = Math.sin(transform.rotation);
                        point = {
                            x: transform.x + point.x * cos - point.y * sin,
                            y: transform.y + point.x * sin + point.y * cos,
                        };
                    }
                    return point.y;
                };
                const head = layers.find((layer) => layer.part.src === 'head');
                if (!head) throw new Error('Missing head');
                const headTop = Math.min(pointY(head, 0, 0), pointY(head, head.part.width, 0));
                const sword = layers.find((layer) => layer.part.src === src);
                if (!sword) throw new Error('Missing dual-wield sword');
                expect(pointY(sword, sword.part.pivotX, 0)).toBeLessThan(headTop);
            }
        }
    });

    it('applies different combat and swing profiles by combatStyle', () => {
        const styleParts: CharacterParts = {
            ...parts,
            frontUpperArm: { ...part, src: 'front-upper-arm.png' },
            frontLowerArm: { ...part, src: 'front-lower-arm.png' },
            backUpperArm: { ...part, src: 'back-upper-arm.png' },
            backLowerArm: { ...part, src: 'back-lower-arm.png' },
        };
        const swing: CharacterAnimation = { action: 1, hand: 'right', trigger: 1 };
        const find = (layers: ReturnType<typeof characterLayers>, src: string) => {
            const layer = layers.find((item) => item.part.src === src);
            if (!layer) throw new Error(`Missing layer: ${src}`);
            return layer;
        };
        const atStrike = (
            weaponsByHand: CharacterWeapons | undefined,
            style: 'single_weapon' | 'dual_wield' | 'sword_shield' | 'two_handed_spear',
        ) =>
            characterLayers(
                styleParts,
                characterPose('idle', 0),
                weaponsByHand,
                'right',
                swing,
                style === 'dual_wield' ? 380 : 190,
                undefined,
                true,
                'idle',
                style,
            );
        const single = atStrike({ right: weapon }, 'single_weapon');
        const dual = atStrike({ left: weapon, right: weapon }, 'dual_wield');
        const shielded = atStrike({ left: shield, right: weapon }, 'sword_shield');
        const spear = atStrike({ left: weapon, right: weapon }, 'two_handed_spear');
        const frontUpper = (layers: ReturnType<typeof characterLayers>) =>
            find(layers, 'front-upper-arm.png').transforms[0].rotation;
        const frontElbow = (layers: ReturnType<typeof characterLayers>) =>
            find(layers, 'front-lower-arm.png').transforms[1].rotation;
        const backElbow = (layers: ReturnType<typeof characterLayers>) =>
            find(layers, 'back-lower-arm.png').transforms[1].rotation;

        expect(frontUpper(single)).toBeGreaterThan(frontUpper(spear));
        expect(frontElbow(dual)).toBeLessThan(0);
        expect(frontUpper(spear)).toBeLessThan(0.65);
        expect(backElbow(spear)).toBeGreaterThan(0.8);
        const spearGuard = characterLayers(
            styleParts,
            characterPose('idle', 0),
            { right: { ...weapon, rotation: undefined } },
            'right',
            undefined,
            0,
            undefined,
            true,
            'idle',
            'two_handed_spear',
        );
        expect(find(spearGuard, 'front-upper-arm.png').transforms[0].rotation).toBeGreaterThan(0.8);
        expect(find(spearGuard, 'back-upper-arm.png').transforms[0].rotation).toBeLessThan(-1);
        expect(find(spearGuard, 'front-lower-arm.png').transforms[1].rotation).toBeLessThan(-0.7);
        expect(find(spearGuard, 'back-lower-arm.png').transforms[1].rotation).toBeGreaterThan(0.8);
        const spearWorldRotation = find(spearGuard, 'sword.png').transforms.reduce(
            (sum, transform) => sum + transform.rotation,
            0,
        );
        expect(spearWorldRotation).toBeGreaterThan(0.9);
        expect(spearWorldRotation).toBeLessThan(Math.PI / 2);
        const idleSpearGuard = characterLayers(
            styleParts,
            characterPose('idle', 0),
            { right: { ...weapon, rotation: undefined } },
            'right',
            undefined,
            0,
            undefined,
            false,
            'idle',
            'two_handed_spear',
        );
        const idleSpearRotation = find(idleSpearGuard, 'sword.png').transforms.reduce(
            (sum, transform) => sum + transform.rotation,
            0,
        );
        expect(idleSpearRotation).toBeCloseTo(Math.PI / 6);
        const spearGuardLeft = characterLayers(
            styleParts,
            characterPose('idle', 0),
            { right: { ...weapon, rotation: undefined } },
            'left',
            undefined,
            0,
            undefined,
            true,
            'idle',
            'two_handed_spear',
        );
        expect(
            find(spearGuardLeft, 'front-upper-arm.png').transforms[0].rotation,
        ).toBeLessThan(-1);
        expect(find(spearGuardLeft, 'back-upper-arm.png').transforms[0].rotation).toBeGreaterThan(
            0.8,
        );
        expect(
            find(spearGuardLeft, 'front-lower-arm.png').transforms[1].rotation,
        ).toBeGreaterThan(0.8);
        expect(find(spearGuardLeft, 'back-lower-arm.png').transforms[1].rotation).toBeLessThan(
            -0.7,
        );
        expect(
            spearGuardLeft.findIndex((layer) => layer.part.src === 'sword.png'),
        ).toBeLessThan(
            spearGuardLeft.findIndex((layer) => layer.part.src === styleParts.body.src),
        );
        const shieldWorldRotation = find(shielded, 'shield.png').transforms.reduce(
            (sum, transform) => sum + transform.rotation,
            0,
        );
        expect(Math.abs(shieldWorldRotation)).toBeLessThan(0.2);
    });

    it('overlays a combat stance on locomotion and jump, then restores the current pose', () => {
        const animation: CharacterAnimation = { action: 1, hand: 'right', trigger: 1 };
        for (const [action, elapsed] of [
            ['walk', 250],
            ['run', 350],
            ['jump', 0],
        ] as const) {
            const basePose = characterPose(action, elapsed);
            const baseLayers = characterLayers(parts, basePose);
            const layers = characterLayers(parts, basePose, undefined, 'right', animation, 190);
            const recovered = characterLayers(
                parts,
                basePose,
                undefined,
                'right',
                animation,
                CHARACTER_SWING_DURATION,
            );

            expect(layers[6].transforms[0].rotation).toBeCloseTo(0.18);
            expect(layers[7].transforms[0].rotation).toBeCloseTo(0.18);
            expect(layers[7].part.x).toBeGreaterThan(baseLayers[7].part.x);
            expect(layers[8].transforms[0].rotation).toBeGreaterThan(0.8);
            expect(layers[8].transforms[0].x).toBeGreaterThan(baseLayers[8].transforms[0].x);
            expect(layers[4].transforms[0].rotation).toBeCloseTo(basePose.frontLeg - 0.4);
            expect(layers[5].transforms[1].rotation).toBeCloseTo(basePose.frontKnee + 0.1);
            expect(layers[2].transforms[0].rotation).toBeCloseTo(basePose.backLeg + 0.25);
            expect(layers[3].transforms[1].rotation).toBeCloseTo(basePose.backKnee + 0.45);

            expect(recovered[6].transforms[0].rotation).toBeCloseTo(0);
            expect(recovered[7].part.x).toBeCloseTo(baseLayers[7].part.x);
            expect(recovered[4].transforms[0].rotation).toBeCloseTo(basePose.frontLeg);
            expect(recovered[5].transforms[1].rotation).toBeCloseTo(basePose.frontKnee);
            expect(recovered[2].transforms[0].rotation).toBeCloseTo(basePose.backLeg);
            expect(recovered[3].transforms[1].rotation).toBeCloseTo(basePose.backKnee);
        }
    });

    it('holds a combat stance through movement and returns to it after either hand swings', () => {
        expect(() => validateCharacter({ ...props, combat: true })).not.toThrow();
        expect(() => validateCharacter({ ...props, combat: 'true' })).toThrow(/combat/);

        for (const facing of ['left', 'right'] as const) {
            for (const action of ['idle', 'walk', 'run', 'jump', 'fall'] as const) {
                const pose = characterPose(action, 200);
                const normal = characterLayers(parts, pose, undefined, facing);
                const stance = characterLayers(
                    parts,
                    pose,
                    undefined,
                    facing,
                    undefined,
                    0,
                    undefined,
                    true,
                    action,
                );
                const rightArm = facing === 'right' ? 8 : 0;
                expect(stance[rightArm + 1].transforms[1].rotation).toBeCloseTo(
                    (-5 * Math.PI) / 18,
                );
                expect(stance[6].transforms[0].rotation).toBeGreaterThan(
                    normal[6].transforms[0].rotation,
                );
                if (action !== 'idle') {
                    for (const index of [2, 3, 4, 5])
                        expect(stance[index].transforms).toEqual(normal[index].transforms);
                }

                for (const hand of ['left', 'right'] as const) {
                    const animation: CharacterAnimation = { action: 1, hand, trigger: 1 };
                    const at = (time: number) =>
                        characterLayers(
                            parts,
                            pose,
                            undefined,
                            facing,
                            animation,
                            time,
                            undefined,
                            true,
                            action,
                        );
                    expect(at(0)).toEqual(stance);
                    expect(at(190)).not.toEqual(stance);
                    expect(at(CHARACTER_SWING_DURATION)).toEqual(stance);
                }
            }
        }
    });

    it('keeps a grounded guard with the shield forward and sword raised on either side', () => {
        const sprite = (src: string, width: number, height: number) => ({ src, width, height });
        const guardParts: CharacterParts = {
            head: sprite('head', 48, 58),
            body: sprite('body', 39, 38),
            backUpperArm: sprite('back-upper-arm', 17, 24),
            backLowerArm: sprite('back-lower-arm', 17, 24),
            frontUpperArm: sprite('front-upper-arm', 17, 24),
            frontLowerArm: sprite('front-lower-arm', 17, 24),
            backUpperLeg: sprite('back-upper-leg', 20, 27),
            backLowerLeg: { ...sprite('back-lower-leg', 20, 27), x: 2 },
            frontUpperLeg: sprite('front-upper-leg', 20, 27),
            frontLowerLeg: { ...sprite('front-lower-leg', 20, 27), x: 2 },
        };
        const sword: CharacterWeapon = { src: 'sword', width: 28, height: 96 };
        const guardShield: CharacterWeapon = {
            type: 'shield',
            src: 'shield',
            width: 34,
            height: 44,
        };
        const size = { width: 180, height: 150 };
        const find = (layers: ReturnType<typeof characterLayers>, src: string) => {
            const layer = layers.find((item) => item.part.src === src);
            if (!layer) throw new Error(`Missing character layer: ${src}`);
            return layer;
        };
        const point = (
            layer: ReturnType<typeof characterLayers>[number],
            x: number,
            y: number,
            facing: 'left' | 'right',
        ) => {
            let result = { x: x - layer.part.pivotX, y: y - layer.part.pivotY };
            for (const transform of [...layer.transforms].reverse()) {
                const cosine = Math.cos(transform.rotation);
                const sine = Math.sin(transform.rotation);
                result = {
                    x: transform.x + result.x * cosine - result.y * sine,
                    y: transform.y + result.x * sine + result.y * cosine,
                };
            }
            return { x: facing === 'left' ? size.width - result.x : result.x, y: result.y };
        };
        const bottom = (
            layer: ReturnType<typeof characterLayers>[number],
            facing: 'left' | 'right',
        ) =>
            Math.max(
                ...[0, layer.part.width].flatMap((x) =>
                    [0, layer.part.height].map((y) => point(layer, x, y, facing).y),
                ),
            );

        for (const facing of ['left', 'right'] as const) {
            const direction = facing === 'right' ? 1 : -1;
            for (const swordHand of ['left', 'right'] as const) {
                const equipped: CharacterWeapons =
                    swordHand === 'right'
                        ? { right: sword, left: guardShield }
                        : { left: sword, right: guardShield };
                const idle = characterPose('idle', 0);
                const normal = characterLayers(
                    guardParts,
                    idle,
                    equipped,
                    facing,
                    undefined,
                    0,
                    size,
                );
                const guard = characterLayers(
                    guardParts,
                    idle,
                    equipped,
                    facing,
                    undefined,
                    0,
                    size,
                    true,
                );
                const frontFoot = find(guard, 'front-lower-leg');
                const backFoot = find(guard, 'back-lower-leg');
                const footX = (layer: typeof frontFoot) =>
                    point(layer, layer.part.width / 2, layer.part.height, facing).x;
                expect((footX(frontFoot) - footX(backFoot)) * direction).toBeGreaterThan(40);
                expect(frontFoot.transforms[1].rotation).toBeGreaterThan(0.7);
                expect(backFoot.transforms[1].rotation).toBeLessThan(-0.7);
                expect(
                    Math.abs(frontFoot.transforms[0].rotation + frontFoot.transforms[1].rotation),
                ).toBeLessThan(0.3);
                expect(
                    Math.abs(backFoot.transforms[0].rotation + backFoot.transforms[1].rotation),
                ).toBeLessThan(0.3);
                const guardBottom = Math.max(bottom(frontFoot, facing), bottom(backFoot, facing));
                const normalBottom = Math.max(
                    bottom(find(normal, 'front-lower-leg'), facing),
                    bottom(find(normal, 'back-lower-leg'), facing),
                );
                expect(guardBottom).toBeCloseTo(normalBottom);
                expect(Math.abs(bottom(frontFoot, facing) - bottom(backFoot, facing))).toBeLessThan(
                    3,
                );

                const shieldLayer = find(guard, 'shield');
                const bodyLayer = find(guard, 'body');
                const shieldCenter = point(shieldLayer, 17, 22, facing);
                const bodyCenter = point(bodyLayer, 19.5, 19, facing);
                expect((shieldCenter.x - bodyCenter.x) * direction).toBeGreaterThan(20);
                expect((shieldCenter.x - bodyCenter.x) * direction).toBeLessThan(35);
                expect(Math.abs(shieldCenter.y - bodyCenter.y)).toBeLessThan(15);
                expect(
                    Math.abs(shieldLayer.transforms.reduce((sum, item) => sum + item.rotation, 0)),
                ).toBeLessThan(0.15);

                const swordLayer = find(guard, 'sword');
                const grip = point(
                    swordLayer,
                    swordLayer.part.pivotX,
                    swordLayer.part.pivotY,
                    facing,
                );
                const tip = point(swordLayer, swordLayer.part.pivotX, 0, facing);
                expect((tip.x - grip.x) * direction).toBeGreaterThan(38);
                expect(grip.y - tip.y).toBeGreaterThan(60);

                let raisedArm = 0;
                let strikingArm = 0;
                let raisedElbow = 0;
                let strikingElbow = 0;
                let raisedSword = 0;
                let strikingSword = 0;
                const swordDepth =
                    (facing === 'right') === (swordHand === 'right') ? 'front' : 'back';
                const shieldDepth = swordDepth === 'front' ? 'back' : 'front';
                const shieldUpper = find(guard, `${shieldDepth}-upper-arm`);
                const shieldLower = find(guard, `${shieldDepth}-lower-arm`);
                expect(shieldLayer.transforms[0]).toEqual(shieldUpper.transforms[0]);
                expect(shieldLayer.transforms[1].rotation).toBeCloseTo(
                    shieldLower.transforms[1].rotation,
                );
                const shieldElbow = point(
                    shieldUpper,
                    shieldUpper.part.width / 2,
                    shieldUpper.part.height,
                    facing,
                );
                const shieldWrist = point(
                    shieldLower,
                    shieldLower.part.width / 2,
                    shieldLower.part.height,
                    facing,
                );
                expect(shieldWrist.y).toBeLessThan(shieldElbow.y - 8);
                const guardUpper = find(guard, `${swordDepth}-upper-arm`);
                const guardLower = find(guard, `${swordDepth}-lower-arm`);
                const shoulder = point(
                    guardUpper,
                    guardUpper.part.pivotX,
                    guardUpper.part.pivotY,
                    facing,
                );
                const elbow = point(
                    guardUpper,
                    guardUpper.part.width / 2,
                    guardUpper.part.height,
                    facing,
                );
                const wrist = point(
                    guardLower,
                    guardLower.part.width / 2,
                    guardLower.part.height,
                    facing,
                );
                expect((elbow.x - shoulder.x) * direction).toBeGreaterThan(3);
                expect(elbow.y - shoulder.y).toBeGreaterThan(20);
                expect(elbow.y - shoulder.y).toBeLessThan(22);
                expect((wrist.x - elbow.x) * direction).toBeGreaterThan(10);
                expect(wrist.y - elbow.y).toBeGreaterThan(10);
                expect(wrist.y - elbow.y).toBeLessThan(15);
                const forearm = { x: wrist.x - elbow.x, y: wrist.y - elbow.y };
                const blade = { x: tip.x - grip.x, y: tip.y - grip.y };
                const dot = forearm.x * blade.x + forearm.y * blade.y;
                expect(
                    Math.abs(dot) /
                        (Math.hypot(forearm.x, forearm.y) * Math.hypot(blade.x, blade.y)),
                ).toBeCloseTo(Math.sin(Math.PI / 18));
                const frame = (time: number) =>
                    characterLayers(
                        guardParts,
                        idle,
                        equipped,
                        facing,
                        { action: 1, hand: swordHand, trigger: 1 },
                        time,
                        size,
                        true,
                    );
                const initial = frame(0);
                const raised = frame(100);
                const raisedHead = find(raised, 'head');
                const raisedSwordLayer = find(raised, 'sword');
                const headCorners = [0, raisedHead.part.width].flatMap((x) =>
                    [0, raisedHead.part.height].map((y) => point(raisedHead, x, y, facing)),
                );
                const raisedTip = point(raisedSwordLayer, raisedSwordLayer.part.pivotX, 0, facing);
                expect(raisedTip.x).toBeGreaterThan(
                    Math.min(...headCorners.map((item) => item.x)) - raisedHead.part.width * 0.3,
                );
                expect(raisedTip.x).toBeLessThan(
                    Math.max(...headCorners.map((item) => item.x)) + raisedHead.part.width * 0.3,
                );
                expect(raisedTip.y).toBeLessThan(
                    Math.min(...headCorners.map((item) => item.y)) - 8,
                );
                const earlyArm = find(frame(10), `${swordDepth}-upper-arm`);
                const earlyElbow = find(frame(10), `${swordDepth}-lower-arm`);
                const initialArm = find(initial, `${swordDepth}-upper-arm`);
                const initialElbow = find(initial, `${swordDepth}-lower-arm`);
                const initialSword = find(initial, 'sword');
                expect(earlyArm.transforms[0].rotation).not.toBeCloseTo(
                    initialArm.transforms[0].rotation,
                    4,
                );
                expect(earlyElbow.transforms[1].rotation).toBeCloseTo(
                    initialElbow.transforms[1].rotation,
                );
                expect(
                    find(frame(15), `${swordDepth}-lower-arm`).transforms[1].rotation,
                ).not.toBeCloseTo(initialElbow.transforms[1].rotation, 4);
                for (const time of [0, 50, 100, 145, 190, 250, 310, 380, 450]) {
                    const attacking = frame(time);
                    const upperArm = find(attacking, `${swordDepth}-upper-arm`);
                    const lowerArm = find(attacking, `${swordDepth}-lower-arm`);
                    const attackingSword = find(attacking, 'sword');
                    const elbowAngle = Math.PI - Math.abs(lowerArm.transforms[1].rotation);
                    expect(Math.abs(elbowAngle - (13 * Math.PI) / 18)).toBeLessThan(Math.PI / 18);
                    expect(attackingSword.transforms[1].rotation).toBeCloseTo(
                        lowerArm.transforms[1].rotation,
                    );
                    expect(attackingSword.transforms[2].rotation).toBeCloseTo(
                        initialSword.transforms[2].rotation,
                    );
                    if (time === 100) {
                        raisedArm = upperArm.transforms[0].rotation;
                        raisedElbow = lowerArm.transforms[1].rotation;
                        raisedSword = attackingSword.transforms.reduce(
                            (sum, transform) => sum + transform.rotation,
                            0,
                        );
                    }
                    if (time === 190) {
                        strikingArm = upperArm.transforms[0].rotation;
                        strikingElbow = lowerArm.transforms[1].rotation;
                        strikingSword = attackingSword.transforms.reduce(
                            (sum, transform) => sum + transform.rotation,
                            0,
                        );
                    }
                    expect(
                        (footX(find(attacking, 'front-lower-leg')) -
                            footX(find(attacking, 'back-lower-leg'))) *
                            direction,
                    ).toBeGreaterThan(40);
                }
                expect(strikingArm - raisedArm).toBeGreaterThan(1);
                const elbowMovement = Math.abs(strikingElbow - raisedElbow);
                expect(elbowMovement).toBeGreaterThan(0.03);
                expect(elbowMovement).toBeLessThan(Math.PI / 18);
                expect(strikingArm - raisedArm).toBeGreaterThan(elbowMovement * 4);
                expect(Math.abs(raisedSword)).toBeLessThan(Math.PI / 18);
                expect(strikingSword - raisedSword).toBeGreaterThan(1);
                expect(strikingSword - raisedSword).toBeLessThan(Math.PI * 0.6);
            }
        }
    });

    it('draws all parts, mirrors locally, and leaves root coordinates untouched', () => {
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const image = {} as CanvasImageSource;
        const dispose = registerCanvasImageProvider(context, {
            get: () => image,
            subscribe: () => () => {},
        });
        drawCharacter(context, { ...props, x: 20, y: 30, facing: 'left', weapons });
        expect(context.drawImage).toHaveBeenCalledTimes(12);
        expect(context.translate).toHaveBeenCalledWith(100, 0);
        expect(context.translate).not.toHaveBeenCalledWith(20, 30);
        expect(context.scale).toHaveBeenCalledWith(-1, 1);
        expect(context.save).toHaveBeenCalledTimes(13);
        expect(context.restore).toHaveBeenCalledTimes(13);
        dispose();
    });

    it('expands one native character into transformed image layers', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'character',
                    key: 'player',
                    props: {
                        ...props,
                        x: 25,
                        y: 30,
                        facing: 'left',
                        _characterTime: 100,
                        weapons,
                    },
                },
            ],
            320,
            200,
        );
        expect(frame.images).toHaveLength(12);
        expect(frame.images[0].transform).toHaveLength(6);
        expect(frame.images[0].src).toBe('part.png');
        expect(frame.images[0].x).toBe(0);
        expect(frame.images[1].src).toBe('sword.png');
        expect(frame.images[2].src).toBe('part.png');
        expect(frame.images[11].src).toBe('shield.png');

        const combatFrame = createNativeCanvasFrame(
            [{ type: 'character', key: 'player', props: { ...props, combat: true } }],
            320,
            200,
        );
        const normalFrame = createNativeCanvasFrame(
            [{ type: 'character', key: 'player', props: { ...props } }],
            320,
            200,
        );
        expect(combatFrame.images[8].transform).not.toEqual(normalFrame.images[8].transform);
    });

    it('merges <Weapon> children into character weapons during layout preparation', () => {
        const core = {
            context: { canvas: { width: 400, height: 200 } },
            pixelRatio: 1,
        } as unknown as EngineCore;
        const state = new EngineState();
        const tree: VNode[] = [
            {
                type: 'character',
                key: 'player',
                props: { ...props, weapons: { style: 'two_handed_spear' } },
                children: [
                    {
                        type: 'weapon',
                        key: 'right',
                        props: {
                            hand: 'right',
                            src: 'sword.png',
                            width: 28,
                            height: 96,
                            rotation: Math.PI / 2,
                        },
                        children: [],
                    },
                ],
            },
        ];
        const prepared = prepare(core, state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(prepared[0].props.weapons).toMatchObject({
            style: 'two_handed_spear',
            right: { src: 'sword.png', width: 28, height: 96, rotation: Math.PI / 2 },
        });
        const nativeFrame = createNativeCanvasFrame(tree, 320, 200);
        expect(nativeFrame.images.some((image) => image.src === 'sword.png')).toBe(true);
        expect(prepared[0].children).toEqual([]);
    });

    it('rejects invalid Character weapon children and standalone Weapon nodes', () => {
        const core = {
            context: { canvas: { width: 400, height: 200 } },
            pixelRatio: 1,
        } as unknown as EngineCore;
        const state = new EngineState();
        expect(() =>
            prepare(
                core,
                state,
                [
                    {
                        type: 'character',
                        key: 'player',
                        props: { ...props },
                        children: [
                            {
                                type: 'rect',
                                key: 'invalid',
                                props: { width: 10, height: 10, color: '#ffffff' },
                                children: [],
                            },
                        ],
                    },
                ],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            ),
        ).toThrow('<Character> accepts only <Weapon> children.');
        expect(() =>
            prepare(
                core,
                state,
                [
                    {
                        type: 'weapon',
                        key: 'orphan',
                        props: { hand: 'right', src: 'sword.png', width: 28, height: 96 },
                        children: [],
                    },
                ],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            ),
        ).toThrow('<Weapon> must be used inside <Character>.');
    });

    it('advances, pauses and resets animation independently of position', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [{ type: 'character', key: 'a', props: { ...props, x: 15, y: 25 }, children: [] }],
            () => {},
        );
        const node = root.children[0];
        const state = new EngineState();
        advanceCharacters(root, state, 100);
        expect(node.props._characterTime).toBe(100);
        node.setProps({ paused: true });
        advanceCharacters(root, state, 100);
        expect(node.props._characterTime).toBe(100);
        node.setProps({ paused: false, action: 'run', speed: 2 });
        advanceCharacters(root, state, 50);
        expect(node.props._characterTime).toBe(100);
        expect(node.props).toMatchObject({ x: 15, y: 25 });

        node.setProps({ animation: { action: 1, hand: 'right', trigger: 1 } });
        advanceCharacters(root, state, 100);
        expect(node.props._characterAnimationTime).toBe(200);
        advanceCharacters(root, state, 400);
        expect(node.props._characterAnimationTime).toBe(450);
        node.setProps({ animation: { action: 1, hand: 'right', trigger: 2 } });
        advanceCharacters(root, state, 25);
        expect(node.props._characterAnimationTime).toBe(50);
    });

    it('plays both dual-wield swings before stopping, including inferred styles', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'character',
                    key: 'dual',
                    props: {
                        ...props,
                        weapons: { left: weapon, right: weapon },
                        animation: { action: 1, trigger: 1 },
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const node = root.children[0];
        const state = new EngineState();
        advanceCharacters(root, state, 500);
        expect(node.props._characterAnimationTime).toBe(500);
        advanceCharacters(root, state, 500);
        expect(node.props._characterAnimationTime).toBe(900);
    });

    it('buffers rapid swing requests and adjusts their speed in every weapon mode', () => {
        for (const style of [
            'single_weapon',
            'dual_wield',
            'sword_shield',
            'two_handed_spear',
        ] as const) {
            const root = new SceneNode('root');
            root.syncChildren(
                [
                    {
                        type: 'character',
                        key: style,
                        props: {
                            ...props,
                            action: 'idle',
                            weapons: { style },
                            animation: { action: 1, trigger: 1 },
                        },
                        children: [],
                    },
                ],
                () => {},
            );
            const node = root.children[0];
            const state = new EngineState();
            advanceCharacters(root, state, 30);
            node.setProps({ animation: { action: 1, trigger: 2 } });
            advanceCharacters(root, state, 0);
            const playback = state.characterAnimations.get(node);
            if (!playback) throw new Error('Missing character playback');
            expect(playback.animationElapsed).toBe(30);
            expect(playback.pendingSwing).toBe(true);
            expect(playback.swingRate).toBe(3);

            advanceCharacters(root, state, 50);
            expect(playback.animationElapsed).toBeGreaterThan(170);
            expect(playback.swingRate).toBeLessThan(3);
            const rate = playback.swingRate ?? 1;
            advanceCharacters(root, state, 50);
            expect(playback.swingRate).toBeLessThan(rate);
            expect(playback.swingRate).toBeGreaterThan(1);

            for (let trigger = 3; trigger < 8; trigger++) {
                node.setProps({ animation: { action: 1, trigger } });
                advanceCharacters(root, state, 0);
            }
            const duration = style === 'dual_wield' ? 900 : 450;
            advanceCharacters(root, state, 2000);
            expect(playback.animationElapsed).toBe(duration);
            expect(playback.pendingSwing).toBe(false);
            expect(playback.swingRate).toBe(1);
            advanceCharacters(root, state, 1000);
            expect(playback.animationElapsed).toBe(duration);
        }
    });

    it('does not starve the second hand when dual-wield swings are repeatedly requested', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'character',
                    key: 'dual',
                    props: {
                        ...props,
                        action: 'idle',
                        weapons: { style: 'dual_wield' },
                        animation: { action: 1, hand: 'right', trigger: 1 },
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const node = root.children[0];
        const state = new EngineState();
        advanceCharacters(root, state, 30);
        let reachedSecondHand = false;
        let replayed = false;
        let previousTime = 30;
        for (let trigger = 2; trigger <= 30; trigger++) {
            node.setProps({ animation: { action: 1, hand: 'right', trigger } });
            advanceCharacters(root, state, 30);
            const time = node.props._characterAnimationTime as number;
            if (time >= 600 && time <= 760) reachedSecondHand = true;
            if (time < previousTime) replayed = true;
            previousTime = time;
        }
        expect(reachedSecondHand).toBe(true);
        expect(replayed).toBe(true);
    });

    it('sets faster swing rates for shorter intervals between requests', () => {
        const rateAfterInterval = (interval: number) => {
            const root = new SceneNode('root');
            root.syncChildren(
                [
                    {
                        type: 'character',
                        key: 'player',
                        props: {
                            ...props,
                            weapons: { style: 'single_weapon' },
                            animation: { action: 1, trigger: 1 },
                        },
                        children: [],
                    },
                ],
                () => {},
            );
            const state = new EngineState();
            const node = root.children[0];
            advanceCharacters(root, state, interval);
            node.setProps({ animation: { action: 1, trigger: 2 } });
            advanceCharacters(root, state, 0);
            return state.characterAnimations.get(node)?.swingRate ?? 1;
        };
        expect(rateAfterInterval(100)).toBe(3);
        expect(rateAfterInterval(300)).toBeCloseTo(1.5);
        expect(rateAfterInterval(400)).toBeCloseTo(1.125);
    });

    it('cancels a buffered swing when the animation is removed or its hand changes', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'character',
                    key: 'player',
                    props: {
                        ...props,
                        weapons: { style: 'dual_wield' },
                        animation: { action: 1, hand: 'right', trigger: 1 },
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const node = root.children[0];
        const state = new EngineState();
        advanceCharacters(root, state, 100);
        node.setProps({ animation: { action: 1, hand: 'right', trigger: 2 }, paused: true });
        advanceCharacters(root, state, 100);
        expect(state.characterAnimations.get(node)?.pendingSwing).toBe(true);
        node.setProps({ animation: { action: 1, hand: 'left', trigger: 3 } });
        advanceCharacters(root, state, 100);
        expect(state.characterAnimations.get(node)).toMatchObject({
            animationHand: 'left',
            animationElapsed: 0,
            pendingSwing: false,
        });
        node.setProps({ animation: undefined, paused: false });
        advanceCharacters(root, state, 100);
        expect(state.characterAnimations.get(node)).toMatchObject({
            animationAction: undefined,
            pendingSwing: false,
        });
    });

    it('does not play or queue an unconfigured action', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [{
                type: 'character',
                key: 'player',
                props: { ...props, weapons: { style: 'dual_wield' }, animation: { action: 1, trigger: 1 } },
                children: [],
            }],
            () => {},
        );
        const node = root.children[0];
        const state = new EngineState();
        advanceCharacters(root, state, 100);
        node.setProps({ animation: { action: 1, trigger: 2 } });
        advanceCharacters(root, state, 0);
        expect(state.characterAnimations.get(node)?.pendingSwing).toBe(true);
        node.setProps({ animation: { action: 2, trigger: 3 } });
        advanceCharacters(root, state, 1000);
        expect(state.characterAnimations.get(node)).toMatchObject({
            animationAction: 2,
            animationElapsed: 0,
            pendingSwing: false,
        });
        node.setProps({ animation: { action: 1, trigger: 4 } });
        advanceCharacters(root, state, 100);
        expect(state.characterAnimations.get(node)?.animationElapsed).toBe(100);
    });
});
