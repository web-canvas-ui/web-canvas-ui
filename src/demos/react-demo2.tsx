import { StrictMode, useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Canvas,
    Group,
    Stack,
    Flex,
    Input,
    InputNumber,
    Rect,
    Text,
    Slider,
    Textarea,
    Switch,
    Button,
    Grid,
    GridItem,
    Collapse,
    CollapseItem,
    Tabs,
    TabItem,
    Progress,
    Image,
    DatePicker,
    Radio,
    Checkbox,
    Upload,
    Carousel,
    CarouselItem,
    CustomDraw,
    Icon,
    Circle,
    Video,
    Dialog,
    Dropdown,
    Popover,
    PopoverContent,
    Tooltip,
    Alert,
    Menu,
    Table,
    ScrollView,
    Pagination,
    Counter,
    GlassButton,
    GlassTabs,
    GlassCard,
    GlassSlider,
    GlassSwitch,
    GlassRadio,
    GlassCheckbox,
    GlassInput,
} from '../canvas-ui/react';
import { createCarouselController, message } from '../canvas-ui/apis';
import type { CustomDrawClickEvent, TableColumn, TableRow } from '../canvas-ui/react';
import './index.css';
import videoSrc from '../assets/test.mp4?url';
const TOTAL_ROWS = 500;
const GUIDE_SPACING = 50;

