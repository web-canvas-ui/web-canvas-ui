import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Button,
    Canvas,
    Checkbox,
    Circle,
    Grid,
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

const COLUMNS = 25;
const ROWS = 40;
const CARD_SIZE = 400;
const CARD_SCALE = 0.125;
const CANVAS_WIDTH = COLUMNS * CARD_SIZE * CARD_SCALE;
const CANVAS_HEIGHT = ROWS * CARD_SIZE * CARD_SCALE;
const VIEWPORT_WIDTH = 1000;
const VIEWPORT_HEIGHT = 800;
const SCROLL_COLUMNS = VIEWPORT_WIDTH / (CARD_SIZE * 0.625);
const CARD_NODES = 10;
const CARD_COLORS = ['#f8fafc', '#eff6ff', '#f0fdfa', '#f5f3ff'];
const CHECKBOX_OPTIONS = ['订阅'];

type Mode = 'idle' | 'animate' | 'redraw';
type Layout = 'direct' | 'scrollview' | 'virtual-grid';

interface FrameStats {
    fps: number;
    p95: number;
    samples: number;
    mountedNodes: number;
}

function PerformanceDemo() {
    const [count, setCount] = useState(0);
    const [mode, setMode] = useState<Mode>('idle');
    const [layout, setLayout] = useState<Layout>('direct');
    const [stats, setStats] = useState<FrameStats | null>(null);
    const [staticCache, setStaticCache] = useState(true);
    const countRef = useRef(count);
    const modeRef = useRef(mode);
    const sampleRef = useRef<{ previous: number | null; intervals: number[] }>({
        previous: null,
        intervals: [],
    });

    useEffect(() => {
        const resetSamples = () => {
            sampleRef.current = { previous: null, intervals: [] };
            setStats(null);
        };
        document.addEventListener('visibilitychange', resetSamples);
        return () => document.removeEventListener('visibilitychange', resetSamples);
    }, []);

    const nodes = useMemo(
        () =>
            Array.from({ length: count / CARD_NODES }, (_, index) => (
                <Group
                    key={`card-${index}`}
                    x={
                        layout === 'virtual-grid'
                            ? 0
                            : (index % (layout === 'direct' ? COLUMNS : SCROLL_COLUMNS)) *
                              CARD_SIZE *
                              (layout === 'direct' ? CARD_SCALE : 0.625)
                    }
                    y={
                        layout === 'virtual-grid'
                            ? 0
                            : Math.floor(index / (layout === 'direct' ? COLUMNS : SCROLL_COLUMNS)) *
                              CARD_SIZE *
                              (layout === 'direct' ? CARD_SCALE : 0.625)
                    }
                    scaleX={layout === 'direct' ? CARD_SCALE : 0.625}
                    scaleY={layout === 'direct' ? CARD_SCALE : 0.625}
                >
                    <Rect
                        width={390}
                        height={390}
                        radius={12}
                        color={CARD_COLORS[index % CARD_COLORS.length]}
                        stroke="#cbd5e1"
                    />
                    <Text x={16} y={20} fontSize={20} text={`项目 ${index + 1}`} />
                    <Button x={16} y={58} width={132} height={38} text="查看" />
                    <Switch x={180} y={64} defaultChecked={index % 2 === 0} />
                    <Slider x={16} y={108} width={350} defaultValue={index % 101} />
                    <Progress x={16} y={165} width={350} height={16} value={index % 101} />
                    <Input x={16} y={215} width={350} placeholder="输入名称" />
                    <Checkbox x={16} y={275} options={CHECKBOX_OPTIONS} />
                    <Circle
                        key={`indicator-${index}`}
                        x={345}
                        y={30}
                        radius={10}
                        color={index === 0 ? '#f97316' : '#2563eb'}
                    />
                </Group>
            )),
        [count, layout],
    );

    const scene = useMemo(() => {
        if (layout === 'scrollview') {
            return (
                <ScrollView
                    width={VIEWPORT_WIDTH}
                    height={VIEWPORT_HEIGHT}
                    contentHeight={
                        Math.ceil(count / CARD_NODES / SCROLL_COLUMNS) * CARD_SIZE * 0.625
                    }
                >
                    {nodes}
                </ScrollView>
            );
        }
        if (layout === 'virtual-grid') {
            return (
                <Grid
                    width={VIEWPORT_WIDTH}
                    height={VIEWPORT_HEIGHT}
                    columns={SCROLL_COLUMNS}
                    cellWidth={CARD_SIZE * 0.625}
                    cellHeight={CARD_SIZE * 0.625}
                    virtual
                >
                    {nodes}
                </Grid>
            );
        }
        return nodes;
    }, [count, layout, nodes]);

    const onFrame = useCallback<CanvasFrameHandler>((time, frame) => {
        const sample = sampleRef.current;
        if (sample.previous !== null) {
            const interval = time - sample.previous;
            if (interval > 0) sample.intervals.push(interval);
        }
        sample.previous = time;
        const elapsed = sample.intervals.reduce((sum, interval) => sum + interval, 0);
        if (elapsed >= 1000) {
            const sorted = [...sample.intervals].sort((a, b) => a - b);
            let mountedCards = 0;
            for (let index = 0; index < countRef.current / CARD_NODES; index++) {
                if (frame.getNode(`indicator-${index}`)) mountedCards++;
            }
            setStats({
                fps: (sample.intervals.length * 1000) / elapsed,
                p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
                samples: sorted.length,
                mountedNodes: mountedCards * CARD_NODES,
            });
            sample.intervals = [];
        }

        if (countRef.current === 0) return;
        if (modeRef.current === 'animate') {
            frame.setNodeTransform('indicator-0', { x: 340 + (Math.sin(time / 300) + 1) * 5 });
        } else if (modeRef.current === 'redraw') {
            frame.requestRender();
        }
    }, []);

    const resetStats = () => {
        sampleRef.current = { previous: null, intervals: [] };
        setStats(null);
    };

    const changeCount = (next: number) => {
        countRef.current = next;
        setCount(next);
        resetStats();
    };

    const changeMode = (next: Mode) => {
        modeRef.current = next;
        setMode(next);
        resetStats();
    };

    const changeLayout = (next: Layout) => {
        setLayout(next);
        resetStats();
    };

    return (
        <main className="performance-demo">
            <h1>Canvas 渲染性能测试</h1>
            <p>
                <a href="/performance-compare.html">对比真实 DOM、React 与 Canvas UI</a>
            </p>
            <p>
                每张混合卡片包含 Group、Rect、Text、Button、Switch、Slider、Progress、Input、
                Checkbox 和 Circle，共 10 个节点；除第一张卡片的橙色圆点外，其余节点均保持静态。
            </p>
            <div className="performance-controls" aria-label="节点数量">
                <button onClick={() => changeCount(1000)}>生成 1,000 个</button>
                <button onClick={() => changeCount(10000)}>生成 10,000 个</button>
                <button onClick={() => changeCount(0)}>清空</button>
            </div>
            <div className="performance-controls" aria-label="场景布局">
                <button aria-pressed={layout === 'direct'} onClick={() => changeLayout('direct')}>
                    原始场景
                </button>
                <button
                    aria-pressed={layout === 'scrollview'}
                    onClick={() => changeLayout('scrollview')}
                >
                    ScrollView：保留全部节点
                </button>
                <button
                    aria-pressed={layout === 'virtual-grid'}
                    onClick={() => changeLayout('virtual-grid')}
                >
                    Grid：虚拟列表
                </button>
            </div>
            <div className="performance-controls" aria-label="重绘模式">
                <button aria-pressed={mode === 'idle'} onClick={() => changeMode('idle')}>
                    静止
                </button>
                <button aria-pressed={mode === 'animate'} onClick={() => changeMode('animate')}>
                    动画：仅移动 1 个节点
                </button>
                <button aria-pressed={mode === 'redraw'} onClick={() => changeMode('redraw')}>
                    每帧请求重绘
                </button>
            </div>
            <label>
                <input
                    type="checkbox"
                    checked={staticCache}
                    disabled={layout !== 'direct'}
                    onChange={(event) => {
                        setStaticCache(event.target.checked);
                        resetStats();
                    }}
                />
                启用静态层缓存
                {layout !== 'direct' && '（当前容器不支持顶层静态层缓存）'}
            </label>
            <div className="performance-stats" aria-live="polite">
                <span>数据节点数：{count.toLocaleString()}</span>
                <span>
                    已挂载卡片节点：{stats ? stats.mountedNodes.toLocaleString() : '采样中'}
                </span>
                <span>帧回调频率：{stats ? `${stats.fps.toFixed(1)} fps` : '采样中'}</span>
                <span>P95 帧间隔：{stats ? `${stats.p95.toFixed(1)} ms` : '采样中'}</span>
                <span>样本数：{stats?.samples ?? 0}</span>
            </div>
            <p className="performance-note">
                ScrollView 和虚拟 Grid 使用相同的四列布局，可在画布内滚轮滚动。虚拟 Grid
                仅挂载可视区域附近的卡片，离开虚拟窗口的未受控输入等状态会丢失，首张卡片卸载后动画暂停。
                切换场景布局会重置滚动位置和卡片的未受控状态。
                已挂载数量每秒通过节点索引采样，不包含容器和根节点。
                两种容器不使用顶层静态层缓存；虚拟 Grid 的独立缓存会被每帧请求重绘清除。
                帧间隔包含浏览器调度和其他工作，不等于单次绘制耗时。静止模式下引擎仍有帧回调，但不会持续重绘；
                后台标签页可能被浏览器限速。对比时请保持页面可见，并使用浏览器 Performance
                面板分析。
            </p>
            <div className="performance-canvas">
                <div
                    style={{
                        width: layout === 'direct' ? CANVAS_WIDTH : (VIEWPORT_WIDTH + 2),
                        height: layout === 'direct' ? CANVAS_HEIGHT : (VIEWPORT_HEIGHT + 2),
                        overflow: 'hidden',
                    }}
                >
                    <Canvas
                        key={layout}
                        width={ layout === 'direct' ? CANVAS_WIDTH : (VIEWPORT_WIDTH + 2)}
                        height={ layout === 'direct' ? CANVAS_HEIGHT : (VIEWPORT_HEIGHT + 2)}
                        ariaLabel="混合组件性能测试画布"
                        staticCache={staticCache}
                        onFrame={onFrame}
                    >
                        {scene}
                    </Canvas>
                </div>
            </div>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(<PerformanceDemo />);
