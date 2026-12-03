import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Button,
    Canvas,
    Checkbox,
    Circle,
    Group,
    Input,
    Progress,
    Rect,
    ScrollView,
    Slider,
    Switch,
    Text,
} from '../canvas-ui/react';
import type { CanvasFrameHandler } from '../canvas-ui/react';
import './react-performance-demo.css';
import './react-performance-compare.css';

type Renderer = 'dom' | 'react' | 'canvas';
type Mode = 'idle' | 'animate';
type FrameHandler = (time: number) => void;
type Stats = {
    fps: number;
    p95: number;
    samples: number;
};

const CARD_NODES = 10;
const CARD_SIZE = 250;
const SCALE = 0.625;
const COLUMNS = 4;
const WIDTH = 1000;
const HEIGHT = 800;
const COLORS = ['#f8fafc', '#eff6ff', '#f0fdfa', '#f5f3ff'];
const OPTIONS = ['订阅'];

function indicatorX(time: number): number {
    return 340 + (Math.sin(time / 300) + 1) * 5;
}

function useFrameLoop(onFrame: FrameHandler): void {
    useEffect(() => {
        let frame = 0;
        const tick = (time: number) => {
            onFrame(time);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [onFrame]);
}

function DomCard({ index, x }: { index: number; x: number }) {
    return (
        <div
            className="compare-card"
            style={{
                left: (index % COLUMNS) * CARD_SIZE,
                top: Math.floor(index / COLUMNS) * CARD_SIZE,
            }}
        >
            <div
                className="compare-background"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="compare-title">项目 {index + 1}</span>
            <button className="compare-button">查看</button>
            <input
                className="compare-switch"
                type="checkbox"
                aria-label="Switch"
                defaultChecked={index % 2 === 0}
            />
            <input
                className="compare-slider"
                type="range"
                aria-label="Slider"
                defaultValue={index % 101}
            />
            <progress className="compare-progress" max={100} value={index % 101} />
            <input className="compare-input" placeholder="输入名称" />
            <label className="compare-checkbox">
                <input type="checkbox" />
                订阅
            </label>
            <span
                className="compare-indicator"
                style={{
                    left: (index === 0 ? x : 345) * SCALE,
                    backgroundColor: index === 0 ? '#f97316' : '#2563eb',
                }}
            />
        </div>
    );
}

function createDomCard(index: number): HTMLDivElement {
    const card = document.createElement('div');
    card.className = 'compare-card';
    card.style.left = `${(index % COLUMNS) * CARD_SIZE}px`;
    card.style.top = `${Math.floor(index / COLUMNS) * CARD_SIZE}px`;
    const background = document.createElement('div');
    background.className = 'compare-background';
    background.style.backgroundColor = COLORS[index % COLORS.length];
    const title = document.createElement('span');
    title.className = 'compare-title';
    title.textContent = `项目 ${index + 1}`;
    const button = document.createElement('button');
    button.className = 'compare-button';
    button.textContent = '查看';
    const toggle = document.createElement('input');
    toggle.className = 'compare-switch';
    toggle.type = 'checkbox';
    toggle.setAttribute('aria-label', 'Switch');
    toggle.defaultChecked = index % 2 === 0;
    const slider = document.createElement('input');
    slider.className = 'compare-slider';
    slider.type = 'range';
    slider.setAttribute('aria-label', 'Slider');
    slider.defaultValue = String(index % 101);
    const progress = document.createElement('progress');
    progress.className = 'compare-progress';
    progress.max = 100;
    progress.value = index % 101;
    const input = document.createElement('input');
    input.className = 'compare-input';
    input.placeholder = '输入名称';
    const label = document.createElement('label');
    label.className = 'compare-checkbox';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    label.append(checkbox, '订阅');
    const indicator = document.createElement('span');
    indicator.className = 'compare-indicator';
    indicator.style.left = `${345 * SCALE}px`;
    indicator.style.backgroundColor = index === 0 ? '#f97316' : '#2563eb';
    card.append(background, title, button, toggle, slider, progress, input, label, indicator);
    return card;
}

const NativeScene = memo(function NativeScene({
    count,
    mode,
    onFrame,
}: {
    count: number;
    mode: Mode;
    onFrame: FrameHandler;
}) {
    const content = useRef<HTMLDivElement>(null);
    const indicator = useRef<HTMLElement | null>(null);
    useEffect(() => {
        const container = content.current;
        if (!container) return;
        const fragment = document.createDocumentFragment();
        for (let index = 0; index < count / CARD_NODES; index++) {
            const card = createDomCard(index);
            if (index === 0)
                indicator.current = card.querySelector<HTMLElement>('.compare-indicator');
            fragment.append(card);
        }
        container.replaceChildren(fragment);
        return () => {
            indicator.current = null;
            container.replaceChildren();
        };
    }, [count]);
    const tick = useCallback(
        (time: number) => {
            onFrame(time);
            if (mode === 'animate' && indicator.current) {
                indicator.current.style.left = `${indicatorX(time) * SCALE}px`;
            }
        },
        [mode, onFrame],
    );
    useFrameLoop(tick);
    return (
        <div className="compare-viewport" aria-label="真实 DOM 场景">
            <div
                ref={content}
                className="compare-content"
                style={{ height: Math.ceil(count / CARD_NODES / COLUMNS) * CARD_SIZE }}
            />
        </div>
    );
});

const ReactScene = memo(function ReactScene({
    count,
    mode,
    onFrame,
}: {
    count: number;
    mode: Mode;
    onFrame: FrameHandler;
}) {
    const [x, setX] = useState(345);
    const tick = useCallback(
        (time: number) => {
            onFrame(time);
            if (mode === 'animate') setX(indicatorX(time));
        },
        [mode, onFrame],
    );
    useFrameLoop(tick);
    return (
        <div className="compare-viewport" aria-label="React 虚拟 DOM 场景">
            <div
                className="compare-content"
                style={{ height: Math.ceil(count / CARD_NODES / COLUMNS) * CARD_SIZE }}
            >
                {Array.from({ length: count / CARD_NODES }, (_, index) => (
                    <DomCard key={index} index={index} x={x} />
                ))}
            </div>
        </div>
    );
});

function useCanvasCards(count: number) {
    return useMemo(
        () =>
            Array.from({ length: count / CARD_NODES }, (_, index) => (
                <Group
                    key={index}
                    x={(index % COLUMNS) * CARD_SIZE}
                    y={Math.floor(index / COLUMNS) * CARD_SIZE}
                    scaleX={SCALE}
                    scaleY={SCALE}
                >
                    <Rect
                        width={390}
                        height={390}
                        radius={12}
                        color={COLORS[index % COLORS.length]}
                        stroke="#cbd5e1"
                    />
                    <Text x={16} y={20} fontSize={20} text={`项目 ${index + 1}`} />
                    <Button x={16} y={58} width={132} height={38} text="查看" />
                    <Switch x={180} y={64} defaultChecked={index % 2 === 0} />
                    <Slider x={16} y={108} width={350} defaultValue={index % 101} />
                    <Progress x={16} y={165} width={350} height={16} value={index % 101} />
                    <Input x={16} y={215} width={350} placeholder="输入名称" />
                    <Checkbox x={16} y={275} options={OPTIONS} />
                    <Circle
                        key={`indicator-${index}`}
                        x={345}
                        y={30}
                        radius={10}
                        color={index === 0 ? '#f97316' : '#2563eb'}
                    />
                </Group>
            )),
        [count],
    );
}

const CanvasScene = memo(function CanvasScene({
    count,
    mode,
    onFrame,
}: {
    count: number;
    mode: Mode;
    onFrame: FrameHandler;
}) {
    const cards = useCanvasCards(count);
    const tick = useCallback<CanvasFrameHandler>(
        (time, frame) => {
            onFrame(time);
            if (mode === 'animate') frame.setNodeTransform('indicator-0', { x: indicatorX(time) });
        },
        [mode, onFrame],
    );
    return (
        <div className="compare-viewport">
            <Canvas width={WIDTH} height={HEIGHT} ariaLabel="Canvas UI 场景" onFrame={tick}>
                <ScrollView
                    width={WIDTH}
                    height={HEIGHT}
                    contentHeight={Math.ceil(count / CARD_NODES / COLUMNS) * CARD_SIZE}
                >
                    {cards}
                </ScrollView>
            </Canvas>
        </div>
    );
});

function PerformanceCompare() {
    const [renderer, setRenderer] = useState<Renderer>('canvas');
    const [mode, setMode] = useState<Mode>('idle');
    const [count, setCount] = useState(1000);
    const [stats, setStats] = useState<Stats | null>(null);
    const [results, setResults] = useState<Partial<Record<Renderer, Stats>>>({});
    const rendererRef = useRef(renderer);
    rendererRef.current = renderer;
    const sample = useRef<{ previous: number | null; intervals: number[] }>({
        previous: null,
        intervals: [],
    });
    const reset = useCallback(() => {
        sample.current = { previous: null, intervals: [] };
        setStats(null);
    }, []);
    useEffect(() => {
        document.addEventListener('visibilitychange', reset);
        return () => document.removeEventListener('visibilitychange', reset);
    }, [reset]);
    const onFrame = useCallback<FrameHandler>((time) => {
        const current = sample.current;
        if (current.previous !== null && time > current.previous)
            current.intervals.push(time - current.previous);
        current.previous = time;
        const elapsed = current.intervals.reduce((sum, interval) => sum + interval, 0);
        if (elapsed >= 1000) {
            const sorted = [...current.intervals].sort((a, b) => a - b);
            const next = {
                fps: (sorted.length * 1000) / elapsed,
                p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
                samples: sorted.length,
            };
            setStats(next);
            setResults((previous) => ({ ...previous, [rendererRef.current]: next }));
            current.intervals = [];
        }
    }, []);
    const chartMax = Math.max(60, ...Object.values(results).map((result) => result.fps));

    return (
        <main className="performance-demo">
            <h1>真实 DOM、React 与 Canvas UI 性能对比</h1>
            <p>
                <a href="/performance.html">返回 Canvas 性能测试</a>
            </p>
            <p>相同的卡片数据、四列布局和滚动视口；每张卡片包含 10 个对应的逻辑节点。</p>
            <div className="performance-controls" aria-label="渲染方式">
                {(
                    [
                        ['dom', '真实 DOM：直接修改'],
                        ['react', 'React：虚拟 DOM'],
                        ['canvas', 'Canvas UI：ScrollView'],
                    ] as const
                ).map(([value, label]) => (
                    <button
                        key={value}
                        aria-pressed={renderer === value}
                        onClick={() => {
                            setRenderer(value);
                            reset();
                        }}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="performance-controls" aria-label="节点数量">
                {[1000, 10000].map((value) => (
                    <button
                        key={value}
                        aria-pressed={count === value}
                        onClick={() => {
                            setCount(value);
                            reset();
                            setResults({});
                        }}
                    >
                        {value.toLocaleString()} 个逻辑节点
                    </button>
                ))}
            </div>
            <div className="performance-controls" aria-label="更新模式">
                {(
                    [
                        ['idle', '静止'],
                        ['animate', '动画：移动第一个圆点'],
                    ] as const
                ).map(([value, label]) => (
                    <button
                        key={value}
                        aria-pressed={mode === value}
                        onClick={() => {
                            setMode(value);
                            reset();
                            setResults({});
                        }}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="performance-stats" aria-live="polite">
                <span>逻辑节点数：{count.toLocaleString()}</span>
                <span>帧率：{stats ? `${stats.fps.toFixed(1)} fps` : '采样中'}</span>
                <span>P95 帧间隔：{stats ? `${stats.p95.toFixed(1)} ms` : '采样中'}</span>
                <span>样本数：{stats?.samples ?? 0}</span>
            </div>
            <div className="compare-chart" aria-label="各渲染方式最近一次采样的帧率及 P95 帧间隔">
                {(
                    [
                        ['dom', '真实 DOM'],
                        ['react', 'React'],
                        ['canvas', 'Canvas UI'],
                    ] as const
                ).map(([value, label]) => {
                    const result = results[value];
                    return (
                        <div key={value} className="compare-chart-row" data-renderer={value}>
                            <span>{label}</span>
                            <div className="compare-chart-track" aria-hidden="true">
                                <div
                                    className="compare-chart-bar"
                                    style={{
                                        width: `${result ? (result.fps / chartMax) * 100 : 0}%`,
                                    }}
                                />
                            </div>
                            <span>
                                {result
                                    ? `${result.fps.toFixed(1)} fps / ${result.p95.toFixed(1)} ms`
                                    : '尚未采样'}
                            </span>
                        </div>
                    );
                })}
            </div>
            <p className="performance-note">
                同时只运行一种场景，切换时会重置滚动位置和未受控输入。三种方式都保留全部卡片；
                原生控件和 Canvas 控件外观及实现并非完全相同，逻辑节点数不等于 DOM 元素数。 真实 DOM
                直接更新圆点样式；React 每帧更新状态并重新协调卡片树；Canvas
                更新场景节点并按需绘制。这代表三种具体实现，而非所有 DOM、React 或 Canvas 应用。
                静止模式不会持续修改场景，帧间隔包括浏览器调度和其他工作，不等于绘制耗时。 React
                更新可能被合并或延后，回调频率不等于已提交的更新频率。
                图表保留当前节点数和模式下各场景最近一次的采样结果，并非同时测量。
                请保持页面可见，预热后重复测试，并用浏览器 Performance 面板分析。
            </p>
            {renderer === 'dom' && <NativeScene count={count} mode={mode} onFrame={onFrame} />}
            {renderer === 'react' && <ReactScene count={count} mode={mode} onFrame={onFrame} />}
            {renderer === 'canvas' && <CanvasScene count={count} mode={mode} onFrame={onFrame} />}
        </main>
    );
}

createRoot(document.getElementById('root')!).render(<PerformanceCompare />);
