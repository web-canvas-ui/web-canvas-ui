import { createApp, defineComponent, h, ref } from 'vue';
import {
    Alert,
    Button,
    Canvas,
    Carousel,
    CarouselItem,
    Checkbox,
    Circle,
    Collapse,
    CollapseItem,
    CustomDraw,
    DatePicker,
    Dialog,
    Dropdown,
    Flex,
    GlassButton,
    GlassCard,
    GlassCheckbox,
    GlassInput,
    GlassRadio,
    GlassSlider,
    GlassSwitch,
    GlassTabs,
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
    TabItem,
    Table,
    Tabs,
    Text,
    Textarea,
    Tooltip,
    Upload,
    Video,
    Counter
} from '../canvas-ui/vue';
import { createCarouselController, message } from '../canvas-ui/apis';
import { vueTableColumns, vueTableWidth } from './vue-table-columns';
import {
    checkboxOptions,
    createPerformanceReporter,
    drawCustom,
    dropdownOptions,
    glassCheckboxOptions,
    glassRadioOptions,
    glassTabs,
    gridData,
    menuItems,
    radioOptions,
    scrollbarTrackColor,
    tableRows,
} from './framework-demo-data';
import videoSrc from '../assets/test.mp4?url';
import './index.css';

const GUIDE_SPACING = 50;
const imageFits = ['contain', 'cover', 'fill', 'none', 'scale-down'] as const;

