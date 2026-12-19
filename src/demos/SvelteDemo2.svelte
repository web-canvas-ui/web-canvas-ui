<script lang="ts">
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
  } from "../canvas-ui/svelte";
  import {
    createCarouselController,
    message,
  } from "../canvas-ui/apis";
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
    tableColumns,
    tableRows,
    tableWidth,
  } from "./framework-demo-data";
  import videoSrc from "../assets/test.mp4?url";

  const GUIDE_SPACING = 50;
  const imageFits = ["contain", "cover", "fill", "none", "scale-down"] as const;
  let count = $state(0);
  let volume = $state(40);
  let dark = $state(false);
  let name = $state("canvas-ui");
  let quantity = $state<number | null>(2);
  let open = $state(false);
  let popoverOpen = $state(false);
  let paused = $state(true);
  let stackHorizontal = $state(false);
  let flexNarrow = $state(false);
  let showGridGuides = $state(false);
  let showComponentBounds = $state(false);
  let radioValue = $state("Medium");
  let checkboxValues = $state(["SMS"]);
  let selectedKeys = $state<string[]>([]);
  let page = $state(1);
  let pageSize = $state(10);
  let performanceElement: HTMLSpanElement;
  const onFrame = createPerformanceReporter(() => performanceElement ?? null);
  const carousel = createCarouselController();
  const gridWidth = ((395 - 8 * 2) / 3) * 2 + 8;
  const fg = $derived(dark ? "#f5f5f5" : "#222");
  const muted = $derived(dark ? "#aaa" : "#666");
</script>

