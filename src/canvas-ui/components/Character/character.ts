import type { TransformProps } from '../../types';
import { getCanvasImage } from '../../image-assets';
import { createComponent } from '../shared';

export type CharacterAction = 'idle' | 'walk' | 'run' | 'jump' | 'fall';
export type CharacterDirection = 'forward' | 'backward';
export type CharacterFacing = 'left' | 'right';
export type CharacterHand = 'left' | 'right';

export interface CharacterAnimation {
    name: 'swing';
    hand?: CharacterHand;
    trigger: number | string;
}

export const CHARACTER_SWING_DURATION = 450;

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
    rotation?: number;
}

export type CharacterWeapons = Partial<Record<CharacterHand, CharacterWeapon>>;

export interface CharacterProps extends TransformProps {
    parts: CharacterParts;
    weapons?: CharacterWeapons;
    width: number;
    height: number;
    action?: CharacterAction;
    animation?: CharacterAnimation;
    facing?: CharacterFacing;
    direction?: CharacterDirection;
    speed?: number;
    paused?: boolean;
    onError?: (error: Error) => void;
}

export const Character = createComponent<CharacterProps>('character');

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
    if (props.animation !== undefined) {
        if (
            typeof props.animation !== 'object' ||
            props.animation === null ||
            Array.isArray(props.animation)
        )
            throw new TypeError('Character animation must be an object.');
        const animation = props.animation as Record<string, unknown>;
        if (animation.name !== 'swing')
            throw new RangeError(`Unsupported Character animation: ${String(animation.name)}.`);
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
        for (const hand of ['left', 'right'] as const) {
            const config = weapons[hand];
            if (config === undefined) continue;
            if (typeof config !== 'object' || config === null || Array.isArray(config))
                throw new TypeError(`Character weapons.${hand} must be an object.`);
            weaponEntries.push({ ...(config as Record<string, unknown>), hand });
        }
        for (const key of Object.keys(weapons)) {
            if (key !== 'left' && key !== 'right')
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
            frontArm: action === 'jump' ? 0.5 : 0.25,
            backElbow: -0.3,
            frontElbow: 0.3,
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
        frontElbow: 0.15 + Math.max(0, -swing) * 0.25,
        backLeg: -swing * amplitude,
        frontLeg: swing * amplitude,
        backKnee: Math.max(0, swing) * (action === 'run' ? 0.8 : 0.4),
        frontKnee: Math.max(0, -swing) * (action === 'run' ? 0.8 : 0.4),
    };
}

interface CharacterSwingPose {
    arm: number;
    elbow: number;
    weapon: number;
    bodyLean: number;
    frontLeg: number;
    backLeg: number;
    frontKnee: number;
    backKnee: number;
}

const swingKeyframes: { time: number; pose: CharacterSwingPose }[] = [
    {
        time: 0,
        pose: {
            arm: 0,
            elbow: 0,
            weapon: 0,
            bodyLean: 0,
            frontLeg: 0,
            backLeg: 0,
            frontKnee: 0,
            backKnee: 0,
        },
    },
    {
        time: 100,
        pose: {
            arm: -2.15,
            elbow: -0.4,
            weapon: 2.1,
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
            arm: -0.8,
            elbow: 0.45,
            weapon: 2,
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
            arm: -0.2,
            elbow: 0.35,
            weapon: 1,
            bodyLean: 0.1,
            frontLeg: -0.2,
            backLeg: 0.12,
            frontKnee: 0.05,
            backKnee: 0.25,
        },
    },
    {
        time: CHARACTER_SWING_DURATION,
        pose: {
            arm: 0,
            elbow: 0,
            weapon: 0,
            bodyLean: 0,
            frontLeg: 0,
            backLeg: 0,
            frontKnee: 0,
            backKnee: 0,
        },
    },
];

