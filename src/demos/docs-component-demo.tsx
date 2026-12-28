import { useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Alert,
    Button,
    GlassButton,
    GlassTabs,
    GlassCard,
    GlassSlider,
    GlassSwitch,
    GlassRadio,
    GlassCheckbox,
    GlassInput,
    Canvas,
    CanvasView,
    Carousel,
    CarouselItem,
    Checkbox,
    Circle,
    Collapse,
    CollapseItem,
    Counter,
    CustomDraw,
    DatePicker,
    Dialog,
    Dropdown,
    Flex,
    Form,
    FormItem,
    Grid,
    GridItem,
    Group,
    Icon,
    Image,
    Input,
    InputNumber,
    Menu,
    Pagination,
    Popover,
    PopoverContent,
    Progress,
    Radio,
    Rect,
    ScrollView,
    Slider,
    Stack,
    Switch,
    Table,
    Tabs,
    TabItem,
    Text,
    Textarea,
    Tooltip,
    Upload,
    Video,
} from '../canvas-ui/react';
import { message } from '../canvas-ui/apis';
import { ICON_NAMES } from '../canvas-ui/components/Icon';
import type { IconName, IconVariant } from '../canvas-ui/react';

type Language = 'en' | 'zh-CN';

const CANVAS_WIDTH = 640;
const ICON_COLUMNS = Math.max(4, Math.floor((CANVAS_WIDTH - 28) / 64));
const ICON_CELL_WIDTH = (CANVAS_WIDTH - 28) / ICON_COLUMNS;
const ICON_CELL_HEIGHT = 48;
const ICON_HEADER_HEIGHT = 58;
const ICON_CANVAS_HEIGHT =
    ICON_HEADER_HEIGHT + Math.ceil(ICON_NAMES.length / ICON_COLUMNS) * ICON_CELL_HEIGHT + 8;

