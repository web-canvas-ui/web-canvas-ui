import type { TransformProps } from '../../types';
import { getCanvasImage } from '../../image-assets';
import { createComponent } from '../shared';

export type CharacterAction = 'idle' | 'walk' | 'run' | 'jump' | 'fall';
export type CharacterDirection = 'forward' | 'backward';
export type CharacterFacing = 'left' | 'right';
export type CharacterHand = 'left' | 'right';
export type CharacterCombatStyle =
    'auto' | 'single_weapon' | 'dual_wield' | 'sword_shield' | 'two_handed_spear';

export interface CharacterAnimation {
    action: number;
    hand?: CharacterHand;
    trigger: number | string;
}

export const CHARACTER_SWING_DURATION = 450;
type ResolvedCombatStyle = Exclude<CharacterCombatStyle, 'auto'>;
type CombatHandRole = 'weapon' | 'support' | 'shield';

interface CombatStyleProfile {
    bodyLean: number;
    attackBlend: number;
    weaponArm: number;
    supportArm: number;
    shieldArm: number;
    weaponElbow: number;
    supportElbow: number;
    shieldElbow: number;
    shieldRotation: number;
}

const DEFAULT_COMBAT_BODY_LEAN = 0.04;
const DEFAULT_WEAPON_ELBOW = (-5 * Math.PI) / 18;
const DEFAULT_SHIELD_ARM = 0.575;
const DEFAULT_SHIELD_ELBOW = -1.5;
const DEFAULT_SHIELD_ROTATION =
    DEFAULT_SHIELD_ARM - DEFAULT_SHIELD_ELBOW - DEFAULT_COMBAT_BODY_LEAN;

const combatProfiles: Record<ResolvedCombatStyle, CombatStyleProfile> = {
    single_weapon: {
        bodyLean: DEFAULT_COMBAT_BODY_LEAN,
        attackBlend: 0.9,
        weaponArm: 0.21,
        supportArm: 0.34,
        shieldArm: DEFAULT_SHIELD_ARM,
        weaponElbow: DEFAULT_WEAPON_ELBOW,
        supportElbow: -1.05,
        shieldElbow: DEFAULT_SHIELD_ELBOW,
        shieldRotation: 0,
    },
    dual_wield: {
        bodyLean: 0.03,
        attackBlend: 0.88,
        weaponArm: 0.27,
        supportArm: 0.27,
        shieldArm: DEFAULT_SHIELD_ARM,
        weaponElbow: -Math.PI / 3,
        supportElbow: -Math.PI / 3,
        shieldElbow: DEFAULT_SHIELD_ELBOW,
        shieldRotation: 0,
    },
    sword_shield: {
        bodyLean: DEFAULT_COMBAT_BODY_LEAN,
        attackBlend: 0.9,
        weaponArm: 0.21,
        supportArm: 0.34,
        shieldArm: DEFAULT_SHIELD_ARM,
        weaponElbow: DEFAULT_WEAPON_ELBOW,
        supportElbow: -1.05,
        shieldElbow: DEFAULT_SHIELD_ELBOW,
        shieldRotation: DEFAULT_SHIELD_ROTATION,
    },
    two_handed_spear: {
        bodyLean: 0.02,
        attackBlend: 0.82,
        weaponArm: 1.38,
        supportArm: -1.05,
        shieldArm: DEFAULT_SHIELD_ARM,
        weaponElbow: 1.16,
        supportElbow: -0.85,
        shieldElbow: DEFAULT_SHIELD_ELBOW,
        shieldRotation: 0,
    },
};

export interface CharacterPart {
    src: string;
    x: number;
    y: number;
    width: number;
    height: number;
    pivotX?: number;
    pivotY?: number;
}

type CharacterJointPart = Omit<CharacterPart, 'x' | 'y'> & Partial<Pick<CharacterPart, 'x' | 'y'>>;

interface ResolvedCharacterPart extends CharacterPart {
    pivotX: number;
    pivotY: number;
}

export interface CharacterParts {
    head: CharacterJointPart;
    body: CharacterJointPart;
    backUpperArm: CharacterJointPart;
    backLowerArm: CharacterJointPart;
    frontUpperArm: CharacterJointPart;
    frontLowerArm: CharacterJointPart;
    backUpperLeg: CharacterJointPart;
    backLowerLeg: CharacterJointPart;
    frontUpperLeg: CharacterJointPart;
    frontLowerLeg: CharacterJointPart;
}

export interface CharacterWeapon {
    type?: 'weapon' | 'shield';
    src: string;
    width: number;
    height: number;
    pivotX?: number;
    pivotY?: number;
    gripX?: number;
    gripY?: number;
    /** Grip angle in radians; defaults depend on combat style, hand, and item type. */
    rotation?: number;
}

export interface WeaponProps extends CharacterWeapon {
    hand: CharacterHand;
}

export type CharacterWeapons = Partial<Record<CharacterHand, CharacterWeapon>> & {
    style?: CharacterCombatStyle;
};

export interface CharacterProps extends TransformProps {
    parts: CharacterParts;
    weapons?: CharacterWeapons;
    children?: unknown;
    width: number;
    height: number;
    action?: CharacterAction;
    combat?: boolean;
    animation?: CharacterAnimation;
    facing?: CharacterFacing;
    direction?: CharacterDirection;
    speed?: number;
    paused?: boolean;
    onError?: (error: Error) => void;
}

export const Character = createComponent<CharacterProps>('character');
export const Weapon = createComponent<WeaponProps>('weapon');

