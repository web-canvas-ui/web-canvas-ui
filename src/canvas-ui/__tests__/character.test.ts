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
import { advanceCharacters } from '../engine/character';
import { EngineState } from '../engine/state';
import { SceneNode } from '../scene';
import { createNativeCanvasFrame } from '../react-native/scene';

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
        expect(layers[4].part).toMatchObject({ x: 40, y: 84 });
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
            expect(result[4].part).toMatchObject(expected);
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
        expect(frame.images[4].transform).toEqual([1, 0, 0, 1, 44, 60]);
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
        expect(layers[5].part).toMatchObject({ x: 10, y: 42 });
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
        expect(layers[4].part).toMatchObject({ pivotX: 6, pivotY: 0 });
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
                    { name: 'swing', hand: 'right', trigger: 1 },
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
        expect(turnedLayers[5].part).toMatchObject(parts.body);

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

    it('draws the foreground hand above its weapon and the body on either facing', () => {
        const distinctParts: CharacterParts = {
            ...parts,
            head: { ...parts.head, src: 'head.png' },
            body: { ...parts.body, src: 'body.png' },
            frontUpperArm: { ...parts.frontUpperArm, src: 'upper-arm.png' },
            backLowerArm: { ...parts.backLowerArm, src: 'back-hand.png' },
            frontLowerArm: { ...parts.frontLowerArm, src: 'hand.png' },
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
    });

    it('overlays a one-shot swing on the selected arm and optional weapon', () => {
        const animation: CharacterAnimation = { name: 'swing', hand: 'right', trigger: 1 };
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
        expect(windup[9].transforms[0].rotation).toBeCloseTo(-2.03);
        const windupSwordAngle = windup[8].transforms.reduce(
            (rotation, transform) => rotation + transform.rotation,
            0,
        );
        expect(windupSwordAngle).toBeCloseTo(0.17);
        expect(armed[9].transforms[0].rotation).toBeCloseTo(-0.62);
        expect(armed[8].transforms[1].rotation).toBeCloseTo(0.45);
        expect(armed[8].transforms[2].rotation).toBeCloseTo(2.5);
        const swordAngle = armed[8].transforms.reduce(
            (rotation, transform) => rotation + transform.rotation,
            0,
        );
        expect(swordAngle).toBeCloseTo(2.33);
        expect(swordAngle - Math.PI / 2).toBeGreaterThan(0);

        const unarmed = characterLayers(
            parts,
            characterPose('idle', 0),
            undefined,
            'right',
            animation,
            190,
        );
        expect(unarmed[8].transforms[0].rotation).toBeCloseTo(-0.62);
    });

    it('overlays a combat stance on locomotion and jump, then restores the current pose', () => {
        const animation: CharacterAnimation = { name: 'swing', hand: 'right', trigger: 1 };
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

            expect(layers[4].transforms[0].rotation).toBeCloseTo(0.18);
            expect(layers[7].transforms[0].rotation).toBeCloseTo(0.18);
            expect(layers[7].part.x).toBeGreaterThan(baseLayers[7].part.x);
            expect(layers[8].transforms[0].rotation).toBeCloseTo(basePose.frontArm - 0.62);
            expect(layers[8].transforms[0].x).toBeGreaterThan(baseLayers[8].transforms[0].x);
            expect(layers[5].transforms[0].rotation).toBeCloseTo(basePose.frontLeg - 0.4);
            expect(layers[6].transforms[1].rotation).toBeCloseTo(basePose.frontKnee + 0.1);
            expect(layers[2].transforms[0].rotation).toBeCloseTo(basePose.backLeg + 0.25);
            expect(layers[3].transforms[1].rotation).toBeCloseTo(basePose.backKnee + 0.45);

            expect(recovered[4].transforms[0].rotation).toBeCloseTo(0);
            expect(recovered[7].part.x).toBeCloseTo(baseLayers[7].part.x);
            expect(recovered[5].transforms[0].rotation).toBeCloseTo(basePose.frontLeg);
            expect(recovered[6].transforms[1].rotation).toBeCloseTo(basePose.frontKnee);
            expect(recovered[2].transforms[0].rotation).toBeCloseTo(basePose.backLeg);
            expect(recovered[3].transforms[1].rotation).toBeCloseTo(basePose.backKnee);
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

        node.setProps({ animation: { name: 'swing', hand: 'right', trigger: 1 } });
        advanceCharacters(root, state, 100);
        expect(node.props._characterAnimationTime).toBe(200);
        advanceCharacters(root, state, 400);
        expect(node.props._characterAnimationTime).toBe(450);
        node.setProps({ animation: { name: 'swing', hand: 'right', trigger: 2 } });
        advanceCharacters(root, state, 25);
        expect(node.props._characterAnimationTime).toBe(50);
    });
});