const DemoApp = defineComponent({
    name: 'VueCanvasDemo',
    setup() {
        const count = ref(0);
        const volume = ref(40);
        const dark = ref(false);
        const name = ref('canvas-ui');
        const quantity = ref<number | null>(2);
        const open = ref(false);
        const popoverOpen = ref(false);
        const paused = ref(true);
        const stackHorizontal = ref(false);
        const flexNarrow = ref(false);
        const showGridGuides = ref(false);
        const showComponentBounds = ref(false);
        const radioValue = ref('Medium');
        const checkboxValues = ref(['SMS']);
        const selectedKeys = ref<string[]>([]);
        const page = ref(1);
        const pageSize = ref(10);
        const performance = ref<HTMLElement | null>(null);
        const onFrame = createPerformanceReporter(() => performance.value);
        const carousel = createCarouselController();
        const gridWidth = ((395 - 8 * 2) / 3) * 2 + 8;
        const grid = h(
            Grid,
            {
                x: 760,
                y: 280,
                columns: 3,
                width: 395,
                height: 300,
                cellHeight: 150,
                gap: 8,
                virtual: true,
            },
            {
                default: () => [
                    h(
                        GridItem,
                        { columnSpan: 2, backgroundColor: '#ccc' },
                        {
                            default: () => [
                                h(Rect, { width: gridWidth, height: 40, color: 'red' }),
                                h(Text, { y: 6, width: gridWidth, text: '跨两列的内容组' }),
                                h(Text, {
                                    y: 24,
                                    width: gridWidth,
                                    textAlign: 'center',
                                    text: '跨两列的内容组',
                                }),
                            ],
                        },
                    ),
                    h(
                        GridItem,
                        { backgroundColor: '#ddd' },
                        {
                            default: () => [
                                h(Rect, { width: 80, height: 40, color: '#d5e5ff' }),
                                h(Text, {
                                    y: 6,
                                    text: '1列的内容组1列的内容组2列的内容组3列的内容组4列的内容组5列的内容组6列的内容组7列的内容组8列的内容组9列的内容组10列的内容组',
                                }),
                            ],
                        },
                    ),
                    ...gridData.map((item) =>
                        h(
                            GridItem,
                            { key: item.id, backgroundColor: '#ddd' },
                            {
                                default: () => [
                                    h(Rect, { width: 80, height: 40, color: '#d5e5ff' }),
                                    h(Text, { y: 6, text: item.name }),
                                ],
                            },
                        ),
                    ),
                ],
            },
        );

        return () => {
            const fg = dark.value ? '#f5f5f5' : '#222';
            const muted = dark.value ? '#aaa' : '#666';
            const setName = (value: string) => {
                name.value = value;
            };
            const setVolume = (value: number) => {
                volume.value = value;
            };
            const setDark = (value: boolean) => {
                dark.value = value;
            };
            const increment = () => {
                count.value++;
            };
            return h('div', { style: { fontFamily: 'sans-serif', padding: '24px' } }, [
                h(
                    'div',
                    {
                        style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: '20px',
                            flexWrap: 'wrap',
                        },
                    },
                    [
                        h('h1', { style: { marginBottom: '4px' } }, 'Canvas UI · Vue Demo'),
                        h(
                            'label',
                            {
                                style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#475569',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                },
                            },
                            [
                                h('input', {
                                    type: 'checkbox',
                                    checked: showGridGuides.value,
                                    onChange: (event: Event) => {
                                        showGridGuides.value = (
                                            event.target as HTMLInputElement
                                        ).checked;
                                    },
                                }),
                                `显示对齐辅助线（每格 ${GUIDE_SPACING}px）`,
                            ],
                        ),
                        h(
                            'label',
                            {
                                style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#475569',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                },
                            },
                            [
                                h('input', {
                                    type: 'checkbox',
                                    checked: showComponentBounds.value,
                                    onChange: (event: Event) => {
                                        showComponentBounds.value = (
                                            event.target as HTMLInputElement
                                        ).checked;
                                    },
                                }),
                                '显示组件边框和尺寸',
                            ],
                        ),
                    ],
                ),
                h(
                    'p',
                    { style: { marginTop: 0, color: '#666' } },
                    'Everything below is rendered onto a single HTML5 <canvas> by the engine — try the button, slider, switch and input.',
                ),
                h(
                    'p',
                    {
                        style: {
                            marginTop: 0,
                            color: '#333',
                            fontSize: '12px',
                            position: 'fixed',
                            top: '140px',
                            right: '50px',
                            zIndex: 1000,
                        },
                    },
                    ['Render: ', h('span', { ref: performance }, 'warming up…')],
                ),
                h(
                    Canvas,
                    {
                        width: 1400,
                        height: 6200,
                        staticCache: true,
                        accessibility: true,
                        ariaLabel: 'Vue canvas demo',
                        touchEnabled: true,
                        showGridGuides: showGridGuides.value,
                        showComponentBounds: showComponentBounds.value,
                        class: `${dark.value ? 'dark' : 'theme-light'} theme-purple`,
                        style: { border: '1px solid #ddd', borderRadius: '12px' },
                        onFrame,
                    },
                    {
                        default: () => [
                            h(
                                Group,
                                { x: 16, y: 16 },
                                {
                                    default: () => [
                                        h(Rect, {
                                            width: 1368,
                                            height: 6168,
                                            color: dark.value ? '#1f1f1f' : '#fafafa',
                                            radius: 12,
                                            stroke: dark.value ? '#444' : '#e5e5e5',
                                        }),
                                        h(Text, {
                                            x: 40,
                                            y: 44,
                                            fontSize: 24,
                                            width: 250,
                                            maxLines: 1,
                                            color: fg,
                                            text: `${name.value || 'world'}!`,
                                        }),
                                        h(Text, {
                                            x: 40,
                                            y: 82,
                                            fontSize: 14,
                                            color: muted,
                                            text: `Clicks: ${count.value}   ·   Volume: ${volume.value}`,
                                        }),
                                        h(Text, {
                                            x: 40,
                                            y: 104,
                                            text: 'Underline',
                                            textDecoration: 'underline',
                                        }),
                                        h(Text, {
                                            x: 140,
                                            y: 104,
                                            text: 'Strikethrough',
                                            textDecoration: 'line-through',
                                        }),
                                        h(Text, {
                                            x: 250,
                                            y: 104,
                                            text: 'Overline',
                                            textDecoration: 'overline',
                                        }),
                                        h(Input, {
                                            x: 40,
                                            y: 130,
                                            width: 280,
                                            placeholder: 'Type a name…',
                                            value: name.value,
                                            onChange: setName,
                                            color: '#333',
                                        }),
                                        h(Button, {
                                            x: 360,
                                            y: 128,
                                            text: 'Click me',
                                            onClick: increment,
                                        }),
                                        h(Counter, {
                                            x: 540,
                                            y: 128,
                                            value: volume.value,
                                            onChange: setVolume,
                                        }),
                                        h(Slider, {
                                            x: 40,
                                            y: 196,
                                            width: 280,
                                            min: 0,
                                            max: 100,
                                            value: volume.value,
                                            onChange: setVolume,
                                        }),
                                        h(Switch, {
                                            x: 40,
                                            y: 260,
                                            checked: dark.value,
                                            onChange: setDark,
                                        }),
                                        h(Text, {
                                            x: 96,
                                            y: 264,
                                            fontSize: 14,
                                            color: fg,
                                            text: 'Dark mode',
                                        }),
                                        h(Circle, {
                                            x: 96,
                                            y: 364,
                                            radius: 30,
                                            color: '#1677ff',
                                        }),
                                        h(Button, {
                                            x: 150,
                                            y: 364,
                                            text: '弹窗',
                                            onClick: () => {
                                                open.value = !open.value;
                                            },
                                        }),
                                        h(
                                            Dialog,
                                            {
                                                open: open.value,
                                                title: 'Delete item?',
                                                width: 320,
                                                closeOnBackdrop: false,
                                                onConfirm: () => {
                                                    open.value = false;
                                                },
                                                onCancel: () => {
                                                    open.value = false;
                                                },
                                            },
                                            {
                                                default: () => [
                                                    h(Text, {
                                                        width: 340,
                                                        text: 'This action cannot be undone.',
                                                    }),
                                                    h(Input, {
                                                        y: 60,
                                                        width: 280,
                                                        placeholder: 'Type a name…',
                                                        value: name.value,
                                                        onChange: setName,
                                                    }),
                                                ],
                                            },
                                        ),
                                        h(
                                            Tabs,
                                            {
                                                x: 16,
                                                y: 424,
                                                width: 320,
                                                height: 180,
                                                defaultActiveKey: 'profile',
                                                indicatorWidth: 80,
                                            },
                                            {
                                                default: () => [
                                                    h(
                                                        TabItem,
                                                        { id: 'profile', title: 'Profile' },
                                                        {
                                                            default: () => [
                                                                h(Text, {
                                                                    x: 12,
                                                                    y: 12,
                                                                    text: 'Profile content',
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                    h(
                                                        TabItem,
                                                        { id: 'settings', title: 'Settings' },
                                                        {
                                                            default: () => [
                                                                h(Text, {
                                                                    x: 12,
                                                                    y: 12,
                                                                    text: 'Settings content',
                                                                }),
                                                                h(Input, {
                                                                    x: 12,
                                                                    y: 20,
                                                                    placeholder: '姓名',
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                ],
                                            },
                                        ),
                                        h(Textarea, {
                                            x: 16,
                                            y: 524,
                                            fontSize: 24,
                                            width: 280,
                                            rows: 2,
                                            value: name.value,
                                            onChange: setName,
                                        }),
                                        h(Dropdown, {
                                            x: 16,
                                            y: 624,
                                            options: dropdownOptions,
                                            searchable: true,
                                            clearable: true,
                                            maxVisibleOptions: 4,
                                        }),
                                        h(
                                            Popover,
                                            {
                                                open: popoverOpen.value,
                                                x: 20,
                                                y: 680,
                                                trigger: 'click',
                                                onOpenChange: (value: boolean) => {
                                                    popoverOpen.value = value;
                                                },
                                            },
                                            {
                                                default: () => [
                                                    h(Button, {
                                                        text: 'Popover',
                                                        onClick: () => {
                                                            popoverOpen.value = true;
                                                        },
                                                    }),
                                                    h(
                                                        PopoverContent,
                                                        { width: 240, height: 120 },
                                                        {
                                                            default: () => [
                                                                h(Input, {
                                                                    x: 12,
                                                                    y: 12,
                                                                    width: 216,
                                                                    placeholder: '姓名',
                                                                }),
                                                                h(Button, {
                                                                    x: 12,
                                                                    y: 60,
                                                                    text: '确认',
                                                                    onClick: () => {
                                                                        popoverOpen.value = false;
                                                                    },
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                ],
                                            },
                                        ),
                                        h(DatePicker, { x: 150, y: 680, visible: true, onChange: (date) => console.log(date) }),
                                        h(
                                            Tooltip,
                                            { x: 20, y: 740, text: '保存当前修改' },
                                            { default: () => [h(Button, { text: 'Tooltip' })] },
                                        ),
                                        h(Alert, {
                                            x: 20,
                                            y: 800,
                                            title: '信息提示',
                                            type: 'info',
                                        }),
                                        h(Alert, {
                                            x: 20,
                                            y: 850,
                                            title: '保存成功',
                                            type: 'success',
                                            closable: true,
                                            closeLabel: '关闭成功提示',
                                        }),
                                        h(Alert, {
                                            x: 20,
                                            y: 900,
                                            title: '请注意',
                                            type: 'warning',
                                        }),
                                        h(Alert, {
                                            x: 20,
                                            y: 950,
                                            title: '保存失败',
                                            description: '请检查输入后重试。',
                                            type: 'error',
                                            closable: true,
                                            closeLabel: '关闭错误提示',
                                        }),
                                        h(InputNumber, {
                                            x: 20,
                                            y: 1030,
                                            width: 200,
                                            ariaLabel: '数量',
                                            min: 0,
                                            max: 10,
                                            step: 0.5,
                                            value: quantity.value,
                                            onChange: (value: number | null) => {
                                                quantity.value = value;
                                            },
                                        }),
                                        h(Text, {
                                            x: 20,
                                            y: 1075,
                                            color: fg,
                                            text: `数量：${quantity.value ?? '未填写'}`,
                                        }),
                                    ],
                                },
                            ),
                            h(Rect, {
                                x: 16,
                                y: 1120,
                                width: 1368,
                                height: 1100,
                                color: dark.value ? '#242424' : '#ffffff',
                                radius: 16,
                            }),
                            h(Text, {
                                x: 44,
                                y: 1144,
                                fontSize: 18,
                                color: fg,
                                text: '展示、轮播与滚动',
                            }),
                            h(
                                Group,
                                { x: -381, y: 1120 },
                                {
                                    default: () => [
                                        h(Progress, {
                                            x: 425,
                                            y: 50,
                                            value: 56,
                                            borderRadius: 0,
                                            showText: true,
                                        }),
                                        h(Progress, {
                                            x: 425,
                                            y: 90,
                                            value: 56,
                                            width: 120,
                                            borderRadius: 0,
                                            showText: true,
                                            type: 'circle',
                                        }),
                                        h(
                                            Stack,
                                            { x: 881, y: 130, direction: 'horizontal', gap: 12 },
                                            {
                                                default: () =>
                                                    imageFits.map((objectFit) =>
                                                        h(Image, {
                                                            key: objectFit,
                                                            src: 'https://picsum.photos/id/123/220/100',
                                                            width: 100,
                                                            height: 100,
                                                            objectFit,
                                                        }),
                                                    ),
                                            },
                                        ),
                                        h(
                                            Flex,
                                            { x: 425, y: 240, width: 320, wrap: true },
                                            {
                                                default: () => [
                                                    h(
                                                        Collapse,
                                                        {
                                                            width: 320,
                                                            defaultActiveKeys: ['details'],
                                                            accordion: true,
                                                        },
                                                        {
                                                            default: () => [
                                                                h(
                                                                    CollapseItem,
                                                                    {
                                                                        id: 'details',
                                                                        title: 'Details',
                                                                        height: 72,
                                                                    },
                                                                    {
                                                                        default: () => [
                                                                            h(Text, {
                                                                                x: 12,
                                                                                y: 8,
                                                                                text: 'Panel content',
                                                                            }),
                                                                            h(Input, {
                                                                                x: 12,
                                                                                y: 24,
                                                                                placeholder: '姓名',
                                                                            }),
                                                                        ],
                                                                    },
                                                                ),
                                                                h(
                                                                    CollapseItem,
                                                                    { id: 'more', title: 'More' },
                                                                    {
                                                                        default: () => [
                                                                            h(Input, {
                                                                                x: 12,
                                                                                y: 8,
                                                                                placeholder: '姓名',
                                                                            }),
                                                                        ],
                                                                    },
                                                                ),
                                                                h(
                                                                    CollapseItem,
                                                                    {
                                                                        id: 'more2',
                                                                        title: 'More2',
                                                                        height: 72,
                                                                    },
                                                                    {
                                                                        default: () => [
                                                                            h(Input, {
                                                                                x: 12,
                                                                                y: 8,
                                                                                placeholder:
                                                                                    '姓名2',
                                                                            }),
                                                                        ],
                                                                    },
                                                                ),
                                                            ],
                                                        },
                                                    ),
                                                    h(Radio, {
                                                        y: 40,
                                                        options: radioOptions,
                                                        value: radioValue.value,
                                                        onChange: (value: string) => {
                                                            radioValue.value = value;
                                                        },
                                                    }),
                                                    h(Checkbox, {
                                                        y: 60,
                                                        options: checkboxOptions,
                                                        value: checkboxValues.value,
                                                        onChange: (value: string[]) => {
                                                            checkboxValues.value = value;
                                                        },
                                                    }),
                                                ],
                                            },
                                        ),
                                        h(Upload, {
                                            x: 881,
                                            y: 240,
                                            height: 60,
                                            accept: 'image/*',
                                            icon: 'search',
                                            text: '上传',
                                            multiple: true,
                                            onChange: (files: File[]) =>
                                                console.log('Selected files:', files),
                                        }),
                                        h(
                                            Carousel,
                                            {
                                                x: 425,
                                                y: 650,
                                                width: 320,
                                                height: 180,
                                                vertical: true,
                                                controller: carousel,
                                                autoplay: false,
                                                onChange: (index: number) =>
                                                    console.log('Active carousel index:', index),
                                            },
                                            {
                                                default: () => [
                                                    h(
                                                        CarouselItem,
                                                        {},
                                                        {
                                                            default: () => [
                                                                h(Image, {
                                                                    width: 320,
                                                                    height: 180,
                                                                    src: 'https://picsum.photos/id/1/200/300',
                                                                    objectFit: 'cover',
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                    h(
                                                        CarouselItem,
                                                        {},
                                                        {
                                                            default: () => [
                                                                h(Image, {
                                                                    width: 320,
                                                                    height: 180,
                                                                    src: 'https://picsum.photos/id/11/200/300',
                                                                    objectFit: 'cover',
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                ],
                                            },
                                        ),
                                        h(Button, {
                                            x: 425,
                                            y: 840,
                                            width: 72,
                                            text: '上一张',
                                            onClick: carousel.previous,
                                        }),
                                        h(Button, {
                                            x: 505,
                                            y: 840,
                                            width: 72,
                                            text: '下一张',
                                            onClick: carousel.next,
                                        }),
                                        h(
                                            ScrollView,
                                            {
                                                x: 831,
                                                y: 650,
                                                width: 280,
                                                height: 380,
                                                scrollbarWidth: 10,
                                                scrollbarThumbColor: 'red',
                                                scrollbarTrackColor,
                                                scrollbarRadius: 5,
                                                scrollbarThumbInset: 2,
                                                onScroll: (top: number) => console.log(top),
                                            },
                                            {
                                                default: () => [
                                                    h(Text, { x: 12, y: 12, text: '联系方式' }),
                                                    h(Input, { x: 12, y: 60, placeholder: '姓名' }),
                                                    h(Input, {
                                                        x: 12,
                                                        y: 100,
                                                        placeholder: '邮箱',
                                                    }),
                                                    h(
                                                        Stack,
                                                        { x: 12, y: 140, gap: 24 },
                                                        {
                                                            default: () =>
                                                                tableRows.map((_, index) =>
                                                                    h(Input, {
                                                                        key: index,
                                                                        placeholder: `邮箱${index + 1}`,
                                                                    }),
                                                                ),
                                                        },
                                                    ),
                                                ],
                                            },
                                        ),
                                    ],
                                },
                            ),
                            h(Rect, {
                                x: 16,
                                y: 2260,
                                width: 1368,
                                height: 1450,
                                color: dark.value ? '#242424' : '#ffffff',
                                radius: 16,
                            }),
                            h(Text, {
                                x: 44,
                                y: 2284,
                                fontSize: 18,
                                color: fg,
                                text: '布局、绘制与媒体',
                            }),
                            h(
                                Group,
                                { x: -716, y: 2260 },
                                {
                                    default: () => [
                                        h(CustomDraw, {
                                            x: 825,
                                            y: 24,
                                            width: 160,
                                            height: 100,
                                            draw: drawCustom,
                                            onClick: (event: unknown) =>
                                                console.log('Canvas event:', event),
                                        }),
                                        h(Icon, {
                                            name: 'home',
                                            x: 825,
                                            y: 104,
                                            size: 24,
                                            variant: 'solid',
                                            color: '#1677ff',
                                        }),
                                        h(Icon, {
                                            name: 'heart',
                                            x: 945,
                                            y: 224,
                                            variant: 'solid',
                                            color: '#e74c3c',
                                        }),
                                        grid,
                                        h(Video, {
                                            x: 760,
                                            y: 590,
                                            src: videoSrc,
                                            width: 320,
                                            height: 180,
                                            objectFit: 'cover',
                                            paused: paused.value,
                                            onPausedChange: (value: boolean) => {
                                                paused.value = value;
                                            },
                                            controls: true,
                                            muted: false,
                                            controlsOnHover: true,
                                            loop: true,
                                        }),
                                        h(Button, {
                                            x: 1080,
                                            y: 590,
                                            width: 100,
                                            text: paused.value ? '播放' : '暂停',
                                            onClick: () => {
                                                paused.value = !paused.value;
                                            },
                                        }),
                                        h(Video, {
                                            x: 760,
                                            y: 790,
                                            src: videoSrc,
                                            width: 320,
                                            height: 180,
                                            objectFit: 'cover',
                                            loop: true,
                                        }),
                                        h(
                                            Stack,
                                            {
                                                x: 1100,
                                                y: 1020,
                                                direction: stackHorizontal.value
                                                    ? 'horizontal'
                                                    : 'vertical',
                                                gap: 12,
                                                align: 'center',
                                            },
                                            {
                                                default: () => [
                                                    h(Text, { color: fg, text: 'Stack 自动排列' }),
                                                    h(Input, {
                                                        width: 180,
                                                        placeholder: '在 Stack 中输入',
                                                    }),
                                                    h(Button, {
                                                        text: stackHorizontal.value
                                                            ? '切换纵向'
                                                            : '切换横向',
                                                        onClick: () => {
                                                            stackHorizontal.value =
                                                                !stackHorizontal.value;
                                                        },
                                                    }),
                                                ],
                                            },
                                        ),
                                        h(Button, {
                                            x: 1100,
                                            y: 1190,
                                            width: 160,
                                            text: flexNarrow.value ? '加宽 Flex' : '缩窄 Flex',
                                            onClick: () => {
                                                flexNarrow.value = !flexNarrow.value;
                                            },
                                        }),
                                        h(
                                            Flex,
                                            {
                                                x: 1100,
                                                y: 1240,
                                                width: flexNarrow.value ? 220 : 360,
                                                align: 'center',
                                                gap: 10,
                                                wrap: true,
                                            },
                                            {
                                                default: () => [
                                                    h(Input, {
                                                        flexGrow: 1,
                                                        flexShrink: 1,
                                                        placeholder: 'Flex 搜索',
                                                    }),
                                                    h(Button, {
                                                        width: 80,
                                                        text: '搜索',
                                                        onClick: () => message.info('搜索'),
                                                    }),
                                                    h(Button, {
                                                        width: 80,
                                                        text: '筛选',
                                                        onClick: () => message.info('筛选'),
                                                    }),
                                                    h(
                                                        Flex,
                                                        {
                                                            width: 360,
                                                            gap: 10,
                                                            align: 'center',
                                                            wrap: true,
                                                        },
                                                        {
                                                            default: () => [
                                                                h(Input, {
                                                                    width: 100,
                                                                    flexGrow: 1,
                                                                    flexShrink: 1,
                                                                    placeholder: 'Flex 搜索2',
                                                                }),
                                                                h(Button, {
                                                                    width: 80,
                                                                    text: '搜索2',
                                                                    onClick: () =>
                                                                        message.info('搜索2'),
                                                                }),
                                                                h(Button, {
                                                                    width: 80,
                                                                    text: '筛选2',
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                                ],
                                            },
                                        ),
                                    ],
                                },
                            ),
                            h(Rect, {
                                x: 16,
                                y: 3740,
                                width: 1368,
                                height: 1020,
                                color: dark.value ? '#242424' : '#ffffff',
                                radius: 16,
                            }),
                            h(Text, {
                                x: 44,
                                y: 3764,
                                fontSize: 18,
                                color: fg,
                                text: '导航与数据',
                            }),
                            h(
                                Group,
                                { x: 24, y: 2660 },
                                {
                                    default: () => [
                                        h(Menu, {
                                            x: 20,
                                            y: 1140,
                                            width: 240,
                                            height: 320,
                                            items: menuItems,
                                            defaultExpandedKeys: ['docs', 'components'],
                                            defaultSelectedKey: 'input',
                                            onSelect: (key: string) => console.log(key),
                                        }),
                                    ],
                                },
                            ),
                            h(
                                Group,
                                { x: -200, y: 2360 },
                                {
                                    default: () => [
                                        h(Table, {
                                            x: 570,
                                            y: 1440,
                                            width: vueTableWidth,
                                            height: 520,
                                            columns: vueTableColumns,
                                            rows: tableRows,
                                            selectable: true,
                                            selectedRowKeys: selectedKeys.value,
                                            onSelectionChange: (keys: string[]) => {
                                                selectedKeys.value = keys;
                                            },
                                            emptyText: 'No matching users',
                                            borderColor: '#e5e7eb',
                                            borderWidth: 1,
                                            showRowBorder: false,
                                            showVerticalBorder: true,
                                        }),
                                        h(Pagination, {
                                            x: 570,
                                            y: 1880,
                                            total: 100,
                                            current: page.value,
                                            pageSize: pageSize.value,
                                            onChange: (value: number) => {
                                                page.value = value;
                                            },
                                            onPageSizeChange: (value: number) => {
                                                pageSize.value = value;
                                            },
                                        }),
                                    ],
                                },
                            ),
                            h(Rect, {
                                x: 16,
                                y: 4800,
                                width: 1368,
                                height: 900,
                                color: dark.value ? '#242424' : '#ffffff',
                                radius: 16,
                            }),
                            h(
                                Group,
                                { x: 28, y: 3320 },
                                {
                                    default: () => [
                                        h(
                                            Stack,
                                            { x: 16, y: 1480, gap: 24 },
                                            {
                                                default: () => [
                                                    h(Text, {
                                                        fontSize: 20,
                                                        color: fg,
                                                        text: 'Glass Components',
                                                    }),
                                                    h(Text, {
                                                        fontSize: 14,
                                                        color: muted,
                                                        text: '玻璃态组件演示',
                                                    }),
                                                    h(Circle, { radius: 30, color: 'red' }),
                                                    h(GlassInput, {
                                                        width: 280,
                                                        value: name.value,
                                                        onChange: setName,
                                                        placeholder: '玻璃输入框',
                                                        ariaLabel: '玻璃输入框',
                                                        clearable: true,
                                                    }),
                                                    h(GlassButton, {
                                                        text: 'Click me',
                                                        onClick: increment,
                                                    }),
                                                    h(GlassSlider, {
                                                        width: 280,
                                                        min: 0,
                                                        max: 100,
                                                        value: volume.value,
                                                        onChange: setVolume,
                                                        ariaLabel: '玻璃滑块',
                                                    }),
                                                    h(GlassSwitch, {
                                                        checked: dark.value,
                                                        onChange: setDark,
                                                        ariaLabel: '玻璃开关',
                                                    }),
                                                    h(Text, {
                                                        fontSize: 14,
                                                        color: fg,
                                                        text: 'Dark mode',
                                                    }),
                                                    h(GlassTabs, {
                                                        width: 240,
                                                        defaultValue: 'week',
                                                        options: glassTabs,
                                                    }),
                                                    h(
                                                        GlassCard,
                                                        { width: 200, height: 132 },
                                                        {
                                                            default: () => [
                                                                h(Text, {
                                                                    x: 18,
                                                                    y: 24,
                                                                    text: '玻璃卡片',
                                                                    fontSize: 18,
                                                                    color: fg,
                                                                }),
                                                                h(GlassButton, {
                                                                    x: 18,
                                                                    y: 48,
                                                                    width: 130,
                                                                    text: '试试点击',
                                                                    onClick: () =>
                                                                        message.info('卡片按钮'),
                                                                }),
                                                            ],
                                                        },
                                                    ),
                                        h(GlassRadio, {
                                            options: glassRadioOptions,
                                            defaultValue: '单选一',
                                            color: fg,
                                            ariaLabel: '玻璃单选框',
                                        }),
                                        h(GlassCheckbox, {
                                            options: glassCheckboxOptions,
                                            defaultValue: ['多选一'],
                                            color: fg,
                                            ariaLabel: '玻璃多选框',
                                        }),
                                                ],
                                            },
                                        ),
                                    ],
                                },
                            ),
                        ],
                    },
                ),
            ]);
        };
    },
});

createApp(DemoApp).mount('#root');
