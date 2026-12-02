import { StrictMode, useEffect, useRef, useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Group, Rect, Circle, CustomDraw } from '../canvas-ui/react';
import type { CanvasFrameHandler, CanvasUIEvent } from '../canvas-ui/react';
import { PhysicsWorld, type BodySpec } from './physics/world';

const FIXED_DT = 1 / 60;
const MAX_ACCUMULATOR = 0.1;

type BodyType = 'dynamic' | 'static' | 'kinematic';

interface PhysicsBody {
    id: string;
    type: BodyType;
    width: number;
    height: number;
    radius?: number;
    sides?: number;
    color: string;
    isCircle: boolean;
    restitution: number;
    friction: number;
    density: number;
    render: () => React.ReactNode;
}

function PhysicsDemo() {
    const worldRef = useRef<PhysicsWorld | null>(null);
    const lastTimeRef = useRef<number | undefined>(undefined);
    const accumulatorRef = useRef(0);
    const bodyMapRef = useRef<Map<string, PhysicsBody>>(new Map());
    const nextIdRef = useRef(0);
    const [spawnMode, setSpawnMode] = useState<'box' | 'circle' | 'polygon'>('box');
    const [gravity, setGravity] = useState<[number, number]>([0, 10]);
    const [paused, setPaused] = useState(false);
    const [, setBodiesVersion] = useState(0);
    const draggingRef = useRef<{
        id: string;
        pointerId: number;
        offsetX: number;
        offsetY: number;
        lastX: number;
        lastY: number;
        lastTime: number;
        velocityX: number;
        velocityY: number;
    } | null>(null);
    const suppressClickRef = useRef(false);

    // 初始化物理世界
    useEffect(() => {
        const world = new PhysicsWorld(gravity);
        worldRef.current = world;

        // 地面
        addBody(
            world,
            {
                id: 'ground',
                type: 'static',
                x: 400,
                y: 580,
                width: 800,
                height: 40,
                restitution: 0.1,
                friction: 0.8,
                density: 1,
            },
            {
                id: 'ground',
                type: 'static',
                isCircle: false,
                color: '#1e293b',
                restitution: 0.1,
                friction: 0.8,
                density: 1,
                width: 800,
                height: 40,
                render: () => <Rect width={800} height={40} color="#1e293b" radius={4} />,
            },
        );

        // 左墙
        addBody(
            world,
            {
                id: 'wall-left',
                type: 'static',
                x: -20,
                y: 300,
                width: 40,
                height: 600,
                restitution: 0.3,
                friction: 0.5,
                density: 1,
            },
            {
                id: 'wall-left',
                type: 'static',
                isCircle: false,
                color: '#334155',
                restitution: 0.3,
                friction: 0.5,
                density: 1,
                width: 40,
                height: 600,
                render: () => <Rect width={40} height={600} color="#334155" />,
            },
        );

        // 右墙
        addBody(
            world,
            {
                id: 'wall-right',
                type: 'static',
                x: 820,
                y: 300,
                width: 40,
                height: 600,
                restitution: 0.3,
                friction: 0.5,
                density: 1,
            },
            {
                id: 'wall-right',
                type: 'static',
                isCircle: false,
                color: '#334155',
                restitution: 0.3,
                friction: 0.5,
                density: 1,
                width: 40,
                height: 600,
                render: () => <Rect width={40} height={600} color="#334155" />,
            },
        );

        // 天花板
        addBody(
            world,
            {
                id: 'ceiling',
                type: 'static',
                x: 400,
                y: -20,
                width: 800,
                height: 40,
                restitution: 0.3,
                friction: 0.5,
                density: 1,
            },
            {
                id: 'ceiling',
                type: 'static',
                isCircle: false,
                color: '#334155',
                restitution: 0.3,
                friction: 0.5,
                density: 1,
                width: 800,
                height: 40,
                render: () => <Rect width={800} height={40} color="#334155" />,
            },
        );

        // 初始掉落一些物体
        const colors = [
            '#ef4444',
            '#f97316',
            '#eab308',
            '#22c55e',
            '#06b6d4',
            '#3b82f6',
            '#8b5cf6',
            '#ec4899',
        ];
        for (let i = 0; i < 15; i++) {
            const color = colors[i % colors.length];
            const x = 200 + Math.random() * 400;
            const y = 40 + Math.floor(i / 5) * 55;
            if (i % 3 === 0) {
                spawnCircle(world, x, y, 20 + Math.random() * 15, color);
            } else if (i % 3 === 1) {
                spawnBox(world, x, y, 30 + Math.random() * 20, 30 + Math.random() * 20, color);
            } else {
                spawnPolygon(world, x, y, 25 + Math.random() * 15, 5, color);
            }
        }

        return () => {
            worldRef.current = null;
            bodyMapRef.current.clear();
            draggingRef.current = null;
            lastTimeRef.current = undefined;
            accumulatorRef.current = 0;
        };
    }, []);

    useEffect(() => {
        worldRef.current?.setGravity(gravity);
    }, [gravity]);

    const addBody = (world: PhysicsWorld, spec: BodySpec, meta: PhysicsBody) => {
        world.upsert(spec);
        bodyMapRef.current.set(spec.id, meta);
        setBodiesVersion((v) => v + 1);
    };

    const spawnBox = (
        world: PhysicsWorld,
        x: number,
        y: number,
        w: number,
        h: number,
        color: string,
    ) => {
        const id = `box-${nextIdRef.current++}`;
        addBody(
            world,
            {
                id,
                x,
                y,
                width: w,
                height: h,
                type: 'dynamic',
                density: 1,
                friction: 0.3,
                restitution: 0.4,
            },
            {
                id,
                type: 'dynamic',
                isCircle: false,
                color,
                restitution: 0.4,
                friction: 0.3,
                density: 1,
                width: w,
                height: h,
                render: () => <Rect width={w} height={h} color={color} radius={4} />,
            },
        );
    };

    const spawnCircle = (world: PhysicsWorld, x: number, y: number, r: number, color: string) => {
        const id = `circle-${nextIdRef.current++}`;
        addBody(
            world,
            {
                id,
                x,
                y,
                width: r * 2,
                height: r * 2,
                type: 'dynamic',
                shape: 'circle',
                density: 1,
                friction: 0.2,
                restitution: 0.6,
            },
            {
                id,
                type: 'dynamic',
                isCircle: true,
                radius: r,
                color,
                restitution: 0.6,
                friction: 0.2,
                density: 1,
                width: r * 2,
                height: r * 2,
                render: () => <Circle radius={r} color={color} />,
            },
        );
    };

    const spawnPolygon = (
        world: PhysicsWorld,
        x: number,
        y: number,
        r: number,
        sides: number,
        color: string,
    ) => {
        const id = `poly-${nextIdRef.current++}`;
        addBody(
            world,
            {
                id,
                x,
                y,
                width: r * 2,
                height: r * 2,
                type: 'dynamic',
                shape: 'circle',
                density: 1,
                friction: 0.4,
                restitution: 0.3,
            },
            {
                id,
                type: 'dynamic',
                isCircle: false,
                radius: r,
                sides,
                color,
                restitution: 0.3,
                friction: 0.4,
                density: 1,
                width: r * 2,
                height: r * 2,
                render: () => customPolygon(r, sides, color),
            },
        );
    };

    const onFrame = useCallback<CanvasFrameHandler>(
        (time, frame) => {
            const world = worldRef.current;
            if (!world) {
                return;
            }
            if (paused) {
                lastTimeRef.current = time;
                for (const [id, pose] of Object.entries(world.poses())) {
                    frame.setNodeTransform(id, { ...pose });
                }
                return;
            }
            if (lastTimeRef.current !== undefined) {
                accumulatorRef.current += Math.min(
                    (time - lastTimeRef.current) / 1000,
                    MAX_ACCUMULATOR,
                );
                let stepped = false;
                while (accumulatorRef.current >= FIXED_DT) {
                    world.step(FIXED_DT);
                    accumulatorRef.current -= FIXED_DT;
                    stepped = true;
                }
                if (stepped) {
                    const poses = world.poses();
                    for (const [id, pose] of Object.entries(poses)) {
                        frame.setNodeTransform(id, {
                            x: pose.x,
                            y: pose.y,
                            rotation: pose.rotation,
                        });
                    }
                }
            }
            lastTimeRef.current = time;
        },
        [paused],
    );

    const onEvent = useCallback(
        (event: CanvasUIEvent) => {
            const world = worldRef.current;
            if (!world) return;

            // Narrow to pointer events to access pointerId
            if (event.type === 'wheel') return;
            const { type, x, y, pointerId } = event;

            if (type === 'pointerdown') {
                suppressClickRef.current = false;
                // 检查是否点中了现有物体（用于拖拽）
                const poses = world.poses();
                for (const [id, pose] of Object.entries(poses).reverse()) {
                    const body = bodyMapRef.current.get(id);
                    if (!body || body.type === 'static') continue;
                    const dx = x - pose.x;
                    const dy = y - pose.y;
                    const cos = Math.cos(pose.rotation);
                    const sin = Math.sin(pose.rotation);
                    const localX = cos * dx + sin * dy;
                    const localY = -sin * dx + cos * dy;
                    const hit =
                        body.radius !== undefined
                            ? Math.hypot(localX, localY) <= body.radius
                            : Math.abs(localX) <= body.width / 2 &&
                              Math.abs(localY) <= body.height / 2;
                    if (hit) {
                        draggingRef.current = {
                            id,
                            pointerId,
                            offsetX: pose.x - x,
                            offsetY: pose.y - y,
                            lastX: x,
                            lastY: y,
                            lastTime: performance.now(),
                            velocityX: 0,
                            velocityY: 0,
                        };
                        suppressClickRef.current = true;
                        world.startDrag(id);
                        break;
                    }
                }
            } else if (type === 'pointermove') {
                const dragging = draggingRef.current;
                if (!dragging || dragging.pointerId !== pointerId) return;

                const now = performance.now();
                const elapsed = (now - dragging.lastTime) / 1000;
                if (elapsed > 0) {
                    dragging.velocityX = (x - dragging.lastX) / elapsed;
                    dragging.velocityY = (y - dragging.lastY) / elapsed;
                }
                dragging.lastX = x;
                dragging.lastY = y;
                dragging.lastTime = now;
                world.moveDrag(dragging.id, x + dragging.offsetX, y + dragging.offsetY);
            } else if (type === 'pointerup' || type === 'pointercancel') {
                const dragging = draggingRef.current;
                if (!dragging || dragging.pointerId !== pointerId) return;
                const recent = performance.now() - dragging.lastTime < 100;
                world.endDrag(
                    dragging.id,
                    type === 'pointerup' && recent ? dragging.velocityX : 0,
                    type === 'pointerup' && recent ? dragging.velocityY : 0,
                );
                draggingRef.current = null;
            } else if (type === 'click') {
                // 点击空白处生成物体（不在拖拽时）
                if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                }

                const colors = [
                    '#ef4444',
                    '#f97316',
                    '#eab308',
                    '#22c55e',
                    '#06b6d4',
                    '#3b82f6',
                    '#8b5cf6',
                    '#ec4899',
                ];
                const color = colors[Math.floor(Math.random() * colors.length)];

                if (spawnMode === 'box') {
                    spawnBox(world, x, y, 30 + Math.random() * 30, 30 + Math.random() * 30, color);
                } else if (spawnMode === 'circle') {
                    spawnCircle(world, x, y, 15 + Math.random() * 20, color);
                } else {
                    spawnPolygon(
                        world,
                        x,
                        y,
                        20 + Math.random() * 15,
                        3 + Math.floor(Math.random() * 6),
                        color,
                    );
                }
            }
        },
        [spawnMode],
    );

    const clearAll = () => {
        const world = worldRef.current;
        if (!world) return;
        for (const [id, body] of bodyMapRef.current) {
            if (body.type !== 'static') {
                world.remove(id);
                bodyMapRef.current.delete(id);
            }
        }
        draggingRef.current = null;
        setBodiesVersion((v) => v + 1);
    };

    const resetGravity = () => {
        setGravity([0, 10]);
    };

    const togglePause = () => {
        setPaused((p) => !p);
    };

    const totalBodies = [...bodyMapRef.current.values()].filter(
        (body) => body.type === 'dynamic',
    ).length;
    const poses = worldRef.current?.poses() ?? {};

    return (
        <main
            style={{
                padding: 24,
                fontFamily: 'sans-serif',
                background: '#f8fafc',
                minHeight: '100vh',
            }}
        >
            <div style={{ maxWidth: 900, margin: '0 auto' }}>
                <h1 style={{ marginBottom: 8 }}>Canvas UI + Box2D Physics Playground</h1>
                <p style={{ color: '#64748b', marginBottom: 16 }}>
                    Click canvas to spawn objects • Drag to throw • Walls bounce • 60Hz fixed
                    timestep
                </p>

                <div
                    style={{
                        display: 'flex',
                        gap: 12,
                        flexWrap: 'wrap',
                        marginBottom: 16,
                        alignItems: 'center',
                    }}
                >
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button
                            onClick={() => setSpawnMode('box')}
                            style={{
                                padding: '8px 16px',
                                background: spawnMode === 'box' ? '#3b82f6' : '#e2e8f0',
                                color: spawnMode === 'box' ? 'white' : '#334155',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                            }}
                        >
                            Box
                        </button>
                        <button
                            onClick={() => setSpawnMode('circle')}
                            style={{
                                padding: '8px 16px',
                                background: spawnMode === 'circle' ? '#3b82f6' : '#e2e8f0',
                                color: spawnMode === 'circle' ? 'white' : '#334155',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                            }}
                        >
                            Circle
                        </button>
                        <button
                            onClick={() => setSpawnMode('polygon')}
                            style={{
                                padding: '8px 16px',
                                background: spawnMode === 'polygon' ? '#3b82f6' : '#e2e8f0',
                                color: spawnMode === 'polygon' ? 'white' : '#334155',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                            }}
                        >
                            Polygon
                        </button>
                    </div>
                    <span style={{ color: '#64748b', marginLeft: 8 }}>Bodies: {totalBodies}</span>
                    <button
                        onClick={clearAll}
                        style={{
                            marginLeft: 'auto',
                            padding: '8px 16px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                        }}
                    >
                        Clear Dynamic
                    </button>
                    <button
                        onClick={togglePause}
                        style={{
                            padding: '8px 16px',
                            background: paused ? '#f59e0b' : '#22c55e',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                        }}
                    >
                        {paused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                        onClick={resetGravity}
                        style={{
                            padding: '8px 16px',
                            background: '#8b5cf6',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                        }}
                    >
                        Reset Gravity
                    </button>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 14,
                            color: '#334155',
                        }}
                    >
                        Gravity X:
                        <input
                            type="range"
                            min="-20"
                            max="20"
                            value={gravity[0]}
                            onChange={(e) => setGravity([Number(e.target.value), gravity[1]])}
                            style={{ width: 120 }}
                        />
                        <span style={{ width: 40 }}>{gravity[0]}</span>
                    </label>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 14,
                            color: '#334155',
                        }}
                    >
                        Gravity Y:
                        <input
                            type="range"
                            min="-20"
                            max="20"
                            value={gravity[1]}
                            onChange={(e) => setGravity([gravity[0], Number(e.target.value)])}
                            style={{ width: 120 }}
                        />
                        <span style={{ width: 40 }}>{gravity[1]}</span>
                    </label>
                </div>

                <Canvas
                    width={800}
                    height={600}
                    ariaLabel="Physics playground"
                    style={{
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        borderRadius: 8,
                        boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
                    }}
                    onFrame={onFrame}
                    onEvent={onEvent}
                >
                    {Array.from(bodyMapRef.current.entries()).map(([id, body]) => (
                        <Group
                            key={id}
                            x={poses[id]?.x ?? 0}
                            y={poses[id]?.y ?? 0}
                            rotation={poses[id]?.rotation ?? 0}
                        >
                            <Group
                                x={body.isCircle ? 0 : -body.width / 2}
                                y={body.isCircle ? 0 : -body.height / 2}
                            >
                                {body.render()}
                            </Group>
                        </Group>
                    ))}
                </Canvas>

                <p style={{ marginTop: 16, fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>
                    <strong>Tips:</strong>
                    Drag any dynamic body to fling it. Adjust gravity to see zero-g or sideways
                    physics. Polygons use circular collision shapes.
                </p>
            </div>
        </main>
    );
}

// 简单的多边形自定义绘制
function customPolygon(r: number, sides: number, color: string) {
    return (
        <CustomDraw
            width={r * 2}
            height={r * 2}
            draw={(ctx, size) => {
                const cx = size.width / 2;
                const cy = size.height / 2;
                ctx.beginPath();
                for (let i = 0; i < sides; i++) {
                    const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
                    const x = cx + Math.cos(angle) * r;
                    const y = cy + Math.sin(angle) * r;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = '#ffffff80';
                ctx.lineWidth = 2;
                ctx.stroke();
            }}
        />
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <PhysicsDemo />
    </StrictMode>,
);