const COLUMNS: TableColumn[] = [
    { key: 'id', title: 'ID', width: 60, headerAlign: 'center' },
    { key: 'name', title: 'Name', width: 180 },
    { key: 'email', title: 'Email', width: 220 },
    { key: 'role', title: 'Role', width: 120, headerAlign: 'right' },
    // { key: 'status', title: 'Status', width: 100 },
    {
        key: 'status',
        title: 'Action',
        width: 90,
        renderCell: (_value, row) => (
            <Group x={8} y={4}>
                <Button
                    width={64}
                    height={32}
                    text={_value == null ? 'View' : String(_value)}
                    ariaLabel={`View user ${String(row.id)}`}
                    onClick={() => console.log('View user:', _value, row)}
                />
            </Group>
        ),
    },
];
const ROLES = ['Admin', 'User', 'Editor', 'Viewer', 'Moderator'];
const STATUSES = ['Active', 'Pending', 'Inactive', 'Banned'];
function generateData(count: number): TableRow[] {
    return Array.from({ length: count }, (_, i) => ({
        key: String(i + 1),
        id: i + 1,
        name: `User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        role: ROLES[Math.floor(Math.random() * ROLES.length)],
        status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
    }));
}

function DemoApp() {
    const carouselController = useMemo(createCarouselController, []);
    const [count, setCount] = useState(0);
    const [volume, setVolume] = useState(40);
    const [dark, setDark] = useState(false);
    const [name, setName] = useState('canvas-ui');
    const [data, setData] = useState<{ id: number; name: string; value: number }[]>([]);
    const [paused, setPaused] = useState(true);
    const [open, setOpen] = useState(false);
    const [dropdownData] = useState<string[]>([
        'Apple',
        'Banana',
        'Cherry',
        'Date',
        'Elderberry',
        'Fig',
        'Grape',
        'Honeydew',
        'Indian Fig',
        'Jackfruit',
        'Kiwi',
        'Lemon',
        'Mango',
        'Nectarine',
        'Orange',
        'Papaya',
        'Quince',
        'Raspberry',
        'Strawberry',
        'Tangerine',
        'Ugli Fruit',
        'Vanilla Bean',
        'Watermelon',
        'Xigua',
        'Yellow Passion Fruit',
        'Zucchini',
    ]);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [quantity, setQuantity] = useState<number | null>(2);
    const [stackHorizontal, setStackHorizontal] = useState(false);
    const [flexNarrow, setFlexNarrow] = useState(false);
    const [showGridGuides, setShowGridGuides] = useState(false);
    const [showComponentBounds, setShowComponentBounds] = useState(false);
    const [scrollTop, setScrollTop] = useState(0);

    const performanceRef = useRef<HTMLSpanElement>(null);
    const performanceSamplesRef = useRef({
        lastReport: 0,
        durations: [] as number[],
        ratios: [] as number[],
        partialFrames: 0,
        totalFrames: 0,
        lastRenderId: 0,
    });

    const bg = dark ? '#1f1f1f' : '#fafafa';
    const border = dark ? '#444' : '#e5e5e5';
    const fg = dark ? '#f5f5f5' : '#222';
    const muted = dark ? '#aaa' : '#666';
    const width = 1200;
    const height = 6200;
    const [theme, setTheme] = useState('theme-blue');
    const [span2Width, setSpan2Width] = useState(100);
    const [radioValue, setRadioValue] = useState('Medium');
    const [checkboxValues, setCheckboxValues] = useState<string[]>(['SMS']);
    const grid = useMemo(
        () => (
            <Grid
                x={760}
                y={280}
                columns={3}
                width={395}
                height={300}
                cellHeight={150}
                gap={8}
                virtual
            >
                <GridItem columnSpan={2} backgroundColor={'#ccc'}>
                    <Rect width={span2Width} height={40} color="red" />
                    <Text y={6} width={span2Width} text="跨两列的内容组" />
                    <Text y={24} textAlign={'center'} width={span2Width} text="跨两列的内容组" />
                </GridItem>
                <GridItem backgroundColor={'#ddd'}>
                    <Rect width={80} height={40} color="#d5e5ff" />
                    <Text
                        y={6}
                        text="1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组"
                    />
                </GridItem>
                {data.map((item) => (
                    <GridItem key={item.id} backgroundColor={'#ddd'}>
                        <Rect width={80} height={40} color="#d5e5ff" />
                        <Text y={6} text={item.name} />
                    </GridItem>
                ))}
            </Grid>
        ),
        [data, span2Width],
    );
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [tableData] = useState(() => generateData(TOTAL_ROWS));
    const [filter] = useState('');
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const [borderWidth] = useState(1);
    const [showRowBorder] = useState(false);
    const [showVerticalBorder] = useState(true);
    const filteredData = useMemo(() => {
        let result = tableData;
        if (filter) {
            const f = filter.toLowerCase();
            result = result.filter(
                (row) =>
                    String(row.name).toLowerCase().includes(f) ||
                    String(row.email).toLowerCase().includes(f) ||
                    String(row.role).toLowerCase().includes(f) ||
                    String(row.status).toLowerCase().includes(f),
            );
        }
        return result;
    }, [tableData, filter]);
    const totalWidth = COLUMNS.reduce((sum, c) => sum + c.width, 0) + 56; // + selection column

    const items = [
        {
            key: 'docs',
            label: '文档',
            icon: 'folder',
            children: [
                { key: 'intro', label: '简介' },
                {
                    key: 'components',
                    label: '组件',
                    children: [{ key: 'input', label: 'Input' }],
                },
            ],
        },
        {
            key: 'sub1',
            label: 'Navigation One',
            children: [
                {
                    key: 'g1',
                    label: 'Item 1',
                    type: 'group',
                    icon: 'folder',
                    children: [
                        { key: '1', label: 'Option 1' },
                        { key: '2', label: 'Option 2' },
                    ],
                },
                {
                    key: 'g2',
                    label: 'Item 2',
                    type: 'group',
                    children: [
                        { key: '3', label: 'Option 3' },
                        { key: '4', label: 'Option 4' },
                    ],
                },
            ],
        },
    ];

    const getGridItemWidth = ({
        width,
        columns,
        gap,
        columnSpan,
    }: {
        width: number;
        columns: number;
        gap: number;
        columnSpan: number;
    }) => {
        const cellWidth = (width - gap * (columns - 1)) / columns;
        return cellWidth * columnSpan + gap * (columnSpan - 1);
    };

    useEffect(() => {
        const w = getGridItemWidth({ width: 395, columns: 3, gap: 8, columnSpan: 2 });
        setSpan2Width(w);
        const array = [];
        for (let i = 0; i < 10000; i++) {
            array.push({
                id: i,
                name: `Item ${i}`,
                value: Math.floor(Math.random() * 100),
            });
        }
        setData(array);
    }, []);
    const onBtnClick = () => {
        setOpen(!open);
    };

    const onCanvasEvent = (event: CustomDrawClickEvent) => {
        console.log('Canvas event:', event);
    };
    const handleFiles = (files: File[]) => {
        console.log('Selected files:', files);
    };
    const setActiveIndex = (index: number) => {
        console.log('Active carousel index:', index);
    };

    const onThemeClick = (bool: boolean) => {
        setTheme(bool ? 'dark' : 'theme-light');
        setDark(bool);
    };

    return (
        <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <h1 style={{ marginBottom: 4 }}>Canvas UI · React Demo</h1>
                <label
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#475569',
                        fontSize: 12,
                        cursor: 'pointer',
                    }}
                >
                    <input
                        type="checkbox"
                        checked={showGridGuides}
                        onChange={(event) => setShowGridGuides(event.target.checked)}
                    />
                    显示对齐辅助线（每格 {GUIDE_SPACING}px）
                </label>
                <label
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#475569',
                        fontSize: 12,
                        cursor: 'pointer',
                    }}
                >
                    <input
                        type="checkbox"
                        checked={showComponentBounds}
                        onChange={(event) => setShowComponentBounds(event.target.checked)}
                    />
                    显示组件边框和尺寸
                </label>
            </div>
            <p style={{ marginTop: 0, color: '#666' }}>
                Everything below is rendered onto a single HTML5 <code>&lt;canvas&gt;</code> by the
                engine — try the button, slider, switch and input.
            </p>
            <p
                style={{
                    marginTop: 0,
                    color: '#333',
                    fontSize: 12,
                    position: 'fixed',
                    top: 140,
                    right: 50,
                    zIndex: 1000,
                }}
            >
                Render: <span ref={performanceRef}>warming up…</span>
            </p>
            <Canvas
                width={width}
                height={height}
                staticCache
                accessibility={false}
                touchEnabled={true}
                onFrame={(time, context) => {
                    const stats = context.renderStats;
                    const samples = performanceSamplesRef.current;
                    if (stats?.renderId !== undefined && stats.renderId !== samples.lastRenderId) {
                        samples.lastRenderId = stats.renderId;
                        samples.durations.push(stats.duration);
                        samples.ratios.push(stats.paintPixels / stats.canvasPixels);
                        samples.partialFrames += stats.mode === 'partial' ? 1 : 0;
                        samples.totalFrames++;
                    }
                    if (time - samples.lastReport < 500) return;
                    if (!samples.totalFrames) {
                        if (performanceRef.current)
                            performanceRef.current.textContent = 'idle · 0 renders';
                        samples.lastReport = time;
                        return;
                    }
                    const durations = samples.durations.sort((a, b) => a - b);
                    const averageDuration =
                        durations.reduce((sum, value) => sum + value, 0) / durations.length;
                    const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
                    const averageRatio =
                        samples.ratios.reduce((sum, value) => sum + value, 0) /
                        samples.ratios.length;
                    if (performanceRef.current) {
                        performanceRef.current.textContent = `${samples.totalFrames} renders · avg ${averageDuration.toFixed(2)}ms · P95 ${p95.toFixed(2)}ms · partial ${Math.round((samples.partialFrames / samples.totalFrames) * 100)}% · paint ${Math.round(averageRatio * 100)}%`;
                    }
                    samples.lastReport = time;
                    samples.durations = [];
                    samples.ratios = [];
                    samples.partialFrames = 0;
                    samples.totalFrames = 0;
                }}
                ariaLabel="React canvas demo"
                showGridGuides={showGridGuides}
                showComponentBounds={showComponentBounds}
                style={{ border: '1px solid #ddd', borderRadius: 12 }}
                className={`${theme} theme-purple`}
            >
                <Group x={16} y={16}>
                    <Rect
                        width={width - 32}
                        height={height - 32}
                        color={bg}
                        radius={12}
                        stroke={border}
                    />
                    <Text
                        x={40}
                        y={44}
                        fontSize={24}
                        width={250}
                        maxLines={1}
                        color={fg}
                        text={`${name || 'world'}!`}
                    />
                    <Text
                        x={40}
                        y={82}
                        fontSize={14}
                        color={muted}
                        text={`Clicks: ${count}   ·   Volume: ${volume}`}
                    />
                    <Text x={40} y={104} text="Underline" textDecoration="underline" />
                    <Text x={140} y={104} text="Strikethrough" textDecoration="line-through" />
                    <Text x={250} y={104} text="Overline" textDecoration="overline" />

                    <Input
                        x={40}
                        y={130}
                        width={280}
                        placeholder="Type a name…"
                        value={name}
                        onChange={setName}
                        color={'#ff0000'}
                        clearable
                    />
                    <Button
                        x={360}
                        y={128}
                        text="Click me"
                        onClick={() => setCount((c) => c + 1)}
                    />
                    <Counter
                        x={540}
                        y={128}
                        min={0}
                        max={10}
                        value={count}
                        onChange={setCount}
                    />
                    <Slider
                        x={40}
                        y={196}
                        width={280}
                        min={0}
                        max={100}
                        value={volume}
                        onChange={setVolume}
                    />

                    <Switch x={40} y={260} checked={dark} onChange={onThemeClick} />
                    <Text x={96} y={264} fontSize={14} color={fg} text="Dark mode" />

                    <Circle x={96} y={364} radius={30} color="#1677ff" />
                    <Button x={150} y={364} onClick={onBtnClick}>
                        弹窗
                    </Button>
                    <Dialog
                        open={open}
                        width={320}
                        closeOnBackdrop={false}
                        onConfirm={onBtnClick}
                        onCancel={() => setOpen(false)}
                    >
                        <Text width={340} text={'This action cannot be undone.'}></Text>
                        <Input
                            y={60}
                            width={280}
                            placeholder="Type a name…"
                            value={name}
                            onChange={setName}
                            color={'#333'}
                        />
                    </Dialog>
                    <Tabs
                        x={16}
                        y={424}
                        width={320}
                        height={180}
                        defaultActiveKey="profile"
                        indicatorWidth={80}
                    >
                        <TabItem id="profile" title="Profile" icon="user">
                            <Text x={12} y={12} text="Profile content" />
                        </TabItem>
                        <TabItem id="settings" title="Settings" icon="settings">
                            <Text x={12} y={12} text="Settings content" />
                            <Input x={12} y={20} placeholder="姓名" />
                        </TabItem>
                    </Tabs>
                    <Textarea
                        x={16}
                        y={524}
                        fontSize={24}
                        width={280}
                        rows={2}
                        value={name}
                        onChange={setName}
                    />
                    <Dropdown
                        x={16}
                        y={624}
                        options={dropdownData}
                        searchable
                        clearable
                        maxVisibleOptions={4}
                    />
                    <Popover
                        open={popoverOpen}
                        x={20}
                        y={680}
                        trigger="click"
                        onOpenChange={(open) => console.log(open)}
                    >
                        <Button text="Popover" onClick={() => setPopoverOpen(true)} />
                        <PopoverContent width={340} height={120}>
                            <Input x={12} y={12} width={216} placeholder="姓名" />
                            <Button
                                x={12}
                                y={60}
                                text="确认"
                                onClick={() => setPopoverOpen(false)}
                            />
                        </PopoverContent>
                    </Popover>
                    <DatePicker x={150} y={680} visible={true} onChange={(date) => console.log(date)} />
                    <Tooltip x={200} y={740} text="保存当前修改">
                        <Button text="Tooltip" />
                    </Tooltip>
                    <Alert x={20} y={800} title="信息提示" type="info" />
                    <Alert
                        x={20}
                        y={850}
                        title="保存成功"
                        type="success"
                        closable
                        closeLabel="关闭成功提示"
                    />
                    <Alert x={20} y={900} title="请注意" type="warning" />
                    <Alert
                        x={20}
                        y={950}
                        title="保存失败"
                        description="请检查输入后重试。"
                        type="error"
                        closable
                        closeLabel="关闭错误提示"
                    />
                    <InputNumber
                        x={20}
                        y={1030}
                        width={200}
                        ariaLabel="数量"
                        min={0}
                        max={10}
                        step={0.5}
                        value={quantity}
                        onChange={setQuantity}
                    />
                    <Text x={20} y={1075} color={fg} text={`数量：${quantity ?? '未填写'}`} />
                </Group>
                <Rect
                    x={16}
                    y={1120}
                    width={1368}
                    height={1100}
                    color={dark ? '#242424' : '#ffffff'}
                    radius={16}
                    stroke={border}
                />
                <Text x={44} y={1144} fontSize={18} color={fg} text="展示、轮播与滚动" />
                <Group x={-381} y={1120}>
                    <Progress x={425} y={50} value={56} borderRadius={0} showText />
                    <Progress x={425} y={90} value={56} width={120} borderRadius={0} showText type="circle" />
                    <Stack x={881} y={130} direction="horizontal" gap={12}>
                    <Image
                        src={'https://picsum.photos/id/123/220/100'}
                        width={100}
                        height={100}
                        objectFit='contain'
                    />
                    <Image
                        src={'https://picsum.photos/id/123/220/100'}
                        width={100}
                        height={100}
                        objectFit='cover'
                    />
                    <Image
                        src={'https://picsum.photos/id/123/220/100'}
                        width={100}
                        height={100}
                        objectFit='fill'
                    />
                    <Image
                        src={'https://picsum.photos/id/123/220/100'}
                        width={100}
                        height={100}
                        objectFit='none'
                    />
                    <Image
                        src={'https://picsum.photos/id/123/220/100'}
                        width={100}
                        height={100}
                        objectFit='scale-down'
                    />
                    </Stack>
                    <Flex x={425} y={240} width={320} wrap>
                        <Collapse width={320} defaultActiveKeys={['details']} accordion>
                            <CollapseItem id="details" title="Details" height={72}>
                                <Text x={12} y={8} text="Panel content" />
                                <Input x={12} y={24} placeholder="姓名" />
                            </CollapseItem>
                            <CollapseItem id="more" title="More">
                                <Input x={12} y={8} placeholder="姓名" />
                            </CollapseItem>
                            <CollapseItem id="more2" title="More2" height={72}>
                                <Input x={12} y={8} placeholder="姓名2" />
                            </CollapseItem>
                        </Collapse>
                        <Radio
                            y={40}
                            options={['Small', 'Medium', 'Large', 'Large2', 'Large3']}
                            value={radioValue}
                            onChange={setRadioValue}
                        />
                        <Checkbox
                            y={60}
                            options={['Email', 'SMS', 'SMS2', 'SMS3']}
                            value={checkboxValues}
                            onChange={setCheckboxValues}
                        />
                    </Flex>
                    <Upload
                        x={881}
                        y={240}
                        height={60}
                        accept="image/*"
                        icon={'search'}
                        text={'上传'}
                        multiple
                        onChange={(files) => handleFiles(files)}
                    />
                    <Carousel
                        x={425}
                        y={650}
                        width={320}
                        height={180}
                        vertical
                        controller={carouselController}
                        onChange={setActiveIndex}
                        autoplay={false}
                        showArrows={false}
                    >
                        <CarouselItem>
                            <Image
                                width={320}
                                height={180}
                                src="https://picsum.photos/id/1/200/300"
                                objectFit="cover"
                            />
                        </CarouselItem>
                        <CarouselItem>
                            <Image
                                width={320}
                                height={180}
                                src="https://picsum.photos/id/11/200/300"
                                objectFit="cover"
                            />
                        </CarouselItem>
                    </Carousel>
                    <Button
                        x={425}
                        y={840}
                        width={72}
                        text="上一张"
                        onClick={carouselController.previous}
                    />
                    <Button
                        x={505}
                        y={840}
                        width={72}
                        text="下一张"
                        onClick={carouselController.next}
                    />
                    <Button
                        x={705}
                        y={840}
                        text="滚动位置"
                        onClick={() => setScrollTop(6909)}
                    />
                    <ScrollView
                        x={831}
                        y={650}
                        width={280}
                        height={380}
                        scrollTop={scrollTop}
                        scrollDuration={1000}
                        showScrollbar={true}
                        scrollbarWidth={10}
                        scrollbarThumbColor="red"
                        scrollbarTrackColor={{
                            type: 'linear',
                            direction: 'vertical',
                            stops: [
                                { offset: 0, color: '#333' },
                                { offset: 1, color: '#1677ff' },
                            ],
                        }}
                        scrollbarRadius={5}
                        scrollbarThumbInset={2}
                        onScroll={(top) => console.log(top)}
                    >
                        <Text x={12} y={12} text="联系方式" />
                        <Input x={12} y={60} placeholder="姓名" />
                        <Input x={12} y={100} placeholder="邮箱" />
                        <Stack x={12} y={140} gap={24}>
                            {filteredData.map((_, index) => (
                                <Input key={index} placeholder={`邮箱${index + 1}`} />
                            ))}
                        </Stack>
                    </ScrollView>
                </Group>
                <Rect
                    x={16}
                    y={2260}
                    width={1368}
                    height={1450}
                    color={dark ? '#242424' : '#ffffff'}
                    radius={16}
                    stroke={border}
                />
                <Text x={44} y={2284} fontSize={18} color={fg} text="布局、绘制与媒体" />
                <Group x={-716} y={2260}>
                    <CustomDraw
                        x={825}
                        y={24}
                        key={'custom-draw'}
                        width={160}
                        height={100}
                        onClick={onCanvasEvent}
                        draw={(ctx, { width, height }) => {
                            ctx.strokeStyle = '#1668dc';
                            ctx.lineWidth = 3;
                            ctx.beginPath();
                            ctx.moveTo(0, 0);
                            ctx.lineTo(width, height);
                            ctx.stroke();
                        }}
                    />
                    <Icon name="home" x={825} y={104} size={24} variant="solid" color="#1677ff" />
                    <Icon name="heart" x={945} y={224} variant="solid" color="#e74c3c" />
                    {grid}
                    <Video
                        x={760}
                        y={590}
                        src={videoSrc}
                        width={320}
                        height={180}
                        objectFit="cover"
                        paused={paused}
                        onPausedChange={setPaused}
                        controls
                        muted={false}
                        controlsOnHover
                        loop
                    />
                    <Button x={1080} y={590} width={100} onClick={() => setPaused((p) => !p)}>
                        {paused ? '播放' : '暂停'}
                    </Button>
                    <Video
                        x={760}
                        y={790}
                        src={videoSrc}
                        width={320}
                        height={180}
                        objectFit="cover"
                        loop
                    />
                    <Stack
                        x={1100}
                        y={1020}
                        direction={stackHorizontal ? 'horizontal' : 'vertical'}
                        gap={12}
                        align="center"
                    >
                        <Text color={fg} text="Stack 自动排列" />
                        <Input width={180} placeholder="在 Stack 中输入" />
                        <Button
                            text={stackHorizontal ? '切换纵向' : '切换横向'}
                            onClick={() => setStackHorizontal((value) => !value)}
                        />
                    </Stack>
                    <Button
                        x={1100}
                        y={1190}
                        width={160}
                        text={flexNarrow ? '加宽 Flex' : '缩窄 Flex'}
                        onClick={() => setFlexNarrow((value) => !value)}
                    />
                    <Flex
                        x={1100}
                        y={1240}
                        width={flexNarrow ? 220 : 360}
                        align="center"
                        gap={10}
                        wrap
                    >
                        <Input flexGrow={1} flexShrink={1} placeholder="Flex 搜索" />
                        <Button width={80} text="搜索" onClick={() => message.info('搜索')} />
                        <Button width={80} text="筛选" onClick={() => message.info('筛选')} />
                        <Flex width={360} gap={10} align="center" wrap>
                            <Input
                                width={100}
                                flexGrow={1}
                                flexShrink={1}
                                placeholder="Flex 搜索2"
                            />
                            <Button width={80} text="搜索2" onClick={() => message.info('搜索2')} />
                            <Button width={80}>筛选2</Button>
                        </Flex>
                    </Flex>
                </Group>
                <Rect
                    x={16}
                    y={3740}
                    width={1368}
                    height={1020}
                    color={dark ? '#242424' : '#ffffff'}
                    radius={16}
                    stroke={border}
                />
                <Text x={44} y={3764} fontSize={18} color={fg} text="导航与数据" />
                <Group x={24} y={2660}>
                    <Menu
                        x={20}
                        y={1140}
                        width={240}
                        height={320}
                        items={items}
                        defaultExpandedKeys={['docs', 'components']}
                        defaultSelectedKey="input"
                        onSelect={(key) => console.log(key)}
                    />
                </Group>
                ;
                <Group x={-200} y={2360}>
                    <Table
                        x={570}
                        y={1440}
                        width={totalWidth}
                        height={520}
                        columns={COLUMNS}
                        rows={filteredData}
                        selectable
                        selectedRowKeys={selectedKeys}
                        onSelectionChange={setSelectedKeys}
                        emptyText="No matching users"
                        borderWidth={borderWidth}
                        showRowBorder={showRowBorder}
                        showVerticalBorder={showVerticalBorder}
                    />
                    <Pagination
                        x={570}
                        y={1880}
                        total={100}
                        current={page}
                        pageSize={pageSize}
                        onChange={(newPage) => setPage(newPage)}
                        onPageSizeChange={(newPageSize) => setPageSize(newPageSize)}
                    />
                </Group>
                {/* Glass Components Demo Section */}
                <Rect
                    x={16}
                    y={4800}
                    width={1368}
                    height={900}
                    color={dark ? '#242424' : '#ffffff'}
                    radius={16}
                    stroke={border}
                />
                <Group x={28} y={3320}>
                    <Circle x={42} y={1744} radius={32} color={dark ? '#32487a' : '#95baff'} />
                    <Circle x={105} y={1725} radius={30} color={dark ? '#265954' : '#85e1ce'} />

                    <Circle x={42} y={1944} radius={32} color={dark ? '#32487a' : '#95baff'} />
                    <Circle x={205} y={1944} radius={30} color={dark ? '#265954' : '#85e1ce'} />

                    <Circle x={68} y={2050} radius={61} color={dark ? '#32487a' : '#a9c4ff'} />
                    <Circle x={155} y={2072} radius={59} color={dark ? '#704870' : '#f5abd3'} />
                    <Circle x={210} y={2020} radius={40} color={dark ? '#265954' : '#88dece'} />
                    <Stack x={16} y={1480} gap={24}>
                        <Text fontSize={20} color={fg} text="Glass Components" />
                        <Text fontSize={14} color={muted} text="玻璃态组件演示" />
                        <Circle radius={30} color="red" />
                        <GlassInput
                            width={280}
                            value={name}
                            onChange={setName}
                            placeholder="玻璃输入框"
                            ariaLabel="玻璃输入框"
                            borderRadius={16}
                            clearable
                            gradient={{ from: '#80caff55', to: '#ff008866' }}
                        />
                        <GlassButton text="Click me" onClick={() => setCount((c) => c + 1)} frosted />
                        <GlassSlider
                            width={280}
                            min={0}
                            max={100}
                            value={volume}
                            onChange={setVolume}
                            ariaLabel="玻璃滑块"
                        />
                        <GlassSwitch checked={dark} onChange={onThemeClick} ariaLabel="玻璃开关" />
                        <Text fontSize={14} color={fg} text="Dark mode" />
                        <GlassTabs
                            width={240}
                            defaultValue="week"
                            options={[
                                { label: '日', value: 'day', icon: 'sun' },
                                { label: '周', value: 'week', icon: 'calendar' },
                                { label: '月', value: 'month', icon: 'moon' },
                            ]}
                        />
                        <GlassCard width={200} height={132} frosted>
                            <Text x={18} y={24} text="玻璃卡片" fontSize={18} color={fg} />
                            <GlassButton
                                x={18}
                                y={48}
                                width={130}
                                text="试试点击"
                                onClick={() => {
                                    message.info('卡片按钮');
                                }}
                            />
                        </GlassCard>
                        <GlassRadio
                            options={['单选一', '单选二', '单选三']}
                            defaultValue="单选一"
                            color={fg}
                            ariaLabel="玻璃单选框"
                            gradient={{ from: '#80caff55', to: '#ff008866' }}
                        />
                        <GlassCheckbox
                            options={['多选一', '多选二', '多选三']}
                            defaultValue={['多选一']}
                            color={fg}
                            ariaLabel="玻璃多选框"
                            gradient={{ from: '#80caff55', to: '#ff008866' }}
                        />
                    </Stack>
                </Group>
            </Canvas>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <DemoApp />
    </StrictMode>,
);
