import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Character, Rect, Weapon } from '../canvas-ui/react';
import type {
    CharacterAction,
    CharacterCombatStyle,
    CharacterParts,
    CharacterWeapons,
    WeaponProps,
} from '../canvas-ui/react';

const base = '/character-demo/';
const jointPart = (src: string, width: number, height: number): CharacterParts['backUpperArm'] => ({
    src: base + src,
    width,
    height,
});

const parts: CharacterParts = {
    head: jointPart('head.png', 48, 58),
    body: jointPart('body_front.png', 39, 38),
    backUpperArm: jointPart('upper-arm.png', 17, 24),
    backLowerArm: { ...jointPart('lower-arm.png', 17, 24) },
    frontUpperArm: jointPart('upper-arm.png', 17, 24),
    frontLowerArm: { ...jointPart('lower-arm.png', 17, 24) },
    backUpperLeg: jointPart('upper-leg.png', 20, 27),
    backLowerLeg: { ...jointPart('leg.png', 20, 27), x: 2 },
    frontUpperLeg: jointPart('upper-leg.png', 20, 27),
    frontLowerLeg: { ...jointPart('leg.png', 20, 27), x: 2 },
};
type WeaponMode = Exclude<CharacterCombatStyle, 'auto'>;

const sword = {
    src: base + 'sword.png',
    width: 28,
    height: 96,
};
const shield = {
    type: 'shield' as const,
    src: base + 'shield.png',
    width: 34,
    height: 44,
};
const weaponPresets: Record<
    WeaponMode,
    {
        label: string;
        weapons: CharacterWeapons;
        swingHand: 'left' | 'right';
    }
> = {
    single_weapon: {
        label: '单手武器',
        weapons: {
            style: 'single_weapon',
            right: { ...sword },
        },
        swingHand: 'right',
    },
    dual_wield: {
        label: '双手武器',
        weapons: {
            style: 'dual_wield',
            left: { ...sword },
            right: { ...sword },
        },
        swingHand: 'right',
    },
    sword_shield: {
        label: '盾牌+刀剑',
        weapons: {
            style: 'sword_shield',
            left: { ...shield },
            right: { ...sword },
        },
        swingHand: 'right',
    },
    two_handed_spear: {
        label: '双手长枪（示例）',
        weapons: {
            style: 'two_handed_spear',
            right: {
                ...sword,
                width: 28,
                height: 150,
            },
        },
        swingHand: 'right',
    },
};

function weaponProps(weapons: CharacterWeapons): WeaponProps[] {
    return (['left', 'right'] as const)
        .map((hand) => {
            const config = weapons[hand];
            if (!config) return undefined;
            return { hand, ...config };
        })
        .filter((item): item is WeaponProps => item !== undefined);
}