function characterSwingPose(elapsed: number): CharacterSwingPose {
    const time = Math.max(0, Math.min(elapsed, CHARACTER_SWING_DURATION));
    for (let index = 1; index < swingKeyframes.length; index++) {
        const from = swingKeyframes[index - 1];
        const to = swingKeyframes[index];
        if (time > to.time) continue;
        const progress = (time - from.time) / (to.time - from.time);
        const eased = progress * progress * (3 - 2 * progress);
        return {
            arm: from.pose.arm + (to.pose.arm - from.pose.arm) * eased,
            elbow: from.pose.elbow + (to.pose.elbow - from.pose.elbow) * eased,
            weapon: from.pose.weapon + (to.pose.weapon - from.pose.weapon) * eased,
            bodyLean: from.pose.bodyLean + (to.pose.bodyLean - from.pose.bodyLean) * eased,
            frontLeg: from.pose.frontLeg + (to.pose.frontLeg - from.pose.frontLeg) * eased,
            backLeg: from.pose.backLeg + (to.pose.backLeg - from.pose.backLeg) * eased,
            frontKnee: from.pose.frontKnee + (to.pose.frontKnee - from.pose.frontKnee) * eased,
            backKnee: from.pose.backKnee + (to.pose.backKnee - from.pose.backKnee) * eased,
        };
    }
    return swingKeyframes[swingKeyframes.length - 1].pose;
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

export function characterLayers(
    parts: CharacterParts,
    pose: CharacterPose,
    weapons?: CharacterWeapons,
    facing: CharacterFacing = 'right',
    animation?: CharacterAnimation,
    animationTime = 0,
    size?: Pick<CharacterProps, 'width' | 'height'>,
): CharacterLayer[] {
    const swing = animation?.name === 'swing' ? characterSwingPose(animationTime) : undefined;
    const swingHand = animation?.hand ?? 'right';
    const swingDepth = swing ? weaponDepth(swingHand, facing) : undefined;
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
    const backWeapons: CharacterLayer[] = [];
    const frontWeapons: CharacterLayer[] = [];
    const backShields: CharacterLayer[] = [];
    const frontShields: CharacterLayer[] = [];
    const equippedWeapons = [
        ...(weapons?.left ? [{ ...weapons.left, hand: 'left' as const }] : []),
        ...(weapons?.right ? [{ ...weapons.right, hand: 'right' as const }] : []),
    ];
    for (const item of equippedWeapons) {
        const depth = weaponDepth(item.hand, facing);
        const upperArm = depth === 'front' ? frontUpperArm : backUpperArm;
        const lowerArm = depth === 'front' ? frontLowerArm : backLowerArm;
        const armAngle =
            (depth === 'front' ? pose.frontArm : pose.backArm) +
            bodyLean +
            (swing && depth === swingDepth ? swing.arm : 0);
        const elbowAngle =
            (depth === 'front' ? pose.frontElbow : pose.backElbow) +
            (swing && depth === swingDepth ? swing.elbow : 0);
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
                    rotation:
                        (item.rotation ?? (item.type === 'shield' ? 0 : Math.PI / 2)) +
                        (swing && item.type !== 'shield' && item.hand === swingHand
                            ? swing.weapon
                            : 0),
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
        pose.backArm + bodyLean + (swingDepth === 'back' ? (swing?.arm ?? 0) : 0),
        pose.backElbow + (swingDepth === 'back' ? (swing?.elbow ?? 0) : 0),
    );
    const frontArms = limb(
        frontUpperArm,
        frontLowerArm,
        pose.frontArm + bodyLean + (swingDepth === 'front' ? (swing?.arm ?? 0) : 0),
        pose.frontElbow + (swingDepth === 'front' ? (swing?.elbow ?? 0) : 0),
    );
    const backLegs = limb(
        backUpperLeg,
        backLowerLeg,
        pose.backLeg + (swing?.backLeg ?? 0),
        pose.backKnee + (swing?.backKnee ?? 0),
    );
    const frontLegs = limb(
        frontUpperLeg,
        frontLowerLeg,
        pose.frontLeg + (swing?.frontLeg ?? 0),
        pose.frontKnee + (swing?.frontKnee ?? 0),
    );
    const bodyLayer: CharacterLayer = {
        part: body,
        transforms: [
            { x: waistX, y: waistY, rotation: bodyLean },
            { x: -waistOffsetX, y: -waistOffsetY, rotation: 0 },
        ],
    };
    return [
        ...backShields,
        backArms[0],
        ...backWeapons,
        backArms[1],
        ...backLegs,
        bodyLayer,
        ...frontLegs,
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
