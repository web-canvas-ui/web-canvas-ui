import { useRef, useState, useMemo, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
    Alert,
    Button,
    Canvas,
    Checkbox,
    Circle,
    Collapse,
    CollapseItem,
    Carousel,
    CarouselItem,
    DatePicker,
    Dialog,
    Flex,
    GlassCheckbox,
    GlassInput,
    GlassButton,
    GlassCard,
    GlassRadio,
    GlassSlider,
    GlassSwitch,
    GlassTabs,
    Grid,
    GridItem,
    Group,
    Icon,
    Input,
    InputNumber,
    Menu,
    Pagination,
    Popover,
    PopoverContent,
    Progress,
    Radio,
    Rect,
    Slider,
    ScrollView as CanvasScrollView,
    Stack,
    Switch,
    Table,
    Tabs,
    TabItem,
    Text as CanvasText,
    Textarea,
    Tooltip,
    Dropdown,
    Form,
    FormItem,
    Image,
    Upload,
    Video,
} from '../canvas-ui/react-native';
import videoSrc from '../assets/test.mp4';

export default function App() {
    const { width, height: windowHeight } = useWindowDimensions();
    const scrollRef = useRef<ScrollView>(null);
    const canvasTop = useRef(0);
    const scrollTop = useRef(0);
    const dialogReturnScroll = useRef(0);
    const [pressCount, setPressCount] = useState(0);
    const [inputValue, setInputValue] = useState('canvas-ui');
    const [quantity, setQuantity] = useState<number | null>(1);
    const [canvasReady, setCanvasReady] = useState(false);
    const [fruit, setFruit] = useState('');
    const [date, setDate] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogValue, setDialogValue] = useState('');
    const [dialogResult, setDialogResult] = useState('尚未确认');
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [popoverValue, setPopoverValue] = useState('');
    const [scrollOffset, setScrollOffset] = useState(0);
    const [groupClicks, setGroupClicks] = useState(0);
    const [enabled, setEnabled] = useState(false);
    const [volume, setVolume] = useState(40);
    const [radioValue, setRadioValue] = useState('Medium');
    const [checkboxValues, setCheckboxValues] = useState<string[]>(['SMS']);
    const [tabKey, setTabKey] = useState('profile');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [dark, setDark] = useState(false);
    const [themeColor, setThemeColor] = useState('blue');
    const canvasWidth = Math.max(0, width - 32);
    const canvasHeight = 4500;
    const cardWidth = Math.max(0, canvasWidth - 24);
    const contentWidth = Math.max(0, cardWidth - 32);
    const controlWidth = Math.max(100, Math.min(280, contentWidth - 32));
    const gridWidth = Math.min(395, Math.max(60, contentWidth - 32));
    const headingColor = dark ? '#f5f5f5' : '#262626';
    const textColor = dark ? '#e6e6e6' : '#333333';
    const cardColor = dark ? '#262626' : '#ffffff';
    const [span2Width, setSpan2Width] = useState(100);
    const [data, setData] = useState<{ id: number; name: string; value: number }[]>([]);
    const closeDialog = () => {
        setDialogOpen(false);
        scrollRef.current?.scrollTo({ y: dialogReturnScroll.current, animated: false });
    };
    const grid = useMemo(
        () => (
            <Grid
                x={44}
                y={2700}
                columns={3}
                width={gridWidth}
                height={300}
                cellHeight={150}
                gap={8}
                virtual
            >
                <GridItem columnSpan={2} backgroundColor={'#ccc'}>
                    <Rect width={span2Width} height={40} color="#ff0000" />
                    <CanvasText y={6} width={span2Width} text="跨两列的内容组" />
                    <CanvasText
                        y={24}
                        textAlign={'center'}
                        width={span2Width}
                        text="跨两列的内容组"
                    />
                </GridItem>
                <GridItem backgroundColor={'#ddd'}>
                    <Rect width={80} height={40} color="#d5e5ff" />
                    <CanvasText
                        y={6}
                        text="1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组1列的内容组"
                    />
                </GridItem>
                {data.map((item) => (
                    <GridItem key={item.id} backgroundColor={'#ddd'}>
                        <Rect width={80} height={40} color="#d5e5ff" />
                        <CanvasText y={6} text={item.name} />
                    </GridItem>
                ))}
            </Grid>
        ),
        [data, span2Width, gridWidth],
    );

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
        const w = getGridItemWidth({ width: gridWidth, columns: 3, gap: 8, columnSpan: 2 });
        setSpan2Width(w);
    }, [gridWidth]);
    useEffect(() => {
        const array = [];
        for (let i = 0; i < 1000; i++) {
            array.push({
                id: i,
                name: `Item ${i}`,
                value: Math.floor(Math.random() * 100),
            });
        }
        setData(array);
    }, []);
    return (
        <ScrollView
            ref={scrollRef}
            onScroll={(event) => {
                scrollTop.current = event.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
            contentContainerStyle={styles.content}
            style={[styles.screen, dark && styles.darkScreen]}
        >
            <Text selectable={false} style={[styles.title, dark && styles.darkText]}>
                Canvas UI · React Native Demo
            </Text>
            <Text selectable={false} style={[styles.subtitle, dark && styles.darkText]}>
                试试切换主题、标签页、折叠面板和轮播图，或选择表格中的行。部分组件仍为预览。
            </Text>
            <Text selectable={false} style={[styles.subtitle, dark && styles.darkText]}>
                {canvasReady ? 'Canvas 已就绪' : 'Canvas 初始化中'}
            </Text>
            <View style={styles.themes}>
                {['blue', 'green', 'purple', 'orange', 'red'].map((color) => (
                    <Pressable
                        key={color}
                        accessibilityRole="button"
                        accessibilityState={{ selected: color === themeColor }}
                        onPress={() => setThemeColor(color)}
                        style={[styles.themeOption, color === themeColor && styles.selectedTheme]}
                    >
                        <Text style={dark ? styles.darkText : undefined}>{color}</Text>
                    </Pressable>
                ))}
            </View>
            <View
                style={styles.canvasContainer}
                onLayout={(event) => {
                    canvasTop.current = event.nativeEvent.layout.y;
                }}
            >
                <Canvas
                    width={canvasWidth}
                    height={canvasHeight}
                    accessibility={true}
                    className={`${dark ? 'dark' : 'theme-light'} theme-${themeColor}`}
                    ariaLabel="React Native canvas demo"
                    onReady={() => setCanvasReady(true)}
                >
                    <Rect
                        x={12}
                        y={12}
                        width={cardWidth}
                        height={canvasHeight}
                        color={dark ? '#1f1f1f' : '#fafafa'}
                        radius={16}
                    />
                    <CanvasText
                        x={28}
                        y={38}
                        width={contentWidth}
                        height={30}
                        text="canvas-ui!"
                        fontSize={24}
                        color={headingColor}
                    />
                    <CanvasText
                        x={28}
                        y={78}
                        width={contentWidth}
                        height={28}
                        text={`Clicks: ${pressCount}   ·   Volume: ${volume}`}
                        fontSize={14}
                        color={textColor}
                    />

                    <Rect
                        x={28}
                        y={118}
                        width={contentWidth}
                        height={230}
                        color={cardColor}
                        radius={16}
                        stroke={dark ? '#434343' : '#d9d9d9'}
                        strokeWidth={2}
                    />
                    <CanvasText
                        x={44}
                        y={132}
                        width={contentWidth - 32}
                        height={24}
                        text="基础组件"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <Button
                        x={44}
                        y={164}
                        text="Click me"
                        onClick={() => setPressCount((count) => count + 1)}
                    />
                    <Circle x={83} y={245} radius={35} color={dark ? '#3b4878' : '#8eb8ff'} />
                    <Circle x={186} y={251} radius={37} color={dark ? '#744568' : '#ffa997'} />
                    <Circle x={133} y={236} radius={29} color={dark ? '#306764' : '#78e2d2'} />
                    <GlassButton
                        x={44}
                        y={224}
                        width={Math.min(180, contentWidth - 32)}
                        height={48}
                        text="Glass button"
                        borderRadius={24}
                        onClick={() => setPressCount((count) => count + 1)}
                    />
                    <Circle
                        x={Math.min(250, contentWidth)}
                        y={184}
                        radius={30}
                        color="#1677ff"
                        stroke={dark ? '#91caff' : '#0958d9'}
                        strokeWidth={4}
                    />
                    <Icon
                        x={Math.min(250, contentWidth) - 14}
                        y={234}
                        name="heart"
                        size={28}
                        color="#e74c3c"
                        variant="solid"
                    />
                    <Switch x={44} y={296} checked={dark} onChange={setDark} />
                    <CanvasText
                        x={100}
                        y={299}
                        fontSize={14}
                        width={120}
                        text="Dark mode"
                        color={textColor}
                    />
                    <Rect
                        x={28}
                        y={364}
                        width={contentWidth}
                        height={390}
                        color={cardColor}
                        radius={16}
                    />
                    <CanvasText
                        x={44}
                        y={378}
                        width={contentWidth - 32}
                        height={24}
                        text="表单与选择"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <Form x={44} y={410}>
                        <FormItem name="message">
                            <Input
                                width={controlWidth}
                                value={inputValue}
                                placeholder="Type a name…"
                                onChange={setInputValue}
                            />
                        </FormItem>
                    </Form>
                    <Switch x={44} y={470} checked={enabled} onChange={setEnabled} />
                    <CanvasText
                        x={100}
                        y={468}
                        width={Math.max(100, contentWidth - 112)}
                        height={28}
                        text={enabled ? 'Enabled' : 'Disabled'}
                        fontSize={16}
                        color={textColor}
                    />
                    <Slider
                        x={44}
                        y={510}
                        width={controlWidth}
                        height={32}
                        min={0}
                        max={100}
                        value={volume}
                        onChange={setVolume}
                    />
                    <CanvasText
                        x={44}
                        y={548}
                        width={contentWidth - 32}
                        height={28}
                        text={`${volume}%`}
                        fontSize={14}
                        color={textColor}
                    />
                    <Radio
                        x={44}
                        y={586}
                        options={['Small', 'Medium', 'Large']}
                        value={radioValue}
                        onChange={setRadioValue}
                        direction="horizontal"
                    />
                    <Checkbox
                        x={44}
                        y={624}
                        options={['Email', 'SMS', 'Push']}
                        value={checkboxValues}
                        onChange={setCheckboxValues}
                        direction="horizontal"
                    />
                    <CanvasText
                        x={360}
                        y={586}
                        width={240}
                        height={28}
                        text={`Radio: ${radioValue}`}
                        color={textColor}
                    />
                    <CanvasText
                        x={360}
                        y={624}
                        width={280}
                        height={28}
                        text={`Checkbox: ${checkboxValues.join(', ')}`}
                        color={textColor}
                    />
                    <Dropdown
                        x={44}
                        y={680}
                        width={Math.min(200, controlWidth)}
                        options={[
                            'Apple',
                            'Banana',
                            'Cherry',
                            { label: 'Pear', value: 'pear', disabled: true },
                        ]}
                        placeholder="Choose a fruit"
                        value={fruit}
                        onChange={setFruit}
                        searchable
                        clearable
                        maxVisibleOptions={3}
                    />

                    <Rect
                        x={28}
                        y={770}
                        width={contentWidth}
                        height={350}
                        color={cardColor}
                        radius={16}
                    />
                    <CanvasText
                        x={44}
                        y={784}
                        width={contentWidth - 32}
                        height={24}
                        text="展示与数据"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <Textarea x={44} y={816} width={controlWidth} rows={2} placeholder="Textarea" />
                    <InputNumber
                        x={44}
                        y={876}
                        width={180}
                        min={0}
                        max={10}
                        value={quantity}
                        onChange={setQuantity}
                        ariaLabel="Quantity"
                    />
                    <Progress
                        x={44}
                        y={918}
                        width={Math.min(280, Math.max(120, contentWidth - 90))}
                        height={12}
                        value={volume}
                        showText
                    />
                    <Tabs
                        x={44}
                        y={952}
                        width={Math.min(320, Math.max(120, contentWidth - 32))}
                        height={120}
                        activeKey={tabKey}
                        onChange={setTabKey}
                    >
                        <TabItem id="profile" title="Profile">
                            <CanvasText
                                x={12}
                                y={12}
                                width={Math.max(100, contentWidth - 56)}
                                height={28}
                                text="Profile content"
                                color={textColor}
                            />
                        </TabItem>
                        <TabItem id="settings" title="Settings">
                            <CanvasText x={12} y={12} width={220} text="Settings content" />
                            <Input x={12} y={40} width={200} placeholder="姓名" />
                        </TabItem>
                    </Tabs>

                    <Rect
                        x={28}
                        y={1136}
                        width={contentWidth}
                        height={440}
                        color={cardColor}
                        radius={16}
                    />
                    <CanvasText
                        x={44}
                        y={1150}
                        width={contentWidth - 32}
                        height={24}
                        text="导航与玻璃组件"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <Alert
                        x={44}
                        y={1184}
                        width={Math.min(320, Math.max(120, contentWidth - 32))}
                        title="Saved successfully"
                        type="success"
                        closable
                    />
                    <Pagination
                        x={44}
                        y={1240}
                        total={100}
                        current={page}
                        pageSize={pageSize}
                        onChange={setPage}
                        onPageSizeChange={setPageSize}
                    />
                    <Table
                        selectable
                        showRowBorder
                        x={44}
                        y={1280}
                        width={Math.max(120, contentWidth - 32)}
                        height={120}
                        columns={[
                            {
                                key: 'name',
                                title: 'Name',
                                width: Math.max(32, (contentWidth - 88) / 2),
                            },
                            {
                                key: 'status',
                                title: 'Status',
                                width: Math.max(32, (contentWidth - 88) / 2),
                            },
                        ]}
                        rows={[
                            { key: '1', name: 'Alice', status: 'Active' },
                            { key: '2', name: 'Bob', status: 'Pending' },
                        ]}
                    />
                    <Circle x={116} y={1480} radius={74} color={dark ? '#32487a' : '#a9c4ff'} />
                    <Circle x={210} y={1510} radius={60} color={dark ? '#704870' : '#f5abd3'} />
                    <Circle
                        x={Math.min(316, contentWidth)}
                        y={1468}
                        radius={52}
                        color={dark ? '#265954' : '#88dece'}
                    />
                    <GlassCard
                        x={56}
                        y={1436}
                        width={Math.min(344, Math.max(120, contentWidth - 56))}
                        height={104}
                        borderRadius={32}
                    >
                        <CanvasText
                            x={24}
                            y={18}
                            fontWeight="bold"
                            width={200}
                            text="Liquid Glass"
                            color={headingColor}
                        />
                        <GlassSlider
                            x={20}
                            y={54}
                            width={Math.min(224, Math.max(60, contentWidth - 168))}
                            value={volume}
                            onChange={setVolume}
                        />
                        <GlassSwitch
                            x={Math.min(276, Math.max(68, contentWidth - 124))}
                            y={58}
                            checked={enabled}
                            onChange={setEnabled}
                        />
                    </GlassCard>

                    <Rect
                        x={28}
                        y={1780}
                        width={contentWidth}
                        height={680}
                        color={cardColor}
                        radius={16}
                    />
                    <CanvasText
                        x={44}
                        y={1794}
                        width={contentWidth - 32}
                        height={24}
                        text="更多组件"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <DatePicker
                        x={44}
                        y={1830}
                        width={180}
                        placeholder="Select date"
                        value={date}
                        onChange={setDate}
                    />
                    <Upload x={240} y={1630} width={160} height={40} text="Upload" />
                    <Image
                        x={444}
                        y={1688}
                        width={160}
                        height={90}
                        src="https://picsum.photos/id/123/220/100"
                        objectFit="cover"
                    />
                    <Video x={220} y={1688} width={180} height={90} src={videoSrc} controls />
                    <Collapse
                        x={44}
                        y={2158}
                        width={Math.min(320, Math.max(180, contentWidth - 32))}
                    >
                        <CollapseItem id="details" title="Details" height={40}>
                            <CanvasText x={12} y={8} width={180} text="Panel content" />
                        </CollapseItem>
                    </Collapse>
                    <Carousel x={44} y={1880} width={250} height={120} backgroundColor="#64748b">
                        <CarouselItem>
                            <Image
                                width={250}
                                height={120}
                                src="https://picsum.photos/id/1/200/300"
                                objectFit="cover"
                            />
                        </CarouselItem>
                        <CarouselItem>
                            <CanvasText x={80} y={36} text="Slide two" color="#ffffff" />
                        </CarouselItem>
                    </Carousel>
                    <GlassInput
                        x={300}
                        y={1880}
                        width={Math.max(180, contentWidth - 316)}
                        placeholder="Glass input"
                    />
                    <GlassTabs
                        x={44}
                        y={2010}
                        width={240}
                        defaultValue="week"
                        options={[
                            { label: '日', value: 'day' },
                            { label: '周', value: 'week' },
                            { label: '月', value: 'month' },
                        ]}
                    />
                    <GlassSwitch x={300} y={2018} checked={enabled} onChange={setEnabled} />
                    <GlassSlider x={44} y={2062} width={240} value={volume} onChange={setVolume} />
                    <GlassRadio
                        x={300}
                        y={2060}
                        options={['Small', 'Medium', 'Large']}
                        value={radioValue}
                        onChange={setRadioValue}
                    />
                    <GlassCheckbox
                        x={300}
                        y={2108}
                        options={['Email', 'SMS', 'Push']}
                        value={checkboxValues}
                        onChange={setCheckboxValues}
                    />
                    <Menu
                        x={44}
                        y={2250}
                        width={240}
                        height={200}
                        defaultSelectedKey="docs"
                        items={items}
                    />

                    <Rect
                        x={28}
                        y={2480}
                        width={contentWidth}
                        height={1850}
                        color={cardColor}
                        radius={16}
                    />
                    <CanvasText
                        x={44}
                        y={2504}
                        width={contentWidth - 32}
                        height={24}
                        text="布局与弹层"
                        fontSize={17}
                        fontWeight="bold"
                        color={headingColor}
                    />
                    <Stack x={44} y={2520} direction="horizontal" gap={12}>
                        <CanvasText width={160} text="Stack" color={textColor} />
                        <Button text="Stack item" width={120} />
                    </Stack>
                    <Flex
                        x={44}
                        y={2620}
                        width={Math.min(400, Math.max(100, contentWidth - 32))}
                        direction="horizontal"
                        gap={12}
                    >
                        <Input width={120} flexGrow={1} flexShrink={1} placeholder="Flex 搜索" />
                        <Button text="搜索" width={80} />
                    </Flex>
                    {grid}
                    <CanvasScrollView
                        x={44}
                        y={3040}
                        width={Math.min(400, Math.max(100, contentWidth - 32))}
                        height={300}
                        scrollbarWidth={10}
                        scrollbarThumbColor="#ff0000"
                        scrollbarTrackColor={{
                            type: 'linear',
                            direction: 'vertical',
                            stops: [
                                { offset: 0, color: '#333' },
                                { offset: 1, color: '#1677ff' },
                            ],
                        }}
                        onScroll={(top) => setScrollOffset(Math.round(top))}
                    >
                        <CanvasText
                            width={380}
                            text={`ScrollView：滚动 ${scrollOffset}px`}
                            color={textColor}
                        />
                        <CanvasText y={44} width={380} text="滚动内容第二行" color={textColor} />
                        <Stack y={88} gap={24}>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(
                                (_, index) => (
                                    <Input key={index} placeholder={`邮箱${index + 1}`} />
                                ),
                            )}
                        </Stack>
                    </CanvasScrollView>
                    <Group x={44} y={3400}>
                        <CanvasText width={380} text="Group：共享坐标偏移" color={textColor} />
                        <Group x={8} y={44} rotation={0.06} scaleX={1.1} scaleY={1.1}>
                            <Button
                                width={150}
                                text="旋转缩放按钮"
                                onClick={() => setGroupClicks((count) => count + 1)}
                            />
                            <CanvasText
                                x={170}
                                y={8}
                                width={140}
                                text={`点击：${groupClicks}`}
                                color={textColor}
                            />
                            <Input
                                x={170}
                                y={40}
                                width={120}
                                flexGrow={1}
                                flexShrink={1}
                                placeholder="Flex 搜索"
                            />
                        </Group>
                    </Group>
                    <Tooltip x={44} y={3550} text="这是 Tooltip 提示">
                        <Button text="Tooltip trigger" width={150} />
                    </Tooltip>
                    <Popover x={44} y={3650} open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <Button text="Popover trigger" width={150} />
                        <PopoverContent width={240} height={120}>
                            <Input
                                x={12}
                                y={12}
                                width={216}
                                placeholder="姓名"
                                value={popoverValue}
                                onChange={setPopoverValue}
                            />
                            <Button
                                x={12}
                                y={60}
                                text="确认"
                                onClick={() => setPopoverOpen(false)}
                            />
                        </PopoverContent>
                    </Popover>
                    <Button
                        x={44}
                        y={3750}
                        width={140}
                        text="打开 Dialog"
                        onClick={() => {
                            dialogReturnScroll.current = scrollTop.current;
                            scrollRef.current?.scrollTo({
                                y: Math.max(
                                    0,
                                    canvasTop.current + canvasHeight / 2 - windowHeight / 2,
                                ),
                                animated: false,
                            });
                            setDialogOpen(true);
                        }}
                    />
                    <CanvasText
                        x={200}
                        y={3760}
                        width={220}
                        text={dialogResult}
                        color={textColor}
                    />
                    <Dialog
                        open={dialogOpen}
                        width={Math.min(320, canvasWidth)}
                        height={240}
                        title="编辑名称"
                        cancelText="取消"
                        confirmText="确认"
                        onCancel={closeDialog}
                        onConfirm={() => {
                            setDialogResult(`已确认：${dialogValue}`);
                            closeDialog();
                        }}
                    >
                        <Input
                            width={Math.max(0, Math.min(272, canvasWidth - 48))}
                            placeholder="输入名称"
                            value={dialogValue}
                            onChange={setDialogValue}
                        />
                        <Dropdown
                            y={44}
                            width={Math.max(0, Math.min(272, canvasWidth - 48))}
                            placeholder="选择类型"
                            options={['个人', '团队']}
                        />
                    </Dialog>
                    <CanvasText
                        x={44}
                        y={3850}
                        width={contentWidth - 32}
                        height={48}
                        text="CustomDraw / CanvasView：Canvas 2D 相关能力暂未支持。"
                        color={textColor}
                    />
                </Canvas>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    content: {
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 40,
        paddingBottom: 32,
    },
    title: {
        alignSelf: 'stretch',
        color: '#0f172a',
        fontSize: 26,
        fontWeight: '700',
    },
    subtitle: {
        alignSelf: 'stretch',
        color: '#475569',
        fontSize: 15,
        marginTop: 8,
        marginBottom: 24,
    },
    canvasContainer: {
        alignItems: 'center',
        width: '100%',
    },
    darkScreen: {
        backgroundColor: '#141414',
    },
    darkText: {
        color: '#e6e6e6',
    },
    themes: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
    },
    themeOption: {
        borderColor: '#d9d9d9',
        borderWidth: 1,
        borderRadius: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    selectedTheme: {
        borderColor: '#1677ff',
    },
});
