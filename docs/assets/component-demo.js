(() => {
    const records = [
        { en: 'Canvas dashboard', zh: '画布仪表盘', value: 82 },
        { en: 'Profile editor', zh: '资料编辑器', value: 64 },
        { en: 'Media library', zh: '媒体资源库', value: 48 },
        { en: 'Project timeline', zh: '项目时间线', value: 91 },
        { en: 'Team workspace', zh: '团队工作区', value: 73 },
        { en: 'Design system', zh: '设计系统', value: 57 },
        { en: 'Release notes', zh: '版本记录', value: 38 },
        { en: 'Customer portal', zh: '客户门户', value: 76 },
        { en: 'Analytics report', zh: '数据分析报告', value: 88 },
        { en: 'Settings panel', zh: '设置面板', value: 52 },
    ];
    const galleryComponents = new Set([
        'canvas',
        'canvas-view',
        'custom-draw',
        'group',
        'grid',
        'grid-item',
        'rect',
        'circle',
        'text',
    ]);

    const { ICON_NAMES, drawIcon: drawLibraryIcon } = window.CanvasUIIconDemo;

    function drawIconGlyph(ctx, name, x, y, size, color, variant, strokeWidth) {
        ctx.save();
        try {
            ctx.translate(x, y);
            drawLibraryIcon(ctx, { name, size, color, variant, strokeWidth });
        } finally {
            ctx.restore();
        }
    }
    function fallbackCopy(text) {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand('copy');
        } catch (error) {
            /* ignore copy failures */
        }
        document.body.removeChild(area);
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
        } else {
            fallbackCopy(text);
        }
    }

    document.addEventListener(
        'keydown',
        () => {
            document
                .querySelectorAll('.demo-canvas.pointer-focused')
                .forEach((canvas) => canvas.classList.remove('pointer-focused'));
        },
        true,
    );
    document.querySelectorAll('.demo-canvas').forEach(setupDemo);

    function setupDemo(canvas) {
        const context = canvas.getContext('2d');
        const demo = canvas.closest('.component-demo');
        const status = demo.querySelector('.demo-status');
        const component = canvas.dataset.component;
        const chinese = canvas.dataset.lang === 'zh-CN';
        // Palette mirrors src/canvas-ui/theme.css so the Canvas demos match the real components.
        const C = {
            primary: '#1668dc',
            primaryHover: '#1255b4',
            primaryDark: '#3c85ec',
            primarySoft: '#e8f0fb',
            primaryTint: 'rgba(22, 119, 255, 0.1)',
            border: '#d9d9d9',
            borderSoft: '#e3e7ed',
            track: '#f0f0f0',
            text: '#333333',
            textSecondary: '#595959',
            textMuted: '#999999',
            white: '#ffffff',
            dialogTitle: '#1f1f1f',
            dialogBorder: '#f0f0f0',
            collapseBg: '#fafafa',
            collapseColor: '#262626',
            mask: 'rgba(0, 0, 0, 0.45)',
        };
        const TILE_COLORS = [
            '#1668dc',
            '#52a81b',
            '#d48806',
            '#eb2f96',
            '#722ed1',
            '#13a8a8',
            '#e85d20',
            '#2f54eb',
            '#a61d24',
            '#389e72',
        ];
        const GRID_ITEM_LAYOUT = [
            { c: 0, r: 0, cs: 2, rs: 1 },
            { c: 0, r: 1, cs: 1, rs: 2 },
            { c: 1, r: 1, cs: 1, rs: 1 },
            { c: 1, r: 2, cs: 1, rs: 1 },
            { c: 0, r: 3, cs: 2, rs: 1 },
            { c: 0, r: 4, cs: 1, rs: 1 },
            { c: 1, r: 4, cs: 1, rs: 1 },
        ];
        const state = {
            activeInput: -1,
            canvasViewCell: -1,
            canvasViewFit: 0,
            checked: records.map(() => false),
            choiceSelected: [],
            counts: Array(10).fill(0),
            dates: records.map((_, index) => 10 + index),
            dialog: false,
            dialogRow: 0,
            dragging: null,
            expanded: records.map((_, index) => index === 0),
            files: Array(10).fill(''),
            form: {
                role: 'Individual',
                interests: [],
                notifications: false,
                agreement: false,
                attachment: '',
            },
            formError: '',
            formSubmitted: null,
            uploadFiles: [],
            hoverId: null,
            iconVariant: 'outline',
            openDate: -1,
            openSelect: -1,
            playing: Array(10).fill(false),
            pressedId: null,
            progress: records.map((record) => record.value),
            popupOpen: false,
            popupFocus: false,
            alertClosed: false,
            messages: [],
            nextMessageId: 0,
            numberDraft: '2',
            numberValue: 2,
            stackDirection: 'vertical',
            flexNarrow: false,
            radio: 0,
            scrollTop: 0,
            scrollDragY: 0,
            scrollDragTop: 0,
            selected: 0,
            selections: records.map((_, index) => index % 3),
            switches: records.map((_, index) => index % 3 === 0),
            text: records.map((record) => (chinese ? record.zh : record.en)),
            values: records.map((record) => record.value),
            videoTime: records.map((_, index) => 12 + index * 3),
        };
        let width = 0;
        let height = 0;
        let pixelRatio = 1;
        let targets = [];
        let videoTimer = null;

        if (!context) {
            status.textContent = chinese
                ? '当前浏览器无法创建 Canvas 2D 上下文。'
                : 'This browser could not create a Canvas 2D context.';
            return;
        }

        const label = (english, chineseText) => (chinese ? chineseText : english);
        const name = (record) => (chinese ? record.zh : record.en);
        const notify = (message) => {
            status.textContent = message;
        };

        function roundRect(x, y, w, h, radius, fill, stroke, lineWidth = 1) {
            context.beginPath();
            context.roundRect(x, y, w, h, radius);
            if (fill) {
                context.fillStyle = fill;
                context.fill();
            }
            if (stroke) {
                context.lineWidth = lineWidth;
                context.strokeStyle = stroke;
                context.stroke();
            }
        }

        function write(text, x, y, size, color, maxWidth, align = 'left') {
            context.save();
            context.font = `${size}px system-ui, -apple-system, sans-serif`;
            context.fillStyle = color;
            context.textAlign = align;
            context.textBaseline = 'middle';
            if (maxWidth !== undefined) {
                context.fillText(String(text), x, y, maxWidth);
            } else {
                context.fillText(String(text), x, y);
            }
            context.restore();
        }

        function ellipsize(text, maxWidth) {
            const value = String(text);
            if (context.measureText(value).width <= maxWidth) return value;
            const ellipsis = '…';
            let low = 0;
            let high = value.length;
            while (low < high) {
                const middle = Math.ceil((low + high) / 2);
                if (context.measureText(value.slice(0, middle) + ellipsis).width <= maxWidth)
                    low = middle;
                else high = middle - 1;
            }
            return value.slice(0, low) + ellipsis;
        }

        function target(id, x, y, w, h, action, dragAction = null) {
            targets.push({ id, x, y, w, h, action, dragAction });
        }

        function isHover(id) {
            return state.hoverId === id;
        }

        function isPressed(id) {
            return state.pressedId === id;
        }

        function drawShell(title) {
            context.clearRect(0, 0, width, height);
            roundRect(0, 0, width, height, 8, '#f6f8fc', C.border);

            context.save();
            context.beginPath();
            context.roundRect(0, 0, width, height, 8);
            context.clip();

            context.fillStyle = C.dialogTitle;
            context.fillRect(0, 0, width, 54);
            context.fillStyle = '#52c41a';
            context.beginPath();
            context.arc(20, 27, 5, 0, Math.PI * 2);
            context.fill();
            write(title, 34, 21, 15, '#ffffff', width - 190, 'left');
            write(
                label('Canvas preview', 'Canvas 演示'),
                width - 16,
                21,
                11,
                '#c5d4eb',
                150,
                'right',
            );
            write(
                label('Click or drag to interact', '点击或拖动体验交互'),
                16,
                40,
                10,
                '#c5d4eb',
                width - 32,
                'left',
            );
            context.restore();
        }

        function drawStackDemo() {
            drawShell('Stack');
            const horizontal = state.stackDirection === 'horizontal';
            const choose = (direction) => {
                state.stackDirection = direction;
                notify(`${label('Direction', '排列方向')}: ${direction}`);
                draw();
            };
            drawButton(
                'stack-vertical',
                16,
                68,
                110,
                30,
                label('Vertical', '纵向'),
                () => choose('vertical'),
                horizontal ? C.white : C.primary,
                horizontal ? C.text : C.white,
            );
            drawButton(
                'stack-horizontal',
                136,
                68,
                110,
                30,
                label('Horizontal', '横向'),
                () => choose('horizontal'),
                horizontal ? C.primary : C.white,
                horizontal ? C.white : C.text,
            );
            const sizes = [
                { w: 70, h: 32 },
                { w: 90, h: 40 },
                { w: 60, h: 28 },
            ];
            let cursor = 0;
            sizes.forEach((size, index) => {
                const x = 20 + (horizontal ? cursor : 0);
                const y = 122 + (horizontal ? 0 : cursor);
                roundRect(x, y, size.w, size.h, 6, TILE_COLORS[index]);
                write(
                    String(index + 1),
                    x + size.w / 2,
                    y + size.h / 2,
                    14,
                    C.white,
                    size.w,
                    'center',
                );
                cursor += (horizontal ? size.w : size.h) + 10;
            });
        }

        function drawFlexDemo() {
            drawShell('Flex');
            const available = state.flexNarrow ? 180 : 260;
            drawButton(
                'flex-toggle',
                16,
                68,
                160,
                30,
                state.flexNarrow
                    ? label('Expand container', '加宽容器')
                    : label('Narrow container', '缩窄容器'),
                () => {
                    state.flexNarrow = !state.flexNarrow;
                    notify(
                        state.flexNarrow
                            ? label('Narrow container', '容器已缩窄')
                            : label('Wide container', '容器已加宽'),
                    );
                    draw();
                },
            );
            roundRect(16, 118, available, 116, 5, C.white, C.border);
            const inputWidth = available - 10 - 70;
            roundRect(16, 124, inputWidth, 32, 4, C.primarySoft, C.border);
            write(
                label('Flexible input', '伸缩输入框'),
                22,
                140,
                11,
                C.text,
                inputWidth - 12,
                'left',
            );
            roundRect(26 + inputWidth, 124, 70, 32, 4, C.primary);
            write(label('Search', '搜索'), 61 + inputWidth, 140, 11, C.white, 60, 'center');
            roundRect(16, 166, Math.min(available, 100), 32, 4, TILE_COLORS[1]);
            write(label('Next row', '下一行'), 66, 182, 11, C.white, 90, 'center');
        }

        function drawGridItemDemo() {
            drawShell('GridItem');
            const gap = 8;
            const left = 14;
            const cellH = 70;
            const colW = (width - left * 2 - gap) / 2;
            GRID_ITEM_LAYOUT.forEach((it, index) => {
                const record = records[index % records.length];
                const x = left + it.c * (colW + gap);
                const y = 62 + it.r * (cellH + gap);
                const w = it.cs * colW + (it.cs - 1) * gap;
                const h = it.rs * cellH + (it.rs - 1) * gap;
                const id = `tile-${index}`;
                const selected = state.selected === index;
                const hovered = isHover(id);
                const color = TILE_COLORS[index % TILE_COLORS.length];
                const stroke = selected
                    ? '#ffffff'
                    : hovered
                      ? 'rgba(255, 255, 255, 0.6)'
                      : 'rgba(0, 0, 0, 0.08)';
                roundRect(x, y, w, h, 8, color, stroke, 1);
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    x + 12,
                    y + 18,
                    12,
                    '#ffffff',
                    w - 24,
                );
                const span = [];
                if (it.cs > 1) span.push(`colSpan ${it.cs}`);
                if (it.rs > 1) span.push(`rowSpan ${it.rs}`);
                write(
                    span.length ? span.join(' · ') : `${label('Value', '数值')} ${record.value}%`,
                    x + 12,
                    y + 38,
                    11,
                    'rgba(255, 255, 255, 0.85)',
                    w - 24,
                );
                target(id, x, y, w, h, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${label('selected', '已选中')}`);
                    draw();
                });
            });
        }

        function scrollViewMetrics() {
            const x = 14;
            const y = 82;
            const viewportWidth = width - 28;
            const viewportHeight = 200;
            const rowHeight = 44;
            const rowStep = 52;
            const contentHeight = 8 + (records.length - 1) * rowStep + rowHeight;
            const maxScroll = Math.max(0, contentHeight - viewportHeight);
            const thumbHeight = Math.min(
                viewportHeight,
                Math.max(18, (viewportHeight * viewportHeight) / contentHeight),
            );
            const thumbY =
                y +
                (maxScroll ? ((viewportHeight - thumbHeight) * state.scrollTop) / maxScroll : 0);
            return {
                x,
                y,
                viewportWidth,
                viewportHeight,
                rowHeight,
                rowStep,
                maxScroll,
                thumbHeight,
                thumbY,
            };
        }

        function setScrollViewTop(value) {
            const { maxScroll } = scrollViewMetrics();
            const next = Math.max(0, Math.min(maxScroll, value));
            if (next === state.scrollTop) return false;
            state.scrollTop = next;
            notify(`${label('Scroll position', '滚动位置')}: ${Math.round(next)} / ${maxScroll}`);
            draw();
            return true;
        }

        function drawScrollView() {
            drawShell('ScrollView');
            const {
                x,
                y,
                viewportWidth,
                viewportHeight,
                rowHeight,
                rowStep,
                maxScroll,
                thumbHeight,
                thumbY,
            } = scrollViewMetrics();
            write(label('Scroll inside the viewport', '在视口内滚动'), x, 68, 11, C.textMuted);
            roundRect(x, y, viewportWidth, viewportHeight, 4, C.white, C.border);
            context.save();
            context.beginPath();
            context.rect(x, y, viewportWidth, viewportHeight);
            context.clip();
            records.forEach((record, index) => {
                const rowY = y + 8 + index * rowStep - state.scrollTop;
                if (rowY + rowHeight <= y || rowY >= y + viewportHeight) return;
                const id = `scroll-item-${index}`;
                const rowX = x + 8;
                const rowWidth = viewportWidth - 24;
                roundRect(
                    rowX,
                    rowY,
                    rowWidth,
                    rowHeight,
                    6,
                    state.selected === index ? C.primarySoft : '#f8fafc',
                    C.borderSoft,
                );
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    rowX + 10,
                    rowY + rowHeight / 2,
                    12,
                    C.text,
                    rowWidth - 20,
                );
                const hitY = Math.max(y, rowY);
                const hitBottom = Math.min(y + viewportHeight, rowY + rowHeight);
                target(id, rowX, hitY, rowWidth, hitBottom - hitY, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${label('selected', '已选中')}`);
                    draw();
                });
            });
            context.restore();

            const trackX = x + viewportWidth - 6;
            context.fillStyle = 'rgba(0, 0, 0, 0.08)';
            context.fillRect(trackX, y, 6, viewportHeight);
            roundRect(trackX + 1, thumbY, 4, thumbHeight, 3, 'rgba(0, 0, 0, 0.35)');
            target(
                'scroll-thumb',
                trackX - 6,
                thumbY,
                12,
                thumbHeight,
                (point) => {
                    state.scrollDragY = point.y;
                    state.scrollDragTop = state.scrollTop;
                },
                (point) => {
                    if (maxScroll) {
                        setScrollViewTop(
                            state.scrollDragTop +
                                ((point.y - state.scrollDragY) * maxScroll) /
                                    (viewportHeight - thumbHeight),
                        );
                    }
                },
            );
        }

        function drawMessageDemo() {
            drawShell('Message');
            const samples = [
                {
                    title: label('Information', '信息提示'),
                    icon: 'info',
                    bg: '#e6f4ff',
                    border: '#91caff',
                    color: '#1677ff',
                },
                {
                    title: label('Saved successfully', '保存成功'),
                    icon: 'check',
                    bg: '#f6ffed',
                    border: '#b7eb8f',
                    color: '#389e0d',
                },
                {
                    title: label('Please check your input', '请检查输入'),
                    icon: 'warning',
                    bg: '#fffbe6',
                    border: '#ffe58f',
                    color: '#d48806',
                },
                {
                    title: label('Save failed', '保存失败'),
                    icon: 'close',
                    bg: '#fff2f0',
                    border: '#ffccc7',
                    color: '#cf1322',
                },
            ];
            const removeMessage = (id) => {
                const index = state.messages.findIndex((entry) => entry.id === id);
                if (index < 0) return;
                const [entry] = state.messages.splice(index, 1);
                clearTimeout(entry.timer);
                draw();
            };
            const buttonWidth = Math.min(110, (width - 52) / 2);
            samples.forEach((item, index) => {
                const x = 20 + (index % 2) * (buttonWidth + 12);
                const y = 62 + Math.floor(index / 2) * 42;
                drawButton(`message-${index}`, x, y, buttonWidth, 32, item.title, () => {
                    if (state.messages.length === 3) removeMessage(state.messages[0].id);
                    const id = ++state.nextMessageId;
                    const timer = setTimeout(() => removeMessage(id), 3000);
                    state.messages.push({ id, item, timer });
                    notify(label('Message shown for 3 seconds', '消息显示 3 秒'));
                    draw();
                });
            });
            state.messages.forEach(({ id, item }, index) => {
                const x = 20;
                const y = 154 + index * 52;
                const w = Math.min(320, width - 40);
                roundRect(x, y, w, 44, 6, item.bg, item.border);
                drawIconGlyph(context, item.icon, x + 12, y + 12, 20, item.color);
                write(item.title, x + 40, y + 22, 14, C.text, w - 80);
                drawIconGlyph(context, 'close', x + w - 25, y + 15, 14, item.color);
                target(`message-close-${id}`, x + w - 32, y, 32, 32, () => removeMessage(id));
            });
        }

        function drawAlertDemo() {
            drawShell('Alert');
            const samples = [
                {
                    title: label('Information', '信息提示'),
                    icon: 'info',
                    bg: '#e6f4ff',
                    border: '#91caff',
                    color: '#1677ff',
                },
                {
                    title: label('Saved successfully', '保存成功'),
                    icon: 'check',
                    bg: '#f6ffed',
                    border: '#b7eb8f',
                    color: '#389e0d',
                },
                {
                    title: label('Please check your input', '请检查输入'),
                    icon: 'warning',
                    bg: '#fffbe6',
                    border: '#ffe58f',
                    color: '#d48806',
                },
                {
                    title: label('Save failed', '保存失败'),
                    icon: 'close',
                    bg: '#fff2f0',
                    border: '#ffccc7',
                    color: '#cf1322',
                },
            ];
            samples.forEach((item, index) => {
                if (index === 3 && state.alertClosed) return;
                const x = 20;
                const y = 62 + index * 54;
                const w = Math.min(360, width - 40);
                roundRect(x, y, w, 44, 6, item.bg, item.border);
                drawIconGlyph(context, item.icon, x + 12, y + 12, 20, item.color);
                write(item.title, x + 40, y + 22, 14, C.text, w - 80);
                if (index === 3) {
                    drawIconGlyph(context, 'close', x + w - 25, y + 15, 14, item.color);
                    target('alert-close', x + w - 32, y, 32, 32, () => {
                        state.alertClosed = true;
                        notify(label('Alert closed', '提示已关闭'));
                        draw();
                    });
                }
            });
        }

        function drawPopupDemo() {
            const tooltip = component === 'tooltip';
            drawShell(tooltip ? 'Tooltip' : 'Popover');
            const x = 26;
            const y = 110;
            drawButton(
                'popup-trigger',
                x,
                y,
                160,
                36,
                tooltip
                    ? label('Hover or focus', '悬停或聚焦')
                    : label('Click to open', '点击打开'),
                () => {
                    if (tooltip) return;
                    state.popupOpen = !state.popupOpen;
                    notify(
                        state.popupOpen
                            ? label('Popover opened', '弹层已打开')
                            : label('Popover closed', '弹层已关闭'),
                    );
                    draw();
                },
            );
            if (tooltip && (state.popupFocus || isHover('popup-trigger'))) {
                roundRect(x, 68, 210, 32, 6, '#262626');
                write(
                    label('Helpful information', '这是一条提示信息'),
                    x + 10,
                    84,
                    12,
                    C.white,
                    190,
                );
            } else if (!tooltip && state.popupOpen) {
                const panelY = 154;
                roundRect(x, panelY, 220, 90, 6, C.white, C.border);
                target('popup-panel', x, panelY, 220, 90, () => {});
                write(
                    label('Interactive content', '可交互的浮层内容'),
                    x + 12,
                    panelY + 22,
                    12,
                    C.text,
                );
                drawButton(
                    'popup-action',
                    x + 12,
                    panelY + 42,
                    100,
                    30,
                    label('Confirm', '确认'),
                    () => {
                        notify(label('Popover action clicked', '点击了浮层按钮'));
                        draw();
                    },
                );
            }
        }

        function drawTextDemo() {
            drawShell('Text');
            const sizes = [32, 28, 24, 20, 16, 14];
            const families = [
                'sans-serif',
                'serif',
                'monospace',
                'cursive',
                'system-ui',
                'Georgia',
            ];
            const tags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
            const x = 20;
            const startY = 84;
            const rowH = 48;
            sizes.forEach((size, i) => {
                const y = startY + i * rowH;
                write(`${tags[i]} · ${size}px`, x, y - 4, 11, C.textMuted, 90);
                write(families[i], x, y + 12, 9, C.textMuted, 90);
                context.save();
                context.font = `${size}px ${families[i]}`;
                context.fillStyle = i === 0 ? C.primary : C.text;
                context.textAlign = 'left';
                context.textBaseline = 'middle';
                context.fillText('Hello Canvas UI', x + 96, y, width - x - 116);
                context.restore();
            });
        }

        function drawCircleDemo() {
            drawShell('Circle');
            const radii = [12, 16, 20, 24, 14, 18];
            const x = 30;
            const startY = 84;
            const rowH = 56;
            TILE_COLORS.slice(0, 6).forEach((color, i) => {
                const cy = startY + i * rowH;
                const r = radii[i % radii.length];
                context.beginPath();
                context.arc(x + r, cy, r, 0, Math.PI * 2);
                context.fillStyle = color;
                context.fill();
                const labelX = x + r * 2 + 20;
                const labelW = Math.max(80, width - labelX - 20);
                write(`color: ${color}`, labelX, cy - 6, 11, C.text, labelW);
                write(`radius: ${r}`, labelX, cy + 10, 10, C.textMuted, labelW);
            });
        }

        function drawRectDemo() {
            drawShell('Rect');
            const radii = [0, 6, 12, 20, 8, 16];
            const x = 20;
            const startY = 74;
            const rowH = 50;
            const h = 32;
            TILE_COLORS.slice(0, 6).forEach((color, i) => {
                const y = startY + i * rowH;
                const w = 120 + (i % 3) * 34;
                const r = radii[i % radii.length];
                roundRect(x, y, w, h, r, color);
                const labelX = x + w + 16;
                const labelW = Math.max(80, width - labelX - 20);
                write(`color: ${color}`, labelX, y + 12, 11, C.text, labelW);
                write(`radius: ${r}`, labelX, y + 28, 10, C.textMuted, labelW);
            });
        }

        function drawGallery() {
            const title = component === 'canvas-view' ? 'CanvasView' : component;
            drawShell(title);
            const gap = 10;
            const left = 14;
            const tileWidth = (width - left * 2 - gap) / 2;
            const tileHeight = 70;
            const solid = component === 'grid' || component === 'grid-item';
            records.forEach((record, index) => {
                const column = index % 2;
                const row = Math.floor(index / 2);
                const x = left + column * (tileWidth + gap);
                const y = 62 + row * (tileHeight + 8);
                const id = `tile-${index}`;
                const selected = state.selected === index;
                const hovered = isHover(id);
                const color = TILE_COLORS[index % TILE_COLORS.length];
                const fill = solid
                    ? color
                    : selected
                      ? C.primarySoft
                      : hovered
                        ? '#f8fbff'
                        : '#ffffff';
                const stroke = solid
                    ? selected
                        ? '#ffffff'
                        : hovered
                          ? 'rgba(255, 255, 255, 0.6)'
                          : 'rgba(0, 0, 0, 0.08)'
                    : selected
                      ? '#1668dc'
                      : hovered
                        ? C.primary
                        : C.border;
                roundRect(
                    x,
                    y,
                    tileWidth,
                    tileHeight,
                    7,
                    fill,
                    stroke,
                    selected && !solid ? 1.5 : 1,
                );
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    x + 10,
                    y + 15,
                    11,
                    solid ? 'rgba(255, 255, 255, 0.92)' : selected ? C.primaryHover : C.textMuted,
                    tileWidth - 20,
                    'left',
                );
                if (solid) {
                    write(
                        `${label('Value', '数值')} ${records[index].value}%`,
                        x + 10,
                        y + 31,
                        11,
                        '#ffffff',
                        tileWidth - 20,
                    );
                } else {
                    drawGalleryItem(index, x + 10, y + 31, tileWidth - 20, selected);
                }
                target(id, x, y, tileWidth, tileHeight, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${label('selected', '已选中')}`);
                    draw();
                });
            });
        }

        function drawGalleryItem(index, x, y, itemWidth, selected) {
            const colors = [
                '#1668dc',
                '#52a81b',
                '#d48806',
                '#eb2f96',
                '#722ed1',
                '#13a8a8',
                '#e85d20',
                '#2f54eb',
                '#a61d24',
                '#389e72',
            ];
            const blue = colors[index];
            if (
                ['canvas', 'canvas-view', 'custom-draw', 'group', 'grid', 'grid-item'].includes(
                    component,
                )
            ) {
                roundRect(x, y + 3, 32, 18, 4, blue);
                write(
                    `${label('Value', '数值')} ${records[index].value}%`,
                    x + 42,
                    y + 12,
                    11,
                    selected ? C.primaryHover : C.text,
                    itemWidth - 46,
                );
                return;
            }
            if (component === 'rect') {
                roundRect(x, y, 36 + (index % 3) * 8, 24, 4, blue);
                write(`w:${36 + (index % 3) * 8} r:4`, x + 62, y + 12, 11, C.text, itemWidth - 66);
                return;
            }
            if (component === 'circle') {
                const r = 7 + (index % 4) * 2;
                context.beginPath();
                context.arc(x + 16, y + 12, r, 0, Math.PI * 2);
                context.fillStyle = blue;
                context.fill();
                write(`${label('radius', '半径')} ${r}px`, x + 36, y + 12, 11, C.text);
                return;
            }
            if (component === 'text') {
                write(
                    label('Canvas text rendering', 'Canvas 文本绘制'),
                    x,
                    y + 12,
                    11 + (index % 4),
                    index % 2 ? C.primaryHover : C.text,
                    itemWidth,
                );
                return;
            }
            if (component === 'icon') {
                drawIcon(x + 12, y + 12, index);
                write(
                    label(`Icon ${index + 1}`, `图标 ${index + 1}`),
                    x + 30,
                    y + 12,
                    11,
                    C.text,
                    itemWidth - 34,
                );
                return;
            }
        }

        function drawChart() {
            drawShell('CustomDraw');
            const left = 44;
            const top = 88;
            const chartWidth = width - 68;
            const chartHeight = 250;
            const columnWidth = chartWidth / records.length;
            write(label('Sample values', '示例数据'), left, 72, 12, C.textMuted);
            context.strokeStyle = C.border;
            context.beginPath();
            context.moveTo(left, top);
            context.lineTo(left, top + chartHeight);
            context.lineTo(left + chartWidth, top + chartHeight);
            context.stroke();
            records.forEach((record, index) => {
                const barWidth = Math.max(8, columnWidth * 0.6);
                const x = left + index * columnWidth + (columnWidth - barWidth) / 2;
                const barHeight = (chartHeight * record.value) / 100;
                const y = top + chartHeight - barHeight;
                const id = `bar-${index}`;
                roundRect(
                    x,
                    y,
                    barWidth,
                    barHeight,
                    4,
                    state.selected === index || isHover(id) ? C.primaryHover : C.primaryDark,
                );
                write(
                    String(index + 1),
                    x + barWidth / 2,
                    top + chartHeight + 15,
                    10,
                    C.textMuted,
                    barWidth,
                    'center',
                );
                target(id, x, y, barWidth, barHeight, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${record.value}%`);
                    draw();
                });
            });
            write(
                `${name(records[state.selected])} · ${records[state.selected].value}%`,
                left,
                388,
                12,
                C.text,
                chartWidth,
            );
        }

        function drawIcon(x, y, index) {
            context.strokeStyle = index % 2 ? '#52c41a' : '#1668dc';
            context.lineWidth = 2;
            context.beginPath();
            if (index % 3 === 0) {
                context.arc(x, y - 2, 5, 0, Math.PI * 2);
                context.moveTo(x - 8, y + 8);
                context.lineTo(x + 8, y + 8);
            } else if (index % 3 === 1) {
                context.moveTo(x - 7, y);
                context.lineTo(x + 7, y);
                context.moveTo(x, y - 7);
                context.lineTo(x, y + 7);
            } else {
                context.rect(x - 6, y - 6, 12, 12);
            }
            context.stroke();
        }

        function getRowHeight(index) {
            if (component === 'collapse') return 40 + (state.expanded[index] ? 46 : 0);
            if (component === 'textarea') return 44;
            return 37;
        }

        function drawRows() {
            drawShell(component);
            if (component === 'collapse') {
                drawCollapseList();
                return;
            }
            if (component !== 'choice') {
                drawSingleControl();
                return;
            }
            let y = 62;
            const controlX = Math.max(Math.round(width * 0.41), 148);
            const rowWidth = width - 28;
            const controlWidth = rowWidth - controlX + 6;
            records.forEach((record, index) => {
                const rowHeight = getRowHeight(index);
                const x = 14;
                roundRect(x, y, rowWidth, rowHeight - 4, 6, '#ffffff', C.border);
                write(
                    `${String(index + 1).padStart(2, '0')}`,
                    x + 10,
                    y + 16,
                    10,
                    C.textMuted,
                    20,
                    'left',
                );
                write(name(record), x + 32, y + 16, 11, C.text, controlX - 42, 'left');
                drawControl(index, controlX, y + 4, controlWidth, rowHeight - 12);
                if (component === 'collapse' && state.expanded[index]) {
                    roundRect(x + 30, y + 32, rowWidth - 42, 20, 4, C.collapseBg);
                    write(
                        `${name(record)} · ${label('Canvas-rendered panel content', 'Canvas 绘制的展开详情内容')}`,
                        x + 38,
                        y + 42,
                        10,
                        C.textMuted,
                        rowWidth - 58,
                        'left',
                    );
                }
                y += rowHeight;
            });
        }

        function drawSingleControl() {
            const x = 26;
            const controlWidth = Math.min(width - 52, 360);
            write(
                label('Try the control below', '体验下方组件'),
                x,
                82,
                13,
                C.textMuted,
                controlWidth,
            );
            if (component === 'form') {
                write(label('Name', '名称'), x, 114, 12, C.text);
                drawInput(0, x, 130, controlWidth, 32);
                drawControl(0, x, 176, controlWidth, 32);
            } else {
                drawControl(0, x, 103, controlWidth, component === 'textarea' ? 78 : 32);
            }

            if (component === 'dropdown' && state.openSelect >= 0) {
                drawDropdownMenu(x, controlWidth);
            }
            if (component === 'date-picker' && state.openDate >= 0) {
                drawDateMenu(x);
            }
        }

        function drawInputNumberDemo() {
            drawShell('InputNumber');
            const x = 26;
            const y = 103;
            const w = Math.min(width - 52, 200);
            write(
                label('Click to edit or use the arrows', '点击输入或使用上下按钮'),
                x,
                82,
                13,
                C.textMuted,
            );
            roundRect(x, y, w, 32, 4, C.white, state.activeInput === 0 ? C.primary : C.border);
            write(
                state.numberDraft || label('Enter a number', '输入数字'),
                x + 8,
                y + 16,
                12,
                state.numberDraft ? C.text : C.textMuted,
                w - 40,
            );
            context.beginPath();
            context.moveTo(x + w - 24, y);
            context.lineTo(x + w - 24, y + 32);
            context.moveTo(x + w - 24, y + 16);
            context.lineTo(x + w, y + 16);
            context.strokeStyle = C.border;
            context.stroke();
            write('⌃', x + w - 12, y + 8, 12, C.text, 20, 'center');
            write('⌄', x + w - 12, y + 24, 12, C.text, 20, 'center');
            target('number-input', x, y, w - 24, 32, () => {
                state.activeInput = 0;
                canvas.focus();
                draw();
            });
            for (const [id, offset, delta] of [
                ['up', 0, 1],
                ['down', 16, -1],
            ]) {
                target(`number-${id}`, x + w - 24, y + offset, 24, 16, () => {
                    normalizeNumberDemo();
                    state.numberValue = Math.max(0, Math.min(10, (state.numberValue ?? 0) + delta));
                    state.numberDraft = String(state.numberValue);
                    notify(`${label('Value', '当前值')}: ${state.numberDraft}`);
                    draw();
                });
            }
        }

        function parseNumberDemo(text) {
            if (text === '') return null;
            if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return undefined;
            const value = Number(text);
            return Number.isFinite(value) ? value : undefined;
        }

        function normalizeNumberDemo() {
            const parsed = parseNumberDemo(state.numberDraft);
            const value = parsed === undefined ? state.numberValue : parsed;
            state.numberValue = value === null ? null : Math.max(0, Math.min(10, value));
            state.numberDraft = state.numberValue === null ? '' : String(state.numberValue);
        }

        function drawButton(id, x, y, w, h, text, action, fill = C.primary, textColor = C.white) {
            const hovered = isHover(id);
            const pressed = isPressed(id);
            const primary = fill !== C.white;
            const bg = pressed
                ? primary
                    ? C.primaryHover
                    : C.primarySoft
                : hovered
                  ? primary
                      ? C.primaryHover
                      : '#f5f9ff'
                  : fill;
            const stroke = primary ? null : hovered ? C.primary : C.border;
            roundRect(x, y + (pressed ? 1 : 0), w, h, 6, bg, stroke);
            write(text, x + w / 2, y + h / 2 + (pressed ? 1 : 0), 12, textColor, w - 10, 'center');
            target(id, x, y, w, h, action);
        }

        function drawControl(index, x, y, controlWidth, controlHeight) {
            if (component === 'button') {
                const buttonWidth = Math.min(110, controlWidth);
                drawButton(
                    `btn-${index}`,
                    x,
                    y,
                    buttonWidth,
                    controlHeight,
                    `${label('Run', '点击')} · ${state.counts[index]}`,
                    () => {
                        state.counts[index] += 1;
                        notify(
                            `${name(records[index])} · ${label('clicked', '已点击')} ${state.counts[index]} ${label('times', '次')}`,
                        );
                        draw();
                    },
                );
            } else if (component === 'switch') {
                drawSwitch(index, x, y);
            } else if (component === 'choice') {
                drawChoice(index, x, y);
            } else if (component === 'dropdown') {
                drawSelect(index, x, y, controlWidth);
            } else if (component === 'slider') {
                drawSlider(index, x, y, controlWidth);
            } else if (component === 'input' || component === 'textarea') {
                drawInput(index, x, y, controlWidth, controlHeight);
            } else if (component === 'date-picker') {
                drawDate(index, x, y, controlWidth);
            } else if (component === 'form') {
                const btnW = Math.min(72, Math.floor((controlWidth - 10) / 2));
                drawButton(
                    `form-submit-${index}`,
                    x,
                    y,
                    btnW,
                    controlHeight,
                    state.checked[index] ? label('Saved', '已提交') : label('Submit', '提交'),
                    () => {
                        if (!state.text[index].trim()) {
                            notify(label('Please enter a name', '请输入名称'));
                            return;
                        }
                        state.activeInput = -1;
                        state.checked[index] = true;
                        notify(`${label('Submitted', '提交成功')}: ${state.text[index]}`);
                        draw();
                    },
                );
                drawButton(
                    `form-reset-${index}`,
                    x + btnW + 8,
                    y,
                    btnW,
                    controlHeight,
                    label('Reset', '重置'),
                    () => {
                        state.checked[index] = false;
                        state.text[index] = name(records[index]);
                        state.activeInput = -1;
                        notify(label('Form reset', '表单已重置'));
                        draw();
                    },
                    '#ffffff',
                    C.text,
                );
            } else if (component === 'upload') {
                const text = state.files[index] || label('Choose file', '选择文件');
                drawButton(
                    `upload-${index}`,
                    x,
                    y,
                    Math.min(126, controlWidth),
                    controlHeight,
                    text,
                    () => chooseFile(index),
                    C.textSecondary,
                );
            } else if (component === 'image') {
                const imageWidth = Math.min(88, controlWidth);
                const id = `img-${index}`;
                drawLandscape(x, y, imageWidth, controlHeight, isHover(id));
                write(
                    label('Canvas image', 'Canvas 图像'),
                    x + imageWidth + 10,
                    y + controlHeight / 2,
                    10,
                    isHover(id) ? '#1668dc' : C.textMuted,
                    controlWidth - imageWidth - 12,
                    'left',
                );
                target(id, x, y, controlWidth, controlHeight, () => {
                    notify(`${name(records[index])} · ${label('image selected', '已选中图片')}`);
                    draw();
                });
            } else if (component === 'video') {
                drawVideo(index, x, y, controlWidth, controlHeight);
            } else if (component === 'progress') {
                drawProgress(index, x, y, controlWidth);
            } else if (component === 'collapse') {
                drawCollapse(index, x, y, controlWidth, controlHeight);
            } else if (component === 'dialog') {
                drawButton(
                    `dlg-open-${index}`,
                    x,
                    y,
                    Math.min(112, controlWidth),
                    controlHeight,
                    label('Open dialog', '打开对话框'),
                    () => {
                        state.dialog = true;
                        state.dialogRow = index;
                        notify(
                            `${name(records[index])} · ${label('dialog opened', '已打开对话框')}`,
                        );
                        draw();
                    },
                    C.textSecondary,
                );
            }
        }

        function drawSwitch(index, x, y) {
            const on = state.switches[index];
            const id = `switch-${index}`;
            const hovered = isHover(id);
            const w = 44;
            const h = 24;
            const r = h / 2;
            roundRect(
                x,
                y + 3,
                w,
                h,
                r,
                on ? (hovered ? C.primaryHover : C.primary) : hovered ? '#c4ccd6' : C.border,
            );
            context.beginPath();
            context.arc(x + (on ? w - r : r), y + 3 + r, r - 3, 0, Math.PI * 2);
            context.fillStyle = C.white;
            context.fill();
            write(
                on ? label('On', '开启') : label('Off', '关闭'),
                x + w + 8,
                y + 3 + r,
                10,
                C.textMuted,
            );
            target(id, x, y, w + 48, 30, () => {
                state.switches[index] = !on;
                notify(
                    `${name(records[index])} · ${state.switches[index] ? label('on', '已开启') : label('off', '已关闭')}`,
                );
                draw();
            });
        }

        function drawChoice(index, x, y) {
            const checked = state.checked[index];
            const checkId = `check-${index}`;
            const checkHover = isHover(checkId);
            roundRect(
                x,
                y + 4,
                16,
                16,
                3,
                checked ? '#1668dc' : '#ffffff',
                checked || checkHover ? '#1668dc' : C.border,
            );
            if (checked) {
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.beginPath();
                context.moveTo(x + 4, y + 12);
                context.lineTo(x + 7, y + 15);
                context.lineTo(x + 13, y + 8);
                context.stroke();
            }
            write(
                checked ? label('Checked', '已多选') : label('Check', '多选'),
                x + 22,
                y + 12,
                10,
                checkHover ? '#1668dc' : C.textMuted,
            );
            target(checkId, x, y, 76, 24, () => {
                state.checked[index] = !checked;
                notify(
                    `${name(records[index])} · ${state.checked[index] ? label('checked', '已勾选') : label('unchecked', '已取消')}`,
                );
                draw();
            });

            const radioX = x + 84;
            const radioId = `radio-${index}`;
            const radioHover = isHover(radioId);
            const selected = state.radio === index;
            context.beginPath();
            context.arc(radioX + 8, y + 12, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = 1.5;
            context.strokeStyle = selected || radioHover ? '#1668dc' : C.border;
            context.stroke();
            if (selected) {
                context.beginPath();
                context.arc(radioX + 8, y + 12, 4, 0, Math.PI * 2);
                context.fillStyle = '#1668dc';
                context.fill();
            }
            write(
                label('Radio', '单选'),
                radioX + 20,
                y + 12,
                10,
                selected || radioHover ? '#1668dc' : C.textMuted,
            );
            target(radioId, radioX, y, 66, 24, () => {
                state.radio = index;
                notify(`${name(records[index])} · ${label('radio selected', '已设为单选项')}`);
                draw();
            });
        }

        function getSelectChoices() {
            return records.map(name);
        }

        function drawSelect(index, x, y, controlWidth) {
            const choices = getSelectChoices();
            const selected = state.selections[index] % choices.length;
            const boxWidth = Math.min(240, controlWidth);
            const id = `select-${index}`;
            const open = state.openSelect === index;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                32,
                4,
                '#ffffff',
                open || hovered ? '#1668dc' : C.border,
                open ? 1.5 : 1,
            );
            write(choices[selected], x + 9, y + 16, 12, C.text, boxWidth - 26);
            write(
                open ? '▴' : '▾',
                x + boxWidth - 12,
                y + 16,
                10,
                C.textMuted,
                undefined,
                'center',
            );
            target(id, x, y, boxWidth, 32, () => {
                state.openSelect = open ? -1 : index;
                draw();
            });
        }

        function drawDropdownMenu(controlX, controlWidth) {
            const choices = getSelectChoices();
            const boxWidth = Math.min(240, controlWidth);
            const index = state.openSelect;
            const anchorY = 103 + 32;
            const menuH = choices.length * 26 + 8;
            const menuY = anchorY + menuH > height - 6 ? anchorY - 25 - menuH - 4 : anchorY + 3;

            target('dropdown-backdrop', 0, 54, width, height - 54, () => {
                state.openSelect = -1;
                draw();
            });

            roundRect(controlX, menuY, boxWidth, menuH, 6, '#ffffff', C.border);
            choices.forEach((choice, optionIndex) => {
                const oy = menuY + 4 + optionIndex * 26;
                const optionId = `select-opt-${optionIndex}`;
                const active = state.selections[index] % choices.length === optionIndex;
                const hovered = isHover(optionId);
                if (active || hovered) {
                    roundRect(
                        controlX + 4,
                        oy,
                        boxWidth - 8,
                        24,
                        4,
                        active ? C.primarySoft : '#f5f5f5',
                    );
                }
                write(
                    choice,
                    controlX + 10,
                    oy + 12,
                    10,
                    active ? '#1668dc' : C.text,
                    boxWidth - 20,
                );
                target(optionId, controlX + 4, oy, boxWidth - 8, 24, () => {
                    state.selections[index] = optionIndex;
                    state.openSelect = -1;
                    notify(`${name(records[index])} · ${label('selected', '当前选项')}: ${choice}`);
                    draw();
                });
            });
        }

        function drawSlider(index, x, y, controlWidth) {
            const trackWidth = Math.min(140, controlWidth - 40);
            const value = state.values[index];
            const id = `slider-${index}`;
            const hovered = isHover(id) || state.dragging === id;
            roundRect(x, y + 10, trackWidth, 6, 3, C.track);
            roundRect(x, y + 10, (trackWidth * value) / 100, 6, 3, C.primary);
            context.beginPath();
            context.arc(x + (trackWidth * value) / 100, y + 13, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = hovered ? 2 : 1.5;
            context.strokeStyle = '#1668dc';
            context.stroke();
            write(`${value}%`, x + trackWidth + 10, y + 12.5, 10, C.text);
            const updateSlider = (point) => {
                state.values[index] = Math.round(
                    Math.max(0, Math.min(100, ((point.x - x) / trackWidth) * 100)),
                );
                notify(
                    `${name(records[index])} · ${label('value', '当前值')} ${state.values[index]}%`,
                );
                draw();
            };
            target(id, x - 6, y, trackWidth + 12, 26, updateSlider, updateSlider);
        }

        function drawInput(index, x, y, controlWidth, controlHeight) {
            const boxWidth = Math.min(200, controlWidth);
            const focused = state.activeInput === index;
            const id = `input-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                controlHeight,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || label('Click and type', '点击后输入文字'),
                x + 8,
                y + controlHeight / 2,
                10,
                state.text[index] ? C.text : C.textMuted,
                boxWidth - 16,
            );
            if (focused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(
                    x + boxWidth - 7,
                    x + 9 + context.measureText(state.text[index]).width,
                );
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, y + 5, 1.5, controlHeight - 10);
            }
            target(id, x, y, boxWidth, controlHeight, () => {
                state.activeInput = index;
                canvas.focus();
                notify(
                    `${name(records[index])} · ${label('Type to edit, Enter to save', '已聚焦，可直接键盘输入，按 Enter 保存')}`,
                );
                draw();
            });
        }

        function drawDate(index, x, y, controlWidth) {
            const day = String(state.dates[index]).padStart(2, '0');
            const value = `2026-11-${day}`;
            const boxWidth = Math.min(180, controlWidth);
            const id = `date-${index}`;
            const open = state.openDate === index;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                32,
                4,
                '#ffffff',
                open || hovered ? '#1668dc' : C.border,
                open ? 1.5 : 1,
            );
            write(`▦  ${value}`, x + 8, y + 16, 12, C.text);
            target(id, x, y, boxWidth, 32, () => {
                state.openDate = open ? -1 : index;
                draw();
            });
        }

        function drawDateMenu(controlX) {
            const index = state.openDate;
            const anchorY = 103 + 32;
            const menuW = 196;
            const menuH = 178;
            const menuY = anchorY + 3;
            const menuX = Math.min(controlX, width - menuW - 14);

            target('date-backdrop', 0, 54, width, height - 54, () => {
                state.openDate = -1;
                draw();
            });

            roundRect(menuX, menuY, menuW, menuH, 6, '#ffffff', C.border);
            write('2026-11', menuX + menuW / 2, menuY + 14, 11, C.dialogTitle, undefined, 'center');
            for (let day = 1; day <= 30; day += 1) {
                const col = (day - 1) % 7;
                const row = Math.floor((day - 1) / 7);
                const dx = menuX + 10 + col * 25;
                const dy = menuY + 28 + row * 28;
                const dayId = `day-${day}`;
                const active = state.dates[index] === day;
                const hovered = isHover(dayId);
                if (active || hovered) {
                    roundRect(dx, dy, 22, 22, 4, active ? '#1668dc' : C.primarySoft);
                }
                write(
                    String(day),
                    dx + 11,
                    dy + 11,
                    10,
                    active ? '#ffffff' : C.text,
                    undefined,
                    'center',
                );
                target(dayId, dx, dy, 22, 22, () => {
                    state.dates[index] = day;
                    state.openDate = -1;
                    notify(
                        `${name(records[index])} · ${label('date selected', '已选择日期')} 2026-11-${String(day).padStart(2, '0')}`,
                    );
                    draw();
                });
            }
        }

        function drawLandscape(x, y, w, h, hovered) {
            const sky = context.createLinearGradient(x, y, x, y + h);
            sky.addColorStop(0, '#b8dfff');
            sky.addColorStop(1, C.primarySoft);
            roundRect(x, y, w, h, 4, sky, hovered ? '#1668dc' : '#d0deef');
            context.save();
            context.beginPath();
            context.roundRect(x, y, w, h, 4);
            context.clip();
            context.fillStyle = '#78c58b';
            context.beginPath();
            context.ellipse(x + w * 0.52, y + h * 0.94, w * 0.58, h * 0.42, 0, 0, Math.PI * 2);
            context.fill();
            context.beginPath();
            context.arc(x + w * 0.78, y + h * 0.3, 4, 0, Math.PI * 2);
            context.fillStyle = '#ffc857';
            context.fill();
            context.restore();
        }

        function ensureVideoLoop() {
            const anyPlaying = state.playing.some(Boolean);
            if (anyPlaying && !videoTimer) {
                videoTimer = setInterval(() => {
                    state.playing.forEach((playing, index) => {
                        if (playing) state.videoTime[index] = (state.videoTime[index] + 1) % 60;
                    });
                    draw();
                }, 1000);
            } else if (!anyPlaying && videoTimer) {
                clearInterval(videoTimer);
                videoTimer = null;
            }
        }

        function drawVideo(index, x, y, controlWidth, controlHeight) {
            const w = Math.min(168, controlWidth);
            const id = `video-${index}`;
            const hovered = isHover(id);
            const playing = state.playing[index];
            const sec = String(state.videoTime[index]).padStart(2, '0');
            roundRect(x, y, w, controlHeight, 4, hovered ? '#2c3d59' : '#233149');
            write(
                playing ? 'Ⅱ' : '▶',
                x + 13,
                y + controlHeight / 2,
                10,
                '#ffffff',
                undefined,
                'center',
            );
            roundRect(x + 26, y + controlHeight / 2 - 2, w - 66, 4, 2, 'rgba(255, 255, 255, 0.35)');
            roundRect(
                x + 26,
                y + controlHeight / 2 - 2,
                ((w - 66) * state.videoTime[index]) / 60,
                4,
                2,
                C.white,
            );
            write(
                `00:${sec}`,
                x + w - 20,
                y + controlHeight / 2,
                9,
                '#ffffff',
                undefined,
                'center',
            );
            target(id, x, y, w, controlHeight, () => {
                state.playing[index] = !playing;
                ensureVideoLoop();
                notify(
                    `${name(records[index])} · ${state.playing[index] ? label('playing', '正在播放') : label('paused', '已暂停')}`,
                );
                draw();
            });
        }

        function drawProgress(index, x, y, controlWidth) {
            const w = Math.min(156, controlWidth - 40);
            roundRect(x, y + 6, w, 12, 6, C.track);
            roundRect(x, y + 6, (w * state.progress[index]) / 100, 12, 6, C.primary);
            write(`${state.progress[index]}%`, x + w + 10, y + 12, 10, C.text);
        }

        function drawCollapseList() {
            const x = 14;
            const rowWidth = width - 28;
            const headerHeight = 40;
            const contentHeight = 46;
            const startY = 62;
            const totalHeight = records.reduce(
                (total, _, index) =>
                    total + headerHeight + (state.expanded[index] ? contentHeight : 0),
                0,
            );

            context.save();
            context.beginPath();
            context.roundRect(x, startY, rowWidth, totalHeight, 8);
            context.clip();

            let y = startY;
            records.forEach((record, index) => {
                const open = state.expanded[index];
                const id = `collapse-${index}`;
                const hovered = isHover(id);

                context.fillStyle = hovered ? '#f0f5ff' : C.collapseBg;
                context.fillRect(x, y, rowWidth, headerHeight);
                write(
                    open ? '⌄' : '›',
                    x + 16,
                    y + headerHeight / 2,
                    14,
                    open ? C.primary : C.textSecondary,
                    undefined,
                    'center',
                );
                write(
                    name(record),
                    x + 34,
                    y + headerHeight / 2,
                    13,
                    C.collapseColor,
                    rowWidth - 50,
                );
                target(id, x, y, rowWidth, headerHeight, () => {
                    state.expanded[index] = !open;
                    notify(
                        `${name(record)} · ${state.expanded[index] ? label('expanded', '已展开') : label('collapsed', '已收起')}`,
                    );
                    draw();
                });

                context.strokeStyle = C.border;
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(x, y + headerHeight);
                context.lineTo(x + rowWidth, y + headerHeight);
                context.stroke();
                y += headerHeight;

                if (open) {
                    context.fillStyle = '#ffffff';
                    context.fillRect(x, y, rowWidth, contentHeight);
                    write(
                        label('Canvas-rendered panel content', 'Canvas 绘制的展开详情内容'),
                        x + 16,
                        y + 18,
                        11,
                        C.textMuted,
                        rowWidth - 32,
                    );
                    write(
                        `${name(record)} · ${index + 1}`,
                        x + 16,
                        y + 34,
                        10,
                        C.textMuted,
                        rowWidth - 32,
                    );
                    context.beginPath();
                    context.moveTo(x, y + contentHeight);
                    context.lineTo(x + rowWidth, y + contentHeight);
                    context.stroke();
                    y += contentHeight;
                }
            });

            context.restore();
            roundRect(x, startY, rowWidth, totalHeight, 8, null, C.border);
        }

        function drawCollapse(index, x, y, controlWidth, controlHeight) {
            const open = state.expanded[index];
            const id = `collapse-${index}`;
            const hovered = isHover(id);
            write(
                open ? '⌄' : '›',
                x + 6,
                y + controlHeight / 2,
                15,
                '#1668dc',
                undefined,
                'center',
            );
            write(
                open ? label('Hide details', '收起详情') : label('Show details', '展开详情'),
                x + 20,
                y + controlHeight / 2,
                10,
                hovered ? C.primaryHover : '#1668dc',
                controlWidth - 22,
            );
            target(id, x, y, controlWidth, controlHeight, () => {
                state.expanded[index] = !open;
                notify(
                    `${name(records[index])} · ${state.expanded[index] ? label('expanded', '已展开') : label('collapsed', '已收起')}`,
                );
                draw();
            });
        }

        let cvSource = null;
        let cvSourceCell = -2;
        function getCanvasViewSource(cell) {
            if (!cvSource) {
                cvSource = document.createElement('canvas');
                cvSource.width = 320;
                cvSource.height = 180;
            }
            if (cvSourceCell === cell) return cvSource;
            cvSourceCell = cell;
            const g = cvSource.getContext('2d');
            const bg = g.createLinearGradient(0, 0, 0, 180);
            bg.addColorStop(0, '#0f2a52');
            bg.addColorStop(1, '#12407a');
            g.fillStyle = bg;
            g.fillRect(0, 0, 320, 180);
            const cols = 4;
            const rows = 3;
            const cw = 320 / cols;
            const ch = 180 / rows;
            const palette = [
                '#1668dc',
                '#13a8a8',
                '#52c41a',
                '#fa8c16',
                '#eb2f96',
                '#722ed1',
                '#2f54eb',
                '#f5222d',
                '#fa541c',
                '#a0d911',
                '#eb2f96',
                '#08979c',
            ];
            for (let i = 0; i < cols * rows; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const cx = col * cw;
                const cy = row * ch;
                g.globalAlpha = 0.85;
                g.fillStyle = palette[i % palette.length];
                g.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
                g.globalAlpha = 1;
                if (i === cell) {
                    g.lineWidth = 4;
                    g.strokeStyle = '#ffffff';
                    g.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
                }
                g.fillStyle = '#ffffff';
                g.font = '12px sans-serif';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, cx + cw / 2, cy + ch / 2);
            }
            return cvSource;
        }

        function viewTransform(fit, dx, dy, dw, dh, sw, sh) {
            if (fit === 'fill') {
                return { offsetX: dx, offsetY: dy, scaleX: dw / sw, scaleY: dh / sh };
            }
            if (fit === 'cover') {
                const scale = Math.max(dw / sw, dh / sh);
                return {
                    offsetX: dx + (dw - sw * scale) / 2,
                    offsetY: dy + (dh - sh * scale) / 2,
                    scaleX: scale,
                    scaleY: scale,
                };
            }
            const scale = Math.min(dw / sw, dh / sh);
            return {
                offsetX: dx + (dw - sw * scale) / 2,
                offsetY: dy + (dh - sh * scale) / 2,
                scaleX: scale,
                scaleY: scale,
            };
        }

        function drawCanvasViewDemo() {
            drawShell('CanvasView');
            const source = getCanvasViewSource(state.canvasViewCell);
            const sw = source.width;
            const sh = source.height;

            const thumbW = 120;
            const thumbH = Math.round((thumbW * sh) / sw);
            const thumbX = 18;
            const thumbY = 70;
            roundRect(thumbX - 4, thumbY - 4, thumbW + 8, thumbH + 8, 8, '#ffffff', C.border);
            context.drawImage(source, thumbX, thumbY, thumbW, thumbH);
            write(
                label('Source canvas', '源画布'),
                thumbX,
                thumbY + thumbH + 18,
                11,
                C.textMuted,
                thumbW,
            );
            write(`${sw}×${sh}`, thumbX, thumbY + thumbH + 34, 10, C.textMuted, thumbW);

            const vx = thumbX + thumbW + 24;
            const vy = 70;
            const vw = Math.max(160, width - vx - 18);
            const vh = 200;
            const fits = ['contain', 'cover', 'fill'];
            const fit = fits[state.canvasViewFit] || 'contain';
            const t = viewTransform(fit, vx, vy, vw, vh, sw, sh);

            context.save();
            context.beginPath();
            context.rect(vx, vy, vw, vh);
            context.clip();
            context.fillStyle = '#0b1f3a';
            context.fillRect(vx, vy, vw, vh);
            context.drawImage(source, t.offsetX, t.offsetY, sw * t.scaleX, sh * t.scaleY);
            context.restore();
            roundRect(vx, vy, vw, vh, 8, null, C.border);
            write(fit, vx + 10, vy + 16, 11, 'rgba(255,255,255,0.75)', vw - 20);

            target('canvas-view', vx, vy, vw, vh, (point) => {
                const sx = (point.x - t.offsetX) / t.scaleX;
                const sy = (point.y - t.offsetY) / t.scaleY;
                if (sx < 0 || sy < 0 || sx > sw || sy > sh) return;
                const col = Math.min(3, Math.floor(sx / (sw / 4)));
                const row = Math.min(2, Math.floor(sy / (sh / 3)));
                state.canvasViewCell = row * 4 + col;
                notify(
                    `sourceX: ${Math.round(sx)}, sourceY: ${Math.round(sy)} · ${String.fromCharCode(65 + col)}${row + 1}`,
                );
                draw();
            });

            const btnY = vy + vh + 16;
            const btnW = 90;
            const btnH = 30;
            const gap = 8;
            fits.forEach((f, i) => {
                const bx = vx + i * (btnW + gap);
                const active = i === state.canvasViewFit;
                drawButton(
                    `cv-fit-${i}`,
                    bx,
                    btnY,
                    btnW,
                    btnH,
                    f,
                    () => {
                        state.canvasViewFit = i;
                        notify(`${label('fit', '适配')}: ${f}`);
                        draw();
                    },
                    active ? C.primary : '#ffffff',
                    active ? '#ffffff' : C.primary,
                );
            });

            write(
                label(
                    'Click the view to map the pointer into source-canvas coordinates',
                    '点击视图，将指针映射到源画布坐标',
                ),
                vx,
                btnY + btnH + 22,
                11,
                C.textMuted,
                vw,
            );
        }

        function drawChoiceDemo() {
            drawShell('Radio / Checkbox');
            const left = 20;
            const contentW = width - 40;
            const radioOptions = ['Small', 'Medium', 'Large'];
            const checkOptions = ['Email', 'SMS', 'Phone'];
            write(label('Radio', '单选'), left, 84, 14, C.text, contentW);
            drawRadioGroup(
                left,
                108,
                radioOptions,
                radioOptions[state.radio] || radioOptions[0],
                (value) => {
                    state.radio = Math.max(0, radioOptions.indexOf(value));
                    notify(`${label('Radio', '单选')}: ${value}`);
                    draw();
                },
            );
            write(label('Checkbox', '多选'), left, 178, 14, C.text, contentW);
            drawCheckGroup(left, 202, checkOptions, state.choiceSelected, (value) => {
                state.choiceSelected = value;
                notify(`${label('Checkbox', '多选')}: ${value.join(', ') || label('none', '无')}`);
                draw();
            });
        }

        function drawTableDemo() {
            drawShell('Table');
            const columns = [
                { key: 'name', title: label('Name', '姓名'), width: 120 },
                { key: 'role', title: label('Role', '角色'), width: 100 },
                { key: 'status', title: label('Status', '状态'), width: 90 },
            ];
            const rows = [
                {
                    key: '1',
                    name: label('Alice', '张三'),
                    role: label('Admin', '管理员'),
                    status: label('Active', '启用'),
                },
                {
                    key: '2',
                    name: label('Bob', '李四'),
                    role: label('User', '用户'),
                    status: label('Pending', '待定'),
                },
                {
                    key: '3',
                    name: label('Carol', '王五'),
                    role: label('Editor', '编辑'),
                    status: label('Active', '启用'),
                },
                {
                    key: '4',
                    name: label('Dave', '赵六'),
                    role: label('Viewer', '查看者'),
                    status: label('Inactive', '禁用'),
                },
                {
                    key: '5',
                    name: label('Eve', '钱七'),
                    role: label('Admin', '管理员'),
                    status: label('Active', '启用'),
                },
            ];
            const selectable = true;
            const headerHeight = 40;
            const rowHeight = 36;
            const borderColor = C.border;
            const borderWidth = 1;
            const showRowBorder = true;
            const showVerticalBorder = true;
            const totalWidth = columns.reduce((sum, c) => sum + c.width, 0) + (selectable ? 40 : 0);
            const startX = Math.max(16, (width - totalWidth) / 2);
            const startY = 62;

            // Header
            context.fillStyle = '#fafafa';
            context.fillRect(startX, startY, totalWidth, headerHeight);
            if (showVerticalBorder) {
                context.strokeStyle = borderColor;
                context.lineWidth = borderWidth;
            }
            let colX = startX;
            if (selectable) {
                // Select all checkbox in header
                const boxSize = 16;
                const boxX = colX + 12;
                const boxY = startY + (headerHeight - boxSize) / 2;
                roundRect(boxX, boxY, boxSize, boxSize, 3, '#ffffff', C.primary);
                colX += 40;
            }
            columns.forEach((col, i) => {
                write(
                    col.title,
                    colX + 8,
                    startY + headerHeight / 2,
                    13,
                    C.dialogTitle,
                    col.width - 16,
                    'left',
                );
                if (showVerticalBorder && i < columns.length - 1) {
                    context.beginPath();
                    context.moveTo(colX + col.width, startY);
                    context.lineTo(colX + col.width, startY + headerHeight);
                    context.stroke();
                }
                colX += col.width;
            });
            // Header bottom border
            context.beginPath();
            context.moveTo(startX, startY + headerHeight);
            context.lineTo(startX + totalWidth, startY + headerHeight);
            context.strokeStyle = borderColor;
            context.lineWidth = borderWidth;
            context.stroke();

            // Rows
            rows.forEach((row, rowIndex) => {
                const rowY = startY + headerHeight + rowIndex * rowHeight;
                const isSelected = state.selected === rowIndex;
                const isHovered = isHover(`table-row-${rowIndex}`);
                const bg = isSelected ? C.primarySoft : isHovered ? '#f8fbff' : '#ffffff';

                context.fillStyle = bg;
                context.fillRect(startX, rowY, totalWidth, rowHeight);

                let cellX = startX;
                if (selectable) {
                    // Row checkbox
                    const boxSize = 16;
                    const boxX = cellX + 12;
                    const boxY = rowY + (rowHeight - boxSize) / 2;
                    roundRect(
                        boxX,
                        boxY,
                        boxSize,
                        boxSize,
                        3,
                        isSelected ? C.primary : '#ffffff',
                        isSelected ? C.primary : borderColor,
                    );
                    if (isSelected) {
                        context.strokeStyle = '#ffffff';
                        context.lineWidth = 2;
                        context.lineCap = 'round';
                        context.beginPath();
                        context.moveTo(boxX + 4, boxY + 8);
                        context.lineTo(boxX + 7, boxY + 11);
                        context.lineTo(boxX + 12, boxY + 5);
                        context.stroke();
                    }
                    cellX += 40;
                }
                columns.forEach((col, i) => {
                    const value = row[col.key];
                    write(
                        value,
                        cellX + 8,
                        rowY + rowHeight / 2,
                        12,
                        C.text,
                        col.width - 16,
                        'left',
                    );
                    if (showVerticalBorder && i < columns.length - 1) {
                        context.beginPath();
                        context.moveTo(cellX + col.width, rowY);
                        context.lineTo(cellX + col.width, rowY + rowHeight);
                        context.strokeStyle = borderColor;
                        context.lineWidth = borderWidth;
                        context.stroke();
                    }
                    cellX += col.width;
                });
                if (showRowBorder) {
                    context.beginPath();
                    context.moveTo(startX, rowY + rowHeight);
                    context.lineTo(startX + totalWidth, rowY + rowHeight);
                    context.strokeStyle = borderColor;
                    context.lineWidth = borderWidth;
                    context.stroke();
                }
                target(`table-row-${rowIndex}`, startX, rowY, totalWidth, rowHeight, () => {
                    state.selected = rowIndex;
                    notify(`${row.name} · ${label('selected', '已选中')}`);
                    draw();
                });
            });

            write(
                label('Click a row to select', '点击行进行选择'),
                width / 2,
                startY + headerHeight + rows.length * rowHeight + 16,
                11,
                C.textMuted,
                width - 32,
                'center',
            );
        }

        function drawPaginationDemo() {
            drawShell('Pagination');
            const total = 100;
            const pageSize = 10;
            const pageCount = Math.ceil(total / pageSize);

            const left = 24;
            const top = 80;
            const right = width - 24;
            const availableWidth = right - left;

            // Simulated data summary
            write(
                label('Total items: ', '总条数: ') + total,
                left,
                top,
                12,
                C.text,
                availableWidth,
            );
            write(
                label('Page size: ', '每页: ') +
                    pageSize +
                    label('  |  Page count: ', '  共 ') +
                    pageCount +
                    label(' pages', ' 页'),
                left,
                top + 24,
                11,
                C.textMuted,
                availableWidth,
            );

            // Pagination bar
            const barY = top + 56;
            const itemHeight = 32;
            const itemPadding = 8;
            const gap = 6;

            // State for demo
            if (state.paginationCurrent === undefined) state.paginationCurrent = 1;
            if (state.paginationPageSize === undefined) state.paginationPageSize = 10;

            const current = state.paginationCurrent;
            const sizes = [10, 20, 50];
            const sizeOptions = sizes.map((s) => ({ value: s, label: String(s) }));

            // Helper to draw a button-like item
            function drawPageItem(x, y, w, text, active, disabled, id, action) {
                const hovered = isHover(id) && !disabled;
                const bg = disabled
                    ? '#f5f5f5'
                    : active
                      ? C.primary
                      : hovered
                        ? C.primarySoft
                        : '#ffffff';
                const textColor = disabled ? C.textMuted : active || hovered ? '#ffffff' : C.text;
                const border = disabled ? C.border : active || hovered ? C.primary : C.border;
                roundRect(x, y, w, itemHeight, 4, bg, border);
                write(text, x + w / 2, y + itemHeight / 2, 12, textColor, w - 10, 'center');
                if (!disabled) target(id, x, y, w, itemHeight, action);
            }

            let cursorX = left;

            // Prev button
            const prevW = 56;
            drawPageItem(
                cursorX,
                barY,
                prevW,
                label('Prev', '上一页'),
                false,
                current <= 1,
                'page-prev',
                () => {
                    state.paginationCurrent = Math.max(1, current - 1);
                    notify(label('Page', '页码') + ': ' + state.paginationCurrent);
                    draw();
                },
            );
            cursorX += prevW + gap;

            // Page numbers with ellipsis
            const maxVisiblePages = 7;
            let startPage = 1;
            let endPage = pageCount;

            if (pageCount > maxVisiblePages) {
                const half = Math.floor(maxVisiblePages / 2);
                if (current <= half + 1) {
                    startPage = 1;
                    endPage = maxVisiblePages;
                } else if (current >= pageCount - half) {
                    startPage = pageCount - maxVisiblePages + 1;
                    endPage = pageCount;
                } else {
                    startPage = current - half;
                    endPage = current + half;
                }
            }

            const pageW = 32;

            if (startPage > 1) {
                drawPageItem(cursorX, barY, pageW, '1', false, false, 'page-1', () => {
                    state.paginationCurrent = 1;
                    notify(label('Page', '页码') + ': 1');
                    draw();
                });
                cursorX += pageW + gap;
                if (startPage > 2) {
                    // Ellipsis
                    write('…', cursorX + 4, barY + itemHeight / 2, 12, C.textMuted, 12, 'center');
                    cursorX += 16 + gap;
                }
            }

            for (let p = startPage; p <= endPage; p++) {
                drawPageItem(
                    cursorX,
                    barY,
                    pageW,
                    String(p),
                    p === current,
                    false,
                    'page-' + p,
                    () => {
                        state.paginationCurrent = p;
                        notify(label('Page', '页码') + ': ' + p);
                        draw();
                    },
                );
                cursorX += pageW + gap;
            }

            if (endPage < pageCount) {
                if (endPage < pageCount - 1) {
                    // Ellipsis
                    write('…', cursorX + 4, barY + itemHeight / 2, 12, C.textMuted, 12, 'center');
                    cursorX += 16 + gap;
                }
                drawPageItem(
                    cursorX,
                    barY,
                    pageW,
                    String(pageCount),
                    false,
                    false,
                    'page-' + pageCount,
                    () => {
                        state.paginationCurrent = pageCount;
                        notify(label('Page', '页码') + ': ' + pageCount);
                        draw();
                    },
                );
                cursorX += pageW + gap;
            }

            // Next button
            const nextW = 56;
            drawPageItem(
                cursorX,
                barY,
                nextW,
                label('Next', '下一页'),
                false,
                current >= pageCount,
                'page-next',
                () => {
                    state.paginationCurrent = Math.min(pageCount, current + 1);
                    notify(label('Page', '页码') + ': ' + state.paginationCurrent);
                    draw();
                },
            );
            cursorX += nextW + gap + 12;

            // Page size selector
            write(
                label('Page size:', '每页:'),
                cursorX,
                barY + itemHeight / 2,
                11,
                C.textSecondary,
                60,
                'left',
            );
            cursorX += 60;
            const selectW = 70;
            const open = state.paginationSizeOpen === true;
            const selectHover = isHover('page-size-select');
            roundRect(
                cursorX,
                barY,
                selectW,
                itemHeight,
                4,
                '#ffffff',
                open || selectHover ? C.primary : C.border,
                open ? 1.5 : 1,
            );
            write(
                String(pageSize),
                cursorX + 12,
                barY + itemHeight / 2,
                12,
                C.text,
                selectW - 24,
                'left',
            );
            write(
                open ? '▴' : '▾',
                cursorX + selectW - 14,
                barY + itemHeight / 2,
                10,
                C.textMuted,
                undefined,
                'center',
            );
            target('page-size-select', cursorX, barY, selectW, itemHeight, () => {
                state.paginationSizeOpen = !open;
                draw();
            });
            cursorX += selectW;

            if (open) {
                const menuY = barY + itemHeight + 2;
                sizeOptions.forEach((opt, i) => {
                    const active = opt.value === pageSize;
                    const hovered = isHover('page-size-opt-' + i);
                    const optY = menuY + i * 26;
                    if (active || hovered) {
                        roundRect(
                            cursorX,
                            optY,
                            selectW,
                            24,
                            3,
                            active ? C.primarySoft : '#f5f5f5',
                        );
                    }
                    write(
                        opt.label,
                        cursorX + 12,
                        optY + 12,
                        11,
                        active ? C.primary : C.text,
                        selectW - 24,
                        'left',
                    );
                    target('page-size-opt-' + i, cursorX, optY, selectW, 24, () => {
                        state.paginationPageSize = opt.value;
                        state.paginationCurrent = 1;
                        state.paginationSizeOpen = false;
                        notify(label('Page size', '每页条数') + ': ' + opt.value);
                        draw();
                    });
                });
            }

            // Range info
            const startItem = (current - 1) * pageSize + 1;
            const endItem = Math.min(current * pageSize, total);
            write(
                label('Showing', '显示') +
                    ' ' +
                    startItem +
                    '-' +
                    endItem +
                    ' ' +
                    label('of', '/') +
                    ' ' +
                    total,
                left,
                barY + itemHeight + 20,
                11,
                C.textMuted,
                availableWidth,
            );
        }

        let formInit = false;
        function drawFormDemo() {
            drawShell('Form');
            if (!formInit) {
                formInit = true;
                state.text[0] = '';
                state.text[1] = '';
                state.text[2] = '';
                state.activeInput = -1;
            }
            const F = state.form;
            const left = 32;
            const contentW = width - 64;
            write('User information', left, 80, 22, '#222', contentW);
            write(
                label('Fields marked * are required', '带 * 为必填项'),
                left,
                110,
                12,
                '#666',
                contentW,
            );

            write('Name *', left, 150, 13, C.text, contentW);
            drawFormInput(0, left, 168, 300, 32, label('Enter your name', '请输入姓名'));
            write('Email *', left + 320, 150, 13, C.text, contentW - 320);
            drawFormInput(
                1,
                left + 320,
                168,
                Math.min(296, contentW - 320),
                32,
                'name@example.com',
            );

            write('Role', left, 230, 13, C.text, contentW);
            drawRadioGroup(left, 252, ['Individual', 'Team', 'Company'], F.role, (value) => {
                F.role = value;
                state.formSubmitted = null;
                draw();
            });

            write('Interests', left, 310, 13, C.text, contentW);
            drawCheckGroup(
                left,
                332,
                ['Components', 'Design', 'Performance'],
                F.interests,
                (value) => {
                    F.interests = value;
                    state.formSubmitted = null;
                    draw();
                },
            );

            write('Notes', left, 390, 13, C.text, contentW);
            drawFormTextarea(
                2,
                left,
                408,
                contentW,
                90,
                label('Enter any additional information', '请输入补充信息'),
            );

            drawFormSwitch(left, 528, F.notifications, () => {
                F.notifications = !F.notifications;
                draw();
            });
            write(
                label('Receive update notifications', '接收更新通知'),
                left + 56,
                534,
                13,
                C.text,
                contentW - 56,
            );

            drawCheckSingle(
                left,
                575,
                label('I agree to the terms *', '我同意条款 *'),
                F.agreement,
                () => {
                    F.agreement = !F.agreement;
                    state.formSubmitted = null;
                    draw();
                },
            );

            write(
                label('Attachment (optional, .txt, up to 1 MB)', '附件（可选，.txt，最大 1 MB）'),
                left,
                635,
                13,
                C.text,
                contentW,
            );
            drawUploadBox(left, 655, 300, 40, F.attachment);

            drawButton(
                'form-submit',
                left,
                760,
                120,
                36,
                label('Submit', '提交'),
                submitForm,
                C.primary,
                '#ffffff',
            );
            drawButton(
                'form-reset',
                left + 136,
                760,
                120,
                36,
                label('Reset', '重置'),
                resetForm,
                '#ffffff',
                '#333333',
            );

            if (state.formError) {
                write(state.formError, left, 820, 12, '#cf1322', contentW);
            } else if (state.formSubmitted) {
                const s = state.formSubmitted;
                write(
                    `${label('Submitted', '已提交')}: ${s.name} · ${s.email} · ${s.role}`,
                    left,
                    820,
                    11,
                    C.textMuted,
                    contentW,
                );
            }
        }

        function drawFormInput(index, x, y, w, h, placeholder) {
            const focused = state.activeInput === index;
            const id = `form-input-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                w,
                h,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || placeholder,
                x + 8,
                y + h / 2,
                10,
                state.text[index] ? C.text : C.textMuted,
                w - 16,
            );
            if (focused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(
                    x + w - 7,
                    x + 9 + context.measureText(state.text[index] || '').width,
                );
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, y + 5, 1.5, h - 10);
            }
            target(id, x, y, w, h, () => {
                state.activeInput = index;
                draw();
            });
        }

        function drawFormTextarea(index, x, y, w, h, placeholder) {
            const focused = state.activeInput === index;
            const id = `form-textarea-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                w,
                h,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || placeholder,
                x + 8,
                y + 16,
                10,
                state.text[index] ? C.text : C.textMuted,
                w - 16,
            );
            target(id, x, y, w, h, () => {
                state.activeInput = index;
                draw();
            });
        }

        function drawRadioGroup(x, y, options, value, onChange) {
            let ox = x;
            options.forEach((option, index) => {
                const id = `form-radio-${index}`;
                const selected = value === option;
                const hovered = isHover(id);
                context.beginPath();
                context.arc(ox + 7, y + 7, 7, 0, Math.PI * 2);
                context.fillStyle = '#ffffff';
                context.fill();
                context.lineWidth = selected || hovered ? 2 : 1.5;
                context.strokeStyle = selected ? C.primary : hovered ? C.primary : C.border;
                context.stroke();
                if (selected) {
                    context.beginPath();
                    context.arc(ox + 7, y + 7, 3.5, 0, Math.PI * 2);
                    context.fillStyle = C.primary;
                    context.fill();
                }
                write(option, ox + 20, y + 7, 12, selected ? C.primary : C.text, 96);
                target(id, ox, y - 4, 104, 24, () => onChange(option));
                ox += 110;
            });
        }

        function drawCheckGroup(x, y, options, values, onChange) {
            let ox = x;
            options.forEach((option, index) => {
                const id = `form-check-${index}`;
                const checked = values.includes(option);
                const hovered = isHover(id);
                roundRect(
                    ox,
                    y,
                    16,
                    16,
                    3,
                    checked ? C.primary : '#ffffff',
                    checked ? C.primary : hovered ? C.primary : C.border,
                );
                if (checked) {
                    context.strokeStyle = '#ffffff';
                    context.lineWidth = 2;
                    context.lineCap = 'round';
                    context.beginPath();
                    context.moveTo(ox + 4, y + 8);
                    context.lineTo(ox + 7, y + 11);
                    context.lineTo(ox + 12, y + 5);
                    context.stroke();
                }
                write(option, ox + 22, y + 8, 12, C.text, 96);
                target(id, ox, y - 4, 110, 24, () =>
                    onChange(checked ? values.filter((v) => v !== option) : values.concat(option)),
                );
                ox += 120;
            });
        }

        function drawCheckSingle(x, y, labelText, checked, onChange) {
            const id = 'form-agree';
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                16,
                16,
                3,
                checked ? C.primary : '#ffffff',
                checked ? C.primary : hovered ? C.primary : C.border,
            );
            if (checked) {
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.lineCap = 'round';
                context.beginPath();
                context.moveTo(x + 4, y + 8);
                context.lineTo(x + 7, y + 11);
                context.lineTo(x + 12, y + 5);
                context.stroke();
            }
            write(labelText, x + 22, y + 8, 12, C.text, width - x - 54);
            target(id, x, y - 4, 16 + 22 + 180, 24, onChange);
        }

        function drawFormSwitch(x, y, on, onChange) {
            const id = 'form-switch';
            const hovered = isHover(id);
            const w = 44;
            const h = 24;
            const r = h / 2;
            roundRect(
                x,
                y + 3,
                w,
                h,
                r,
                on ? (hovered ? C.primaryHover : C.primary) : hovered ? '#c4ccd6' : C.border,
            );
            context.beginPath();
            context.arc(x + (on ? w - r : r), y + 3 + r, r - 3, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            target(id, x, y, w, 30, onChange);
        }

        function drawUploadBox(x, y, w, h, fileName) {
            const id = 'form-upload';
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                w,
                h,
                6,
                hovered ? '#f5f9ff' : '#ffffff',
                hovered ? C.primary : C.border,
            );
            write(
                fileName || label('Click to select a .txt file', '点击选择 .txt 文件'),
                x + 12,
                y + h / 2,
                11,
                fileName ? C.text : C.textMuted,
                w - 24,
            );
            target(id, x, y, w, h, () => {
                state.form.attachment = state.form.attachment ? '' : 'example.txt';
                state.formSubmitted = null;
                notify(
                    state.form.attachment
                        ? `${label('Selected', '已选择')}: ${state.form.attachment}`
                        : label('Attachment cleared', '已清除附件'),
                );
                draw();
            });
        }

        function submitForm() {
            const F = state.form;
            const name = (state.text[0] || '').trim();
            const email = (state.text[1] || '').trim();
            state.formSubmitted = null;
            if (!name) {
                state.formError = label('Please enter your name', '请输入姓名');
                draw();
                return;
            }
            if (name.toLowerCase() === 'admin') {
                state.formError = label(
                    'This demo reserves the name admin',
                    '此演示保留名称 admin',
                );
                draw();
                return;
            }
            if (!/^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/.test(email)) {
                state.formError = label(
                    'Please enter a valid email address',
                    '请输入有效的邮箱地址',
                );
                draw();
                return;
            }
            if (!F.agreement) {
                state.formError = label('Please agree to the terms', '请同意条款');
                draw();
                return;
            }
            state.formError = '';
            state.formSubmitted = {
                name,
                email,
                role: F.role,
                interests: F.interests.slice(),
                notifications: F.notifications,
                attachment: F.attachment,
            };
            notify(label('Submitted', '已提交'));
            draw();
        }

        function resetForm() {
            state.text[0] = '';
            state.text[1] = '';
            state.text[2] = '';
            state.form.role = 'Individual';
            state.form.interests = [];
            state.form.notifications = false;
            state.form.agreement = false;
            state.form.attachment = '';
            state.formError = '';
            state.formSubmitted = null;
            state.activeInput = -1;
            notify(label('Form reset', '表单已重置'));
            draw();
        }

        let canvasDemoInit = false;
        function drawCanvasDemo() {
            if (!canvasDemoInit) {
                canvasDemoInit = true;
                state.text[0] = '';
                state.values[0] = 40;
                state.switches[0] = false;
                state.counts[0] = 0;
                state.activeInput = -1;
            }
            const dark = state.switches[0];
            const bg = dark ? '#1f1f1f' : '#fafafa';
            const border = dark ? '#444' : '#e5e5e5';
            const fg = dark ? '#f5f5f5' : '#222';
            const muted = dark ? '#aaa' : '#666';

            context.clearRect(0, 0, width, height);
            roundRect(16, 16, width - 32, height - 32, 12, bg, border);

            write(`Hello, ${state.text[0] || 'world'}!`, 40, 44, 24, fg, width - 80);
            write(
                `Clicks: ${state.counts[0]}   ·   Volume: ${state.values[0]}`,
                40,
                82,
                14,
                muted,
                width - 80,
            );

            context.beginPath();
            context.arc(width - 72, 70, 30, 0, Math.PI * 2);
            context.fillStyle = '#e74c3c';
            context.fill();

            const inputFocused = state.activeInput === 0;
            const inputHover = isHover('canvas-input');
            roundRect(
                40,
                130,
                280,
                32,
                4,
                '#ffffff',
                inputFocused ? '#1668dc' : inputHover ? C.primary : C.border,
                inputFocused ? 1.5 : 1,
            );
            write(
                state.text[0] || label('Type a name…', '输入名称…'),
                48,
                146,
                10,
                state.text[0] ? C.text : C.textMuted,
                264,
            );
            if (inputFocused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(313, 49 + context.measureText(state.text[0] || '').width);
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, 135, 1.5, 22);
            }
            target('canvas-input', 40, 130, 280, 32, () => {
                state.activeInput = 0;
                draw();
            });

            const buttonX = Math.min(360, width - 160);
            const buttonHover = isHover('canvas-btn');
            const buttonPressed = isPressed('canvas-btn');
            roundRect(
                buttonX,
                128 + (buttonPressed ? 1 : 0),
                120,
                32,
                6,
                buttonHover || buttonPressed ? C.primaryHover : C.primary,
            );
            write(
                'Click me',
                buttonX + 60,
                144 + (buttonPressed ? 1 : 0),
                12,
                '#ffffff',
                110,
                'center',
            );
            target('canvas-btn', buttonX, 128, 120, 32, () => {
                state.counts[0] += 1;
                notify(`${label('Clicks', '点击次数')}: ${state.counts[0]}`);
                draw();
            });

            const sliderX = 40;
            const sliderY = 196;
            const sliderW = 280;
            const sliderValue = state.values[0];
            const sliderHover = isHover('canvas-slider') || state.dragging === 'canvas-slider';
            roundRect(sliderX, sliderY + 10, sliderW, 6, 3, C.track);
            roundRect(sliderX, sliderY + 10, (sliderW * sliderValue) / 100, 6, 3, C.primary);
            context.beginPath();
            context.arc(sliderX + (sliderW * sliderValue) / 100, sliderY + 13, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = sliderHover ? 2 : 1.5;
            context.strokeStyle = '#1668dc';
            context.stroke();
            const updateSlider = (point) => {
                state.values[0] = Math.round(
                    Math.max(0, Math.min(100, ((point.x - sliderX) / sliderW) * 100)),
                );
                notify(`${label('Volume', '音量')}: ${state.values[0]}`);
                draw();
            };
            target(
                'canvas-slider',
                sliderX - 6,
                sliderY,
                sliderW + 12,
                26,
                updateSlider,
                updateSlider,
            );

            const switchX = 40;
            const switchY = 260;
            const switchW = 44;
            const switchH = 24;
            const switchR = switchH / 2;
            const switchOn = state.switches[0];
            const switchHover = isHover('canvas-switch');
            roundRect(
                switchX,
                switchY + 3,
                switchW,
                switchH,
                switchR,
                switchOn
                    ? switchHover
                        ? C.primaryHover
                        : C.primary
                    : switchHover
                      ? '#c4ccd6'
                      : C.border,
            );
            context.beginPath();
            context.arc(
                switchX + (switchOn ? switchW - switchR : switchR),
                switchY + 3 + switchR,
                switchR - 3,
                0,
                Math.PI * 2,
            );
            context.fillStyle = '#ffffff';
            context.fill();
            target('canvas-switch', switchX, switchY, switchW, 30, () => {
                state.switches[0] = !switchOn;
                notify(
                    `${label('Dark mode', '深色模式')}: ${state.switches[0] ? label('on', '开启') : label('off', '关闭')}`,
                );
                draw();
            });
            write('Dark mode', 96, 264, 14, fg, width - 120);
        }

        function drawCarousel() {
            drawShell('Carousel');
            const cardWidth = Math.min(width - 36, 440);
            const cardX = (width - cardWidth) / 2;
            const y = 70;
            const mw = cardWidth - 24;
            const mh = Math.round((mw * 9) / 16);
            const cardHeight = mh + 24;

            context.save();
            context.shadowColor = 'rgba(15, 35, 95, 0.12)';
            context.shadowBlur = 18;
            context.shadowOffsetY = 6;
            roundRect(cardX, y, cardWidth, cardHeight, 14, '#ffffff');
            context.restore();
            roundRect(cardX, y, cardWidth, cardHeight, 14, null, C.border);

            const mx = cardX + 12;
            const my = y + 12;
            const source = getImageSource();
            context.save();
            context.beginPath();
            context.roundRect(mx, my, mw, mh, 10);
            context.clip();
            const scale = Math.max(mw / source.width, mh / source.height);
            const swInBox = mw / scale;
            const shInBox = mh / scale;
            context.drawImage(
                source,
                (source.width - swInBox) / 2,
                (source.height - shInBox) / 2,
                swInBox,
                shInBox,
                mx,
                my,
                mw,
                mh,
            );
            context.restore();
            roundRect(mx, my, mw, mh, 10, null, C.border);

            drawCarouselArrow('carousel-prev', mx + 22, my + mh / 2, -1, () => changeSlide(-1));
            drawCarouselArrow('carousel-next', mx + mw - 22, my + mh / 2, 1, () => changeSlide(1));

            const dotY = my + mh - 16;
            records.forEach((record, index) => {
                const dotX = width / 2 + (index - (records.length - 1) / 2) * 22;
                const dotId = `dot-${index}`;
                const active = state.selected === index;
                const hovered = isHover(dotId);
                context.save();
                context.shadowColor = 'rgba(0, 0, 0, 0.45)';
                context.shadowBlur = 4;
                context.beginPath();
                context.arc(dotX, dotY, active ? 5.5 : hovered ? 4.5 : 3.5, 0, Math.PI * 2);
                context.fillStyle = active
                    ? C.primary
                    : hovered
                      ? '#ffffff'
                      : 'rgba(255, 255, 255, 0.65)';
                context.fill();
                context.restore();
                target(dotId, dotX - 10, dotY - 12, 20, 24, () => {
                    state.selected = index;
                    notify(`${label('Showing slide', '当前幻灯片')} ${index + 1}: ${name(record)}`);
                    draw();
                });
            });

            write(
                label(
                    'Click arrows or dots to switch among 10 slides',
                    '点击左右箭头或圆点切换 10 条数据',
                ),
                width / 2,
                y + cardHeight + 24,
                11,
                C.textMuted,
                width - 36,
                'center',
            );
        }

        function drawCarouselArrow(id, cx, cy, direction, action) {
            const hovered = isHover(id);
            const pressed = isPressed(id);
            const radius = 15;
            const oy = cy + (pressed ? 1 : 0);
            context.beginPath();
            context.arc(cx, oy, radius, 0, Math.PI * 2);
            context.fillStyle = hovered ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.35)';
            context.fill();
            context.strokeStyle = '#ffffff';
            context.lineWidth = 2;
            context.lineCap = 'round';
            context.lineJoin = 'round';
            context.beginPath();
            context.moveTo(cx - direction * 2, oy - 5);
            context.lineTo(cx + direction * 3, oy);
            context.lineTo(cx - direction * 2, oy + 5);
            context.stroke();
            target(id, cx - radius, cy - radius, radius * 2, radius * 2, action);
        }

        function changeSlide(direction) {
            state.selected = (state.selected + direction + records.length) % records.length;
            notify(
                `${label('Showing slide', '当前幻灯片')} ${state.selected + 1}: ${name(records[state.selected])}`,
            );
            draw();
        }

        function drawTabs() {
            drawShell('Tabs');
            const barX = 14;
            const barWidth = width - 28;
            const headerHeight = 40;
            const headerY = 54;
            const itemWidth = barWidth / records.length;

            // Header bar mirrors drawTabs() in src/canvas-ui/components/Tabs/tabs.ts:
            // white background, evenly divided labels, 14px centered text and a 2px
            // underline under the active tab.
            context.fillStyle = C.white;
            context.fillRect(barX, headerY, barWidth, headerHeight);

            context.save();
            context.font = '14px system-ui, -apple-system, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            records.forEach((record, index) => {
                const tabId = `tab-${index}`;
                const active = state.selected === index;
                const hovered = isHover(tabId);
                const itemX = barX + itemWidth * index;
                context.fillStyle = active ? '#1677ff' : hovered ? C.primary : C.textSecondary;
                context.fillText(
                    ellipsize(name(record), Math.max(0, itemWidth - 16)),
                    barX + itemWidth * (index + 0.5),
                    headerY + headerHeight / 2,
                );
                if (active) {
                    context.fillStyle = '#1677ff';
                    context.fillRect(itemX, headerY + headerHeight - 2, itemWidth, 2);
                }
                target(tabId, itemX, headerY, itemWidth, headerHeight, () => {
                    state.selected = index;
                    notify(`${label('Selected tab', '当前标签')}: ${name(record)}`);
                    draw();
                });
            });
            context.restore();

            // Active tab content panel (stands in for the tab's children).
            const panelX = 14;
            const panelY = headerY + headerHeight + 12;
            const panelW = width - 28;
            const panelH = height - panelY - 14;
            roundRect(panelX, panelY, panelW, panelH, 8, C.white, C.border);
            write(name(records[state.selected]), panelX + 16, panelY + 30, 16, C.dialogTitle);
            write(
                `${label('Sample record', '示例数据')} ${state.selected + 1} / ${records.length} · ${label('Completion', '完成度')} ${records[state.selected].value}%`,
                panelX + 16,
                panelY + 58,
                11,
                C.textMuted,
                panelW - 32,
            );
            const barW = Math.min(panelW - 32, 320);
            roundRect(panelX + 16, panelY + 84, barW, 8, 4, C.track);
            roundRect(
                panelX + 16,
                panelY + 84,
                (barW * records[state.selected].value) / 100,
                8,
                4,
                '#1668dc',
            );
        }

        function drawIcons() {
            drawShell('Icon');
            const variant = state.iconVariant;
            const variants = ['outline', 'solid'];

            // Variant tab bar mirrors drawTabs() in components/Tabs/tabs.ts.
            const barX = 14;
            const barWidth = width - 28;
            const headerHeight = 36;
            const headerY = 54;
            const itemWidth = barWidth / variants.length;
            context.fillStyle = C.white;
            context.fillRect(barX, headerY, barWidth, headerHeight);
            context.save();
            context.font = '14px system-ui, -apple-system, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            variants.forEach((entry, index) => {
                const active = variant === entry;
                const itemX = barX + itemWidth * index;
                context.fillStyle = active ? '#1677ff' : C.textSecondary;
                context.fillText(
                    entry.charAt(0).toUpperCase() + entry.slice(1),
                    barX + itemWidth * (index + 0.5),
                    headerY + headerHeight / 2,
                );
                if (active) {
                    context.fillStyle = '#1677ff';
                    context.fillRect(itemX, headerY + headerHeight - 2, itemWidth, 2);
                }
                target(`icon-variant-${entry}`, itemX, headerY, itemWidth, headerHeight, () => {
                    state.iconVariant = entry;
                    notify(`${label('Variant', '风格')}: ${entry}`);
                    draw();
                });
            });
            context.restore();

            const columns = Math.max(4, Math.floor((width - 28) / 64));
            const cellWidth = (width - 28) / columns;
            const cellHeight = 48;
            const startY = headerY + headerHeight + 12;
            const iconSize = 22;
            ICON_NAMES.forEach((iconName, index) => {
                const column = index % columns;
                const row = Math.floor(index / columns);
                const cellX = 14 + column * cellWidth;
                const cellY = startY + row * cellHeight;
                const id = `icon-${iconName}`;
                const hovered = isHover(id);
                const color = hovered ? C.primary : C.text;
                drawIconGlyph(
                    context,
                    iconName,
                    cellX + (cellWidth - iconSize) / 2,
                    cellY + 3,
                    iconSize,
                    color,
                    variant,
                    2,
                );
                write(
                    iconName,
                    cellX + cellWidth / 2,
                    cellY + 38,
                    9,
                    hovered ? C.primary : C.textMuted,
                    cellWidth - 6,
                    'center',
                );
                target(id, cellX, cellY, cellWidth, cellHeight, () => {
                    copyText(iconName);
                    notify(`${label('Copied', '已复制')}: ${iconName}`);
                });
            });
        }

        function drawButtons() {
            drawShell('Button');
            const themes = [
                { key: 'blue', label: 'Blue', color: '#1668dc', hover: '#1255b4' },
                { key: 'green', label: 'Green', color: '#389e0d', hover: '#2f8a0b' },
                { key: 'purple', label: 'Purple', color: '#722ed1', hover: '#5f25b1' },
                { key: 'orange', label: 'Orange', color: '#d46b08', hover: '#b85c07' },
                { key: 'red', label: 'Red', color: '#cf1322', hover: '#b0101d' },
            ];
            const x = 26;
            const startY = 84;
            const rowHeight = 46;
            const buttonWidth = Math.min(120, width - 148);
            const buttonX = x + 96;
            themes.forEach((theme, index) => {
                const y = startY + index * rowHeight;
                const id = `theme-btn-${theme.key}`;
                const hovered = isHover(id);
                const pressed = isPressed(id);
                write(theme.label, x, y + 16, 12, C.text, 88);
                write(`.theme-${theme.key}`, x, y + 32, 9, C.textMuted, 88);
                roundRect(
                    buttonX,
                    y + (pressed ? 1 : 0),
                    buttonWidth,
                    32,
                    6,
                    pressed || hovered ? theme.hover : theme.color,
                );
                write(
                    `${label('Click', '点击')} · ${state.counts[index]}`,
                    buttonX + buttonWidth / 2,
                    y + 16 + (pressed ? 1 : 0),
                    12,
                    C.white,
                    buttonWidth - 10,
                    'center',
                );
                target(id, buttonX, y, buttonWidth, 32, () => {
                    state.counts[index] += 1;
                    notify(
                        `${theme.label} · ${label('clicked', '已点击')} ${state.counts[index]} ${label('times', '次')}`,
                    );
                    draw();
                });
            });
        }

        function drawUploadDemo() {
            drawShell('Upload');
            const x = 26;
            const buttonWidth = Math.min(180, width - 52);
            const buttonHeight = 40;
            const y = 84;
            const hovered = isHover('upload-pick');
            const pressed = isPressed('upload-pick');
            roundRect(
                x,
                y + (pressed ? 1 : 0),
                buttonWidth,
                buttonHeight,
                6,
                pressed || hovered ? C.primaryHover : C.primary,
            );

            // Icon + label centred as one group, mirroring drawUpload() in components/Upload.
            const labelText = label('Choose file', '选择文件');
            const iconSize = 16;
            const gap = 6;
            context.save();
            context.font = '13px system-ui, -apple-system, sans-serif';
            const textWidth = context.measureText(labelText).width;
            context.restore();
            const contentWidth = iconSize + gap + textWidth;
            const startX = x + (buttonWidth - contentWidth) / 2;
            const centerY = y + buttonHeight / 2 + (pressed ? 1 : 0);
            drawIconGlyph(
                context,
                'upload',
                startX,
                centerY - iconSize / 2,
                iconSize,
                C.white,
                'outline',
                2,
            );
            write(labelText, startX + iconSize + gap, centerY, 13, C.white, textWidth + 4, 'left');
            target('upload-pick', x, y, buttonWidth, buttonHeight, () => chooseUploadFiles());

            // File list: one row per file (28px), name on the left, remove "×" on the right.
            const rowHeight = 28;
            const listY = y + buttonHeight + 8;
            if (!state.uploadFiles.length) {
                write(
                    label('No files selected', '未选择文件'),
                    x + 4,
                    listY + 14,
                    11,
                    C.textMuted,
                    buttonWidth,
                );
            }
            state.uploadFiles.forEach((file, index) => {
                const rowY = listY + index * rowHeight;
                const id = `upload-remove-${index}`;
                write(file.name, x + 4, rowY + rowHeight / 2, 13, C.text, buttonWidth - 32);
                write(
                    '×',
                    x + buttonWidth - 12,
                    rowY + rowHeight / 2,
                    14,
                    isHover(id) ? C.primary : C.textMuted,
                    20,
                    'center',
                );
                target(id, x + buttonWidth - 26, rowY, 26, rowHeight, () => {
                    state.uploadFiles.splice(index, 1);
                    notify(`${label('Removed', '已移除')}: ${file.name}`);
                    draw();
                });
            });
        }

        let imageSource = null;
        function getImageSource() {
            if (imageSource) return imageSource;
            const source = document.createElement('canvas');
            source.width = 240;
            source.height = 140;
            const g = source.getContext('2d');
            const sky = g.createLinearGradient(0, 0, 0, 140);
            sky.addColorStop(0, '#b8dfff');
            sky.addColorStop(1, '#e8f0fb');
            g.fillStyle = sky;
            g.fillRect(0, 0, 240, 140);
            g.fillStyle = '#ffc857';
            g.beginPath();
            g.arc(190, 36, 16, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#78c58b';
            g.beginPath();
            g.ellipse(120, 150, 150, 70, 0, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#5aa86f';
            g.beginPath();
            g.ellipse(60, 152, 90, 60, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#d0deef';
            g.lineWidth = 4;
            g.strokeRect(2, 2, 236, 136);
            g.fillStyle = 'rgba(0, 0, 0, 0.35)';
            g.font = '12px sans-serif';
            g.fillText('240×140', 10, 20);
            imageSource = source;
            return source;
        }

        function drawFit(source, dx, dy, dw, dh, fit, highlight) {
            const sw = source.width;
            const sh = source.height;
            context.save();
            context.beginPath();
            context.rect(dx, dy, dw, dh);
            context.clip();
            if (fit === 'fill') {
                context.drawImage(source, dx, dy, dw, dh);
            } else {
                const scale =
                    fit === 'cover'
                        ? Math.max(dw / sw, dh / sh)
                        : fit === 'none'
                          ? 1
                          : fit === 'scale-down'
                            ? Math.min(1, dw / sw, dh / sh)
                            : Math.min(dw / sw, dh / sh);
                if (fit === 'cover') {
                    const swInBox = dw / scale;
                    const shInBox = dh / scale;
                    context.drawImage(
                        source,
                        (sw - swInBox) / 2,
                        (sh - shInBox) / 2,
                        swInBox,
                        shInBox,
                        dx,
                        dy,
                        dw,
                        dh,
                    );
                } else {
                    const drawW = sw * scale;
                    const drawH = sh * scale;
                    context.drawImage(
                        source,
                        dx + (dw - drawW) / 2,
                        dy + (dh - drawH) / 2,
                        drawW,
                        drawH,
                    );
                }
            }
            context.restore();
            roundRect(
                dx,
                dy,
                dw,
                dh,
                4,
                null,
                highlight ? C.primary : C.border,
                highlight ? 1.5 : 1,
            );
        }

        function drawImageDemo() {
            drawShell('Image');
            const fits = [
                { key: 'contain', en: 'Fully visible, may letterbox', zh: '完整显示，可能留白' },
                { key: 'cover', en: 'Crops to fill the box', zh: '裁剪填满，可能裁切' },
                { key: 'fill', en: 'Stretches to fill', zh: '拉伸填满，不保持比例' },
                { key: 'none', en: 'Original size, no scaling', zh: '原始尺寸，不缩放' },
                { key: 'scale-down', en: 'Shrinks to fit, never enlarges', zh: '缩小适应，不放大' },
            ];
            const source = getImageSource();
            const x = 26;
            const startY = 80;
            const rowHeight = 96;
            const boxWidth = Math.min(130, Math.floor((width - 52) * 0.45));
            const boxHeight = 80;
            fits.forEach((fit, index) => {
                const y = startY + index * rowHeight;
                const id = `fit-${fit.key}`;
                const hovered = isHover(id);
                const selected = state.selected === index;
                drawFit(source, x, y, boxWidth, boxHeight, fit.key, hovered || selected);
                const textX = x + boxWidth + 16;
                const textWidth = width - textX - 26;
                write(fit.key, textX, y + 18, 13, selected ? C.primary : C.text, textWidth);
                write(label(fit.en, fit.zh), textX, y + 40, 11, C.textMuted, textWidth);
                write(`objectFit="${fit.key}"`, textX, y + 60, 10, C.textMuted, textWidth);
                target(id, x, y, boxWidth, boxHeight, () => {
                    state.selected = index;
                    notify(`${label('objectFit', '对象适配')}: ${fit.key}`);
                    draw();
                });
            });
        }

        function drawPlayIcon(centerX, centerY, playing) {
            context.fillStyle = '#ffffff';
            context.beginPath();
            if (playing) {
                context.rect(centerX - 5, centerY - 6, 3.5, 12);
                context.rect(centerX + 1.5, centerY - 6, 3.5, 12);
            } else {
                context.moveTo(centerX - 4, centerY - 6);
                context.lineTo(centerX - 4, centerY + 6);
                context.lineTo(centerX + 6, centerY);
            }
            context.closePath();
            context.fill();
        }

        function drawVideoDemo() {
            drawShell('Video');
            const x = 26;
            const cardWidth = Math.min(width - 52, 420);
            const cardHeight = Math.round((cardWidth * 9) / 16);
            const y = 84;
            const playing = state.playing[0];
            const hovered = isHover('video-player');

            drawLandscape(x, y, cardWidth, cardHeight, hovered);

            // Overlay controls bar, mirroring drawVideoControls() in components/Video.
            const barHeight = 36;
            const barY = y + cardHeight - barHeight;
            context.fillStyle = 'rgba(0, 0, 0, 0.55)';
            context.fillRect(x, barY, cardWidth, barHeight);
            const centerY = barY + barHeight / 2;
            drawPlayIcon(x + 18, centerY, playing);

            const trackX = x + 40;
            const trackWidth = cardWidth - 40 - 78;
            const ratio = Math.min(1, Math.max(0, state.videoTime[0] / 60));
            roundRect(trackX, centerY - 2, trackWidth, 4, 2, 'rgba(255, 255, 255, 0.35)');
            if (ratio > 0) roundRect(trackX, centerY - 2, trackWidth * ratio, 4, 2, '#ffffff');
            context.beginPath();
            context.arc(trackX + trackWidth * ratio, centerY, 4, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();

            const sec = String(state.videoTime[0]).padStart(2, '0');
            write(`00:${sec} / 01:00`, x + cardWidth - 12, centerY, 10, '#ffffff', 74, 'right');

            target('video-player', x, y, cardWidth, cardHeight, () => {
                state.playing[0] = !playing;
                ensureVideoLoop();
                notify(
                    `${name(records[0])} · ${state.playing[0] ? label('playing', '正在播放') : label('paused', '已暂停')}`,
                );
                draw();
            });
            target('video-seek', trackX, centerY - 8, trackWidth, 16, (point) => {
                const next = Math.min(1, Math.max(0, (point.x - trackX) / trackWidth));
                state.videoTime[0] = Math.round(next * 60);
                draw();
            });

            const captionY = barY + barHeight + 26;
            write(name(records[0]), x, captionY, 13, C.text, cardWidth);
            write(
                label(
                    'Click the frame to play/pause, drag the track to seek',
                    '点击画面播放/暂停，拖动进度条跳转',
                ),
                x,
                captionY + 20,
                11,
                C.textMuted,
                cardWidth,
            );
        }

        function drawDialog() {
            drawRows();
            if (!state.dialog) return;
            context.fillStyle = C.mask;
            context.fillRect(0, 54, width, height - 54);
            const boxWidth = Math.min(340, width - 36);
            const boxX = (width - boxWidth) / 2;
            const boxY = Math.max(92, (height - 156) / 2);

            target('dialog-backdrop', 0, 54, width, height - 54, () => {
                state.dialog = false;
                notify(label('Dialog closed via backdrop', '已点击遮罩关闭对话框'));
                draw();
            });
            target('dialog-panel', boxX, boxY, boxWidth, 152, () => {});

            roundRect(boxX, boxY, boxWidth, 152, 8, C.white, C.dialogBorder);
            write(
                `${name(records[state.dialogRow])} · ${label('Dialog', '对话框')}`,
                boxX + 18,
                boxY + 26,
                14,
                C.dialogTitle,
                boxWidth - 60,
            );
            write(
                label(
                    'Canvas-drawn modal dialog with confirm and cancel actions.',
                    'Canvas 绘制的模态对话框，点击按钮触发对应回调。',
                ),
                boxX + 18,
                boxY + 62,
                11,
                C.textMuted,
                boxWidth - 36,
            );

            drawButton(
                'dlg-cancel',
                boxX + boxWidth - 174,
                boxY + 102,
                72,
                32,
                label('Cancel', '取消'),
                () => {
                    state.dialog = false;
                    notify(`${name(records[state.dialogRow])} · ${label('cancelled', '已取消')}`);
                    draw();
                },
                '#ffffff',
                C.text,
            );
            drawButton(
                'dlg-confirm',
                boxX + boxWidth - 92,
                boxY + 102,
                74,
                32,
                label('Confirm', '确认'),
                () => {
                    state.dialog = false;
                    notify(`${name(records[state.dialogRow])} · ${label('confirmed', '已确认')}`);
                    draw();
                },
            );
        }

        function chooseFile(index) {
            let filePicker = demo.querySelector('input[type="file"]');
            if (!filePicker) {
                filePicker = document.createElement('input');
                filePicker.type = 'file';
                filePicker.hidden = true;
                demo.appendChild(filePicker);
                filePicker.addEventListener('change', () => {
                    const file = filePicker.files && filePicker.files[0];
                    if (!file) return;
                    state.files[state.selected] = file.name;
                    notify(`${label('Selected file', '已选择文件')}: ${file.name}`);
                    draw();
                });
            }
            state.selected = index;
            filePicker.value = '';
            filePicker.click();
        }

        function chooseUploadFiles() {
            let filePicker = demo.querySelector('input[type="file"]');
            if (!filePicker) {
                filePicker = document.createElement('input');
                filePicker.type = 'file';
                filePicker.hidden = true;
                demo.appendChild(filePicker);
                filePicker.addEventListener('change', () => {
                    const files = filePicker.files ? Array.from(filePicker.files) : [];
                    if (!files.length) return;
                    state.uploadFiles = state.uploadFiles.concat(files);
                    notify(
                        `${label('Selected', '已选择')} ${files.length} ${label('file(s)', '个文件')}`,
                    );
                    draw();
                });
            }
            filePicker.multiple = true;
            filePicker.value = '';
            filePicker.click();
        }

        function getCanvasPoint(event) {
            const bounds = canvas.getBoundingClientRect();
            return {
                x: ((event.clientX - bounds.left) * width) / bounds.width,
                y: ((event.clientY - bounds.top) * height) / bounds.height,
            };
        }

        function findHit(point) {
            return [...targets]
                .reverse()
                .find(
                    (item) =>
                        point.x >= item.x &&
                        point.x <= item.x + item.w &&
                        point.y >= item.y &&
                        point.y <= item.y + item.h,
                );
        }

        function draw() {
            const stage = canvas.parentElement;
            width = Math.max(300, stage.clientWidth - 28);
            pixelRatio = window.devicePixelRatio || 1;
            if (component === 'canvas') {
                height = 420;
            } else if (component === 'canvas-view') {
                height = 360;
            } else if (component === 'grid-item') {
                const gap = 8;
                const cellH = 70;
                const maxRow = GRID_ITEM_LAYOUT.reduce((max, it) => Math.max(max, it.r + it.rs), 0);
                height = 62 + maxRow * (cellH + gap);
            } else if (component === 'stack' || component === 'flex') {
                height = 270;
            } else if (component === 'scroll-view') {
                height = 296;
            } else if (component === 'message') {
                height = 322;
            } else if (component === 'alert') {
                height = 290;
            } else if (component === 'tooltip' || component === 'popover') {
                height = 260;
            } else if (component === 'rect') {
                height = 390;
            } else if (component === 'circle') {
                height = 430;
            } else if (component === 'text') {
                height = 390;
            } else if (galleryComponents.has(component)) {
                height = 62 + 5 * 78;
            } else if (component === 'icon') {
                const columns = Math.max(4, Math.floor((width - 28) / 64));
                const rows = Math.ceil(ICON_NAMES.length / columns);
                height = 102 + rows * 48 + 8;
            } else if (component === 'button') {
                height = 84 + 5 * 46 + 12;
            } else if (component === 'upload') {
                height = 84 + 40 + 8 + state.uploadFiles.length * 28 + 12;
            } else if (component === 'image') {
                height = 80 + 5 * 96 + 12;
            } else if (component === 'video') {
                const cardWidth = Math.min(width - 52, 420);
                const cardHeight = Math.round((cardWidth * 9) / 16);
                height = 84 + cardHeight + 64;
            } else if (component === 'carousel') {
                height = 380;
            } else if (component === 'tabs') {
                height = 310;
            } else if (component === 'collapse') {
                height = 66 + records.reduce((total, _, index) => total + getRowHeight(index), 0);
            } else if (component === 'choice') {
                height = 280;
            } else if (component === 'dropdown') {
                height = 430;
            } else if (component === 'date-picker') {
                height = 330;
            } else if (component === 'form') {
                height = 890;
            } else if (component === 'dialog') {
                height = 300;
            } else {
                height = 210;
            }
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            targets = [];
            if (component === 'custom-draw') drawChart();
            else if (component === 'table') drawTableDemo();
            else if (component === 'pagination') drawPaginationDemo();
            else if (component === 'canvas') drawCanvasDemo();
            else if (component === 'canvas-view') drawCanvasViewDemo();
            else if (component === 'grid-item') drawGridItemDemo();
            else if (component === 'stack') drawStackDemo();
            else if (component === 'flex') drawFlexDemo();
            else if (component === 'scroll-view') drawScrollView();
            else if (component === 'message') drawMessageDemo();
            else if (component === 'input-number') drawInputNumberDemo();
            else if (component === 'alert') drawAlertDemo();
            else if (component === 'tooltip' || component === 'popover') drawPopupDemo();
            else if (component === 'rect') drawRectDemo();
            else if (component === 'circle') drawCircleDemo();
            else if (component === 'text') drawTextDemo();
            else if (galleryComponents.has(component)) drawGallery();
            else if (component === 'carousel') drawCarousel();
            else if (component === 'tabs') drawTabs();
            else if (component === 'icon') drawIcons();
            else if (component === 'button') drawButtons();
            else if (component === 'upload') drawUploadDemo();
            else if (component === 'image') drawImageDemo();
            else if (component === 'video') drawVideoDemo();
            else if (component === 'dialog') drawDialog();
            else if (component === 'form') drawFormDemo();
            else if (component === 'choice') drawChoiceDemo();
            else drawRows();
        }

        canvas.addEventListener('pointerdown', (event) => {
            canvas.classList.add('pointer-focused');
            const point = getCanvasPoint(event);
            const hit = findHit(point);
            if (!hit) {
                if (component === 'input-number' && state.activeInput === 0) normalizeNumberDemo();
                state.activeInput = -1;
                if (component === 'popover') state.popupOpen = false;
                draw();
                return;
            }
            state.pressedId = hit.id;
            if (hit.dragAction) {
                state.dragging = hit.id;
                if (component === 'scroll-view') canvas.setPointerCapture(event.pointerId);
            }
            hit.action(point);
        });

        canvas.addEventListener('pointermove', (event) => {
            const point = getCanvasPoint(event);
            if (state.dragging) {
                const dragged = targets.find((item) => item.id === state.dragging);
                if (dragged && dragged.dragAction) dragged.dragAction(point);
                return;
            }
            const hit = findHit(point);
            const nextHover = hit ? hit.id : null;
            canvas.style.cursor =
                hit && hit.id !== 'dialog-panel' && hit.id !== 'dialog-backdrop'
                    ? 'pointer'
                    : 'default';
            if (nextHover !== state.hoverId) {
                state.hoverId = nextHover;
                draw();
            }
        });

        window.addEventListener('pointerup', () => {
            if (state.pressedId || state.dragging) {
                state.pressedId = null;
                state.dragging = null;
                draw();
            }
        });

        if (component === 'scroll-view') {
            canvas.addEventListener('pointercancel', () => {
                state.pressedId = null;
                state.dragging = null;
                draw();
            });
        }

        canvas.addEventListener('pointerleave', () => {
            if (state.hoverId) {
                state.hoverId = null;
                draw();
            }
        });

        if (component === 'input-number') {
            canvas.addEventListener('blur', () => {
                if (state.activeInput !== 0) return;
                normalizeNumberDemo();
                state.activeInput = -1;
                notify(`${label('Value', '当前值')}: ${state.numberDraft || 'null'}`);
                draw();
            });
        }

        canvas.addEventListener('keydown', (event) => {
            if (component === 'input-number' && state.activeInput === 0) {
                if (event.key === 'Backspace') state.numberDraft = state.numberDraft.slice(0, -1);
                else if (event.key === 'Enter') {
                    normalizeNumberDemo();
                    state.activeInput = -1;
                } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                    normalizeNumberDemo();
                    state.numberValue = Math.max(
                        0,
                        Math.min(10, (state.numberValue ?? 0) + (event.key === 'ArrowUp' ? 1 : -1)),
                    );
                    state.numberDraft = String(state.numberValue);
                } else if (/^[0-9.eE+\-]$/.test(event.key) && !event.ctrlKey && !event.metaKey)
                    state.numberDraft += event.key;
                else return;
                const parsed = parseNumberDemo(state.numberDraft);
                if (parsed !== undefined) state.numberValue = parsed;
                event.preventDefault();
                notify(`${label('Value', '当前值')}: ${state.numberDraft || 'null'}`);
                draw();
                return;
            }
            if (component === 'popover' && (event.key === 'Enter' || event.key === 'Escape')) {
                const next = event.key === 'Enter' ? !state.popupOpen : false;
                if (next !== state.popupOpen) {
                    state.popupOpen = next;
                    notify(
                        next
                            ? label('Popover opened', '弹层已打开')
                            : label('Popover closed', '弹层已关闭'),
                    );
                    draw();
                    event.preventDefault();
                }
                return;
            }
            if (
                component === 'scroll-view' &&
                (event.key === 'ArrowDown' || event.key === 'ArrowUp')
            ) {
                if (setScrollViewTop(state.scrollTop + (event.key === 'ArrowDown' ? 40 : -40)))
                    event.preventDefault();
                return;
            }
            if (state.activeInput < 0) return;
            const index = state.activeInput;
            if (event.key === 'Backspace') {
                state.text[index] = state.text[index].slice(0, -1);
            } else if (event.key === 'Enter') {
                state.activeInput = -1;
                notify(`${name(records[index])} · ${label('Input saved', '输入内容已保存')}`);
            } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
                state.text[index] += event.key;
            } else {
                return;
            }
            event.preventDefault();
            draw();
        });

        if (component === 'tooltip') {
            canvas.addEventListener('focus', () => {
                state.popupFocus = true;
                draw();
            });
            canvas.addEventListener('blur', () => {
                state.popupFocus = false;
                draw();
            });
        }

        if (component === 'scroll-view') {
            canvas.addEventListener(
                'wheel',
                (event) => {
                    const point = getCanvasPoint(event);
                    const { x, y, viewportWidth, viewportHeight } = scrollViewMetrics();
                    if (
                        point.x >= x &&
                        point.x <= x + viewportWidth &&
                        point.y >= y &&
                        point.y <= y + viewportHeight &&
                        setScrollViewTop(state.scrollTop + event.deltaY)
                    )
                        event.preventDefault();
                },
                { passive: false },
            );
        }

        const resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(canvas.parentElement);
        draw();
    }
})();
