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
        'icon',
    ]);

    document.querySelectorAll('.demo-canvas').forEach(setupDemo);

    function setupDemo(canvas) {
        const context = canvas.getContext('2d');
        const demo = canvas.closest('.component-demo');
        const status = demo.querySelector('.demo-status');
        const component = canvas.dataset.component;
        const chinese = canvas.dataset.lang === 'zh-CN';
        const state = {
            activeInput: -1,
            checked: records.map(() => false),
            counts: Array(10).fill(0),
            dates: records.map((_, index) => 10 + index),
            dialog: false,
            dialogRow: 0,
            dragging: null,
            expanded: records.map((_, index) => index === 0),
            files: Array(10).fill(''),
            hoverId: null,
            openDate: -1,
            openSelect: -1,
            playing: Array(10).fill(false),
            pressedId: null,
            progress: records.map((record) => record.value),
            radio: 0,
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
            roundRect(0, 0, width, height, 8, '#f6f8fc', '#dfe6f0');

            context.save();
            context.beginPath();
            context.roundRect(0, 0, width, height, 8);
            context.clip();

            context.fillStyle = '#14213d';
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

        function drawGallery() {
            const title = component === 'canvas-view' ? 'CanvasView' : component;
            drawShell(title);
            const gap = 10;
            const left = 14;
            const tileWidth = (width - left * 2 - gap) / 2;
            const tileHeight = 70;
            records.forEach((record, index) => {
                const column = index % 2;
                const row = Math.floor(index / 2);
                const x = left + column * (tileWidth + gap);
                const y = 62 + row * (tileHeight + 8);
                const id = `tile-${index}`;
                const selected = state.selected === index;
                const hovered = isHover(id);
                const fill = selected ? '#eaf3ff' : hovered ? '#f8fbff' : '#ffffff';
                const stroke = selected ? '#1668dc' : hovered ? '#8cb8f5' : '#dfe6f0';
                roundRect(x, y, tileWidth, tileHeight, 7, fill, stroke, selected ? 1.5 : 1);
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    x + 10,
                    y + 15,
                    11,
                    selected ? '#0958d9' : '#66748a',
                    tileWidth - 20,
                    'left',
                );
                drawGalleryItem(index, x + 10, y + 31, tileWidth - 20, selected);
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
                    selected ? '#0958d9' : '#334155',
                    itemWidth - 46,
                );
                return;
            }
            if (component === 'rect') {
                roundRect(x, y, 36 + (index % 3) * 8, 24, 4, blue);
                write(
                    `w:${36 + (index % 3) * 8} r:4`,
                    x + 62,
                    y + 12,
                    11,
                    '#334155',
                    itemWidth - 66,
                );
                return;
            }
            if (component === 'circle') {
                const r = 7 + (index % 4) * 2;
                context.beginPath();
                context.arc(x + 16, y + 12, r, 0, Math.PI * 2);
                context.fillStyle = blue;
                context.fill();
                write(`${label('radius', '半径')} ${r}px`, x + 36, y + 12, 11, '#334155');
                return;
            }
            if (component === 'text') {
                write(
                    label('Canvas text rendering', 'Canvas 文本绘制'),
                    x,
                    y + 12,
                    11 + (index % 4),
                    index % 2 ? '#0958d9' : '#233149',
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
                    '#334155',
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
            write(label('Sample values', '示例数据'), left, 72, 12, '#526985');
            context.strokeStyle = '#dfe6f0';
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
                    state.selected === index || isHover(id) ? '#0958d9' : '#8dbbfa',
                );
                write(
                    String(index + 1),
                    x + barWidth / 2,
                    top + chartHeight + 15,
                    10,
                    '#66748a',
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
                '#334155',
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
            if (component === 'collapse' && state.expanded[index]) return 60;
            if (component === 'textarea') return 44;
            return 37;
        }

        function drawRows() {
            drawShell(component);
            if (component !== 'choice' && component !== 'collapse') {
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
                roundRect(x, y, rowWidth, rowHeight - 4, 6, '#ffffff', '#e4eaf3');
                write(
                    `${String(index + 1).padStart(2, '0')}`,
                    x + 10,
                    y + 16,
                    10,
                    '#8a97aa',
                    20,
                    'left',
                );
                write(name(record), x + 32, y + 16, 11, '#233149', controlX - 42, 'left');
                drawControl(index, controlX, y + 4, controlWidth, rowHeight - 12);
                if (component === 'collapse' && state.expanded[index]) {
                    roundRect(x + 30, y + 32, rowWidth - 42, 20, 4, '#f6f9fe');
                    write(
                        `${name(record)} · ${label('Canvas-rendered panel content', 'Canvas 绘制的展开详情内容')}`,
                        x + 38,
                        y + 42,
                        10,
                        '#526985',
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
                '#526985',
                controlWidth,
            );
            if (component === 'form') {
                write(label('Name', '名称'), x, 114, 12, '#334155');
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

        function drawButton(id, x, y, w, h, text, action, fill = '#1668dc', textColor = '#ffffff') {
            const hovered = isHover(id);
            const pressed = isPressed(id);
            const bg = pressed
                ? fill === '#ffffff'
                    ? '#eaf3ff'
                    : '#003eb3'
                : hovered
                  ? fill === '#ffffff'
                      ? '#f5f9ff'
                      : fill === '#526985'
                        ? '#3e536d'
                        : '#0958d9'
                  : fill;
            const stroke = fill === '#ffffff' ? (hovered ? '#1668dc' : '#b9c8dc') : null;
            roundRect(x, y + (pressed ? 1 : 0), w, h, 5, bg, stroke);
            write(text, x + w / 2, y + h / 2 + (pressed ? 1 : 0), 11, textColor, w - 10, 'center');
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
                    '#334155',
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
                    '#526985',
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
                    isHover(id) ? '#1668dc' : '#66748a',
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
                    '#526985',
                );
            }
        }

        function drawSwitch(index, x, y) {
            const on = state.switches[index];
            const id = `switch-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y + 3,
                40,
                20,
                10,
                on ? (hovered ? '#0958d9' : '#1668dc') : hovered ? '#9aa6b7' : '#b8c2d0',
            );
            context.beginPath();
            context.arc(x + (on ? 30 : 10), y + 13, 7.5, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            write(on ? label('On', '开启') : label('Off', '关闭'), x + 48, y + 13, 10, '#66748a');
            target(id, x, y, 86, 26, () => {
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
                checked || checkHover ? '#1668dc' : '#aebbd0',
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
                checkHover ? '#1668dc' : '#526985',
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
            context.arc(radioX + 8, y + 12, 7.5, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = 1.5;
            context.strokeStyle = selected || radioHover ? '#1668dc' : '#aebbd0';
            context.stroke();
            if (selected) {
                context.beginPath();
                context.arc(radioX + 8, y + 12, 3.8, 0, Math.PI * 2);
                context.fillStyle = '#1668dc';
                context.fill();
            }
            write(
                label('Radio', '单选'),
                radioX + 20,
                y + 12,
                10,
                selected || radioHover ? '#1668dc' : '#526985',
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
                open || hovered ? '#1668dc' : '#b9c8dc',
                open ? 1.5 : 1,
            );
            write(choices[selected], x + 9, y + 16, 12, '#334155', boxWidth - 26);
            write(open ? '▴' : '▾', x + boxWidth - 12, y + 16, 10, '#66748a', undefined, 'center');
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

            roundRect(controlX, menuY, boxWidth, menuH, 6, '#ffffff', '#b9c8dc');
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
                        active ? '#eaf3ff' : '#f4f7fb',
                    );
                }
                write(
                    choice,
                    controlX + 10,
                    oy + 12,
                    10,
                    active ? '#1668dc' : '#334155',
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
            roundRect(x, y + 10, trackWidth, 5, 3, '#dce5f1');
            roundRect(x, y + 10, (trackWidth * value) / 100, 5, 3, '#1668dc');
            context.beginPath();
            context.arc(x + (trackWidth * value) / 100, y + 12.5, hovered ? 8 : 7, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = hovered ? 2 : 1.5;
            context.strokeStyle = '#1668dc';
            context.stroke();
            write(`${value}%`, x + trackWidth + 10, y + 12.5, 10, '#334155');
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
                focused ? '#1668dc' : hovered ? '#8cb8f5' : '#b9c8dc',
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || label('Click and type', '点击后输入文字'),
                x + 8,
                y + controlHeight / 2,
                10,
                state.text[index] ? '#334155' : '#9aa6b7',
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
                open || hovered ? '#1668dc' : '#b9c8dc',
                open ? 1.5 : 1,
            );
            write(`▦  ${value}`, x + 8, y + 16, 12, '#334155');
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

            roundRect(menuX, menuY, menuW, menuH, 6, '#ffffff', '#b9c8dc');
            write('2026-11', menuX + menuW / 2, menuY + 14, 11, '#14213d', undefined, 'center');
            for (let day = 1; day <= 30; day += 1) {
                const col = (day - 1) % 7;
                const row = Math.floor((day - 1) / 7);
                const dx = menuX + 10 + col * 25;
                const dy = menuY + 28 + row * 28;
                const dayId = `day-${day}`;
                const active = state.dates[index] === day;
                const hovered = isHover(dayId);
                if (active || hovered) {
                    roundRect(dx, dy, 22, 22, 4, active ? '#1668dc' : '#eaf3ff');
                }
                write(
                    String(day),
                    dx + 11,
                    dy + 11,
                    10,
                    active ? '#ffffff' : '#334155',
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
            sky.addColorStop(1, '#eaf3ff');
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
            roundRect(x + 26, y + controlHeight / 2 - 2, w - 66, 4, 2, '#8294ad');
            roundRect(
                x + 26,
                y + controlHeight / 2 - 2,
                ((w - 66) * state.videoTime[index]) / 60,
                4,
                2,
                '#52c41a',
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
            const id = `progress-${index}`;
            const hovered = isHover(id) || state.dragging === id;
            roundRect(x, y + 7, w, 10, 5, '#e6ecf4', hovered ? '#b9c8dc' : null);
            roundRect(
                x,
                y + 7,
                (w * state.progress[index]) / 100,
                10,
                5,
                hovered ? '#0958d9' : '#1668dc',
            );
            write(`${state.progress[index]}%`, x + w + 10, y + 12, 10, '#334155');
            const updateProgress = (point) => {
                state.progress[index] = Math.round(
                    Math.max(0, Math.min(100, ((point.x - x) / w) * 100)),
                );
                notify(
                    `${name(records[index])} · ${label('progress', '进度')} ${state.progress[index]}%`,
                );
                draw();
            };
            target(id, x, y, w, 24, updateProgress, updateProgress);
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
                hovered ? '#0958d9' : '#1668dc',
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

        function drawCarousel() {
            drawShell('Carousel');
            const current = records[state.selected];
            const x = 18;
            const y = 70;
            const cardWidth = width - 36;
            roundRect(x, y, cardWidth, 194, 10, '#ffffff', '#dfe6f0');
            const sky = context.createLinearGradient(x, y, x + cardWidth, y + 194);
            sky.addColorStop(0, '#eaf3ff');
            sky.addColorStop(1, '#f4efff');
            roundRect(x + 12, y + 12, cardWidth - 24, 118, 7, sky);
            write(
                `${String(state.selected + 1).padStart(2, '0')} / 10`,
                x + 28,
                y + 38,
                12,
                '#1668dc',
            );
            write(name(current), x + 28, y + 70, 18, '#14213d', cardWidth - 56);
            write(`${label('Progress', '进度')} ${current.value}%`, x + 28, y + 100, 11, '#66748a');

            drawButton(
                'carousel-prev',
                x + 24,
                y + 146,
                36,
                30,
                '‹',
                () => changeSlide(-1),
                '#ffffff',
                '#1668dc',
            );
            drawButton(
                'carousel-next',
                x + cardWidth - 60,
                y + 146,
                36,
                30,
                '›',
                () => changeSlide(1),
                '#ffffff',
                '#1668dc',
            );

            records.forEach((record, index) => {
                const dotX = width / 2 + (index - 4.5) * 24;
                const dotId = `dot-${index}`;
                const active = state.selected === index;
                const hovered = isHover(dotId);
                context.beginPath();
                context.arc(dotX, 294, active ? 5.5 : hovered ? 4.5 : 3.5, 0, Math.PI * 2);
                context.fillStyle = active ? '#1668dc' : hovered ? '#5a9cf8' : '#aebbd0';
                context.fill();
                target(dotId, dotX - 10, 282, 20, 24, () => {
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
                326,
                11,
                '#66748a',
                width - 36,
                'center',
            );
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
            const columns = 5;
            const tabWidth = (width - 28) / columns;
            records.forEach((record, index) => {
                const row = Math.floor(index / columns);
                const column = index % columns;
                const x = 14 + column * tabWidth;
                const y = 68 + row * 37;
                const tabId = `tab-${index}`;
                const active = state.selected === index;
                const hovered = isHover(tabId);
                roundRect(
                    x,
                    y,
                    tabWidth - 4,
                    31,
                    5,
                    active ? '#eaf3ff' : hovered ? '#f8fbff' : '#ffffff',
                    active ? '#1668dc' : hovered ? '#8cb8f5' : '#dfe6f0',
                    active ? 1.5 : 1,
                );
                write(
                    `${index + 1}. ${name(record)}`,
                    x + 8,
                    y + 15.5,
                    10,
                    active ? '#0958d9' : '#526985',
                    tabWidth - 18,
                );
                target(tabId, x, y, tabWidth - 4, 31, () => {
                    state.selected = index;
                    notify(`${label('Selected tab', '当前标签')}: ${name(record)}`);
                    draw();
                });
            });
            roundRect(14, 152, width - 28, 134, 8, '#ffffff', '#dfe6f0');
            write(name(records[state.selected]), 30, 182, 16, '#14213d');
            write(
                `${label('Sample record', '示例数据')} ${state.selected + 1} / 10 · ${label('Completion', '完成度')} ${records[state.selected].value}%`,
                30,
                212,
                11,
                '#66748a',
            );
            const barW = Math.min(width - 60, 320);
            roundRect(30, 238, barW, 8, 4, '#e6ecf4');
            roundRect(30, 238, (barW * records[state.selected].value) / 100, 8, 4, '#1668dc');
        }

        function drawDialog() {
            drawRows();
            if (!state.dialog) return;
            context.fillStyle = 'rgba(20, 33, 61, 0.48)';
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

            roundRect(boxX, boxY, boxWidth, 152, 10, '#ffffff', '#dfe6f0');
            write(
                `${name(records[state.dialogRow])} · ${label('Dialog', '对话框')}`,
                boxX + 18,
                boxY + 26,
                14,
                '#14213d',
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
                '#66748a',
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
                '#334155',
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
            if (galleryComponents.has(component)) {
                height = 62 + 5 * 78;
            } else if (component === 'carousel') {
                height = 350;
            } else if (component === 'tabs') {
                height = 310;
            } else if (component === 'choice' || component === 'collapse') {
                height = 66 + records.reduce((total, _, index) => total + getRowHeight(index), 0);
            } else if (component === 'dropdown') {
                height = 430;
            } else if (component === 'date-picker') {
                height = 330;
            } else if (component === 'form') {
                height = 230;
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
            else if (galleryComponents.has(component)) drawGallery();
            else if (component === 'carousel') drawCarousel();
            else if (component === 'tabs') drawTabs();
            else if (component === 'dialog') drawDialog();
            else drawRows();
        }

        canvas.addEventListener('pointerdown', (event) => {
            const point = getCanvasPoint(event);
            const hit = findHit(point);
            if (!hit) {
                state.activeInput = -1;
                draw();
                return;
            }
            state.pressedId = hit.id;
            if (hit.dragAction) state.dragging = hit.id;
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

        canvas.addEventListener('pointerleave', () => {
            if (state.hoverId) {
                state.hoverId = null;
                draw();
            }
        });

        canvas.addEventListener('keydown', (event) => {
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

        const resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(canvas.parentElement);
        draw();
    }
})();