interface CharacterWeaponNodeLike {
    type: string;
    props: Record<string, unknown>;
    children?: readonly unknown[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function mergeCharacterWeapons(
    base: unknown,
    children: CharacterWeapons | undefined,
): unknown {
    if (!children) return base;
    if (base === undefined) return children;
    if (!isRecord(base)) return base;
    return { ...base, ...children };
}

export function resolveCharacterWeaponChildren(
    children: readonly CharacterWeaponNodeLike[],
): CharacterWeapons | undefined {
    const weapons: CharacterWeapons = {};
    for (const child of children) {
        if (
            child.type === 'group' &&
            child.props.visible === false &&
            (child.children?.length ?? 0) === 0
        ) {
            continue;
        }
        if (child.type !== 'weapon') {
            throw new Error('<Character> accepts only <Weapon> children.');
        }
        if ((child.children?.length ?? 0) > 0) {
            throw new Error('<Weapon> does not accept children.');
        }
        const hand = child.props.hand;
        if (hand !== 'left' && hand !== 'right') {
            throw new TypeError('Weapon hand must be "left" or "right".');
        }
        if (weapons[hand]) {
            throw new RangeError(`Duplicate <Weapon hand="${hand}"> inside <Character>.`);
        }
        const src = child.props.src;
        if (typeof src !== 'string' || src.length === 0) {
            throw new TypeError('Weapon src must be a non-empty string.');
        }
        const width = child.props.width;
        const height = child.props.height;
        if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0) {
            throw new RangeError('Weapon width must be a positive finite number.');
        }
        if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) {
            throw new RangeError('Weapon height must be a positive finite number.');
        }
        const weapon: CharacterWeapon = { src, width, height };
        if (child.props.type !== undefined) {
            if (child.props.type !== 'weapon' && child.props.type !== 'shield') {
                throw new RangeError('Weapon type must be "weapon" or "shield".');
            }
            weapon.type = child.props.type;
        }
        for (const key of ['pivotX', 'pivotY', 'gripX', 'gripY', 'rotation'] as const) {
            const value = child.props[key];
            if (value === undefined) continue;
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                throw new RangeError(`Weapon ${key} must be a finite number.`);
            }
            weapon[key] = value;
        }
        weapons[hand] = weapon;
    }
    return weapons.left || weapons.right ? weapons : undefined;
}

const partNames: readonly (keyof CharacterParts)[] = [
    'head',
    'body',
    'backUpperArm',
    'backLowerArm',
    'frontUpperArm',
    'frontLowerArm',
    'backUpperLeg',
    'backLowerLeg',
    'frontUpperLeg',
    'frontLowerLeg',
];

function lowerArmTip(arm: Pick<ResolvedCharacterPart, 'width' | 'height' | 'pivotX' | 'pivotY'>) {
    if (arm.width >= arm.height)
        return {
            x: arm.pivotX <= arm.width / 2 ? arm.width : 0,
            y: arm.height / 2,
        };
    return {
        x: arm.width / 2,
        y: arm.pivotY <= arm.height / 2 ? arm.height : 0,
    };
}

function defaultLimbPivot(width: number, height: number) {
    return width >= height ? { x: width * 0.1, y: height / 2 } : { x: width / 2, y: height * 0.1 };
}

function resolvePartPivot(
    part: CharacterPart,
    role: 'head' | 'body' | 'limb',
): ResolvedCharacterPart {
    let pivotX = part.width / 2;
    let pivotY = 0;
    if (role === 'head') pivotY = part.height;
    else if (role === 'limb') {
        const pivot = defaultLimbPivot(part.width, part.height);
        pivotX = pivot.x;
        pivotY = pivot.y;
    }
    return {
        ...part,
        pivotX: part.pivotX ?? pivotX,
        pivotY: part.pivotY ?? pivotY,
    };
}

function resolveLowerPart(part: CharacterJointPart, upper: ResolvedCharacterPart) {
    const tip = lowerArmTip(upper);
    const horizontal = upper.width >= upper.height;
    return resolvePartPivot(
        {
            ...part,
            x: part.x ?? tip.x - upper.pivotX,
            y: part.y ?? tip.y - upper.pivotY,
            pivotX:
                part.pivotX ??
                (horizontal ? (tip.x === upper.width ? 0 : part.width) : part.width / 2),
            pivotY:
                part.pivotY ??
                (horizontal ? part.height / 2 : tip.y === upper.height ? 0 : part.height),
        },
        'limb',
    );
}