<div style="font-family:sans-serif;padding:24px">
  <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
    <h1 style="margin-bottom:4px">Canvas UI · Svelte Demo</h1>
    <label style="display:flex;align-items:center;gap:6px;color:#475569;font-size:12px;cursor:pointer">
      <input type="checkbox" bind:checked={showGridGuides} />
      显示对齐辅助线（每格 {GUIDE_SPACING}px）
    </label>
    <label style="display:flex;align-items:center;gap:6px;color:#475569;font-size:12px;cursor:pointer">
      <input type="checkbox" bind:checked={showComponentBounds} />
      显示组件边框和尺寸
    </label>
  </div>
  <p style="margin-top:0;color:#666">
    Everything below is rendered onto a single HTML5 &lt;canvas&gt; by the
    engine — try the button, slider, switch and input.
  </p>
  <p
    style="margin-top:0;color:#333;font-size:12px;position:fixed;top:140px;right:50px;z-index:1000"
  >
    Render: <span bind:this={performanceElement}>warming up…</span>
  </p>
  <Canvas
    width={1400}
    height={6200}
    staticCache
    accessibility
    {onFrame}
    {showGridGuides}
    {showComponentBounds}
    ariaLabel="Svelte canvas demo"
    class={`${dark ? "dark" : "theme-light"} theme-purple`}
    style="border:1px solid #ddd;border-radius:12px"
  >
    <Group x={16} y={16}>
      <Rect
        width={1368}
        height={6168}
        color={dark ? "#1f1f1f" : "#fafafa"}
        radius={12}
        stroke={dark ? "#444" : "#e5e5e5"}
      />
      <Text
        x={40}
        y={44}
        fontSize={24}
        width={250}
        maxLines={1}
        color={fg}
        text={`${name || "world"}!`}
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
        onChange={(value) => (name = value)}
        color="#333"
      />
      <Button x={360} y={128} text="Click me" onClick={() => count++} />
      <Slider
        x={40}
        y={196}
        width={280}
        min={0}
        max={100}
        value={volume}
        onChange={(value) => (volume = value)}
      />
      <Switch
        x={40}
        y={260}
        checked={dark}
        onChange={(value) => (dark = value)}
      />
      <Text x={96} y={264} fontSize={14} color={fg} text="Dark mode" />
      <Circle x={96} y={364} radius={30} color="#1677ff" />
      <Button x={150} y={364} text="弹窗" onClick={() => (open = !open)} />
      <Dialog
        {open}
        title="Delete item?"
        width={320}
        closeOnBackdrop={false}
        onConfirm={() => (open = false)}
        onCancel={() => (open = false)}
      >
        <Text width={340} text="This action cannot be undone." />
        <Input
          y={60}
          width={280}
          placeholder="Type a name…"
          value={name}
          onChange={(value) => (name = value)}
        />
      </Dialog>
      <Tabs x={16} y={424} width={320} height={180} defaultActiveKey="profile" indicatorWidth={80}>
        <TabItem id="profile" title="Profile"
          ><Text x={12} y={12} text="Profile content" /></TabItem
        >
        <TabItem id="settings" title="Settings">
          <Text x={12} y={12} text="Settings content" /><Input
            x={12}
            y={20}
            placeholder="姓名"
          />
        </TabItem>
      </Tabs>
      <Textarea
        x={16}
        y={524}
        fontSize={24}
        width={280}
        rows={2}
        value={name}
        onChange={(value) => (name = value)}
      />
      <Dropdown
        x={16}
        y={624}
        options={dropdownOptions}
        searchable
        clearable
        maxVisibleOptions={4}
      />
      <Popover
        open={popoverOpen}
        x={20}
        y={680}
        trigger="click"
        onOpenChange={(value) => (popoverOpen = value)}
      >
        <Button text="Popover" onClick={() => (popoverOpen = true)} />
        <PopoverContent width={240} height={120}>
          <Input x={12} y={12} width={216} placeholder="姓名" />
          <Button
            x={12}
            y={60}
            text="确认"
            onClick={() => (popoverOpen = false)}
          />
        </PopoverContent>
      </Popover>
      <DatePicker x={150} y={680} visible />
      <Tooltip x={20} y={740} text="保存当前修改"
        ><Button text="Tooltip" /></Tooltip
      >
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
        onChange={(value) => (quantity = value)}
      />
      <Text x={20} y={1075} color={fg} text={`数量：${quantity ?? "未填写"}`} />
    </Group>

    <Rect x={16} y={1120} width={1368} height={1100} color={dark ? "#242424" : "#ffffff"} radius={16} stroke={dark ? "#444" : "#e5e5e5"} />
    <Text x={44} y={1144} fontSize={18} color={fg} text="展示、轮播与滚动" />
    <Group x={-381} y={1120}>
    <Progress x={425} y={50} value={56} borderRadius={0} showText />
    <Progress x={425} y={90} value={56} width={120} borderRadius={0} showText type="circle" />
    <Stack x={881} y={130} direction="horizontal" gap={12}>
      {#each imageFits as objectFit (objectFit)}
        <Image
          src="https://picsum.photos/id/123/220/100"
          width={100}
          height={100}
          {objectFit}
        />
      {/each}
    </Stack>
    <Flex x={425} y={240} width={320} wrap>
      <Collapse width={320} defaultActiveKeys={["details"]} accordion>
        <CollapseItem id="details" title="Details" height={72}
          ><Text x={12} y={8} text="Panel content" /><Input
            x={12}
            y={24}
            placeholder="姓名"
          /></CollapseItem
        >
        <CollapseItem id="more" title="More"
          ><Input x={12} y={8} placeholder="姓名" /></CollapseItem
        >
        <CollapseItem id="more2" title="More2" height={72}
          ><Input x={12} y={8} placeholder="姓名2" /></CollapseItem
        >
      </Collapse>
      <Radio
        y={40}
        options={radioOptions}
        value={radioValue}
        onChange={(value) => (radioValue = value)}
      />
      <Checkbox
        y={60}
        options={checkboxOptions}
        value={checkboxValues}
        onChange={(value) => {
          checkboxValues = value;
        }}
      />
    </Flex>
    <Upload
      x={881}
      y={240}
      height={60}
      accept="image/*"
      icon="search"
      text="上传"
      multiple
      onChange={(files) => console.log("Selected files:", files)}
    />
    <Carousel
      x={425}
      y={650}
      width={320}
      height={180}
      vertical
      controller={carousel}
      autoplay={false}
      onChange={(index) => console.log("Active carousel index:", index)}
    >
      <CarouselItem
        ><Image
          width={320}
          height={180}
          src="https://picsum.photos/id/1/200/300"
          objectFit="cover"
        /></CarouselItem
      >
      <CarouselItem
        ><Image
          width={320}
          height={180}
          src="https://picsum.photos/id/11/200/300"
          objectFit="cover"
        /></CarouselItem
      >
    </Carousel>
    <Button
      x={425}
      y={840}
      width={72}
      text="上一张"
      onClick={carousel.previous}
    />
    <Button x={505} y={840} width={72} text="下一张" onClick={carousel.next} />
    <ScrollView
      x={831}
      y={650}
      width={280}
      height={380}
      scrollbarWidth={10}
      scrollbarThumbColor="red"
      {scrollbarTrackColor}
      scrollbarRadius={5}
      scrollbarThumbInset={2}
      onScroll={(top) => console.log(top)}
    >
      <Text x={12} y={12} text="联系方式" />
      <Input x={12} y={60} placeholder="姓名" /><Input
        x={12}
        y={100}
        placeholder="邮箱"
      />
      <Stack x={12} y={140} gap={24}>
        {#each tableRows as row, index (row.key)}<Input
            key={row.key}
            placeholder={`邮箱${index + 1}`}
          />{/each}
      </Stack>
    </ScrollView>
    </Group>
    <Rect x={16} y={2260} width={1368} height={1450} color={dark ? "#242424" : "#ffffff"} radius={16} stroke={dark ? "#444" : "#e5e5e5"} />
    <Text x={44} y={2284} fontSize={18} color={fg} text="布局、绘制与媒体" />
    <Group x={-716} y={2260}>
    <CustomDraw
      x={825}
      y={24}
      width={160}
      height={100}
      draw={drawCustom}
      onClick={(event) => console.log("Canvas event:", event)}
    />
    <Icon
      name="home"
      x={825}
      y={104}
      size={24}
      variant="solid"
      color="#1677ff"
    />
    <Icon name="heart" x={945} y={224} variant="solid" color="#e74c3c" />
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
      <GridItem columnSpan={2} backgroundColor="#ccc"
        ><Rect width={gridWidth} height={40} color="red" /><Text
          y={6}
          width={gridWidth}
          text="跨两列的内容组"
        /><Text
          y={24}
          width={gridWidth}
          textAlign="center"
          text="跨两列的内容组"
        /></GridItem
      >
      <GridItem backgroundColor="#ddd"
        ><Rect width={80} height={40} color="#d5e5ff" /><Text
          y={6}
          text="1列的内容组1列的内容组2列的内容组3列的内容组4列的内容组5列的内容组6列的内容组7列的内容组8列的内容组9列的内容组10列的内容组"
        /></GridItem
      >
      {#each gridData as item (item.id)}
        <GridItem key={item.id} backgroundColor="#ddd"
          ><Rect width={80} height={40} color="#d5e5ff" /><Text
            y={6}
            text={item.name}
          /></GridItem
        >
      {/each}
    </Grid>
    <Video
      x={760}
      y={590}
      src={videoSrc}
      width={320}
      height={180}
      objectFit="cover"
      {paused}
      onPausedChange={(value) => (paused = value)}
      controls
      muted={false}
      controlsOnHover
      loop
    />
    <Button
      x={1080}
      y={590}
      width={100}
      text={paused ? "播放" : "暂停"}
      onClick={() => (paused = !paused)}
    />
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
      direction={stackHorizontal ? "horizontal" : "vertical"}
      gap={12}
      align="center"
    >
      <Text color={fg} text="Stack 自动排列" /><Input
        width={180}
        placeholder="在 Stack 中输入"
      />
      <Button
        text={stackHorizontal ? "切换纵向" : "切换横向"}
        onClick={() => (stackHorizontal = !stackHorizontal)}
      />
    </Stack>
    <Button
      x={1100}
      y={1190}
      width={160}
      text={flexNarrow ? "加宽 Flex" : "缩窄 Flex"}
      onClick={() => (flexNarrow = !flexNarrow)}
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
      <Button width={80} text="搜索" onClick={() => message.info("搜索")} />
      <Button width={80} text="筛选" onClick={() => message.info("筛选")} />
      <Flex width={360} gap={10} align="center" wrap>
        <Input
          width={100}
          flexGrow={1}
          flexShrink={1}
          placeholder="Flex 搜索2"
        />
        <Button width={80} text="搜索2" onClick={() => message.info("搜索2")} />
        <Button width={80} text="筛选2" />
      </Flex>
    </Flex>
    </Group>
    <Rect x={16} y={3740} width={1368} height={1020} color={dark ? "#242424" : "#ffffff"} radius={16} stroke={dark ? "#444" : "#e5e5e5"} />
    <Text x={44} y={3764} fontSize={18} color={fg} text="导航与数据" />
    <Group x={24} y={2660}>
    <Menu
      x={20}
      y={1140}
      width={240}
      height={320}
      items={menuItems}
      defaultExpandedKeys={["docs", "components"]}
      defaultSelectedKey="input"
      onSelect={(key: string) => console.log(key)}
    />
    </Group>
    <Group x={-200} y={2360}>
    <Table
      x={570}
      y={1440}
      width={tableWidth}
      height={520}
      columns={tableColumns}
      rows={tableRows}
      selectable
      selectedRowKeys={selectedKeys}
      onSelectionChange={(keys) => {
        selectedKeys = keys;
      }}
      emptyText="No matching users"
      borderColor="#e5e7eb"
      borderWidth={1}
      showRowBorder={false}
      showVerticalBorder
    />
    <Pagination
      x={570}
      y={1880}
      total={100}
      current={page}
      {pageSize}
      onChange={(value) => (page = value)}
      onPageSizeChange={(value) => (pageSize = value)}
    />
    </Group>
    <Rect x={16} y={4800} width={1368} height={900} color={dark ? "#242424" : "#ffffff"} radius={16} stroke={dark ? "#444" : "#e5e5e5"} />
    <Group x={28} y={3320}>
    <Stack x={16} y={1480} gap={24}>
      <Text fontSize={20} color={fg} text="Glass Components" />
      <Text fontSize={14} color={muted} text="玻璃态组件演示" /><Circle
        radius={30}
        color="red"
      />
      <GlassInput
        width={280}
        value={name}
        onChange={(value) => (name = value)}
        placeholder="玻璃输入框"
        ariaLabel="玻璃输入框"
        clearable
      />
      <GlassButton text="Click me" onClick={() => count++} />
      <GlassSlider
        width={280}
        min={0}
        max={100}
        value={volume}
        onChange={(value) => (volume = value)}
        ariaLabel="玻璃滑块"
      />
      <GlassSwitch
        checked={dark}
        onChange={(value) => (dark = value)}
        ariaLabel="玻璃开关"
      />
      <Text fontSize={14} color={fg} text="Dark mode" />
      <GlassTabs width={240} defaultValue="week" options={glassTabs} />
      <GlassCard width={200} height={132}>
        <Text x={18} y={24} text="玻璃卡片" fontSize={18} color={fg} />
        <GlassButton
          x={18}
          y={48}
          width={130}
          text="试试点击"
          onClick={() => message.info("卡片按钮")}
        />
      </GlassCard>
      <GlassRadio
        options={glassRadioOptions}
        defaultValue="单选一"
        color={fg}
        ariaLabel="玻璃单选框"
      />
      <GlassCheckbox
        options={glassCheckboxOptions}
        defaultValue={["多选一"]}
        color={fg}
        ariaLabel="玻璃多选框"
      />
    </Stack>
    </Group>
  </Canvas>
</div>