function CharacterDemo() {
    const [action, setAction] = useState<CharacterAction>('idle');
    const [weaponMode, setWeaponMode] = useState<WeaponMode>('sword_shield');
    const [combat, setCombat] = useState(false);
    const [swingTrigger, setSwingTrigger] = useState(0);
    const [facing, setFacing] = useState<'left' | 'right'>('right');
    const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
    const [paused, setPaused] = useState(false);
    const [stationary, setStationary] = useState(true);
    const [error, setError] = useState('');
    const position = useRef({ x: 200, jump: -1, needsGroundReset: false });
    const renderStatsRef = useRef<HTMLOutputElement>(null);
    const lastRenderId = useRef<number | undefined>(undefined);

    return (
        <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
            <h1>角色动画演示</h1>
            <p>位置和跳跃由演示控制器计算；角色组件只绘制姿态。</p>
            <p>武器模式会自动套用对应握持角度；外部只需切换四种预设。</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {(['idle', 'walk', 'run'] as const).map((value) => (
                    <button
                        key={value}
                        onClick={() => {
                            if (position.current.jump >= 0)
                                position.current.needsGroundReset = true;
                            position.current.jump = -1;
                            setAction(value);
                        }}
                    >
                        {value === 'idle' ? '站立' : value === 'walk' ? '走路' : '跑步'}
                    </button>
                ))}
                <button
                    onClick={() => {
                        position.current.jump = 0;
                        setAction('jump');
                    }}
                >
                    跳跃
                </button>
                {(Object.keys(weaponPresets) as WeaponMode[]).map((mode) => (
                    <button
                        key={mode}
                        onClick={() => setWeaponMode(mode)}
                        aria-pressed={weaponMode === mode}
                    >
                        {weaponPresets[mode].label}
                    </button>
                ))}
                <button onClick={() => setCombat((value) => !value)} aria-pressed={combat}>
                    {combat ? '退出战斗' : '战斗姿势'}
                </button>
                <button onClick={() => setSwingTrigger((trigger) => trigger + 1)}>挥剑</button>
                <button onClick={() => setFacing((value) => (value === 'left' ? 'right' : 'left'))}>
                    转身
                </button>
                <button
                    onClick={() =>
                        setDirection((value) => (value === 'forward' ? 'backward' : 'forward'))
                    }
                >
                    {direction === 'forward' ? '切换倒退' : '切换前进'}
                </button>
                <button onClick={() => setPaused((value) => !value)}>
                    {paused ? '继续' : '暂停'}
                </button>
                <button onClick={() => setStationary((value) => !value)}>
                    {stationary ? '切换到移动' : '切换到原地局部绘制测试'}
                </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <p>
                最近绘制：
                <output ref={renderStatsRef}>等待首帧</output>
            </p>
            <Canvas
                width={600}
                height={250}
                staticCache
                style={{ background: '#f3f8fc', border: '1px solid #d5e0e8' }}
                onFrame={(_time, frame) => {
                    if (paused) return;
                    const stats = frame.renderStats;
                    if (stats && stats.renderId !== lastRenderId.current) {
                        lastRenderId.current = stats.renderId;
                        if (renderStatsRef.current) {
                            const percentage = (stats.paintPixels / stats.canvasPixels) * 100;
                            renderStatsRef.current.textContent = `${stats.mode}, ${Math.round(stats.paintPixels)} / ${Math.round(stats.canvasPixels)} px (${percentage.toFixed(1)}%)`;
                        }
                    }
                    const current = position.current;
                    if (!stationary && (action === 'walk' || action === 'run')) {
                        const sign =
                            (facing === 'right' ? 1 : -1) * (direction === 'forward' ? 1 : -1);
                        const velocity = action === 'run' ? 120 : 60;
                        current.x = Math.max(
                            0,
                            Math.min(420, current.x + (sign * velocity * frame.deltaTime) / 1000),
                        );
                    }
                    let y = 55;
                    const wasJumping = current.jump >= 0;
                    if (wasJumping) {
                        current.jump += frame.deltaTime;
                        const progress = Math.min(1, current.jump / 800);
                        y -= Math.sin(progress * Math.PI) * 70;
                        if (progress >= 1) {
                            current.jump = -1;
                            setAction('idle');
                        } else if (progress >= 0.5 && action === 'jump') setAction('fall');
                    }
                    if (!stationary || wasJumping || current.needsGroundReset) {
                        frame.setNodeTransform('character', { x: current.x, y });
                        current.needsGroundReset = false;
                    }
                }}
            >
                <Rect x={0} y={205} width={600} height={45} color="#c6ddbc" />
                <Character
                    key="character"
                    x={200}
                    y={55}
                    width={180}
                    height={150}
                    parts={parts}
                    action={action}
                    combat={combat}
                    animation={
                        swingTrigger > 0
                            ? {
                                  action: 1,
                                  hand: weaponPresets[weaponMode].swingHand,
                                  trigger: swingTrigger,
                              }
                            : undefined
                    }
                    facing={facing}
                    direction={direction}
                    paused={paused}
                    onError={(reason) => setError(reason.message)}
                >
                    {weaponProps(weaponPresets[weaponMode].weapons).map((item) => (
                        <Weapon key={item.hand} {...item} />
                    ))}
                </Character>
            </Canvas>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(<CharacterDemo />);