export function validateCharacter(props: Record<string, unknown>): void {
    for (const key of ['width', 'height'] as const) {
        const value = props[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
            throw new RangeError(`Character ${key} must be a positive finite number.`);
    }
    if (
        props.speed !== undefined &&
        (typeof props.speed !== 'number' || !Number.isFinite(props.speed) || props.speed < 0)
    )
        throw new RangeError('Character speed must be a non-negative finite number.');
    if (props.combat !== undefined && typeof props.combat !== 'boolean')
        throw new TypeError('Character combat must be a boolean.');
    if (props.animation !== undefined) {
        if (
            typeof props.animation !== 'object' ||
            props.animation === null ||
            Array.isArray(props.animation)
        )
            throw new TypeError('Character animation must be an object.');
        const animation = props.animation as Record<string, unknown>;
        if (animation.name !== undefined)
            throw new RangeError('Character animation.name is no longer supported; use action.');
        if (
            typeof animation.action !== 'number' ||
            !Number.isSafeInteger(animation.action) ||
            animation.action < 1
        )
            throw new RangeError('Character animation action must be a positive safe integer.');
        if (animation.hand !== undefined && animation.hand !== 'left' && animation.hand !== 'right')
            throw new RangeError('Character animation hand must be "left" or "right".');
        if (
            (typeof animation.trigger !== 'string' || animation.trigger.length === 0) &&
            (typeof animation.trigger !== 'number' || !Number.isFinite(animation.trigger))
        )
            throw new TypeError(
                'Character animation trigger must be a non-empty string or finite number.',
            );
    }
    for (const [key, values] of [
        ['action', ['idle', 'walk', 'run', 'jump', 'fall']],
        ['facing', ['left', 'right']],
        ['direction', ['forward', 'backward']],
    ] as const) {
        if (props[key] !== undefined && !values.some((value) => value === props[key]))
            throw new RangeError(`Unsupported Character ${key}: ${String(props[key])}.`);
    }
    if (props.combatStyle !== undefined)
        throw new RangeError('Character combatStyle is no longer supported; use weapons.style.');
    if (typeof props.parts !== 'object' || props.parts === null)
        throw new TypeError('Character requires parts.');
    const parts = props.parts as Record<string, unknown>;
    for (const name of partNames) {
        const part = parts[name];
        if (typeof part !== 'object' || part === null)
            throw new TypeError(`Character requires parts.${name}.`);
        const fields = part as Record<string, unknown>;
        if (typeof fields.src !== 'string' || fields.src.length === 0)
            throw new TypeError(`Character parts.${name}.src must be a non-empty string.`);
        for (const key of ['x', 'y', 'width', 'height', 'pivotX', 'pivotY'] as const) {
            const value = fields[key];
            if ((key === 'x' || key === 'y') && value === undefined) continue;
            if ((key === 'pivotX' || key === 'pivotY') && value === undefined) continue;
            if (
                typeof value !== 'number' ||
                !Number.isFinite(value) ||
                ((key === 'width' || key === 'height') && value <= 0)
            )
                throw new RangeError(`Invalid Character parts.${name}.${key}.`);
        }
    }
    const weaponEntries: unknown[] = [];
    if (props.weapons !== undefined) {
        if (
            typeof props.weapons !== 'object' ||
            props.weapons === null ||
            Array.isArray(props.weapons)
        )
            throw new TypeError('Character weapons must be a left/right object.');
        const weapons = props.weapons as Record<string, unknown>;
        if (
            weapons.style !== undefined &&
            !['auto', 'single_weapon', 'dual_wield', 'sword_shield', 'two_handed_spear'].includes(
                String(weapons.style),
            )
        )
            throw new RangeError('Unsupported Character weapons.style.');
        for (const hand of ['left', 'right'] as const) {
            const config = weapons[hand];
            if (config === undefined) continue;
            if (typeof config !== 'object' || config === null || Array.isArray(config))
                throw new TypeError(`Character weapons.${hand} must be an object.`);
            weaponEntries.push({ ...(config as Record<string, unknown>), hand });
        }
        for (const key of Object.keys(weapons)) {
            if (key !== 'left' && key !== 'right' && key !== 'style')
                throw new RangeError(`Unsupported Character weapons entry: ${key}.`);
        }
    }
    for (const entry of weaponEntries) {
        if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
            throw new TypeError('Character weapon must be an object.');
        const weapon = entry as Record<string, unknown>;
        if (typeof weapon.src !== 'string' || weapon.src.length === 0)
            throw new TypeError('Character weapon src must be a non-empty string.');
        if (weapon.hand !== 'left' && weapon.hand !== 'right')
            throw new RangeError('Character weapon hand must be "left" or "right".');
        if (weapon.type !== undefined && weapon.type !== 'weapon' && weapon.type !== 'shield')
            throw new RangeError('Character weapon type must be "weapon" or "shield".');
        for (const key of ['width', 'height', 'pivotX', 'pivotY', 'gripX', 'gripY'] as const) {
            const value = weapon[key];
            if (key !== 'width' && key !== 'height' && value === undefined) continue;
            if (
                typeof value !== 'number' ||
                !Number.isFinite(value) ||
                ((key === 'width' || key === 'height') && value <= 0)
            )
                throw new RangeError(`Invalid Character weapon.${key}.`);
        }
        if (
            weapon.rotation !== undefined &&
            (typeof weapon.rotation !== 'number' || !Number.isFinite(weapon.rotation))
        )
            throw new RangeError('Character weapon.rotation must be a finite number.');
        for (const armName of ['frontLowerArm', 'backLowerArm'] as const) {
            const arm = parts[armName] as Record<string, unknown>;
            const armWidth = arm.width;
            const armHeight = arm.height;
            const armPivotX = arm.pivotX;
            const armPivotY = arm.pivotY;
            if (typeof armWidth !== 'number' || typeof armHeight !== 'number')
                throw new RangeError(`Invalid Character parts.${armName}.`);
            const defaultPivot = defaultLimbPivot(armWidth, armHeight);
            const grip = lowerArmTip({
                width: armWidth,
                height: armHeight,
                pivotX: typeof armPivotX === 'number' ? armPivotX : defaultPivot.x,
                pivotY: typeof armPivotY === 'number' ? armPivotY : defaultPivot.y,
            });
            const gripX = weapon.gripX ?? grip.x;
            const gripY = weapon.gripY ?? grip.y;
            if (
                typeof gripX !== 'number' ||
                typeof gripY !== 'number' ||
                gripX < 0 ||
                gripX > armWidth ||
                gripY < 0 ||
                gripY > armHeight
            )
                throw new RangeError(
                    'Character weapon grip point must be inside both lower arm images.',
                );
        }
    }
}

export interface CharacterPose {
    bodyLean?: number;
    backArm: number;
    frontArm: number;
    backElbow: number;
    frontElbow: number;
    backLeg: number;
    frontLeg: number;
    backKnee: number;
    frontKnee: number;
}

export function characterPose(
    action: CharacterAction,
    elapsed: number,
    direction: CharacterDirection = 'forward',
): CharacterPose {
    if (action === 'jump' || action === 'fall') {
        return {
            bodyLean: 0,
            backArm: action === 'jump' ? -0.5 : -0.25,
            frontArm: action === 'jump' ? -0.5 : -0.25,
            backElbow: -0.3,
            frontElbow: -0.3,
            backLeg: -0.45,
            frontLeg: 0.45,
            backKnee: 0.5,
            frontKnee: 0.3,
        };
    }
    if (action === 'idle') {
        return {
            bodyLean: 0,
            backArm: 0,
            frontArm: 0,
            backElbow: 0,
            frontElbow: 0,
            backLeg: 0,
            frontLeg: 0,
            backKnee: 0,
            frontKnee: 0,
        };
    }
    const phase = (elapsed / 1000) * (action === 'run' ? 10 : 6);
    const swing = Math.sin(phase) * (direction === 'backward' ? -1 : 1);
    const amplitude = action === 'run' ? 0.75 : 0.45;
    return {
        bodyLean: 0,
        backArm: swing * amplitude,
        frontArm: -swing * amplitude,
        backElbow: -0.15 - Math.max(0, swing) * 0.25,
        frontElbow: -0.15 - Math.max(0, -swing) * 0.25,
        backLeg: -swing * amplitude,
        frontLeg: swing * amplitude,
        backKnee: Math.max(0, swing) * (action === 'run' ? 0.8 : 0.4),
        frontKnee: Math.max(0, -swing) * (action === 'run' ? 0.8 : 0.4),
    };
}

interface CharacterSwingPose {
    stance: number;
    arm: number;
    otherArm?: number;
    otherStance?: number;
    otherElbowOffset?: number;
    elbowOffset: number;
    bodyLean: number;
    frontLeg: number;
    backLeg: number;
    frontKnee: number;
    backKnee: number;
}

const baseSwingStart: CharacterSwingPose = {
    stance: 1,
    arm: 0,
    elbowOffset: 0,
    bodyLean: 0,
    frontLeg: 0,
    backLeg: 0,
    frontKnee: 0,
    backKnee: 0,
};

const combatSwingKeyframes: Record<
    ResolvedCombatStyle,
    { time: number; pose: CharacterSwingPose }[]
> = {
    single_weapon: [
        { time: 0, pose: baseSwingStart },
        {
            time: 100,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: -1.16,
                elbowOffset: 0.17,
                bodyLean: 0.12,
                frontLeg: -0.25,
                backLeg: 0.18,
                frontKnee: 0.1,
                backKnee: 0.3,
            },
        },
        {
            time: 190,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: 0.7,
                elbowOffset: 0.12,
                bodyLean: 0.18,
                frontLeg: -0.4,
                backLeg: 0.25,
                frontKnee: 0.1,
                backKnee: 0.45,
            },
        },
        {
            time: 310,
            pose: {
                ...baseSwingStart,
                stance: 0.5,
                arm: 0.3,
                elbowOffset: 0.06,
                bodyLean: 0.1,
                frontLeg: -0.2,
                backLeg: 0.12,
                frontKnee: 0.05,
                backKnee: 0.25,
            },
        },
        { time: CHARACTER_SWING_DURATION, pose: baseSwingStart },
    ],
    dual_wield: [
        { time: 0, pose: baseSwingStart },
        {
            time: 90,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: -1.25,
                elbowOffset: 0.1,
                bodyLean: 0.08,
                frontLeg: -0.15,
                backLeg: 0.12,
                frontKnee: 0.05,
                backKnee: 0.2,
            },
        },
        {
            time: 160,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: 0.9,
                elbowOffset: 0.08,
                bodyLean: 0.12,
                frontLeg: -0.3,
                backLeg: 0.2,
                frontKnee: 0.08,
                backKnee: 0.35,
            },
        },
        {
            time: 210,
            pose: baseSwingStart,
        },
        {
            time: 300,
            pose: {
                ...baseSwingStart,
                otherStance: 0,
                otherArm: -1.25,
                otherElbowOffset: 0.1,
                bodyLean: 0.08,
                frontLeg: -0.16,
                backLeg: 0.1,
                frontKnee: 0.05,
                backKnee: 0.2,
            },
        },
        {
            time: 360,
            pose: {
                ...baseSwingStart,
                otherStance: 0,
                otherArm: 1.2,
                otherElbowOffset: 0.08,
                bodyLean: 0.1,
                frontLeg: -0.2,
                backLeg: 0.12,
                frontKnee: 0.05,
                backKnee: 0.2,
            },
        },
        {
            time: 380,
            pose: {
                ...baseSwingStart,
                otherStance: 0,
                otherArm: 1.3,
                otherElbowOffset: 0.06,
                bodyLean: 0.09,
                frontLeg: -0.18,
                backLeg: 0.1,
                frontKnee: 0.05,
                backKnee: 0.18,
            },
        },
        { time: CHARACTER_SWING_DURATION, pose: baseSwingStart },
    ],
    sword_shield: [
        { time: 0, pose: baseSwingStart },
        {
            time: 100,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: -1.16,
                elbowOffset: 0.17,
                bodyLean: 0.12,
                frontLeg: -0.25,
                backLeg: 0.18,
                frontKnee: 0.1,
                backKnee: 0.3,
            },
        },
        {
            time: 190,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: 0.7,
                elbowOffset: 0.12,
                bodyLean: 0.18,
                frontLeg: -0.4,
                backLeg: 0.25,
                frontKnee: 0.1,
                backKnee: 0.45,
            },
        },
        {
            time: 310,
            pose: {
                ...baseSwingStart,
                stance: 0.5,
                arm: 0.3,
                elbowOffset: 0.06,
                bodyLean: 0.1,
                frontLeg: -0.2,
                backLeg: 0.12,
                frontKnee: 0.05,
                backKnee: 0.25,
            },
        },
        { time: CHARACTER_SWING_DURATION, pose: baseSwingStart },
    ],
    two_handed_spear: [
        { time: 0, pose: baseSwingStart },
        {
            time: 100,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: -0.72,
                elbowOffset: 0.05,
                bodyLean: 0.08,
                frontLeg: -0.12,
                backLeg: 0.1,
                frontKnee: 0.05,
                backKnee: 0.16,
            },
        },
        {
            time: 190,
            pose: {
                ...baseSwingStart,
                stance: 0,
                arm: 0.34,
                elbowOffset: -0.02,
                bodyLean: 0.22,
                frontLeg: -0.18,
                backLeg: 0.14,
                frontKnee: 0.05,
                backKnee: 0.2,
            },
        },
        {
            time: 310,
            pose: {
                ...baseSwingStart,
                stance: 0.5,
                arm: 0.12,
                elbowOffset: 0.01,
                bodyLean: 0.12,
                frontLeg: -0.12,
                backLeg: 0.08,
                frontKnee: 0.03,
                backKnee: 0.12,
            },
        },
        { time: CHARACTER_SWING_DURATION, pose: baseSwingStart },
    ],
};

