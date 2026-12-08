import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Canvas,
    Circle,
    Rect,
    Text,
    GlassButton,
    message,
    GlassTabs,
    GlassCard,
    GlassSlider,
    GlassSwitch,
    GlassRadio,
    GlassCheckbox,
    GlassInput,
} from '../canvas-ui/react';
import './index.css';

function DemoApp() {
    const [count, setCount] = useState(0);
    const [volume, setVolume] = useState(40);
    const [dark, setDark] = useState(false);
    const [name, setName] = useState('canvas-ui');
    const performanceRef = useRef<HTMLSpanElement>(null);
    const performanceSamplesRef = useRef({
        lastReport: 0,
        durations: [] as number[],
        ratios: [] as number[],
        partialFrames: 0,
        totalFrames: 0,
    });

    const bg = dark ? '#1f1f1f' : '#ccc';
    const border = dark ? '#444' : '#e5e5e5';
    const fg = dark ? '#f5f5f5' : '#222';
    const muted = dark ? '#aaa' : '#666';

    return (
        <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 720 }}>
            <h1 style={{ marginBottom: 4 }}>Canvas UI · React Demo</h1>
            <p style={{ marginTop: 0, color: '#666' }}>
                Everything below is rendered onto a single HTML5 <code>&lt;canvas&gt;</code> by the
                engine — try the button, slider, switch and input.
            </p>
            <p style={{ marginTop: 0, color: '#666', fontSize: 12 }}>
                Render: <span ref={performanceRef}>warming up…</span>
            </p>
            <Canvas
                width={880}
                height={820}
                staticCache
                onFrame={(time, context) => {
                    const stats = context.renderStats;
                    if (!stats) return;
                    const samples = performanceSamplesRef.current;
                    samples.durations.push(stats.duration);
                    samples.ratios.push(stats.paintPixels / stats.canvasPixels);
                    samples.partialFrames += stats.mode === 'partial' ? 1 : 0;
                    samples.totalFrames++;
                    if (time - samples.lastReport < 500) return;
                    const durations = samples.durations.sort((a, b) => a - b);
                    const averageDuration =
                        durations.reduce((sum, value) => sum + value, 0) / durations.length;
                    const p95 =
                        durations[
                            Math.min(durations.length - 1, Math.floor(durations.length * 0.95))
                        ];
                    const averageRatio =
                        samples.ratios.reduce((sum, value) => sum + value, 0) /
                        samples.ratios.length;
                    if (performanceRef.current) {
                        performanceRef.current.textContent = `avg ${averageDuration.toFixed(2)}ms · P95 ${p95.toFixed(2)}ms · partial ${Math.round((samples.partialFrames / samples.totalFrames) * 100)}% · paint ${Math.round(averageRatio * 100)}%`;
                    }
                    samples.lastReport = time;
                    samples.durations = [];
                    samples.ratios = [];
                    samples.partialFrames = 0;
                    samples.totalFrames = 0;
                }}
                ariaLabel="React canvas demo"
                style={{ border: '1px solid #ddd', borderRadius: 12 }}
                className="brand"
            >
                <Rect
                    x={16}
                    y={16}
                    width={848}
                    height={788}
                    color={bg}
                    radius={12}
                    stroke={border}
                />
                <Text x={40} y={44} fontSize={24} color={fg} text={`Hello, ${name || 'world'}!`} />
                <Text
                    x={40}
                    y={82}
                    fontSize={14}
                    color={muted}
                    text={`Clicks: ${count}   ·   Volume: ${volume}`}
                />

                <Circle x={600} y={70} radius={30} color="red" />

                <GlassInput
                    x={40}
                    y={130}
                    width={280}
                    value={name}
                    onChange={setName}
                    placeholder="玻璃输入框"
                    ariaLabel="玻璃输入框"
                    clearable
                />

                <GlassButton
                    x={360}
                    y={128}
                    text="Click me"
                    onClick={() => setCount((c) => c + 1)}
                />
                <GlassSlider
                    x={40}
                    y={196}
                    width={280}
                    min={0}
                    max={100}
                    value={volume}
                    onChange={setVolume}
                    ariaLabel="玻璃滑块"
                />

                <GlassSwitch
                    x={40}
                    y={260}
                    checked={dark}
                    onChange={setDark}
                    ariaLabel="玻璃开关"
                />
                <Text x={96} y={264} fontSize={14} color={fg} text="Dark mode" />
                <GlassTabs
                    x={160}
                    y={284}
                    width={240}
                    defaultValue="week"
                    options={[
                        { label: '日', value: 'day' },
                        { label: '周', value: 'week' },
                        { label: '月', value: 'month' },
                    ]}
                />
                <GlassCard x={440} y={232} width={200} height={132}>
                    <Text x={18} y={24} text="玻璃卡片" fontSize={18} color={fg} />
                    <GlassButton
                        x={18}
                        y={58}
                        width={130}
                        text="试试点击"
                        onClick={() => {
                            message.info('卡片按钮');
                        }}
                    />
                </GlassCard>
                <GlassRadio
                    x={40}
                    y={390}
                    options={['单选一', '单选二', '单选三']}
                    defaultValue="单选一"
                    color={fg}
                    ariaLabel="玻璃单选框"
                />
                <GlassCheckbox
                    x={40}
                    y={440}
                    options={['多选一', '多选二', '多选三']}
                    defaultValue={['多选一']}
                    color={fg}
                    ariaLabel="玻璃多选框"
                />
            </Canvas>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <DemoApp />
    </StrictMode>,
);
