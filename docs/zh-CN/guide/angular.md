---
layout: default
title: 'Angular 快速开始'
---

{% raw %}
# 快速开始（Angular 17+）

Angular 入口提供 standalone `Canvas` 组件和场景指令。在使用它们的 standalone 组件中导入所需符号：

```ts
import { Component, ViewChild } from '@angular/core';
import { Button, Canvas, Group, Input, Rect, Text } from '@web-canvas-ui/angular';

@Component({
    selector: 'app-root',
    styleUrl: './theme.css',
    standalone: true,
    imports: [Canvas, Group, Rect, Text, Input, Button],
    template: `
        <canvas-ui #canvas="canvasUi" [width]="420" [height]="180">
            <canvas-group [x]="16" [y]="16">
                <canvas-rect
                    [width]="340"
                    [height]="140"
                    color="#f5f8fc"
                    [radius]="12"
                ></canvas-rect>
                <canvas-text [x]="16" [y]="16" text="Angular Canvas"></canvas-text>
                <canvas-input
                    [x]="16"
                    [y]="48"
                    [value]="name"
                    placeholder="Your name"
                    (valueChange)="onInputChange($event)"
                ></canvas-input>
                <canvas-text
                    [x]="16"
                    [y]="92"
                    [text]="name ? 'Hello, ' + name : 'Type your name'"
                ></canvas-text>
                <canvas-button
                    [x]="220"
                    [y]="48"
                    text="Export"
                    (click)="exportPng()"
                ></canvas-button>
            </canvas-group>
        </canvas-ui>
    `,
})
export class ProfileCanvas {
    name = '';
    @ViewChild('canvas') canvas?: Canvas;

    exportPng() {
        const dataUrl = this.canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    }
    onInputChange(e: any) {
        this.name = e;
    }
}
```

Angular 使用 `<canvas-...>` 指令选择器声明 Canvas 场景节点。输入框、下拉框和滑块使用 `(valueChange)` 输出，开关使用 `(checkedChange)`，按钮使用 `(click)`。

交互属性按框架习惯传递：React 使用 `onChange`/`onClick` props，Vue 使用 `@change`/`@click`，Svelte 使用 `onChange`/`onClick` 回调 props；Angular 使用 `(valueChange)`、`(checkedChange)` 和 `(click)` 输出绑定。
{% endraw %}