const combatActions: Record<
    ResolvedCombatStyle,
    Partial<Record<number, { keyframes: { time: number; pose: CharacterSwingPose }[]; duration: number }>>
> = {
    single_weapon: { 1: { keyframes: combatSwingKeyframes.single_weapon, duration: CHARACTER_SWING_DURATION } },
    dual_wield: { 1: { keyframes: combatSwingKeyframes.dual_wield, duration: CHARACTER_SWING_DURATION * 2 } },
    sword_shield: { 1: { keyframes: combatSwingKeyframes.sword_shield, duration: CHARACTER_SWING_DURATION } },
    two_handed_spear: { 1: { keyframes: combatSwingKeyframes.two_handed_spear, duration: CHARACTER_SWING_DURATION } },
};

function characterAnimationPose(
    elapsed: number,
    definition: { keyframes: { time: number; pose: CharacterSwingPose }[]; duration: number },
): CharacterSwingPose {
    const { keyframes, duration } = definition;
    const time = Math.max(0, Math.min(elapsed / duration, 1)) * CHARACTER_SWING_DURATION;
    for (let index = 1; index < keyframes.length; index++) {
        const from = keyframes[index - 1];
        const to = keyframes[index];
        if (time > to.time) continue;
        const progress = (time - from.time) / (to.time - from.time);
        const ease = (value: number) => value * value * (3 - 2 * value);
        const eased = ease(progress);
        // The elbow follows the shoulder with a small delay.
        const elbowEased = ease(Math.max(0, (progress - 0.1) / 0.9));
        return {
            stance: from.pose.stance + (to.pose.stance - from.pose.stance) * eased,
            arm: from.pose.arm + (to.pose.arm - from.pose.arm) * eased,
            otherArm:
                (from.pose.otherArm ?? 0) +
                ((to.pose.otherArm ?? 0) - (from.pose.otherArm ?? 0)) * eased,
            otherStance:
                (from.pose.otherStance ?? 1) +
                ((to.pose.otherStance ?? 1) - (from.pose.otherStance ?? 1)) * eased,
            otherElbowOffset:
                (from.pose.otherElbowOffset ?? 0) +
                ((to.pose.otherElbowOffset ?? 0) - (from.pose.otherElbowOffset ?? 0)) * elbowEased,
            elbowOffset:
                from.pose.elbowOffset + (to.pose.elbowOffset - from.pose.elbowOffset) * elbowEased,
            bodyLean: from.pose.bodyLean + (to.pose.bodyLean - from.pose.bodyLean) * eased,
            frontLeg: from.pose.frontLeg + (to.pose.frontLeg - from.pose.frontLeg) * eased,
            backLeg: from.pose.backLeg + (to.pose.backLeg - from.pose.backLeg) * eased,
            frontKnee: from.pose.frontKnee + (to.pose.frontKnee - from.pose.frontKnee) * eased,
            backKnee: from.pose.backKnee + (to.pose.backKnee - from.pose.backKnee) * eased,
        };
    }
    return keyframes[keyframes.length - 1].pose;
}