const imageSource = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#d8eaff"/><stop offset="1" stop-color="#b6d2ff"/></linearGradient></defs><rect width="320" height="160" rx="14" fill="url(#g)"/><circle cx="242" cy="50" r="22" fill="#ffd166"/><path d="M0 130 82 66l54 45 38-31 80 50v30H0z" fill="#69a9e8"/><path d="m140 160 78-74 102 73v1z" fill="#397fc4"/></svg>',
)}`;

function getDemoScale(mount: HTMLElement, canvasWidth: number): number {
    const style = getComputedStyle(mount);
    const padding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
    return Math.max(0, Math.min(1, (mount.clientWidth - padding) / canvasWidth));
}

function ComponentScene({
    component,
    lang,
    mount,
}: {
    component: string;
    lang: Language;
    mount: HTMLElement;
}) {
    const canvasWidth = component === 'showcase' || component === 'canvas' ? 680 : CANVAS_WIDTH;
    const canvasHeight =
        component === 'showcase'
            ? 320
            : component === 'icon'
              ? ICON_CANVAS_HEIGHT
              : component === 'glass-button'
                ? 300
                : component === 'canvas'
                  ? 320
                  : component === 'grid' || component === 'grid-item'
                    ? 400
                    : component === 'stack' || component === 'flex'
                      ? 280
                      : component === 'button'
                        ? 220
                        : 200;
    const [count, setCount] = useState(0);
    const [input, setInput] = useState(lang === 'zh-CN' ? '你好，Canvas' : 'Hello, Canvas');
    const [number, setNumber] = useState<number | null>(3);
    const [counterValue, setCounterValue] = useState(3);
    const [selected, setSelected] = useState('React');
    const [glassTab, setGlassTab] = useState('week');
    const [frosted, setFrosted] = useState(false);
    const [layoutDirection, setLayoutDirection] = useState<'horizontal' | 'vertical'>('horizontal');
    const [menuSelectedKey, setMenuSelectedKey] = useState('input');
    const [checked, setChecked] = useState<string[]>(['Canvas']);
    const [enabled, setEnabled] = useState(true);
    const [range, setRange] = useState(42);
    const [page, setPage] = useState(1);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [canvasReady, setCanvasReady] = useState(false);
    const [sourceCanvas] = useState(() => document.createElement('canvas'));
    const [videoDraft, setVideoDraft] = useState('');
    const [videoSource, setVideoSource] = useState('');
    const [videoError, setVideoError] = useState(false);
    const [iconVariant, setIconVariant] = useState<IconVariant>('outline');
    const [selectedIcon, setSelectedIcon] = useState<IconName | null>(null);
    const [glassImageSource, setGlassImageSource] = useState('');
    const [demoScale, setDemoScale] = useState(() => getDemoScale(mount, canvasWidth));
    const isChinese = lang === 'zh-CN';
    const label = (en: string, zh: string) => (isChinese ? zh : en);
    const directionToggleLabel =
        layoutDirection === 'horizontal'
            ? label('Switch to vertical', '切换为纵向')
            : label('Switch to horizontal', '切换为横向');
    const glassDemoBackground = (
        <>
            <Rect x={16} y={12} width={608} height={176} radius={16} color="#edf3fb" />
            <Circle x={76} y={58} radius={58} color="#68b7f7" />
            <Circle x={535} y={52} radius={72} color="#aa92ed" />
            <Circle x={500} y={150} radius={46} color="#ff9e80" />
            <Circle x={154} y={160} radius={34} color="#58ceb0" />
        </>
    );

    useEffect(() => {
        if (component !== 'glass-button') return;
        const image = new window.Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 160;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('GlassButton demo could not rasterize its image.');
            context.drawImage(image, 0, 0);
            setGlassImageSource(canvas.toDataURL('image/png'));
        };
        image.onerror = () => {
            throw new Error('GlassButton demo image could not be loaded.');
        };
        image.src = imageSource;
        return () => {
            image.onload = null;
            image.onerror = null;
        };
    }, [component]);

    useEffect(() => {
        const observer = new ResizeObserver(() => setDemoScale(getDemoScale(mount, canvasWidth)));
        observer.observe(mount);
        return () => observer.disconnect();
    }, [canvasWidth, mount]);

    useEffect(() => {
        if (component !== 'canvas-view') return;
        sourceCanvas.width = 240;
        sourceCanvas.height = 120;
        const context = sourceCanvas.getContext('2d');
        if (!context) throw new Error('CanvasView demo could not create a 2D context.');
        const gradient = context.createLinearGradient(0, 0, 240, 120);
        gradient.addColorStop(0, '#d8eaff');
        gradient.addColorStop(1, '#86b8f5');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 240, 120);
        context.fillStyle = '#145ac1';
        context.font = 'bold 18px sans-serif';
        context.fillText('CanvasView', 68, 66);
        setCanvasReady(true);
    }, [component, sourceCanvas]);

    const formExample = (
        <Form
            x={16}
            y={12}
            initialValues={{ email: '', role: 'Individual' }}
            onSubmit={(values, errors) => {
                if (errors) return;
                message.success(
                    label(
                        `Submitted ${String(values.email || 'your form')}`,
                        `已提交 ${String(values.email || '表单')}`,
                    ),
                );
            }}
        >
            <FormItem
                x={0}
                y={0}
                name="email"
                rules={[{ required: true, message: label('Enter an email', '请输入邮箱') }]}
            >
                <Text text={label('Email', '邮箱')} />
                <Input y={23} width={280} placeholder="name@example.com" />
            </FormItem>
            <FormItem x={0} y={82} name="role">
                <Radio y={4} options={['Individual', 'Team']} />
            </FormItem>
            <Button x={0} y={130} text={label('Submit', '提交')} formAction="submit" />
        </Form>
    );

    let scene: ReactNode;
    switch (component) {
        case 'showcase':
        case 'canvas':
            scene = (
                <Group x={18} y={16}>
                    <Rect width={644} height={286} color="#f7faff" radius={16} stroke="#dce7f5" />
                    <Text
                        x={28}
                        y={24}
                        text={label('A shared Canvas 2D engine', '共享的 Canvas 2D 引擎')}
                        fontSize={20}
                        color="#172b4d"
                    />
                    <Text
                        x={28}
                        y={58}
                        text={label(
                            'Try the controls — every element below is a real component.',
                            '试试这些控件：每个元素都是真实组件。',
                        )}
                        color="#60718a"
                    />
                    <Input
                        x={28}
                        y={104}
                        width={260}
                        value={input}
                        onChange={setInput}
                        placeholder={label('Type something…', '输入一些内容…')}
                    />
                    <Button
                        x={308}
                        y={103}
                        width={142}
                        text={label(`Clicked ${count}`, `已点击 ${count} 次`)}
                        onClick={() => setCount((value) => value + 1)}
                    />
                    <Switch x={28} y={168} checked={enabled} onChange={setEnabled} />
                    <Text
                        x={86}
                        y={171}
                        text={label('Interactive state', '交互状态')}
                        color="#334155"
                    />
                    <Progress x={28} y={220} width={260} value={range} showText />
                    <Slider x={328} y={210} width={260} value={range} onChange={setRange} />
                </Group>
            );
            break;
        case 'group':
            scene = (
                <Group x={20} y={24}>
                    <Rect width={600} height={130} color="#f7faff" radius={12} stroke="#dce7f5" />
                    <Text
                        x={18}
                        y={18}
                        text={label(
                            'A Group keeps related nodes together.',
                            'Group 将相关节点组合在一起。',
                        )}
                    />
                    <Circle x={22} y={72} radius={18} color="#1677ff" />
                    <Button
                        x={70}
                        y={58}
                        text={label('Action', '操作')}
                        onClick={() => setCount((value) => value + 1)}
                    />
                    <Text
                        x={220}
                        y={69}
                        text={label(`Action count: ${count}`, `操作次数：${count}`)}
                    />
                </Group>
            );
            break;
        case 'stack':
            scene = (
                <>
                    <Button
                        x={24}
                        y={16}
                        text={directionToggleLabel}
                        onClick={() =>
                            setLayoutDirection((direction) =>
                                direction === 'horizontal' ? 'vertical' : 'horizontal',
                            )
                        }
                    />
                    <Stack x={24} y={66} direction={layoutDirection} gap={16} align="center">
                        <Text text={label('Search', '搜索')} />
                        <Input
                            width={230}
                            placeholder={label('Search components', '搜索组件')}
                            value={input}
                            onChange={setInput}
                        />
                        <Button
                            text={label('Go', '查询')}
                            onClick={() => setCount((value) => value + 1)}
                        />
                    </Stack>
                </>
            );
            break;
        case 'flex':
            scene = (
                <>
                    <Button
                        x={24}
                        y={16}
                        text={directionToggleLabel}
                        onClick={() =>
                            setLayoutDirection((direction) =>
                                direction === 'horizontal' ? 'vertical' : 'horizontal',
                            )
                        }
                    />
                    <Flex
                        x={24}
                        y={66}
                        width={590}
                        height={layoutDirection === 'vertical' ? 170 : undefined}
                        direction={layoutDirection}
                        gap={12}
                        wrap={layoutDirection === 'horizontal'}
                    >
                        <Input
                            width={220}
                            placeholder={label('Flexible input', '自适应输入框')}
                            flexGrow={layoutDirection === 'horizontal' ? 1 : 0}
                            value={input}
                            onChange={setInput}
                        />
                        <Button
                            text={label('Search', '搜索')}
                            onClick={() => setCount((value) => value + 1)}
                        />
                        <Button
                            text={label('Filter', '筛选')}
                            backgroundColor="#fff"
                            fontColor="#145ac1"
                            borderColor="#b9cff0"
                        />
                    </Flex>
                </>
            );
            break;
        case 'scroll-view':
            scene = (
                <ScrollView x={24} y={20} width={560} height={150}>
                    <Text
                        x={12}
                        y={10}
                        text={label('Scroll inside this viewport', '在此视口内滚动')}
                        fontSize={17}
                    />
                    <Input x={12} y={50} width={260} placeholder={label('Name', '姓名')} />
                    <Text x={12} y={116} text={label('More content below', '下方还有内容')} />
                    <Button x={12} y={164} text={label('Continue', '继续')} />
                </ScrollView>
            );
            break;
        case 'grid':
        case 'grid-item':
            scene = (
                <Grid x={24} y={20} columns={3} width={570} cellHeight={110} gap={10}>
                    {['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((item) => (
                        <GridItem
                            key={item}
                            backgroundColor="#f0f6ff"
                            columnSpan={item === 'One' ? 2 : 1}
                        >
                            <Rect x={8} y={10} width={80} height={34} color="#d5e5ff" radius={6} />
                            <Text x={8} y={58} text={label(item, `项目 ${item}`)} color="#145ac1" />
                        </GridItem>
                    ))}
                </Grid>
            );
            break;
        case 'rect':
            scene = (
                <>
                    <Rect
                        x={30}
                        y={32}
                        width={180}
                        height={96}
                        color="#dceaff"
                        radius={16}
                        stroke="#8db7ec"
                    />
                    <Rect x={240} y={32} width={180} height={96} color="#1677ff" radius={16} />
                    <Text
                        x={450}
                        y={72}
                        text={label('Canvas shapes', 'Canvas 图形')}
                        color="#334155"
                    />
                </>
            );
            break;
        case 'circle':
            scene = (
                <>
                    <Circle x={62} y={45} radius={28} color="#1677ff" />
                    <Circle x={142} y={45} radius={28} color="#51b89b" />
                    <Circle x={222} y={45} radius={28} color="#f2b84b" />
                    <Text
                        x={286}
                        y={55}
                        text={label(
                            'Vector shapes, rendered on Canvas',
                            '绘制在 Canvas 上的矢量图形',
                        )}
                    />
                </>
            );
            break;
        case 'text':
            scene = (
                <>
                    <Text
                        x={26}
                        y={26}
                        text={label('Typography on Canvas', 'Canvas 上的文字')}
                        fontSize={28}
                        color="#172b4d"
                    />
                    <Text
                        x={28}
                        y={78}
                        text={label(
                            'Resize, align, wrap and style text with familiar props.',
                            '使用熟悉的属性调整文字大小、对齐、换行和样式。',
                        )}
                        fontSize={16}
                        color="#60718a"
                    />
                </>
            );
            break;
        case 'form':
        case 'form-item':
            scene = formExample;
            break;
        case 'input':
            scene = (
                <Input
                    x={24}
                    y={34}
                    width={340}
                    value={input}
                    onChange={setInput}
                    clearable
                    placeholder={label('Type to edit', '输入以编辑')}
                />
            );
            break;
        case 'input-number':
            scene = (
                <>
                    <InputNumber
                        x={24}
                        y={32}
                        width={220}
                        min={0}
                        max={10}
                        step={0.5}
                        value={number}
                        onChange={setNumber}
                    />
                    <Text
                        x={270}
                        y={44}
                        text={label(
                            `Current value: ${number ?? 'empty'}`,
                            `当前值：${number ?? '空'}`,
                        )}
                    />
                </>
            );
            break;
        case 'textarea':
            scene = (
                <Textarea
                    x={24}
                    y={22}
                    width={420}
                    rows={3}
                    value={input}
                    onChange={setInput}
                    placeholder={label('Write a note…', '写点内容…')}
                />
            );
            break;
        case 'date-picker':
            scene = <DatePicker x={24} y={32} />;
            break;
        case 'choice':
            scene = (
                <>
                    <Radio
                        x={24}
                        y={24}
                        options={['React', 'Vue', 'Svelte']}
                        value={selected}
                        onChange={setSelected}
                    />
                    <Checkbox
                        x={300}
                        y={24}
                        options={['Canvas', 'Worker']}
                        value={checked}
                        onChange={setChecked}
                    />
                </>
            );
            break;
        case 'dropdown':
            scene = (
                <Dropdown
                    x={24}
                    y={24}
                    width={260}
                    options={['React', 'Vue', 'Svelte', 'Angular']}
                    searchable
                    clearable
                />
            );
            break;
        case 'slider':
            scene = (
                <>
                    <Slider x={24} y={42} width={420} value={range} onChange={setRange} />
                    <Text x={470} y={36} text={`${range}%`} />
                </>
            );
            break;
        case 'switch':
            scene = (
                <>
                    <Switch
                        x={24}
                        y={34}
                        width={44}
                        height={24}
                        checked={enabled}
                        onChange={setEnabled}
                    />
                    <Switch
                        x={24}
                        y={82}
                        width={72}
                        height={40}
                        checked={!enabled}
                        onChange={setEnabled}
                    />
                    <Text
                        x={86}
                        y={38}
                        text={enabled ? label('Enabled', '已开启') : label('Disabled', '已关闭')}
                    />
                    <Text x={108} y={90} text={label('Large switch', '大尺寸开关')} />
                </>
            );
            break;
        case 'counter':
            scene = (
                <>
                    <Text
                        x={24}
                        y={30}
                        text={label('Quantity', '数量')}
                        fontSize={16}
                        color="#60718a"
                    />
                    <Counter
                        x={24}
                        y={64}
                        value={counterValue}
                        min={0}
                        max={10}
                        borderRadius={6}
                        onChange={setCounterValue}
                    />
                    <Text
                        x={152}
                        y={80}
                        text={label(`Current value: ${counterValue}`, `当前数值：${counterValue}`)}
                    />
                </>
            );
            break;
        case 'button':
            scene = (
                <>
                    <Rect
                        x={16}
                        y={12}
                        width={608}
                        height={196}
                        radius={16}
                        color="#f7faff"
                        stroke="#dce7f5"
                    />
                    <Text
                        x={40}
                        y={34}
                        text={label('Choose an action', '选择一个操作')}
                        fontSize={18}
                        color="#172b4d"
                    />
                    <Text
                        x={40}
                        y={64}
                        text={label(
                            'Primary actions stand out; secondary actions stay quiet.',
                            '主要操作更突出，次要操作保持克制。',
                        )}
                        fontSize={13}
                        color="#60718a"
                    />
                    <Button
                        x={40}
                        y={92}
                        width={160}
                        text={label(`Clicked ${count}`, `已点击 ${count} 次`)}
                        onClick={() => setCount((value) => value + 1)}
                    />
                    <Button
                        x={216}
                        y={92}
                        width={150}
                        text={label('Secondary', '次要按钮')}
                        backgroundColor="#fff"
                        fontColor="#145ac1"
                        borderColor="#b9cff0"
                    />
                    <Button x={382} y={92} width={150} text={label('Disabled', '禁用')} disabled />
                    <Text
                        x={40}
                        y={150}
                        text={label('Theme palettes', '主题色板')}
                        fontSize={12}
                        color="#60718a"
                    />
                    <Rect x={142} y={148} width={72} height={26} radius={13} color="#1668dc" />
                    <Rect x={222} y={148} width={72} height={26} radius={13} color="#389e0d" />
                    <Rect x={302} y={148} width={72} height={26} radius={13} color="#722ed1" />
                    <Rect x={382} y={148} width={72} height={26} radius={13} color="#d46b08" />
                    <Rect x={462} y={148} width={72} height={26} radius={13} color="#cf1322" />
                    <Text x={142} y={178} text="Blue  #1668dc" fontSize={10} color="#60718a" />
                    <Text x={222} y={178} text="Green  #389e0d" fontSize={10} color="#60718a" />
                    <Text x={302} y={178} text="Purple  #722ed1" fontSize={10} color="#60718a" />
                    <Text x={382} y={178} text="Orange  #d46b08" fontSize={10} color="#60718a" />
                    <Text x={462} y={178} text="Red  #cf1322" fontSize={10} color="#60718a" />
                </>
            );
            break;
        case 'glass-button':
            scene = (
                <>
                    <Rect x={16} y={12} width={608} height={276} radius={16} color="#edf3fb" />
                    <Circle x={82} y={82} radius={66} color="#68b7f7" />
                    <Circle x={525} y={76} radius={82} color="#aa92ed" />
                    <Circle x={510} y={230} radius={62} color="#ff9e80" />
                    <Rect x={206} y={42} width={220} height={74} radius={18} color="#58ceb0" />
                    <GlassButton
                        x={40}
                        y={60}
                        width={170}
                        height={48}
                        text={label(`Clicked ${count}`, `已点击 ${count} 次`)}
                        onClick={() => setCount((value) => value + 1)}
                    />
                    <GlassButton
                        x={230}
                        y={60}
                        width={150}
                        height={48}
                        text={label('Save', '保存')}
                        onClick={() => setCount((value) => value + 1)}
                    />
                    <GlassButton
                        x={400}
                        y={60}
                        width={180}
                        height={48}
                        disabled
                        text={label('Disabled', '已禁用')}
                    />
                    <Text
                        x={40}
                        y={144}
                        text={label('Transparent glass over shapes', '形状背景透过透明玻璃')}
                        color="#334155"
                    />
                    {glassImageSource && (
                        <Image
                            x={32}
                            y={174}
                            src={glassImageSource}
                            width={576}
                            height={96}
                            objectFit="cover"
                        />
                    )}
                    <GlassButton
                        x={120}
                        y={194}
                        width={190}
                        height={56}
                        text={label('Glass over image', '图片上的透明玻璃')}
                    />
                    <GlassButton
                        x={350}
                        y={194}
                        width={180}
                        height={56}
                        text={label('Edge magnification', '边缘放大变形')}
                    />
                </>
            );
            break;
        case 'glass-tabs':
            scene = (
                <>
                    {glassDemoBackground}
                    <GlassTabs
                        x={72}
                        y={65}
                        width={480}
                        height={48}
                        ariaLabel={label('Time range', '时间范围')}
                        options={[
                            { label: label('Day', '日'), value: 'day' },
                            { label: label('Week', '周'), value: 'week' },
                            { label: label('Month', '月'), value: 'month' },
                        ]}
                        value={glassTab}
                        onChange={setGlassTab}
                    />
                </>
            );
            break;
        case 'glass-card':
            scene = (
                <>
                    {glassDemoBackground}
                    <Button
                        x={24}
                        y={30}
                        width={140}
                        text={
                            frosted
                                ? label('Frosted: on', '毛玻璃：开')
                                : label('Frosted: off', '毛玻璃：关')
                        }
                        onClick={() => setFrosted((value) => !value)}
                    />
                    <GlassCard
                        x={180}
                        y={30}
                        width={280}
                        height={140}
                        frosted={frosted}
                        gradient={{ from: '#9dcaff55', to: '#eea6db66' }}
                    >
                        <Text x={22} y={30} text={label('Glass card', '玻璃卡片')} fontSize={20} />
                        <Text
                            x={22}
                            y={58}
                            text={label('A glass container', '透明玻璃容器')}
                            fontSize={13}
                        />
                        <Button
                            x={22}
                            y={82}
                            width={120}
                            text={label('Clicks', '点击次数') + `: ${count}`}
                            onClick={() => setCount((value) => value + 1)}
                        />
                    </GlassCard>
                </>
            );
            break;
        case 'glass-slider':
            scene = (
                <>
                    {glassDemoBackground}
                    <GlassSlider
                        x={72}
                        y={78}
                        width={400}
                        height={36}
                        min={0}
                        max={100}
                        value={range}
                        onChange={setRange}
                        ariaLabel={label('Volume', '音量')}
                    />
                    <Text x={495} y={86} text={`${range}%`} color="#334155" />
                </>
            );
            break;
        case 'glass-switch':
            scene = (
                <>
                    {glassDemoBackground}
                    <GlassSwitch
                        x={200}
                        y={78}
                        width={72}
                        height={40}
                        checked={enabled}
                        onChange={setEnabled}
                        ariaLabel={label('Glass switch', '玻璃开关')}
                    />
                    <Text
                        x={300}
                        y={88}
                        text={enabled ? label('On', '已开启') : label('Off', '已关闭')}
                    />
                </>
            );
            break;
        case 'glass-radio':
        case 'glass-checkbox':
            scene = (
                <>
                    {glassDemoBackground}
                    {component === 'glass-radio' ? (
                        <GlassRadio
                            x={60}
                            y={80}
                            options={['React', 'Vue', 'Svelte']}
                            value={selected}
                            onChange={setSelected}
                            ariaLabel={label('Framework', '框架')}
                        />
                    ) : (
                        <GlassCheckbox
                            x={60}
                            y={80}
                            options={['Canvas', 'React', 'Vue']}
                            value={checked}
                            onChange={setChecked}
                            ariaLabel={label('Features', '功能')}
                        />
                    )}
                </>
            );
            break;
        case 'glass-input':
            scene = (
                <>
                    {glassDemoBackground}
                    <GlassInput
                        x={72}
                        y={78}
                        width={400}
                        placeholder={label('Enter text', '请输入文字')}
                        value={input}
                        onChange={setInput}
                        ariaLabel={label('Glass input', '玻璃输入框')}
                        clearable
                    />
                </>
            );
            break;
        case 'upload':
            scene = (
                <Upload
                    x={24}
                    y={28}
                    width={180}
                    height={48}
                    accept="image/*"
                    text={label('Choose image', '选择图片')}
                    onChange={(files) => setCount(files.length)}
                />
            );
            break;
        case 'image': {
            const objectFits = ['contain', 'cover', 'fill', 'none', 'scale-down'] as const;
            const smallImageSource = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40" viewBox="0 0 320 160"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#d8eaff"/><stop offset="1" stop-color="#b6d2ff"/></linearGradient></defs><rect width="320" height="160" rx="14" fill="url(#g)"/><circle cx="242" cy="50" r="22" fill="#ffd166"/><path d="M0 130 82 66l54 45 38-31 80 50v30H0z" fill="#69a9e8"/><path d="m140 160 78-74 102 73v1z" fill="#397fc4"/></svg>',
            )}`;
            scene = (
                <>
                    <Text
                        x={24}
                        y={12}
                        fontSize={14}
                        color="#334155"
                        text={label('objectFit comparison', 'objectFit 效果对比')}
                    />
                    {objectFits.map((objectFit, index) => (
                        <Group key={objectFit} x={24 + index * 120} y={36}>
                            <Rect
                                width={104}
                                height={104}
                                radius={8}
                                color="#eef3fa"
                                stroke="#cbd5e1"
                            />
                            <Image
                                src={objectFit === 'scale-down' ? smallImageSource : imageSource}
                                width={104}
                                height={104}
                                objectFit={objectFit}
                            />
                            <Text y={110} fontSize={11} color="#334155" text={objectFit} />
                        </Group>
                    ))}
                    <Text
                        x={24}
                        y={176}
                        fontSize={11}
                        color="#475569"
                        text={label(
                            'scale-down keeps the smaller source at its natural size.',
                            'scale-down 不会放大小于显示区域的原图。',
                        )}
                    />
                </>
            );
            break;
        }
        case 'video':
            scene = (
                <>
                    <Input
                        x={24}
                        y={16}
                        width={390}
                        value={videoDraft}
                        onChange={setVideoDraft}
                        placeholder={label('Paste a video URL', '粘贴视频 URL')}
                    />
                    <Button
                        x={430}
                        y={16}
                        width={100}
                        text={label('Load video', '加载视频')}
                        onClick={() => {
                            setVideoError(false);
                            setVideoSource(videoDraft);
                        }}
                    />
                    {videoSource ? (
                        <>
                            <Video
                                x={24}
                                y={66}
                                src={videoSource}
                                width={320}
                                height={116}
                                muted
                                loop
                                controls
                                onError={() => setVideoError(true)}
                            />
                            {videoError ? (
                                <Text
                                    x={360}
                                    y={84}
                                    width={240}
                                    text={label(
                                        'Video could not load. Check the URL and CORS access.',
                                        '视频无法加载，请检查 URL 和 CORS 设置。',
                                    )}
                                    color="#b42318"
                                />
                            ) : null}
                        </>
                    ) : (
                        <Text
                            x={24}
                            y={82}
                            width={560}
                            text={label(
                                'Enter a same-origin or CORS-enabled URL to try the Video component.',
                                '输入同源或允许 CORS 的 URL，体验 Video 组件。',
                            )}
                            color="#60718a"
                        />
                    )}
                </>
            );
            break;
        case 'icon':
            scene = (
                <>
                    <Button
                        x={14}
                        y={10}
                        width={110}
                        height={36}
                        text={label('Outline', '线框')}
                        backgroundColor={iconVariant === 'outline' ? '#1677ff' : '#fff'}
                        fontColor={iconVariant === 'outline' ? '#fff' : '#145ac1'}
                        borderColor={iconVariant === 'outline' ? undefined : '#b9cff0'}
                        onClick={() => setIconVariant('outline')}
                    />
                    <Button
                        x={132}
                        y={10}
                        width={110}
                        height={36}
                        text={label('Solid', '实心')}
                        backgroundColor={iconVariant === 'solid' ? '#1677ff' : '#fff'}
                        fontColor={iconVariant === 'solid' ? '#fff' : '#145ac1'}
                        borderColor={iconVariant === 'solid' ? undefined : '#b9cff0'}
                        onClick={() => setIconVariant('solid')}
                    />
                    <Text
                        x={260}
                        y={20}
                        width={360}
                        fontSize={13}
                        color="#60718a"
                        text={
                            selectedIcon
                                ? `${label('Selected', '已选择')}: ${selectedIcon}`
                                : label(
                                      `${ICON_NAMES.length} icons — click one to inspect`,
                                      `共 ${ICON_NAMES.length} 个图标 — 点击查看名称`,
                                  )
                        }
                    />
                    {ICON_NAMES.map((name, index) => {
                        const column = index % ICON_COLUMNS;
                        const row = Math.floor(index / ICON_COLUMNS);
                        const cellX = 14 + column * ICON_CELL_WIDTH;
                        const cellY = ICON_HEADER_HEIGHT + row * ICON_CELL_HEIGHT;
                        const color = selectedIcon === name ? '#1677ff' : '#344054';
                        return (
                            <Group key={name} x={cellX} y={cellY}>
                                <Icon
                                    x={(ICON_CELL_WIDTH - 24) / 2}
                                    y={2}
                                    name={name}
                                    size={24}
                                    variant={iconVariant}
                                    color={color}
                                    onClick={() => setSelectedIcon(name)}
                                />
                                <Text
                                    x={0}
                                    y={30}
                                    width={ICON_CELL_WIDTH}
                                    text={name}
                                    fontSize={9}
                                    color={color}
                                    textAlign="center"
                                    onClick={() => setSelectedIcon(name)}
                                />
                            </Group>
                        );
                    })}
                </>
            );
            break;
        case 'progress':
            scene = (
                <>
                    <Progress x={24} y={42} width={280} value={range} showText />
                    <Slider x={24} y={92} width={280} value={range} onChange={setRange} />
                    <Progress x={410} y={24} type="circle" value={range} showText />
                </>
            );
            break;
        case 'menu':
            scene = (
                <>
                    <Menu
                        x={20}
                        y={10}
                        width={260}
                        height={180}
                        ariaLabel={label('Documentation menu', '文档菜单')}
                        defaultExpandedKeys={['docs', 'components', 'forms']}
                        selectedKey={menuSelectedKey}
                        onSelect={setMenuSelectedKey}
                        items={[
                            {
                                key: 'docs',
                                label: label('Documentation', '文档'),
                                children: [
                                    { key: 'overview', label: label('Overview', '概览') },
                                    {
                                        key: 'components',
                                        label: label('Components', '组件'),
                                        children: [
                                            {
                                                key: 'forms',
                                                label: label('Forms', '表单'),
                                                children: [
                                                    { key: 'input', label: 'Input' },
                                                    { key: 'dropdown', label: 'Dropdown' },
                                                ],
                                            },
                                            { key: 'layout', label: label('Layout', '布局') },
                                        ],
                                    },
                                ],
                            },
                            { key: 'about', label: label('About', '关于') },
                        ]}
                    />
                    <Text
                        x={310}
                        y={28}
                        width={280}
                        text={`${label('Selected', '已选择')}: ${menuSelectedKey}`}
                        color="#60718a"
                    />
                </>
            );
            break;
        case 'table':
            scene = (
                <Table
                    x={20}
                    y={14}
                    width={480}
                    height={160}
                    columns={[
                        { key: 'name', title: label('Name', '名称'), width: 220 },
                        { key: 'status', title: label('Status', '状态'), width: 140 },
                        { key: 'score', title: label('Score', '分数'), width: 100 },
                    ]}
                    rows={[
                        { key: 'a', name: 'Canvas UI', status: label('Ready', '就绪'), score: 98 },
                        {
                            key: 'b',
                            name: 'Components',
                            status: label('Active', '运行中'),
                            score: 92,
                        },
                    ]}
                    selectable
                />
            );
            break;
        case 'pagination':
            scene = (
                <>
                    <Text x={24} y={24} text={label(`Page ${page} of 5`, `第 ${page} / 5 页`)} />
                    <Pagination
                        x={24}
                        y={72}
                        total={50}
                        current={page}
                        pageSize={10}
                        onChange={setPage}
                    />
                </>
            );
            break;
        case 'alert':
            scene = (
                <Alert
                    x={24}
                    y={30}
                    width={460}
                    type="success"
                    title={label('Changes saved', '更改已保存')}
                    description={label('Your settings are up to date.', '设置已更新。')}
                    closable
                />
            );
            break;
        case 'message':
            scene = (
                <Button
                    x={24}
                    y={30}
                    text={label('Show success message', '显示成功消息')}
                    onClick={() => {
                        message.success(label('Saved successfully', '保存成功'));
                    }}
                />
            );
            break;
        case 'carousel':
        case 'carousel-item':
            scene = (
                <Carousel x={24} y={12} width={340} height={160} autoplay={false}>
                    <CarouselItem>
                        <Rect width={340} height={160} color="#eaf3ff" />
                        <Text
                            x={22}
                            y={56}
                            text={label('Slide one', '幻灯片一')}
                            fontSize={22}
                            color="#145ac1"
                        />
                    </CarouselItem>
                    <CarouselItem>
                        <Rect width={340} height={160} color="#e6f7f2" />
                        <Text
                            x={22}
                            y={56}
                            text={label('Slide two', '幻灯片二')}
                            fontSize={22}
                            color="#13795b"
                        />
                    </CarouselItem>
                </Carousel>
            );
            break;
        case 'tabs':
        case 'tab-item':
            scene = (
                <Tabs x={20} y={12} width={420} height={170} defaultActiveKey="overview">
                    <TabItem id="overview" title={label('Overview', '概览')}>
                        <Text
                            x={16}
                            y={16}
                            text={label('A live Canvas tab panel.', 'Canvas 标签面板实时切换。')}
                        />
                    </TabItem>
                    <TabItem id="details" title={label('Details', '详情')}>
                        <Text
                            x={16}
                            y={16}
                            text={label(
                                'Each tab owns its Canvas subtree.',
                                '每个标签页都拥有自己的 Canvas 子树。',
                            )}
                        />
                    </TabItem>
                </Tabs>
            );
            break;
        case 'collapse':
        case 'collapse-item':
            scene = (
                <Collapse x={24} y={12} width={420} defaultActiveKeys={['first']}>
                    <CollapseItem
                        id="first"
                        title={label('What is Canvas UI?', '什么是 Canvas UI？')}
                        height={70}
                    >
                        <Text
                            x={12}
                            y={10}
                            text={label(
                                'One engine shared by four framework adapters.',
                                '一个引擎由四种框架适配器共享。',
                            )}
                        />
                    </CollapseItem>
                    <CollapseItem
                        id="second"
                        title={label('Can I interact with it?', '可以交互吗？')}
                        height={70}
                    >
                        <Text
                            x={12}
                            y={10}
                            text={label(
                                'Yes — try the controls in these examples.',
                                '可以，试试这些示例中的控件。',
                            )}
                        />
                    </CollapseItem>
                </Collapse>
            );
            break;
        case 'dialog':
            scene = (
                <>
                    <Button
                        x={24}
                        y={28}
                        text={label('Open dialog', '打开对话框')}
                        onClick={() => setDialogOpen(true)}
                    />
                    <Dialog
                        open={dialogOpen}
                        title={label('Confirm action', '确认操作')}
                        width={320}
                        closeOnBackdrop
                        onConfirm={() => setDialogOpen(false)}
                        onCancel={() => setDialogOpen(false)}
                    >
                        <Text
                            width={270}
                            text={label(
                                'This dialog is rendered by the Canvas engine.',
                                '此对话框由 Canvas 引擎绘制。',
                            )}
                        />
                    </Dialog>
                </>
            );
            break;
        case 'tooltip':
            scene = (
                <Tooltip x={24} y={34} text={label('A Canvas tooltip', 'Canvas 提示')}>
                    <Button text={label('Hover or focus me', '悬停或聚焦')} />
                </Tooltip>
            );
            break;
        case 'popover':
        case 'popover-content':
            scene = (
                <Popover
                    x={24}
                    y={26}
                    open={popoverOpen}
                    trigger="click"
                    onOpenChange={setPopoverOpen}
                >
                    <Button
                        text={label('Toggle popover', '切换浮层')}
                        onClick={() => setPopoverOpen((value) => !value)}
                    />
                    <PopoverContent width={260} height={90}>
                        <Text x={12} y={14} text={label('Popover content', '浮层内容')} />
                        <Button
                            x={12}
                            y={44}
                            text={label('Close', '关闭')}
                            onClick={() => setPopoverOpen(false)}
                        />
                    </PopoverContent>
                </Popover>
            );
            break;
        case 'custom-draw':
            scene = (
                <CustomDraw
                    x={24}
                    y={20}
                    width={260}
                    height={140}
                    onClick={() => setCount((value) => value + 1)}
                    draw={(context, { width, height }) => {
                        context.fillStyle = '#eaf3ff';
                        context.fillRect(0, 0, width, height);
                        context.strokeStyle = '#1677ff';
                        context.lineWidth = 4;
                        context.beginPath();
                        context.moveTo(12, height - 12);
                        context.lineTo(width / 2, 12);
                        context.lineTo(width - 12, height - 12);
                        context.closePath();
                        context.stroke();
                    }}
                />
            );
            break;
        case 'canvas-view':
            scene = canvasReady ? (
                <CanvasView
                    x={24}
                    y={20}
                    source={sourceCanvas}
                    width={360}
                    height={150}
                    fit="contain"
                />
            ) : null;
            break;
        default:
            throw new Error(`No live component demo is registered for "${component}".`);
    }

    const canvas = (
        <Canvas
            width={canvasWidth}
            height={canvasHeight}
            ariaLabel={label(`${component} live component demo`, `${component} 组件实时演示`)}
            className={
                component === 'showcase'
                    ? 'live-demo-canvas live-demo-canvas-showcase'
                    : component === 'counter'
                      ? 'live-demo-canvas theme-green'
                      : 'live-demo-canvas'
            }
        >
            {scene}
        </Canvas>
    );
    return (
        <div
            className="live-demo-scale"
            style={{ width: canvasWidth * demoScale, height: canvasHeight * demoScale }}
        >
            <div
                style={{
                    width: canvasWidth,
                    height: canvasHeight,
                    transform: `scale(${demoScale})`,
                    transformOrigin: 'top left',
                }}
            >
                {canvas}
            </div>
        </div>
    );
}

const content = document.querySelector('.content');
const heading = content
    ? Array.from(content.children).find((child) => child.tagName === 'H1')
    : undefined;
const demo = content?.querySelector('.component-demo');
if (heading && demo) heading.after(demo);

for (const mount of document.querySelectorAll<HTMLElement>('[data-live-component]')) {
    const component = mount.dataset.liveComponent;
    if (!component) throw new Error('Live component demo mount is missing data-live-component.');
    const lang: Language = mount.dataset.lang === 'zh-CN' ? 'zh-CN' : 'en';
    createRoot(mount).render(<ComponentScene component={component} lang={lang} mount={mount} />);
}
