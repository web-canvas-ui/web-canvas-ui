import { StrictMode, useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Rect, CanvasView } from '../canvas-ui/react';
import type { CanvasHandle } from '../canvas-ui/react';
import * as echarts from 'echarts';

function DemoApp() {
    const canvasViewRef = useRef<CanvasHandle>(null);

    const [domPieCanvas, setDomPieCanvas] = useState<HTMLCanvasElement | null>(null);
    const myPieChartRef = useRef<echarts.ECharts | null>(null);
    const highlightedIndexRef = useRef<number | null>(null);

    const [domBarCanvas, setDomBarCanvas] = useState<HTMLCanvasElement | null>(null);
    const myBarChartRef = useRef<echarts.ECharts | null>(null);

    const pieCenter = [0.5, 0.6] as const;
    const pieRadius = 0.55;
    const pieData = [
        { value: 335, name: 'Direct access' },
        { value: 310, name: 'Email marketing' },
        { value: 234, name: 'Affiliate advertising' },
        { value: 135, name: 'Video advertising' },
        { value: 1548, name: 'Search engines' },
    ];
    const canvasWidth = 680;
    const canvasHeight = 340;
    let requestRender = () => {};

    useEffect(() => {
        requestRender = () => canvasViewRef.current?.requestRender();
        pieCreateCharts();
        barCreateCharts();
        return () => {
            myPieChartRef.current?.off('rendered', requestRender);
            myPieChartRef.current?.dispose();
            myPieChartRef.current = null;
            highlightedIndexRef.current = null;

            myBarChartRef.current?.off('rendered', requestRender);
            myBarChartRef.current?.dispose();
            myBarChartRef.current = null;
        };
    }, []);

    const pieDataIndexAt = (x: number, y: number, width: number, height: number): number | null => {
        const dx = x - width * pieCenter[0];
        const dy = y - height * pieCenter[1];
        const radius = (Math.min(width, height) * pieRadius) / 2;
        if (Math.hypot(dx, dy) > radius) return null;

        const total = pieData.reduce((sum, item) => sum + item.value, 0);
        const fullCircle = 2 * Math.PI;
        const angle = (Math.atan2(dy, dx) + Math.PI / 2 + fullCircle) % fullCircle;
        let endAngle = 0;
        for (let index = 0; index < pieData.length; index++) {
            endAngle += (pieData[index].value / total) * fullCircle;
            if (angle < endAngle) return index;
        }
        return null;
    };

    const pieCreateCharts = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const myChart = echarts.init(canvas, undefined, {
            width: canvas.width,
            height: canvas.height,
            devicePixelRatio: 1,
        });
        myPieChartRef.current = myChart;
        myChart.on('rendered', requestRender);
        myChart.setOption({
            title: {
                text: 'Pie Chart Highlight Example',
                left: 'center',
            },
            tooltip: {
                trigger: 'item',
                renderMode: 'richText',
                formatter: '{a}\n{b} : {c} ({d}%)',
            },
            legend: {
                orient: 'vertical',
                left: 'left',
                data: [
                    'Direct access',
                    'Email marketing',
                    'Affiliate advertising',
                    'Video advertising',
                    'Search engines',
                ],
            },
            series: [
                {
                    name: 'Source of visits',
                    type: 'pie',
                    radius: `${pieRadius * 100}%`,
                    center: pieCenter.map((value) => `${value * 100}%`),
                    startAngle: 90,
                    clockwise: true,
                    data: pieData,
                    emphasis: {
                        itemStyle: {
                            shadowBlur: 10,
                            shadowOffsetX: 0,
                            shadowColor: 'rgba(0, 0, 0, 0.5)',
                        },
                    },
                },
            ],
        });
        setDomPieCanvas(canvas);
    };

    const clearHighlight = () => {
        const chart = myPieChartRef.current;
        const index = highlightedIndexRef.current;
        if (!chart || index === null) return;
        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: index });
        chart.dispatchAction({ type: 'hideTip' });
        highlightedIndexRef.current = null;
    };

    const barCreateCharts = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const myChart = echarts.init(canvas, undefined, {
            width: canvas.width,
            height: canvas.height,
            devicePixelRatio: 1,
        });
        myBarChartRef.current = myChart;
        myChart.on('rendered', requestRender);
        myChart.setOption({
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            },
            tooltip: {
                trigger: 'item',
                renderMode: 'richText',
            },
            yAxis: {
                type: 'value',
            },
            series: [
                {
                    data: [120, 200, 150, 80, 70, 110, 130],
                    type: 'bar',
                },
            ],
        });
        setDomBarCanvas(canvas);
    };

    return (
        <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 720 }}>
            <h1 style={{ marginBottom: 4 }}>Canvas UI · React-ECharts-Demo</h1>
            <p style={{ marginTop: 0, color: '#666' }}>
                An ECharts chart rendered onto a single HTML5 <code>&lt;canvas&gt;</code> by the
                engine.
            </p>
            <div style={{ width: 680 }} onPointerLeave={clearHighlight}>
                <Canvas
                    ref={canvasViewRef}
                    width={680}
                    height={840}
                    ariaLabel="React canvas demo"
                    style={{ border: '1px solid #ddd', borderRadius: 12 }}
                    className="brand"
                    onEvent={(event) => {
                        if (event.type === 'pointermove' && event.target?.type !== 'canvasView') {
                            clearHighlight();
                        }
                    }}
                >
                    <Rect
                        x={16}
                        y={16}
                        width={648}
                        height={388}
                        radius={12}
                        color={'#fafafa'}
                        stroke={'#e5e5e5'}
                    />
                    {domPieCanvas && (
                        <CanvasView
                            x={20}
                            y={20}
                            source={domPieCanvas}
                            width={canvasWidth}
                            height={canvasHeight}
                            fit="contain"
                            onPointerEvent={(event) => {
                                const chart = myPieChartRef.current;
                                if (!chart) return;
                                if (event.type === 'pointercancel') {
                                    clearHighlight();
                                    return;
                                }
                                if (event.type !== 'pointermove') return;

                                const dataIndex = pieDataIndexAt(
                                    event.sourceX,
                                    event.sourceY,
                                    event.sourceWidth,
                                    event.sourceHeight,
                                );
                                if (dataIndex === highlightedIndexRef.current) return;
                                clearHighlight();
                                if (dataIndex === null) {
                                    return;
                                }
                                highlightedIndexRef.current = dataIndex;
                                chart.dispatchAction({
                                    type: 'highlight',
                                    seriesIndex: 0,
                                    dataIndex,
                                });
                                chart.dispatchAction({
                                    type: 'showTip',
                                    seriesIndex: 0,
                                    dataIndex,
                                });
                            }}
                        />
                    )}
                    <Rect
                        x={16}
                        y={420}
                        width={648}
                        height={388}
                        color={'#fafafa'}
                        radius={12}
                        stroke={'#e5e5e5'}
                    />
                    {domBarCanvas && (
                        <CanvasView
                            x={20}
                            y={424}
                            source={domBarCanvas}
                            width={canvasWidth}
                            height={canvasHeight}
                            fit="contain"
                            onPointerEvent={(event) => {
                                const chart = myBarChartRef.current;
                                if (!chart) return;
                                if (event.type === 'pointercancel') {
                                    // Cancel the previously highlighted graphic
                                    chart.dispatchAction({
                                        type: 'downplay',
                                        seriesIndex: 0,
                                        dataIndex: 1,
                                    });
                                    return;
                                }
                                if (event.type !== 'pointermove') return;
                                // Cancel the previously highlighted graphic
                                chart.dispatchAction({
                                    type: 'downplay',
                                    seriesIndex: 0,
                                    dataIndex: 1,
                                });
                                chart.dispatchAction({ type: 'hideTip' });
                                if (event.sourceX >= 185 && event.sourceX <= 235) {
                                    // Highlight the current graphic
                                    chart.dispatchAction({
                                        type: 'highlight',
                                        seriesIndex: 0,
                                        dataIndex: 1,
                                    });
                                    // Show tooltip
                                    chart.dispatchAction({
                                        type: 'showTip',
                                        seriesIndex: 0,
                                        dataIndex: 1,
                                    });
                                    return;
                                }
                            }}
                        />
                    )}
                </Canvas>
            </div>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <DemoApp />
    </StrictMode>,
);