export function characterSources(parts: CharacterParts, weapons?: CharacterWeapons): string[] {
    return [
        ...new Set([
            ...partNames.map((name) => parts[name].src),
            ...(weapons?.left ? [weapons.left.src] : []),
            ...(weapons?.right ? [weapons.right.src] : []),
        ]),
    ];
}

export interface CharacterLayer {
    part: ResolvedCharacterPart;
    transforms: { x: number; y: number; rotation: number }[];
}

function weaponDepth(hand: CharacterHand, facing: CharacterFacing): 'front' | 'back' {
    if (facing === 'right') return hand === 'right' ? 'front' : 'back';
    return hand === 'right' ? 'back' : 'front';
}

function primaryWeaponHand(
    weapons: CharacterWeapons | undefined,
    fallback: CharacterHand = 'right',
) {
    const right = weapons?.right;
    const left = weapons?.left;
    if (right && !left) return right.type === 'shield' ? 'left' : 'right';
    if (left && !right) return left.type === 'shield' ? 'right' : 'left';
    if (right?.type !== 'shield') return 'right';
    if (left?.type !== 'shield') return 'left';
    return fallback;
}

function resolveCombatStyle(
    combatStyle: CharacterCombatStyle | undefined,
    weapons: CharacterWeapons | undefined,
): ResolvedCombatStyle {
    if (combatStyle && combatStyle !== 'auto' && combatStyle in combatProfiles) return combatStyle;
    const left = weapons?.left;
    const right = weapons?.right;
    if (left?.type === 'shield' || right?.type === 'shield') return 'sword_shield';
    if (left && right) return 'dual_wield';
    return 'single_weapon';
}

function defaultWeaponRotation(
    style: ResolvedCombatStyle,
    hand: CharacterHand,
    type: CharacterWeapon['type'],
): number {
    if (type === 'shield') return 0;
    if (style === 'two_handed_spear') return hand === 'left' ? Math.PI / 12 : Math.PI / 18;
    if (style === 'sword_shield') return Math.PI / 2 + Math.PI / 18;
    return Math.PI / 2;
}

export function characterAnimationDuration(
    weapons?: CharacterWeapons,
    animation?: CharacterAnimation,
): number {
    const style = resolveCombatStyle(weapons?.style, weapons);
    return animation ? (combatActions[style][animation.action]?.duration ?? 0) : 0;
}

function handCombatRole(
    style: ResolvedCombatStyle,
    weapons: CharacterWeapons | undefined,
    hand: CharacterHand,
    swingHand: CharacterHand,
): CombatHandRole {
    if (style === 'sword_shield') {
        const explicitShieldHand =
            weapons?.left?.type === 'shield'
                ? 'left'
                : weapons?.right?.type === 'shield'
                  ? 'right'
                  : swingHand === 'left'
                    ? 'right'
                    : 'left';
        return hand === explicitShieldHand ? 'shield' : 'weapon';
    }
    if (style === 'two_handed_spear') return hand === 'right' ? 'support' : 'weapon';
    if (style === 'dual_wield') return 'weapon';
    const primaryHand = primaryWeaponHand(weapons);
    return hand === primaryHand ? 'weapon' : 'support';
}

function lowerLimbBottom(
    upper: ResolvedCharacterPart,
    lower: ResolvedCharacterPart,
    angle: number,
    bend: number,
): number {
    const sine = Math.sin(angle + bend);
    const cosine = Math.cos(angle + bend);
    const cornerX = sine >= 0 ? lower.width - lower.pivotX : -lower.pivotX;
    const cornerY = cosine >= 0 ? lower.height - lower.pivotY : -lower.pivotY;
    return (
        upper.y +
        lower.x * Math.sin(angle) +
        lower.y * Math.cos(angle) +
        cornerX * sine +
        cornerY * cosine
    );
}

export function characterLayers(
    parts: CharacterParts,
    basePose: CharacterPose,
    weapons?: CharacterWeapons,
    facing: CharacterFacing = 'right',
    animation?: CharacterAnimation,
    animationTime = 0,
    size?: Pick<CharacterProps, 'width' | 'height'>,
    combat = false,
    action: CharacterAction = 'idle',
    combatStyle: CharacterCombatStyle = 'auto',
): CharacterLayer[] {
    const swingHand = animation?.hand ?? 'right';
    const style = resolveCombatStyle(weapons?.style ?? combatStyle, weapons);
    const profile = combatProfiles[style];
    const definition = animation ? combatActions[style][animation.action] : undefined;
    const swing = definition ? characterAnimationPose(animationTime, definition) : undefined;
    const swingDepth = swing ? weaponDepth(swingHand, facing) : undefined;
    const dualSwing = swing !== undefined && style === 'dual_wield';
    const rightDepth = weaponDepth('right', facing);
    const stance = combat ? (swing?.stance ?? 1) : 0;
    const otherStance = combat ? (dualSwing ? (swing.otherStance ?? 1) : 1) : 0;
    const rightStance = swingHand === 'right' ? stance : otherStance;
    const leftStance = swingHand === 'left' ? stance : otherStance;
    const frontStance = rightDepth === 'front' ? rightStance : leftStance;
    const backStance = rightDepth === 'back' ? rightStance : leftStance;
    const rightRole = handCombatRole(style, weapons, 'right', swingHand);
    const leftRole = handCombatRole(style, weapons, 'left', swingHand);
    const frontRole = rightDepth === 'front' ? rightRole : leftRole;
    const backRole = rightDepth === 'back' ? rightRole : leftRole;
    const attackWeight = (depth: 'front' | 'back') =>
        !swing
            ? 0
            : depth === swingDepth
              ? 1 - swing.stance
              : dualSwing
                ? 1 - (swing.otherStance ?? 1)
                : 0;
    const frontMotion = (1 - frontStance * 0.7) * (1 - attackWeight('front') * profile.attackBlend);
    const backMotion = (1 - backStance * 0.7) * (1 - attackWeight('back') * profile.attackBlend);
    const swingArm = (depth: 'front' | 'back') =>
        swingDepth === depth ? (swing?.arm ?? 0) : dualSwing ? (swing?.otherArm ?? 0) : 0;
    const legStance = combat && action === 'idle' ? 1 : 0;
    const legSwingWeight = legStance ? 0.35 : 1;
    const swingFrontLeg = (swing?.frontLeg ?? 0) * legSwingWeight;
    const swingBackLeg = (swing?.backLeg ?? 0) * legSwingWeight;
    const swingFrontKnee = (swing?.frontKnee ?? 0) * legSwingWeight;
    const swingBackKnee = (swing?.backKnee ?? 0) * legSwingWeight;
    const armOffset = (role: CombatHandRole, hand: CharacterHand) =>
        role === 'shield'
            ? profile.shieldArm
            : role === 'support'
              ? profile.supportArm
              : profile.weaponArm - (style === 'dual_wield' && hand === 'left' ? 0.55 : 0);
    const guardElbow = (elbow: number, weight: number, role: CombatHandRole) => {
        if (!combat) return elbow;
        if (role === 'weapon') return profile.weaponElbow;
        const target = role === 'shield' ? profile.shieldElbow : profile.supportElbow;
        return elbow * (1 - weight * 0.7) + weight * target;
    };
    const pose: CharacterPose = {
        bodyLean: (basePose.bodyLean ?? 0) + stance * profile.bodyLean,
        frontArm:
            basePose.frontArm * frontMotion -
            frontStance * armOffset(frontRole, rightDepth === 'front' ? 'right' : 'left'),
        backArm:
            basePose.backArm * backMotion -
            backStance * armOffset(backRole, rightDepth === 'back' ? 'right' : 'left'),
        frontElbow: guardElbow(basePose.frontElbow, frontStance, frontRole),
        backElbow: guardElbow(basePose.backElbow, backStance, backRole),
        frontLeg: basePose.frontLeg - legStance * 0.95,
        backLeg: basePose.backLeg + legStance * 1.2,
        frontKnee: basePose.frontKnee + legStance * 1.1,
        backKnee: basePose.backKnee - legStance * 1.05,
    };
    const swingElbow = (elbow: number, depth: 'front' | 'back', role: CombatHandRole) =>
        swing && (dualSwing || swingDepth === depth) && role === 'weapon'
            ? elbow +
              (profile.weaponElbow - elbow) * attackWeight(depth) +
              (depth === swingDepth ? swing.elbowOffset : (swing.otherElbowOffset ?? 0))
            : elbow;
    const backElbow = swingElbow(pose.backElbow, 'back', backRole);
    const frontElbow = swingElbow(pose.frontElbow, 'front', frontRole);
    const bodyLean = (pose.bodyLean ?? 0) + (swing?.bodyLean ?? 0);
    const single = (part: ResolvedCharacterPart, rotation = 0): CharacterLayer => ({
        part,
        transforms: [{ x: part.x, y: part.y, rotation }],
    });
    const limb = (
        upper: ResolvedCharacterPart,
        lower: ResolvedCharacterPart,
        angle: number,
        bend: number,
    ): CharacterLayer[] => {
        const joint = { x: upper.x, y: upper.y, rotation: angle };
        return [
            { part: upper, transforms: [joint] },
            { part: lower, transforms: [joint, { x: lower.x, y: lower.y, rotation: bend }] },
        ];
    };
    let bodyX = parts.body.x;
    let bodyY = parts.body.y;
    if (bodyX === undefined || bodyY === undefined) {
        if (!size) throw new Error('Character dimensions are required for default body position.');
        bodyX = bodyX ?? size.width / 2;
        bodyY = bodyY ?? size.height * 0.4;
    }
    const body = resolvePartPivot({ ...parts.body, x: bodyX, y: bodyY }, 'body');
    const bodyLeft = body.x - body.pivotX;
    const bodyTop = body.y - body.pivotY;
    const waistOffsetX = body.width / 2 - body.pivotX;
    const waistOffsetY = body.height - body.pivotY;
    const waistX = body.x + waistOffsetX;
    const waistY = body.y + waistOffsetY;
    const leanCosine = Math.cos(bodyLean);
    const leanSine = Math.sin(bodyLean);
    const leanPosition = (x: number, y: number) => {
        const offsetX = x - waistX;
        const offsetY = y - waistY;
        return {
            x: waistX + offsetX * leanCosine - offsetY * leanSine,
            y: waistY + offsetX * leanSine + offsetY * leanCosine,
        };
    };
    const defaultJointX = bodyLeft + body.width / 2;
    const headPosition = leanPosition(parts.head.x ?? defaultJointX, parts.head.y ?? bodyTop);
    const head = resolvePartPivot(
        {
            ...parts.head,
            ...headPosition,
        },
        'head',
    );
    const backShoulder = leanPosition(
        parts.backUpperArm.x ?? defaultJointX,
        parts.backUpperArm.y ?? bodyTop + body.height * 0.1,
    );
    const backUpperArm = resolvePartPivot(
        {
            ...parts.backUpperArm,
            ...backShoulder,
        },
        'limb',
    );
    const frontShoulder = leanPosition(
        parts.frontUpperArm.x ?? defaultJointX,
        parts.frontUpperArm.y ?? bodyTop + body.height * 0.1,
    );
    const frontUpperArm = resolvePartPivot(
        {
            ...parts.frontUpperArm,
            ...frontShoulder,
        },
        'limb',
    );
    const frontLowerArm = resolveLowerPart(parts.frontLowerArm, frontUpperArm);
    const backLowerArm = resolveLowerPart(parts.backLowerArm, backUpperArm);
    const backUpperLeg = resolvePartPivot(
        {
            ...parts.backUpperLeg,
            x: parts.backUpperLeg.x ?? defaultJointX,
            y: parts.backUpperLeg.y ?? bodyTop + body.height,
        },
        'limb',
    );
    const backLowerLeg = resolveLowerPart(parts.backLowerLeg, backUpperLeg);
    const frontUpperLeg = resolvePartPivot(
        {
            ...parts.frontUpperLeg,
            x: parts.frontUpperLeg.x ?? defaultJointX,
            y: parts.frontUpperLeg.y ?? bodyTop + body.height,
        },
        'limb',
    );
    const frontLowerLeg = resolveLowerPart(parts.frontLowerLeg, frontUpperLeg);
    const legBottom = (legPose: CharacterPose) =>
        Math.max(
            lowerLimbBottom(
                backUpperLeg,
                backLowerLeg,
                legPose.backLeg + swingBackLeg,
                legPose.backKnee + swingBackKnee,
            ),
            lowerLimbBottom(
                frontUpperLeg,
                frontLowerLeg,
                legPose.frontLeg + swingFrontLeg,
                legPose.frontKnee + swingFrontKnee,
            ),
        );
    // Keep the lowest foot at its original height as the guard bends the legs.
    const crouchOffset = legStance ? legBottom(basePose) - legBottom(pose) : 0;
    if (crouchOffset) {
        for (const part of [body, head, backUpperArm, frontUpperArm, backUpperLeg, frontUpperLeg])
            part.y += crouchOffset;
    }
    const backWeapons: CharacterLayer[] = [];
    const frontWeapons: CharacterLayer[] = [];
    const backShields: CharacterLayer[] = [];
    const frontShields: CharacterLayer[] = [];
    const equippedWeapons = [
        ...(weapons?.left ? [{ ...weapons.left, hand: 'left' as const }] : []),
        ...(weapons?.right ? [{ ...weapons.right, hand: 'right' as const }] : []),
    ];
    const armTipWorld = (
        upper: ResolvedCharacterPart,
        lower: ResolvedCharacterPart,
        armAngle: number,
        elbowAngle: number,
        gripX?: number,
        gripY?: number,
    ) => {
        const tip = lowerArmTip(lower);
        const lx = (gripX ?? tip.x) - lower.pivotX;
        const ly = (gripY ?? tip.y) - lower.pivotY;
        const elbowCos = Math.cos(elbowAngle);
        const elbowSin = Math.sin(elbowAngle);
        const rx = lx * elbowCos - ly * elbowSin + lower.x;
        const ry = lx * elbowSin + ly * elbowCos + lower.y;
        const armCos = Math.cos(armAngle);
        const armSin = Math.sin(armAngle);
        return {
            x: upper.x + rx * armCos - ry * armSin,
            y: upper.y + rx * armSin + ry * armCos,
        };
    };
    const twoHandedShaftAngle =
        style === 'two_handed_spear' && combat
            ? (() => {
                  const rearDepth = rightDepth;
                  const forwardDepth = rightDepth === 'front' ? 'back' : 'front';
                  const tipAtDepth = (depth: 'front' | 'back') =>
                      armTipWorld(
                          depth === 'front' ? frontUpperArm : backUpperArm,
                          depth === 'front' ? frontLowerArm : backLowerArm,
                          (depth === 'front' ? pose.frontArm : pose.backArm) +
                              bodyLean +
                              swingArm(depth),
                          depth === 'front' ? frontElbow : backElbow,
                      );
                  const rearTip = tipAtDepth(rearDepth);
                  const forwardTip = tipAtDepth(forwardDepth);
                  return Math.atan2(forwardTip.x - rearTip.x, -(forwardTip.y - rearTip.y));
              })()
            : undefined;
    for (const item of equippedWeapons) {
        const depth = weaponDepth(item.hand, facing);
        const upperArm = depth === 'front' ? frontUpperArm : backUpperArm;
        const lowerArm = depth === 'front' ? frontLowerArm : backLowerArm;
        const armAngle =
            (depth === 'front' ? pose.frontArm : pose.backArm) + bodyLean + swingArm(depth);
        const elbowAngle = depth === 'front' ? frontElbow : backElbow;
        const handStance = item.hand === 'right' ? rightStance : leftStance;
        const handRole = item.hand === 'right' ? rightRole : leftRole;
        const idleTwoHandedRotation =
            style === 'two_handed_spear' &&
            item.type !== 'shield' &&
            action === 'idle' &&
            !combat &&
            (!swing || (definition && animationTime >= definition.duration))
                ? Math.PI / 6
                : undefined;
        const guardRotation =
            item.type === 'shield' && handRole === 'shield'
                ? handStance * profile.shieldRotation
                : 0;
        const weaponRotation =
            item.rotation ??
            (twoHandedShaftAngle !== undefined && item.type !== 'shield'
                ? twoHandedShaftAngle - (armAngle + elbowAngle)
                : (idleTwoHandedRotation ??
                  defaultWeaponRotation(style, item.hand, item.type)));
        const layer: CharacterLayer = {
            part: {
                src: item.src,
                x: 0,
                y: 0,
                width: item.width,
                height: item.height,
                pivotX: item.pivotX ?? item.width / 2,
                pivotY:
                    item.pivotY ?? (item.type === 'shield' ? item.height / 2 : item.height * 0.85),
            },
            transforms: [
                { x: upperArm.x, y: upperArm.y, rotation: armAngle },
                { x: lowerArm.x, y: lowerArm.y, rotation: elbowAngle },
                {
                    x: (item.gripX ?? lowerArmTip(lowerArm).x) - lowerArm.pivotX,
                    y: (item.gripY ?? lowerArmTip(lowerArm).y) - lowerArm.pivotY,
                    rotation: weaponRotation + guardRotation,
                },
            ],
        };
        if (item.type === 'shield') {
            (depth === 'front' ? frontShields : backShields).push(layer);
        } else {
            (depth === 'front' ? frontWeapons : backWeapons).push(layer);
        }
    }
    const backArms = limb(
        backUpperArm,
        backLowerArm,
        pose.backArm + bodyLean + swingArm('back'),
        backElbow,
    );
    const frontArms = limb(
        frontUpperArm,
        frontLowerArm,
        pose.frontArm + bodyLean + swingArm('front'),
        frontElbow,
    );
    const backLegs = limb(
        backUpperLeg,
        backLowerLeg,
        pose.backLeg + swingBackLeg,
        pose.backKnee + swingBackKnee,
    );
    const frontLegs = limb(
        frontUpperLeg,
        frontLowerLeg,
        pose.frontLeg + swingFrontLeg,
        pose.frontKnee + swingFrontKnee,
    );
    const bodyLayer: CharacterLayer = {
        part: body,
        transforms: [
            { x: waistX, y: waistY + crouchOffset, rotation: bodyLean },
            { x: -waistOffsetX, y: -waistOffsetY, rotation: 0 },
        ],
    };
    return [
        ...backShields,
        backArms[0],
        ...backWeapons,
        backArms[1],
        ...backLegs,
        ...frontLegs,
        bodyLayer,
        single(head, bodyLean),
        ...frontWeapons,
        frontArms[0],
        frontArms[1],
        ...frontShields,
    ];
}

export function drawCharacter(
    context: CanvasRenderingContext2D,
    props: CharacterProps & { _characterTime?: number; _characterAnimationTime?: number },
): void {
    const pose = characterPose(
        props.action ?? 'idle',
        props._characterTime ?? 0,
        props.direction ?? 'forward',
    );
    context.save();
    if (props.facing === 'left') {
        context.translate(props.width, 0);
        context.scale(-1, 1);
    }
    for (const { part, transforms } of characterLayers(
        props.parts,
        pose,
        props.weapons,
        props.facing ?? 'right',
        props.animation,
        props._characterAnimationTime,
        props,
        props.combat,
        props.action,
    )) {
        const image = getCanvasImage(part.src, context);
        if (!image) continue;
        context.save();
        for (const transform of transforms) {
            context.translate(transform.x, transform.y);
            context.rotate(transform.rotation);
        }
        context.drawImage(image, -part.pivotX, -part.pivotY, part.width, part.height);
        context.restore();
    }
    context.restore();
}
