<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

Декларативная библиотека компонентов на базе Canvas 2D с адаптерами для **React**, **Vue 3**, **Svelte 5+** и **Angular 17+**. Каждый фреймворк импортируется из собственного входа и использует нативный синтаксис компонентов/шаблонов; движок Canvas и логика отрисовки контролов — общие. Внешний вид контролов рисуется самим Canvas.

> **Про адаптеры:** React, Vue, Svelte и Angular импортируются из `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte` и `@web-canvas-ui/angular` соответственно. Выбирайте вход под ваш основной Canvas-фреймворк и не смешивайте компоненты из разных адаптеров — все они повторно используют один и тот же движок и реализацию отрисовки.

> **Общий контракт компонентов:** Каждый контрол находится в каталоге `src/canvas-ui/components/<Component>/`. `index.ts` экспортирует публичный API компонента, `<component>.ts` определяет тип Props и функцию отрисовки на Canvas, а `logic.ts` (при необходимости) хранит логику взаимодействия, специфичную для этого контрола. Общие типы собраны в `components/types.ts` и реэкспортируются через `src/canvas-ui/types.ts` и входы фреймворков. Адаптеры React, Vue, Svelte и Angular используют один и тот же типовой контракт. Полный порядок добавления компонентов описан в [руководстве разработчика компонентов](./COMPONENT-DEVELOPMENT.zh-CN.md).

### Клонирование проекта

Клонируйте репозиторий и перейдите в каталог проекта:

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev
```

Или:

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

## Глобальные цвета темы

Цвета темы сосредоточены в [`theme.scss`](src/canvas-ui/theme.scss) в переменной `$primary: #1668dc`. Изменение одной этой переменной обновляет акцентные цвета кнопок, выбранных состояний, рамок фокуса, индикаторов прогресса и т. д. Светлые оттенки получаются смешиванием primary с белым, «нажатые» — снижением светлости primary; общие оттенки также публикуются как CSS-переменные `--canvas-ui-primary*`. `theme.css` — артефакт сборки: импортируйте его как глобальный CSS и не редактируйте сгенерированный файл напрямую:

```css
@import '@web-canvas-ui/react/theme.css';
```

В примере используется пакет React; для других фреймворков замените `react` на `vue`, `svelte` или `angular`. После изменения `theme.scss` выполните `npm run build:theme`, чтобы перегенерировать CSS. Скомпилированные CSS custom properties применимы в React, Vue, Svelte и Angular и обеспечивают тёмные темы `.dark` и `[data-theme="dark"]`. Явно переданный компоненту цвет имеет приоритет над переменными темы.

Встроены пять палитр primary: синий, зелёный, фиолетовый, оранжевый и красный. Добавьте соответствующий класс к внешнему контейнеру Canvas, чтобы сменить палитру; их можно комбинировать с тёмной темой:

```tsx
<div className="theme-green">
    <Canvas width={400} height={240}>
        <Button>Green theme</Button>
    </Canvas>
</div>
<p>--OR--</p>
<Canvas width={400} height={240} className="theme-green">
    <Button>Green theme</Button>
</Canvas>
```

| Палитра              | class          | Primary   |
| -------------------- | -------------- | --------- |
| Синяя (по умолчанию) | `theme-blue`   | `#1668dc` |
| Зелёная              | `theme-green`  | `#389e0d` |
| Фиолетовая           | `theme-purple` | `#722ed1` |
| Оранжевая            | `theme-orange` | `#d46b08` |
| Красная              | `theme-red`    | `#cf1322` |

Например, одновременное добавление `dark` и `theme-purple` — или `data-theme="dark"` и `theme-purple` — включает фиолетовую тёмную тему. Во всех палитрах светлые/нажатые/тёмные акценты Sass выводит автоматически на основе соответствующего primary.

Устанавливайте class или `data-theme` на Canvas либо его предке, а не на отдельных компонентах Canvas. Поля формы используют темы своих контролов, ошибки FormItem — семантический цвет. Элементы управления Video сохраняют нейтральные контрастные цвета во всех темах.

| Компонент                     | CSS custom properties                                                                                                                                                                                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button / Upload               | `--canvas-ui-button-background`, `--canvas-ui-button-color`, `--canvas-ui-button-border`, `--canvas-ui-button-pressed-background`                                                                                                                                                                    |
| Carousel                      | `--canvas-ui-carousel-arrow`, `--canvas-ui-carousel-dot`, `--canvas-ui-carousel-active-dot`                                                                                                                                                                                                          |
| Radio / Checkbox              | `--canvas-ui-choice-active`, `--canvas-ui-choice-border`, `--canvas-ui-choice-color`, `--canvas-ui-choice-disabled`, `--canvas-ui-choice-disabled-background`                                                                                                                                        |
| Collapse                      | `--canvas-ui-collapse-header-background`, `--canvas-ui-collapse-border`, `--canvas-ui-collapse-color`, `--canvas-ui-collapse-disabled-color`                                                                                                                                                         |
| Dialog                        | `--canvas-ui-dialog-mask`, `--canvas-ui-dialog-background`, `--canvas-ui-dialog-title-color`, `--canvas-ui-dialog-border`, `--canvas-ui-dialog-confirm-background`, `--canvas-ui-dialog-cancel-background`, `--canvas-ui-dialog-confirm-color`, `--canvas-ui-dialog-cancel-color`                    |
| Dropdown                      | `--canvas-ui-dropdown-background`, `--canvas-ui-dropdown-color`, `--canvas-ui-dropdown-placeholder-color`, `--canvas-ui-dropdown-border`, `--canvas-ui-dropdown-focus-border`, `--canvas-ui-dropdown-option-background`, `--canvas-ui-dropdown-option-border`, `--canvas-ui-dropdown-disabled-color` |
| FormItem                      | `--canvas-ui-form-error-color` |
| Input / Textarea / DatePicker | `--canvas-ui-input-background`, `--canvas-ui-input-color`, `--canvas-ui-input-placeholder-color`, `--canvas-ui-input-border`, `--canvas-ui-input-focus-border`                                                                                                                                       |
| Progress                      | `--canvas-ui-progress-track`, `--canvas-ui-progress-active`, `--canvas-ui-progress-text`                                                                                                                                                                                                             |
| Rect / Circle / Text / Icon   | `--canvas-ui-rect-background`, `--canvas-ui-rect-border`, `--canvas-ui-circle-background`, `--canvas-ui-circle-border`, `--canvas-ui-text-color`, `--canvas-ui-icon-color`                                                                                                                           |
| Slider                        | `--canvas-ui-slider-track`, `--canvas-ui-slider-active`, `--canvas-ui-slider-thumb`                                                                                                                                                                                                                  |
| Switch                        | `--canvas-ui-switch-on`, `--canvas-ui-switch-off`, `--canvas-ui-switch-thumb`                                                                                                                                                                                                                        |
| Tabs                          | `--canvas-ui-tabs-background`, `--canvas-ui-tabs-color`, `--canvas-ui-tabs-active-color`, `--canvas-ui-tabs-indicator`, `--canvas-ui-tabs-disabled-color`                                                                                                                                            |
| Video                         | `--canvas-ui-video-controls-bar`, `--canvas-ui-video-controls-color`, `--canvas-ui-video-controls-track` |

Чтобы настроить тему приложения, переопределите нужные переменные в CSS, например `.brand { --canvas-ui-button-background: #6d4aff; }`. Upload использует переменные фона и текста кнопки, а для имён файлов и значков удаления — `--canvas-ui-input-color`. Рамка рисуется только при указанном `borderColor`.

В таблицах свойств ниже запись «тема / значение» означает, что при отсутствии свойства используется соответствующая переменная темы, а если она отсутствует или пуста — указанное резервное значение.

## Окружение и импорт

`web-canvas-ui` состоит из общего движка и адаптеров фреймворков. Убедитесь, что основной Canvas-проект уже настроен под выбранный фреймворк: React 19+, Vue 3, Svelte 5+ или Angular 17+. Vue использует шаблоны однофайловых компонентов — JSX-плагин и `jsxImportSource` не нужны. Для Svelte требуются компилятор Svelte и соответствующий сборочный плагин. Для Angular требуются `@angular/core` и конфигурация сборки Angular. Зависимости фреймворка предоставляет основной Canvas-проект; пакеты не навязывают зависимости к другим фреймворкам.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| Фреймворк   | Вход                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |

Компоненты должны находиться внутри Canvas-контейнера соответствующего адаптера и использовать компонентные сцены, экспортируемые из входа данного фреймворка. Не помещайте обычные DOM-элементы внутрь Canvas-сцены.

## Быстрый старт (React)

```tsx
import { useRef, useState } from 'react';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/react';
import type { CanvasHandle } from '@web-canvas-ui/react';
import './theme.css';

export function ProfileCanvas() {
    const [name, setName] = useState('');
    const canvasRef = useRef<CanvasHandle>(null);

    const exportPng = () => {
        const dataUrl = canvasRef.current?.toDataURL({
            type: 'image/png',
            pixelRatio: 2,
        });
        if (!dataUrl) return;

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    };

    return (
        <section>
            <Canvas ref={canvasRef} width={420} height={220}>
                <Group x={24} y={24}>
                    <Rect width={340} height={170} color="#f5f8fc" radius={12} />
                    <Text x={16} y={16} fontSize={20} color="#222" text="Profile" />
                    <Input
                        x={16}
                        y={54}
                        width={280}
                        padding={10}
                        value={name}
                        placeholder="Your name"
                        onChange={setName}
                    />
                    <Text
                        x={16}
                        y={108}
                        width={280}
                        fontSize={16}
                        text={name ? `Hello, ${name}` : 'Type your name'}
                    />
                    <Button
                        x={16}
                        y={136}
                        width={120}
                        height={36}
                        backgroundColor="#3478f6"
                        fontColor="#fff"
                        onClick={exportPng}
                    >
                        Export Image
                    </Button>
                </Group>
            </Canvas>
        </section>
    );
}
```

`x` и `y` — позиция компонента относительно родителя, в логических пикселях Canvas. `Group` можно вкладывать; координаты дочерних элементов накапливают позицию, масштаб и поворот родителя.

## Быстрый старт (Vue 3 SFC)

Vue-адаптер расположен в отдельном входе `@web-canvas-ui/vue`. Встраивайте компоненты Canvas UI прямо в шаблон `.vue`-файла — TSX, JSX-плагины и ручная сборка массивов узлов Canvas не нужны:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/vue';
import type { CanvasHandle } from '@web-canvas-ui/vue';
import './theme.css';

const name = ref('');
const canvasRef = ref<CanvasHandle | null>(null);

function exportPng() {
    const dataUrl = canvasRef.value?.toDataURL({
        type: 'image/png',
        pixelRatio: 2,
    });
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
}
</script>

<template>
    <Canvas ref="canvasRef" :width="420" :height="220">
        <Group :x="24" :y="24">
            <Rect :width="340" :height="170" color="#f5f8fc" :radius="12" />
            <Text :x="16" :y="16" :font-size="20" text="Vue 3 Canvas" />
            <Input
                :x="16"
                :y="54"
                :width="280"
                :padding="10"
                :value="name"
                placeholder="Your name"
                @change="name = $event"
            />
            <Text
                :x="16"
                :y="104"
                :width="280"
                :text="name ? `Hello, ${name}` : 'Type your name'"
            />
            <Button :x="16" :y="142" :width="120" :height="36" @click="exportPng">
                Export Image
            </Button>
        </Group>
    </Canvas>
</template>
```

В шаблоне Vue связывайте реактивное состояние через `:value` и обновляйте через `@change`; компоненты Canvas синхронизируют сцену после обновления Vue.

## Быстрый старт (Svelte 5+)

Используйте компоненты, экспортируемые из Svelte-входа, в шаблонах Svelte 5. Через `bind:this` на `Canvas` доступны экспортные методы:

```svelte
<script lang="ts">
  import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/svelte';
  import type { CanvasHandle } from '@web-canvas-ui/svelte';
  import './theme.css';

  let name = $state('');
  let canvas = $state<CanvasHandle>();

  function exportPng() {
    const dataUrl = canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
  }
</script>

<Canvas bind:this={canvas} width={420} height={180}>
  <Group x={16} y={16}>
    <Rect width={340} height={140} color="#f5f8fc" radius={12} />
    <Text x={16} y={16} text="Svelte Canvas" />
    <Input
      x={16}
      y={48}
      value={name}
      placeholder="Your name"
      onChange={(value) => name = value}
    />
    <Text x={16} y={92} text={name ? `Hello, ${name}` : 'Type your name'} />
    <Button x={220} y={48} text="Export" onClick={exportPng} />
  </Group>
</Canvas>
```

Изменения props у Svelte-контролов синхронизируются со сценой Canvas;

## Быстрый старт (Angular 17+)

Angular-вход предоставляет standalone-компонент `Canvas` и директивы сцены. Импортируйте нужные символы в standalone-компоненте, где они используются:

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

Angular объявляет узлы Canvas-сцены через селекторы директив `<canvas-...>`. Поля ввода, дропдауны и слайдеры отдают `(valueChange)`, переключатель — `(checkedChange)`, кнопки — `(click)`.

Параметры взаимодействия передаются согласно конвенциям фреймворка: React использует props `onChange`/`onClick`, Vue — `@change`/`@click`, Svelte — колбэк-пропсы `onChange`/`onClick`, Angular — выходы `(valueChange)`, `(checkedChange)` и `(click)`.

## Общие свойства

Все видимые компоненты, кроме `Canvas`, поддерживают следующие transform-свойства:

| Свойство   | Тип       | По умолчанию | Описание                                                                                      |
| ---------- | --------- | -----------: | --------------------------------------------------------------------------------------------- |
| `x`        | `number`  |          `0` | Горизонтальная позиция относительно родителя.                                                 |
| `y`        | `number`  |          `0` | Вертикальная позиция относительно родителя.                                                   |
| `rotation` | `number`  |          `0` | Поворот в радианах.                                                                           |
| `scaleX`   | `number`  |          `1` | Горизонтальное масштабирование.                                                               |
| `scaleY`   | `number`  |          `1` | Вертикальное масштабирование.                                                                 |
| `visible`  | `boolean` |       `true` | Отрисовывать ли компонент; при `false` дочерние элементы тоже скрыты и не реагируют на клики. |

### Клавиатура и доступность

`Input`, `Textarea`, `DatePicker`, `Button`, `Upload`, `Switch`, `Radio`, `Checkbox`, `Slider` и `Dropdown` поддерживают клавиатурный фокус и нативную доступность. Задайте понятный `ariaLabel` интерактивным компонентам, например `<Switch ariaLabel="Получать уведомления" />`; поля ввода без него используют placeholder. Ошибки формы связываются с доступным описанием поля.

Поддержка клавиатуры для Tabs, Collapse, Carousel, Video и пользовательской отрисовки пока отсутствует. Проверяйте работу клавиатуры и скринридера в своём приложении.

### Правила размеров

- `Rect`, `Upload`, `Dropdown`, `DatePicker`, `Slider`, `Switch`, `Button` задают размер через `width` и `height`.
- `Circle` использует `radius` (по умолчанию `10`); диаметр равен удвоенному радиусу.
- Если `width`/`height` не заданы, применяются значения из документации конкретного компонента. `Group` — контейнер без собственных размеров; `Grid` выполняет раскладку по числу столбцов и свойствам ячеек.
- `Grid` расставляет детей по порядку; задайте `columns`, `cellHeight` и опциональный `gap`. Ширину ячейки можно зафиксировать через `cellWidth` либо распределить через `width`. Дочерние компоненты по умолчанию занимают по одной ячейке; `GridItem` группирует несколько контролов и задаёт colspan/rowspan — размеры контролов внутри группы по-прежнему определяются их собственными свойствами.

## Параметры компонентов

### `<Canvas>`

Создаёт Canvas-сцену. Размеры задаются в логических пикселях, а итоговый bitmap умножается на pixel ratio.

| Свойство                                           | Тип                                                                              | Обязательное |                                                                          По умолчанию | Описание                                                                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | -----------: | ------------------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                            | `number`                                                                         |           да |                                                                                     — | Логическая ширина Canvas.                                                                                  |
| `height`                                           | `number`                                                                         |           да |                                                                                     — | Логическая высота Canvas.                                                                                  |
| Pixel ratio                                        | автоматически                                                                    |            — | автоматически берётся `window.devicePixelRatio`, минимум `1`; свойство не передаётся. | Соотношение разрешения отрисовки Canvas.                                                                   |
| `className` (React/Angular) / `class` (Vue/Svelte) | `string`                                                                         |          нет |                                                                                     — | CSS-класс внешнего контейнера.                                                                             |
| `style`                                            | объект или строка стиля соответствующего фреймворка                              |          нет |                                                                                     — | Стиль внешнего контейнера; `position`, `width`, `height` задаёт компонент.                                 |
| `ariaLabel`                                        | `string`                                                                         |          нет |                                                                            `"Canvas"` | Доступность-метка Canvas.                                                                                  |
| `onFrame`                                          | `(time: number) => void`                                                         |          нет |                                                                                     — | Колбэк каждого кадра; `time` — timestamp кадра браузера.                                                   |
| `onEvent`                                          | `(event: CanvasUIEvent) => void`                                                 |          нет |                                                                                     — | Единая точка событий Canvas: `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, `wheel`. |
| Дети                                               | React children / Vue default slot / Svelte children / Angular content projection |          нет |                                                                                     — | Дерево компонентов Canvas UI.                                                                              |

События `onEvent` содержат логические координаты Canvas `x`/`y`, поле `target` с типом компонента и пользовательским `key` (`null`, если попали в пустое место) и локальные координаты `localX`/`localY` внутри попавшего компонента. В `wheel` дополнительно передаётся `deltaY`, в pointer-событиях — `pointerId`. Единый `click` генерируется только если нажатие и отпускание произошло на одном и том же объекте и смещение не превысило 8 логических пикселей; перетаскивание и отмена клика не порождают `click`. Существующие колбэки компонентов (`onClick`, `onChange` и т. д.) продолжают работать как обычно; `onEvent` удобно использовать для межкомпонентной бизнес-логики и сквозной аналитики.

```tsx
<Canvas
    width={420}
    height={220}
    onEvent={(event) => {
        if (event.type === 'click' && event.target?.type === 'button') {
            console.log('button clicked:', event.target.key);
        }
    }}
>
    {/* canvas components */}
</Canvas>
```

`CanvasHandle` также предоставляет `requestRender()` для запроса перерисовки после обновления исходного Canvas.

### `<CanvasView>`

Рисует содержимое стороннего `HTMLCanvasElement` с той же страницы в текущем Canvas. Встраивается только пиксельная картинка — DOM и обработчики событий исходного Canvas в текущий не переносятся.

| Свойство           | Тип                                       | Обязательное | По умолчанию | Описание                                                                                                                                                             |
| ------------------ | ----------------------------------------- | -----------: | -----------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `HTMLCanvasElement`                       |           да |            — | Экземпляр исходного Canvas.                                                                                                                                          |
| `width` / `height` | `number`                                  |           да |            — | Логический размер в текущем Canvas.                                                                                                                                  |
| `fit`              | `'contain' \| 'cover' \| 'fill'`          |          нет |  `'contain'` | Сохранить пропорции целиком, обрезать с сохранением пропорций или растянуть.                                                                                         |
| `onPointerEvent`   | `(event: CanvasViewPointerEvent) => void` |          нет |            — | Возвращает сопоставленные `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`; синтетические события в исходный Canvas автоматически не рассылаются. |

```tsx
import { Canvas, CanvasView } from '@web-canvas-ui/react';

<Canvas ref={canvasRef} width={640} height={360}>
    <CanvasView
        x={20}
        y={20}
        source={thirdPartyCanvas}
        width={320}
        height={180}
        fit="contain"
        onPointerEvent={(event) => {
            thirdPartyApi.handlePointer({
                type: event.type,
                x: event.sourceX,
                y: event.sourceY,
                pointerId: event.pointerId,
            });
        }}
    />
</Canvas>;

// После обновления стороннего Canvas запросите перерисовку основного:
canvasRef.current?.requestRender();
```

События содержат `x`/`y` (локальные логические координаты CanvasView), `sourceX`/`sourceY` (пиксельные координаты исходного Canvas), размеры исходного холста, состояние кнопок, `pointerId`, `pointerType`, `pressure` и `isPrimary`. Пустые поля `contain` не создают hit-событий. Во время перетаскивания события продолжают сообщать координаты в исходном Canvas, даже если указатель вышел за границы. Используйте эти данные для вызова API взаимодействия сторонней библиотеки. Исходный Canvas не уведомляет основной Canvas об изменениях автоматически — вызывайте `requestRender()` основного после обновления источника, либо делайте это внутри animation frame. Если в исходном Canvas есть изображение без CORS-разрешения, основной Canvas будет «загрязнён» и экспорт тоже завершится ошибкой — ограничения кросс-доменного Canvas этим компонентом не обходятся.

### `<CustomDraw>`

Когда встроенных компонентов недостаточно, используйте `CustomDraw` с колбэком отрисовки Canvas 2D. Он выполняется при каждой перерисовке сцены (включая экспорт изображений); начало координат колбэка — левый верхний угол компонента, доступны общие свойства позиции, поворота и масштаба.

| Свойство           | Тип                                                                                    | Обязательное | Описание                                                                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------- | -----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `width` / `height` | `number`                                                                               |           да | Размер области пользовательской отрисовки; неотрицательные конечные числа.                                                                             |
| `draw`             | `(context: CanvasRenderingContext2D, size: { width: number; height: number }) => void` |           да | Выполняет синхронную отрисовку внутри области; `size` содержит ширину и высоту.                                                                        |
| `onClick`          | `(event: CustomDrawClickEvent) => void`                                                |          нет | Колбэк клика; `x`/`y` — локальные координаты, `canvasX`/`canvasY` — логические координаты Canvas, дополнительно передаются размеры и `pointerId`.      |
| `hitTest`          | `(x: number, y: number, size: CustomDrawSize) => boolean`                              |          нет | Пользовательский hit test для фигуры; если не задан, используется весь прямоугольник. Возврат `false` передаёт проверку компонентам нижележащего слоя. |

```tsx
import { Canvas, CustomDraw } from '@web-canvas-ui/react';

<Canvas width={320} height={180}>
    <CustomDraw
        x={20}
        y={20}
        width={160}
        height={100}
        hitTest={(x, y) => Math.abs(y - (x * 100) / 160) < 6}
        onClick={({ x, y }) => console.log('local position:', x, y)}
        draw={(ctx, { width, height }) => {
            ctx.strokeStyle = '#1668dc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.stroke();
        }}
    />
</Canvas>;
```

Каждый вызов изолирует состояние отрисовки Canvas: цвета, толщина линии, transform внутри колбэка не «протекают» в другие компоненты. Внутри колбэка только рисуйте — не обновляйте UI-состояние и не выполняйте побочные эффекты. Рендерер записывает ошибки отрисовки в консоль, пропускает этот узел и продолжает рисовать остальные.

### `<Group>`

Группирует, позиционирует и трансформирует детей. Поддерживает [общие свойства](#общие-свойства), а также:

| Свойство | Тип                                                           | Описание                       |
| -------- | ------------------------------------------------------------- | ------------------------------ |
| Дети     | React children / Vue/Svelte slot / Angular content projection | Дочерние Canvas UI компоненты. |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="Текст внутри группы" />
</Group>
```

### `<Form>` и `<FormItem>`

`Form` управляет значениями полей, проверкой и отправкой. Каждый `FormItem` должен иметь уникальный `name` и непосредственно содержать один из `Input`, `Textarea`, `DatePicker`, `Radio`, `Checkbox`, `Dropdown`, `Slider`, `Switch` или `Upload`. Координаты компонента заданы относительно `FormItem`; вложенные формы не допускаются.

```tsx
<Form
    initialValues={{ email: '', role: 'Личный' }}
    onSubmit={(values) => console.log(values)}
    onInvalid={(errors) => console.log(errors)}
>
    <FormItem
        x={20}
        y={20}
        name="email"
        rules={[
            { required: true, message: 'Введите email' },
            { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Неверный формат email' },
        ]}
    >
        <Input placeholder="Email" />
    </FormItem>
    <FormItem x={20} y={90} name="role">
        <Radio options={['Личный', 'Команда']} />
    </FormItem>
    <Button x={20} y={140} text="Отправить" formAction="submit" />
    <Button x={160} y={140} text="Сбросить" formAction="reset" />
</Form>
```

`Form` и `FormItem` также поддерживают [общие свойства](#общие-свойства).

**Свойства Form**

| Свойство | Тип | Обязательно | Описание |
| -------- | --- | ----------- | -------- |
| `children` | Дочерние компоненты | Нет | Поля формы, кнопки и компоненты раскладки. |
| `initialValues` | `FormValues` | Нет | Начальные значения по именам полей; имеют приоритет над значениями контролов. |
| `controller` | `FormController` | Нет | Создаётся через `createFormController()` для чтения и установки полей. |
| `onSubmit` | `(values: FormValues) => void` | Нет | Вызывается при успешной проверке всех полей при отправке. |
| `onInvalid` | `(errors: FormErrors, values: FormValues) => void` | Нет | Вызывается при ошибке проверки при отправке. |
| `onValuesChange` | `(values: FormValues) => void` | Нет | При изменении поля получает все текущие значения. |
| `onReset` | `() => void` | Нет | Вызывается после сброса формы. |

**Свойства FormItem**

| Свойство | Тип | Обязательно | По умолчанию | Описание |
| -------- | --- | ----------- | ------------ | -------- |
| `children` | Дочерний компонент | Да | — | Должен непосредственно содержать ровно один поддерживаемый контрол формы. |
| `name` | `string` | Да | — | Непустое имя поля, уникальное в форме. |
| `rules` | `FormRule[]` | Нет | `[]` | Правила проверки, выполняемые по порядку. |
| `errorY` | `number` | Нет | высота контрола + 4 | Координата Y текста ошибки относительно FormItem; X равна `0`. |
| `errorColor` | `string` | Нет | `'#d93025'` | Цвет текста ошибки. |
| `errorFontSize` | `number` | Нет | `12` | Размер текста ошибки. |

**Свойства FormRule**

| Свойство | Тип | Описание |
| -------- | --- | -------- |
| `required` | `boolean` | При `true` пробельная строка, пустой массив и `false` не проходят проверку; число `0` не считается пустым. |
| `minLength` | `number` | Минимальная длина непустой строки или массива. |
| `maxLength` | `number` | Максимальная длина непустой строки или массива. |
| `pattern` | `RegExp` | Регулярное выражение для непустой строки. |
| `validator` | `(value: FormValue, values: Readonly<FormValues>) => string \| undefined \| Promise<string \| undefined>` | Синхронная или асинхронная проверка: строка ошибки означает неудачу, `undefined` или пустая строка — успех. |
| `message` | `string` | Заменяет стандартное или пользовательское сообщение об ошибке правила. |

- `initialValues` задаёт начальные значения. Иначе используется `value` / `defaultValue` контрола (`checked` / `defaultChecked` для Switch) или значение по умолчанию. Form управляет значением, но исходный `onChange` контрола по-прежнему вызывается.
- `rules` выполняются по порядку; пользовательская проверка может вернуть Promise, при отклонении отображается `Validation failed: ...`. Для обязательного поля пробельная строка, пустой массив и `false` считаются пустыми. Длина применяется к строкам и массивам, регулярное выражение — к строкам.
- `onValuesChange(values)` вызывается при изменении поля. Кнопка сброса восстанавливает текущие `initialValues` / начальные значения контролов, очищает ошибки и вызывает `onReset()`. Удалённые поля не включаются в отправляемые значения. При ошибке в колбэке используйте `formAction` кнопки вместо самостоятельной отправки.
- Angular использует `<canvas-form>`, `<canvas-form-item>` и события `(formSubmit)`, `(formInvalid)`, `(valuesChange)`, `(formReset)`.

Создайте контроллер через `createFormController()` из входной точки фреймворка и передайте его в `controller` формы. После монтирования доступны `controller.getValues()`, `controller.getFieldValue('email')` и `controller.setFieldValue('email', 'a@example.com')`. Установка вызывает `onValuesChange` и повторную проверку после отправки, но не `onChange` контрола; возвращаемые массивы являются копиями. Неизвестное поле, неверный тип, отсутствие монтирования или привязка контроллера к нескольким формам вызывают ошибку. В Angular используйте `[controller]`.

### `<Grid>`

Раскладывает детей по порядку в ячейки фиксированного размера, перенося строки по указанному числу столбцов. `Grid` не рисует фон — это контейнер раскладки, принимающий transform-свойства как `Group`.

| Свойство     | Тип                           | Обязательное | По умолчанию | Описание                                                                                                                                                                 |
| ------------ | ----------------------------- | -----------: | -----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `columns`    | `number`                      |           да |            — | Столбцов в строке; положительное целое.                                                                                                                                  |
| `width`      | `number`                      |          нет |            — | Полная ширина Grid. Обязательна без `cellWidth`; распределяется равномерно за вычетом gap'ов. Может быть опущена при `cellWidth` — ширина вычисляется из числа столбцов. |
| `height`     | `number`                      |          нет |            — | Фиксированная видимая высота. Лишнее обрезается, появляется полоса прокрутки; колесо мыши работает внутри Grid.                                                          |
| `cellWidth`  | `number`                      |          нет |            — | Фиксированная логическая ширина ячейки; имеет приоритет над автораспределением `width`. Положительное число.                                                             |
| `cellHeight` | `number`                      |           да |            — | Логическая высота ячейки; положительное число.                                                                                                                           |
| `gap`        | `number`                      |          нет |          `0` | Одинаковый интервал по строкам и столбцам; не отрицательный.                                                                                                             |
| `virtual`    | `boolean`                     |          нет |      `false` | Включает виртуализацию; требуется `height`.                                                                                                                              |
| `onScroll`   | `(scrollTop: number) => void` |          нет |            — | Колбэк изменения позиции прокрутки в логических пикселях.                                                                                                                |

Дочерние компоненты сохраняют свои `x`, `y`, к которым добавляется смещение ячейки. Без `cellWidth` ширина столбцов считается как `(width - gap * (columns - 1)) / columns`; размеры детей автоматически не растягиваются.

`<GridItem>` передаёт расширенную область вложенным контролам. Явно заданные свойства имеют приоритет, поэтому элемент может быть уже ячейки.

Чтобы разбить полную ширину поровну, опустите `cellWidth`:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

Angular использует `<canvas-grid [columns]="3" [width]="316" [cellHeight]="50" [gap]="8">` с импортом `Grid`.

Если задать Grid `height`, содержимое сверх видимой области можно прокручивать колесом; дети обрезаются в пределах фиксированной высоты:

```tsx
<Grid columns={1} width={280} height={180} cellHeight={44} gap={4}>
    {items.map((item) => (
        <GridItem key={item.id}>
            <Text text={item.label} />
        </GridItem>
    ))}
</Grid>
```

Для больших списков задайте `<Grid ... height={180} virtual>` (Angular: `[virtual]="true"`). Монтируются элементы видимой области и примерно по одной строке сверху и снизу; при прокрутке окно обновляется, объединение строк и столбцов сохраняется. Вышедшие из окна элементы размонтируются, и внутреннее состояние, например неконтролируемого ввода, теряется. Сохраняйте его с помощью стабильных ключей и контролируемого состояния. Видимость определяется областью ячейки; отображение выходящего за неё содержимого, в том числе при повороте или масштабировании, не гарантируется. Раскладка и создание дочерних элементов фреймворком по-прежнему обрабатывают весь список, поэтому первоначальная загрузка и пересоздание больших списков затратны.

При подходящих условиях статический виртуальный Grid повторно использует кэш при перерисовке других компонентов; при прокрутке, изменении содержимого или темы он перерисовывается. Grid с Video, Image, `CustomDraw` или `CanvasView` не использует этот кэш, чтобы динамическое содержимое обновлялось. В React можно также кэшировать весь элемент Grid через `useMemo`, чтобы не пересоздавать и не компилировать множество детей при других изменениях состояния; зависимости должны включать данные и все значения, влияющие на содержимое списка:

```tsx
const grid = useMemo(
    () => (
        <Grid columns={1} width={280} height={180} cellHeight={44} virtual>
            {items.map((item) => (
                <GridItem key={item.id}>
                    <Text text={item.label} />
                </GridItem>
            ))}
        </Grid>
    ),
    [items],
);
```

### `<GridItem>`

`GridItem` — узел группировки/раскладки внутри Grid, сам он ничего не рисует. Внутри может быть несколько контролов, которые позиционируются вместе как одна ячейка; размеры детей по-прежнему задаются их собственными свойствами. Обычные контролы, положенные непосредственно в `Grid`, также работают — по умолчанию занимают по одной ячейке.

| Свойство                                     | Тип      | По умолчанию | Описание                                                             |
| -------------------------------------------- | -------- | -----------: | -------------------------------------------------------------------- |
| `columnSpan`                                 | `number` |          `1` | Число занимаемых столбцов; положительное целое, не больше `columns`. |
| `rowSpan`                                    | `number` |          `1` | Число занимаемых строк; положительное целое.                         |
| `backgroundColor`                            | `string` |            — | Фон ячейки, перекрывающий occupied span'ом область.                  |
| `x` / `y`                                    | `number` |          `0` | Смещение относительно начала ячейки.                                 |
| `rotation` / `scaleX` / `scaleY` / `visible` | —        |            — | Те же transform и видимость, что у `Group`.                          |

Grid раскладывает элементы построчно и пропускает уже занятые span'ом ячейки:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <GridItem columnSpan={2}>
        <Rect width={180} height={40} color="#f5f8fc" />
        <Text x={8} y={8} text="Группа на два столбца" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

Angular использует `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>` с импортом `GridItem`.

### `<Image>`

Загружает изображение из `src` и рисует в Canvas с заданным размером. `objectFit` поддерживает `contain` (по умолчанию), `cover`, `fill`, `none`, `scale-down`; при ошибке вызывается `onError(error)`. В Angular для колбэка ошибки используйте событие `(imageError)`.

| Свойство           | Тип                                                        | Обязательное | По умолчанию | Описание                         |
| ------------------ | ---------------------------------------------------------- | -----------: | ------------ | -------------------------------- |
| `src`              | `string`                                                   |           да | —            | URL изображения.                 |
| `width` / `height` | `number`                                                   |           да | —            | Логический размер Canvas.        |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |          нет | `"contain"`  | Режим масштабирования и обрезки. |
| `onError`          | `(error: Error) => void`                                   |          нет | —            | Колбэк ошибки загрузки.          |
| `onClick`          | `() => void`                                               |          нет | —            | Колбэк клика.                    |

```tsx
<Image x={16} y={16} src="/avatar.png" width={96} height={96} objectFit="cover" />
```

Удалённые изображения рисуются корректно, но правила CORS для экспорта Canvas по-прежнему действуют: если сервер изображений не авторизовал кросс-доменное чтение, Canvas с таким изображением не удастся экспортировать в PNG.

### `<Video>`

Загружает видео из `src` и рисует его кадры в Canvas через единый цикл рендеринга движка — отдельный цикл анимации не создаётся.

| Свойство             | Тип                                                        | Обязательное | По умолчанию               | Описание                                                                                                  |
| -------------------- | ---------------------------------------------------------- | -----------: | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src`                | `string`                                                   |           да | —                          | URL видео.                                                                                                |
| `width` / `height`   | `number`                                                   |          нет | размер видео               | Логический размер Canvas; по умолчанию берётся исходный размер видео.                                     |
| `objectFit`          | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |          нет | `"contain"`                | Режим масштабирования и обрезки видео, как у `<Image>`.                                                   |
| `autoplay`           | `boolean`                                                  |          нет | `false`                    | Автозапуск; в зависимости от политики браузера могут потребоваться `muted` или действие пользователя.     |
| `loop`               | `boolean`                                                  |          нет | `false`                    | Повторять воспроизведение с начала после завершения.                                                      |
| `muted`              | `boolean`                                                  |          нет | `false`                    | Отключить звуковую дорожку.                                                                               |
| `paused`             | `boolean`                                                  |          нет | —                          | Декларативное воспроизведение/пауза: `false` — играть, `true` — пауза; без значения управляет `autoplay`. |
| `currentTime`        | `number`                                                   |          нет | —                          | Позиция перемотки в секундах; задайте один раз для перехода, не перезаписывайте каждый кадр.              |
| `controls`           | `boolean`                                                  |          нет | `false`                    | Показывать встроенную панель управления и принимать ввод указателя на её кнопке и шкале.                  |
| `controlsOnHover`    | `boolean`                                                  |          нет | `false`                    | Показывать панель при наведении; на сенсорном экране касание видео переключает её видимость.             |
| `controlsBarColor`   | `string`                                                   |          нет | `"rgba(0,0,0,0.55)"`       | Фон панели управления.                                                                                    |
| `controlsColor`      | `string`                                                   |          нет | `"#fff"`                   | Цвет значка воспроизведения/паузы, проигранной части шкалы, бегунка и текста времени.                     |
| `controlsTrackColor` | `string`                                                   |          нет | `"rgba(255,255,255,0.35)"` | Непроигранная часть шкалы перемотки.                                                                      |
| `onError`            | `(error: Error) => void`                                   |          нет | —                          | Колбэк ошибки загрузки видео.                                                                             |
| `onTimeUpdate`       | `(currentTime: number, duration: number) => void`          |          нет | —                          | Колбэк прогресса воспроизведения на основе нативного события `timeupdate` видео.                          |
| `onPausedChange`     | `(paused: boolean) => void`                                |          нет | —                          | Колбэк переключения воспроизведения пользователем через панель управления.                                |
| `onSeek`             | `(currentTime: number) => void`                            |          нет | —                          | Колбэк перемотки пользователем через панель управления (нажатие или перетаскивание шкалы).                |

```tsx
<Video
    x={16}
    y={16}
    src="/clip.mp4"
    width={320}
    height={180}
    objectFit="cover"
    muted
    autoplay
    loop
    controls
    controlsOnHover
    onSeek={(currentTime) => console.log(currentTime)}
/>
```

При контролируемом `paused` синхронизируйте состояние через `onPausedChange`, чтобы следующее обновление не отменило действие пользователя.

Кнопка полного экрана открывает текущее видео в нативном полноэкранном проигрывателе браузера. Ошибки сообщаются через `onError` или выводятся в консоль, если обработчик не задан.

Действуют политики автозапуска браузеров: для воспроизведения со звуком может потребоваться действие пользователя. Видео сначала загружается в режиме CORS; при ошибке выполняется повторная попытка без CORS, а браузер может вывести первоначальную ошибку в консоль. Кросс-доменное видео в обычном режиме может воспроизводиться, но после отрисовки загрязняет Canvas, из-за чего чтение пикселей и экспорт PNG не работают. Для экспорта используйте видео с того же источника или настройте сервер так, чтобы заголовок `Access-Control-Allow-Origin` разрешал текущий сайт. В Angular используется `<canvas-video>` с событиями `(videoError)`, `(timeUpdate)`, `(pausedChange)` и `(seek)` для колбэков ошибки, прогресса и пользовательского управления.

### `<Progress>`

Рисует интерактивно-неактивный индикатор прогресса. `value` ограничивается диапазоном `min`–`max`.

| Свойство                             | Тип       |    По умолчанию | Описание                                                   |
| ------------------------------------ | --------- | --------------: | ---------------------------------------------------------- |
| `value`                              | `number`  |     обязательно | Текущее значение прогресса.                                |
| `min` / `max`                        | `number`  |     `0` / `100` | Диапазон.                                                  |
| `width` / `height`                   | `number`  |    `200` / `12` | Размер дорожки.                                            |
| `color` / `trackColor` / `textColor` | `string`  |      цвета темы | Цвет прогресса, дорожки и текста; явные props приоритетны. |
| `borderRadius`                       | `number`  | половина высоты | Радиус скругления.                                         |
| `showText`                           | `boolean` |         `false` | Рисовать ли процент справа от дорожки.                     |

### `<Carousel>` и `<CarouselItem>`

`Carousel` показывает один `CarouselItem` за раз по порядку детей, поддерживает автопрокрутку, зацикливание, стрелки и нижние точки-индикаторы. Содержимое — любые Canvas UI компоненты. Без явного `activeIndex` карусель неконтролируемая и стартует с индекса 0.

| Компонент      | Свойство                  | Тип                       | По умолчанию                      | Описание                                                     |
| -------------- | ------------------------- | ------------------------- | --------------------------------- | ------------------------------------------------------------ |
| `Carousel`     | `width` / `height`        | `number`                  | обязательно                       | Размер вьюпорта; выходящее обрезается.                       |
| `Carousel`     | `activeIndex`             | `number`                  | —                                 | Контролируемый текущий индекс; обновляйте в `onChange`.      |
| `Carousel`     | `defaultActiveIndex`      | `number`                  | `0`                               | Начальный индекс для неконтролируемого режима.               |
| `Carousel`     | `autoplay`                | `boolean`                 | `true`                            | Автопрокрутка; отключается, если элементов меньше двух.      |
| `Carousel`     | `interval`                | `number`                  | `3000`                            | Интервал автопереключения в мс; минимум `250` мс.            |
| `Carousel`     | `transitionDuration`      | `number`                  | `450`                             | Длительность горизонтального перехода в мс; `0` — мгновенно. |
| `Carousel`     | `loop`                    | `boolean`                 | `true`                            | Замыкать ли последний элемент с первым.                      |
| `Carousel`     | `showArrows` / `showDots` | `boolean`                 | `true`                            | Показывать ли стрелки и нижние индикаторы.                   |
| `Carousel`     | `backgroundColor`         | `string`                  | `"transparent"`                   | Цвет фона.                                                   |
| `Carousel`     | `arrowColor`              | `string`                  | тема / `"#fff"`                   | Цвет стрелок.                                                |
| `Carousel`     | `dotColor`                | `string`                  | тема / `"rgba(255,255,255,0.65)"` | Цвет неактивных индикаторов.                                 |
| `Carousel`     | `activeDotColor`          | `string`                  | тема / `"#1677ff"`                | Цвет активного индикатора.                                   |
| `Carousel`     | `onChange`                | `(index: number) => void` | —                                 | Колбэк смены индекса.                                        |
| `CarouselItem` | Дети                      | Canvas UI компоненты      | —                                 | Содержимое текущего слайда.                                  |

```tsx
<Carousel width={320} height={180} interval={4000} onChange={setActiveIndex}>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-one.jpg" objectFit="cover" />
    </CarouselItem>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-two.jpg" objectFit="cover" />
    </CarouselItem>
</Carousel>
```

Angular: `<canvas-carousel>` и `<canvas-carousel-item>`; контролируемая смена индекса — `(activeIndexChange)`.

### `<Tabs>` и `<TabItem>`

`Tabs` использует `TabItem` для объявления вкладок и соответствующих Canvas-поддеревьев. По умолчанию активна первая TabItem.

| Компонент | Свойство                                                           | Тип                                   | Описание                                                                                                 |
| --------- | ------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `Tabs`    | `width` / `height`                                                 | `number`                              | Размер контейнера вкладок; обязательно. Контент рисуется под шапкой и обрезается по области содержимого. |
| `Tabs`    | `activeKey` / `defaultActiveKey`                                   | `string`                              | Контролируемый ключ / начальный ключ.                                                                    |
| `Tabs`    | `headerHeight`                                                     | `number`                              | Высота шапки, по умолчанию `40`.                                                                         |
| `Tabs`    | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | Цвета панели вкладок, текста, активного состояния и индикатора.                                          |
| `Tabs`    | `onChange`                                                         | `(key: string) => void`               | Колбэк смены вкладки.                                                                                    |
| `TabItem` | `id` / `title`                                                     | `string`                              | Уникальный идентификатор и заголовок; обязательны.                                                       |
| `TabItem` | `disabled`                                                         | `boolean`                             | Запрещает клик по вкладке.                                                                               |
| `TabItem` | `size`                                                             | `{ width?: number; height?: number }` | Публичное свойство; сейчас не используется при раскладке вкладок или содержимого.                        |
| `TabItem` | Дети                                                               | Canvas UI компоненты                  | Canvas-контент вкладки.                                                                                  |

```tsx
<Tabs width={320} height={180} defaultActiveKey="profile">
    <TabItem id="profile" title="Profile">
        <Text x={12} y={12} text="Profile content" />
    </TabItem>
    <TabItem id="settings" title="Settings">
        <Text x={12} y={12} text="Settings content" />
    </TabItem>
</Tabs>
```

Angular: `<canvas-tabs>` и `<canvas-tab-item>`; смена активной вкладки — `(activeKeyChange)`.

### `<Collapse>` и `<CollapseItem>`

Заголовок каждого `CollapseItem` разворачивается/сворачивается по клику, дети служат содержимым панели.

| Компонент      | Свойство                                        | Тип                        | Описание                                                                                                                                      |
| -------------- | ----------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `Collapse`     | `width`                                         | `number`                   | Ширина панели; обязательно.                                                                                                                   |
| `Collapse`     | `activeKeys` / `defaultActiveKeys`              | `string[]`                 | Контролируемые раскрытые элементы / начальные раскрытые элементы.                                                                             |
| `Collapse`     | `accordion`                                     | `boolean`                  | По умолчанию `false`; `true` — одновременно раскрыт только один элемент.                                                                      |
| `Collapse`     | `headerHeight`                                  | `number`                   | Высота заголовка, по умолчанию `40`.                                                                                                          |
| `Collapse`     | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Цвета фона, текста и рамки для всех заголовков.                                                                                               |
| `Collapse`     | `onChange`                                      | `(keys: string[]) => void` | Колбэк изменения набора раскрытых элементов.                                                                                                  |
| `CollapseItem` | `id` / `title`                                  | `string`                   | Уникальный id и заголовок панели; обязательны.                                                                                                |
| `CollapseItem` | `height`                                        | `number`                   | Высота контента в раскрытом виде. По умолчанию считается по высоте дочерних элементов, но не меньше `100`; явное значение всегда приоритетно. |
| `CollapseItem` | `disabled`                                      | `boolean`                  | Запрещает раскрытие/сворачивание.                                                                                                             |
| `CollapseItem` | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Переопределяют цвета заголовка.                                                                                                               |

```tsx
<Collapse width={320} defaultActiveKeys={['details']} accordion>
    <CollapseItem id="details" title="Details" height={72}>
        <Text x={12} y={8} text="Panel content" />
    </CollapseItem>
    <CollapseItem id="more" title="More">
        <Text x={12} y={8} text="Another panel" />
    </CollapseItem>
</Collapse>
```

Angular: `<canvas-collapse>` и `<canvas-collapse-item>`; изменение набора раскрытых — `(activeKeysChange)`.

### `<Dialog>`

Диалог подтверждения по умолчанию центрирован поверх Canvas и рисует затемнение, заголовок, область содержимого и встроенные кнопки Cancel/OK. Затемнение и ограничение фокуса действуют в текущем Canvas; приложение должно управлять содержимым страницы за его пределами.

| Свойство                     | Тип                  |        По умолчанию | Описание                                                            |
| ---------------------------- | -------------------- | ------------------: | ------------------------------------------------------------------- |
| `open`                       | `boolean`            |         обязательно | Показывать ли диалог.                                               |
| `width` / `height`           | `number`             |       `420` / `240` | Размер диалога.                                                     |
| `title`                      | `string`             |         `"Confirm"` | Заголовок.                                                          |
| `confirmText` / `cancelText` | `string`             | `"OK"` / `"Cancel"` | Тексты встроенных кнопок.                                           |
| `closeOnBackdrop`            | `boolean`            |              `true` | Вызывать ли cancel по клику на затемнение.                          |
| `onConfirm` / `onCancel`     | `() => void`         |                   — | Колбэки подтверждения и отмены.                                     |
| Дети                         | Canvas UI компоненты |                   — | Область содержимого диалога — допустимы любые Canvas UI компоненты. |

```tsx
<Dialog
    open={open}
    title="Delete item?"
    onConfirm={() => {
        deleteItem();
        setOpen(false);
    }}
    onCancel={() => setOpen(false)}
>
    <Text width={340} text="This action cannot be undone." />
</Dialog>
```

Angular использует `<canvas-dialog>` с входом `open` и выходами `(confirm)` / `(cancel)`.

### `<Rect>`

Рисует прямоугольник. Поддерживает [общие свойства](#общие-свойства).

| Свойство      | Тип      |           По умолчанию | Описание                                   |
| ------------- | -------- | ---------------------: | ------------------------------------------ |
| `width`       | `number` |                  `100` | Ширина.                                    |
| `height`      | `number` |                   `40` | Высота.                                    |
| `color`       | `string` | тема / `"transparent"` | Цвет заливки.                              |
| `radius`      | `number` |                    `0` | Радиус скругления.                         |
| `stroke`      | `string` |                      — | Цвет обводки; если не задан — без обводки. |
| `strokeWidth` | `number` |                    `1` | Толщина обводки.                           |

### `<Circle>`

Рисует круг. Поддерживает [общие свойства](#общие-свойства).

| Свойство      | Тип      |       По умолчанию | Описание                                   |
| ------------- | -------- | -----------------: | ------------------------------------------ |
| `radius`      | `number` |               `10` | Радиус круга.                              |
| `color`       | `string` | тема / `"#e74c3c"` | Цвет заливки.                              |
| `stroke`      | `string` |                  — | Цвет обводки; если не задан — без обводки. |
| `strokeWidth` | `number` |                `1` | Толщина обводки.                           |

### `<Text>`

Рисует однострочный или автоматически перенесённый текст. Узел сообщает размер, который действительно занимают перенесённые строки, поэтому контейнеры вроде `<CollapseItem>` могут подстраивать высоту. Поддерживает [общие свойства](#общие-свойства).

| Свойство     | Тип                  |    По умолчанию | Описание                                                                                                                                                                                |
| ------------ | -------------------- | --------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`       | `string`             |               — | Содержимое текста.                                                                                                                                                                      |
| `fontSize`   | `number`             |            `16` | Кегль в логических пикселях.                                                                                                                                                            |
| `width`      | `number`             |               — | Максимальная ширина строки; при превышении включает перенос. CJK-символы тоже переносятся по измеренной ширине. |
| `maxLines`   | `number`             |               — | Максимум отображаемых строк; последняя урезается многоточием. |
| `fontFamily` | `string`             |  `"sans-serif"` | Семейство шрифтов.                                                                                                                                                                      |
| `color`      | `string`             | тема / `"#333"` | Цвет текста.                                                                                                                                                                            |
| `baseline`   | `CanvasTextBaseline` |         `"top"` | Базовая линия Canvas-текста.                                                                                                                                                            |
| `textAlign`  | `CanvasTextAlign`    |        `"left"` | Горизонтальное выравнивание: `center` и `right` обрабатываются отдельно, остальные значения — как `left`. При заданном `width` выравнивание выполняется относительно текстовой области. |
| `onClick`    | `() => void`         |               — | Колбэк клика.                                                                                                                                                                           |

### `<Icon>`

Оригинальные векторные иконки без зависимости от иконочных шрифтов и внешних изображений. Поддерживает [общие свойства](#общие-свойства).

| Свойство      | Тип                    |    По умолчанию | Описание                                                                     |
| ------------- | ---------------------- | --------------: | ---------------------------------------------------------------------------- |
| `name`        | `IconName`             |     обязательно | Название иконки, см. список ниже.                                            |
| `size`        | `number`               |            `24` | Ширина и высота иконки.                                                      |
| `color`       | `string`               | тема / `"#333"` | Цвет иконки; задаётся по умолчанию через `--canvas-ui-icon-color`.           |
| `variant`     | `"outline" \| "solid"` |     `"outline"` | `outline` — контурная; `solid` — толстая линия с заливкой основного контура. |
| `strokeWidth` | `number`               |             `2` | Толщина контура; solid использует минимум `4`.                               |
| `onClick`     | `() => void`           |               — | Колбэк клика.                                                                |

Поддерживаются: `home`, `house`, `building`, `apartment`, `store`, `mapPin`, `map`, `globe`, `compass`, `navigation`, `flag`, `mountain`, `tree`, `leaf`, `flower`, `sun`, `moon`, `cloud`, `rain`, `snow`, `fire`, `water`, `wind`, `car`, `bus`, `train`, `plane`, `bicycle`, `ship`, `rocket`, `truck`, `walk`, `phone`, `message`, `mail`, `bell`, `calendar`, `clock`, `alarm`, `camera`, `image`, `video`, `music`, `microphone`, `headphones`, `play`, `pause`, `stop`, `record`, `volume`, `wifi`, `bluetooth`, `battery`, `signal`, `power`, `monitor`, `laptop`, `tablet`, `keyboard`, `mouse`, `printer`, `folder`, `file`, `document`, `download`, `upload`, `share`, `link`, `search`, `settings`, `sliders`, `menu`, `close`, `check`, `plus`, `minus`, `edit`, `trash`, `copy`, `save`, `lock`, `unlock`, `key`, `user`, `users`, `heart`, `star`, `bookmark`, `cart`, `bag`, `gift`, `creditCard`, `wallet`, `chart`, `pieChart`, `barChart`, `analytics`, `shield`, `warning`, `info`, `help`, `question`, `tag`, `puzzle`, `code`, `database`, `cloudDownload`.

```tsx
<Icon name="search" x={16} y={16} size={28} color="#1677ff" />
<Icon name="heart" x={56} y={16} variant="solid" color="#e74c3c" />
```

### `<Input>`

Однострочное поле ввода. Внешний вид контрола рисуется на Canvas.

| Свойство           | Тип                                |       По умолчанию | Описание                                                  |
| ------------------ | ---------------------------------- | -----------------: | --------------------------------------------------------- |
| `width`            | `number`                           |              `200` | Ширина; высота: `fontSize * 1.35 + padding * 2`.          |
| `value`            | `string`                           |                  — | Контролируемое значение; используйте вместе с `onChange`. |
| `defaultValue`     | `string`                           |               `""` | Начальное значение для неконтролируемого режима.          |
| `placeholder`      | `string`                           |               `""` | Текст-заполнитель.                                        |
| `type`             | `"text" \| "password" \| "number" \| "email" \| "tel" \| "url" \| "search"` | `"text"` | Нативный тип ввода. Пароль отображается точками на Canvas. |
| `fontSize`         | `number`                           |               `14` | Кегль.                                                    |
| `fontFamily`       | `string`                           |     `"sans-serif"` | Семейство шрифтов.                                        |
| `color`            | `string`                           |    тема / `"#333"` | Цвет вводимого текста.                                    |
| `bgColor`          | `string`                           |    тема / `"#fff"` | Цвет фона.                                                |
| `borderColor`      | `string`                           | тема / `"#d9d9d9"` | Цвет рамки.                                               |
| `focusBorderColor` | `string`                           | тема / `"#1677ff"` | Цвет рамки в фокусе.                                      |
| `borderRadius`     | `number`                           |                `4` | Радиус скругления.                                        |
| `padding`          | `number`                           |                `8` | Отступ со всех сторон в логических пикселях. |
| `disabled`         | `boolean`                          |            `false` | Отключает ввод.                                           |
| `readOnly`         | `boolean`                          |            `false` | Разрешает фокус и выделение, но не редактирование. |
| `clearable`        | `boolean`                          |            `false` | Показывает доступную с клавиатуры кнопку очистки для непустого редактируемого значения. |
| `maxLength`        | `number`                           |                  — | Максимум символов; неотрицательное целое.                 |
| `onChange`         | `(value: string) => void`          |                  — | Колбэк изменения.                                         |
| `onFocus`          | `() => void`                       |                  — | Колбэк получения фокуса.                                  |
| `onBlur`           | `() => void`                       |                  — | Колбэк потери фокуса.                                     |

Очистка вызывает `onChange('')` и недоступна для отключённого поля или поля только для чтения. Типы ввода используют нативное поведение браузера; для проверки используйте правила Form.

### `<Textarea>`

Многострочное поле, наследует значение, размер, стиль и колбэки `<Input>`. При переполнении внутри прокручивает и показывает полосу прокрутки; `type`, `readOnly` и `clearable` не поддерживаются. Дополнительно:

| Свойство | Тип      | Описание                                                                       |
| -------- | -------- | ------------------------------------------------------------------------------ |
| `rows`   | `number` | Положительное целое, по умолчанию `1`; высота: `rows * fontSize * 1.35 + padding * 2`. |

```tsx
<Textarea
    width={300}
    rows={5}
    value={notes}
    placeholder="Введите многострочный текст"
    onChange={setNotes}
/>
```

### `<Upload>`

Рисует кнопку выбора файла: встроенный векторный значок и надпись центрируются вместе как одна группа. По клику открывается нативный браузерный file picker. Поддерживает [общие свойства преобразования](#общие-свойства).

| Свойство           | Тип                       |            По умолчанию | Описание                                                                        |
| ------------------ | ------------------------- | ----------------------: | ------------------------------------------------------------------------------- |
| `width` / `height` | `number`                  |            `120` / `40` | Размер кнопки.                                                                  |
| `text`             | `string`                  |         `"Choose File"` | Текст кнопки.                                                                   |
| `icon`             | `IconName`                |              `"upload"` | Встроенный значок перед надписью; можно указать любое имя из [`<Icon>`](#icon). |
| `iconSize`         | `number`                  | `round(fontSize × 1.1)` | Размер значка.                                                                  |
| `accept`           | `string`                  |                       — | Фильтр типов файлов, например `"image/*,.pdf"`.                                 |
| `multiple`         | `boolean`                 |                 `false` | Разрешить выбор нескольких файлов.                                              |
| `value` / `defaultValue` | `File[]` | `[]` | Контролируемый список / неконтролируемый начальный список файлов. |
| `maxSize` | `number` | — | Максимальный размер одного файла в байтах. |
| `disabled`         | `boolean`                 |                 `false` | Отключает выбор файлов.                                                         |
| `backgroundColor`  | `string`                  |      тема / `"#1677ff"` | Цвет фона кнопки.                                                               |
| `textColor`        | `string`                  |         тема / `"#fff"` | Цвет текста и значка.                                                           |
| `borderColor`      | `string`                  |                       — | Цвет рамки; без значения рамка не рисуется.                                     |
| `borderRadius`     | `number`                  |                     `6` | Радиус скругления.                                                              |
| `fontSize`         | `number`                  |                    `15` | Размер текста.                                                                  |
| `onChange` | `(files: File[]) => void` | — | Полный список после выбора или удаления; при отмене не вызывается. |
| `onReject` | `(files: UploadRejection[]) => void` | — | Отклонённые файлы и причины (`type` или `size`). |

```tsx
<Upload accept="image/*" multiple onChange={(files) => console.log(files)} />
<Upload icon="cloud" text="Upload Photos" />
```

Имена файлов и кнопки удаления отображаются под кнопкой загрузки. Одиночный выбор заменяет файл, множественный добавляет. `accept` и `maxSize` применяются при проверке на клиенте; приложение также должно проверять файлы на сервере. Angular использует `<canvas-upload>`, `(change)` и `(reject)`.

### `<Dropdown>`

Дропдаун, нарисованный на Canvas. Поддерживает [общие свойства](#общие-свойства).

| Свойство           | Тип                               |       По умолчанию | Описание                                                 |
| ------------------ | --------------------------------- | -----------------: | -------------------------------------------------------- |
| `width` / `height` | `number`                          |       `200` / `36` | Размер контрола.                                         |
| `options`          | `Array<string \| DropdownOption>` |        обязательно | Список опций; у строковых опций label и value совпадают. |
| `value`            | `string`                          |                  — | Контролируемое выбранное значение.                       |
| `defaultValue`     | `string`                          |                  — | Неконтролируемое начальное значение.                     |
| `placeholder`      | `string`                          |      `"Select..."` | Текст, пока ничего не выбрано.                           |
| `searchable` | `boolean` | `false` | Показывает поиск при раскрытии; поиск подстроки в label без учёта регистра. |
| `clearable` | `boolean` | `false` | Показывает кнопку очистки, вызывающую `onChange('')`. |
| `maxVisibleOptions` | `number` | — | Максимальное число видимых строк; положительное целое, без ограничения по умолчанию. |
| `disabled`         | `boolean`                         |            `false` | Отключает взаимодействие.                                |
| `fontSize`         | `number`                          |               `14` | Кегль.                                                   |
| `color`            | `string`                          |    тема / `"#333"` | Цвет текста; резервный цвет стрелки — `"#555"`.          |
| `bgColor`          | `string`                          |    тема / `"#fff"` | Цвет фона.                                               |
| `borderColor`      | `string`                          | тема / `"#d9d9d9"` | Цвет рамки.                                              |
| `focusBorderColor` | `string`                          | тема / `"#1677ff"` | Цвет рамки в развёрнутом виде.                           |
| `borderRadius`     | `number`                          |                `4` | Радиус скругления.                                       |
| `onChange`         | `(value: string) => void`         |                  — | Колбэк изменения выбора.                                 |

Тип `DropdownOption`:

| Свойство   | Тип       | Описание            |
| ---------- | --------- | ------------------- |
| `label`    | `string`  | Отображаемый текст. |
| `value`    | `string`  | Значение опции.     |
| `disabled` | `boolean` | Отключена ли опция. |

```tsx
<Dropdown
    value={role}
    options={['Admin', { label: 'Только чтение', value: 'reader', disabled: false }]}
    onChange={setRole}
/>
```

Результаты поиска выбираются мышью, касанием или стрелками и Enter в поле поиска; Escape закрывает поле. Нативный список также доступен с клавиатуры. Ограниченный список прокручивается колесом или касанием. Очистка устанавливает `''`, поэтому не используйте пустую строку как значение опции при включённой очистке. Контролируемое значение нужно обновлять в `onChange`; доступные имена кнопок поиска и очистки имеют английские префиксы.

```tsx
<Dropdown options={['Apple', 'Banana', 'Cherry']} searchable clearable maxVisibleOptions={4} />
```

### `<DatePicker>`

Поле даты, нарисованное на Canvas; клик открывает нативный браузерный пикер.

| Свойство             | Тип                       |       По умолчанию | Описание                                      |
| -------------------- | ------------------------- | -----------------: | --------------------------------------------- |
| `width` / `height`   | `number`                  |       `200` / `36` | Размер контрола.                              |
| `value`              | `string`                  |                  — | Контролируемое значение, формат `YYYY-MM-DD`. |
| `defaultValue`       | `string`                  |               `""` | Неконтролируемое начальное значение.          |
| `placeholder`        | `string`                  |    `"Select date"` | Текст, пока дата не выбрана.                  |
| `minDate` / `maxDate` | `string` | — | Нижняя и верхняя границы включительно, формат `YYYY-MM-DD`. |
| `disabled`           | `boolean`                 |            `false` | Отключает выбор даты.                         |
| `fontSize`           | `number`                  |               `14` | Размер текста.                                |
| `color`              | `string`                  |    тема / `"#333"` | Цвет даты; резервный цвет значка — `"#666"`.  |
| `bgColor`            | `string`                  |    тема / `"#fff"` | Цвет фона.                                    |
| `borderColor`        | `string`                  | тема / `"#d9d9d9"` | Цвет рамки.                                   |
| `focusBorderColor`   | `string`                  | тема / `"#1677ff"` | Цвет рамки в фокусе.                          |
| `borderRadius`       | `number`                  |                `4` | Радиус скругления.                            |
| `onFocus` / `onBlur` | `() => void`              |                  — | Колбэки получения и потери фокуса.            |
| `onChange`           | `(value: string) => void` |                  — | Колбэк изменения даты.                        |

Границы должны быть допустимыми датами, причём `minDate` не позже `maxDate`. При выходе за диапазон `onChange` не вызывается; при потере фокуса браузер сообщает об ошибке и восстанавливает последнее принятое значение. Изменение диапазона не меняет автоматически существующие или переданные извне значения.

### `<Radio>` и `<Checkbox>`

Оба принимают массив `options`; Radio выбирает одно значение, Checkbox — несколько. Строковые опции используют одно и то же значение как label и value, также допустимы объекты `{ label, value, disabled }`.

| Свойство           | Тип                                                                     |       По умолчанию | Описание                                                 |
| ------------------ | ----------------------------------------------------------------------- | -----------------: | -------------------------------------------------------- |
| `options`          | `Array<string \| ChoiceOption>`                                         |        обязательно | Список опций.                                            |
| `value`            | Radio: `string`; Checkbox: `string[]`                                   |                  — | Контролируемое выбранное значение.                       |
| `defaultValue`     | Radio: `string`; Checkbox: `string[]`                                   |                  — | Неконтролируемое начальное значение.                     |
| `direction`        | `"horizontal" \| "vertical"`                                            |     `"horizontal"` | Направление раскладки опций.                             |
| `width` / `height` | `number`                                                                |         авторасчёт | Размер контрола.                                         |
| `size`             | `{ width?: number; height?: number }`                                   |                  — | Каждое измерение имеет приоритет над `width` / `height`. |
| `disabled`         | `boolean`                                                               |            `false` | Отключает всю группу.                                    |
| `gap`              | `number`                                                                |               `12` | Интервал между вариантами.                               |
| `optionHeight`     | `number`                                                                |               `28` | Высота варианта.                                         |
| `fontSize`         | `number`                                                                |               `14` | Размер текста.                                           |
| `color`            | `string`                                                                |    тема / `"#333"` | Цвет текста.                                             |
| `activeColor`      | `string`                                                                | тема / `"#1677ff"` | Цвет выбранного варианта.                                |
| `disabledColor`    | `string`                                                                | тема / `"#bfbfbf"` | Цвет текста и рамки отключённого варианта.               |
| `borderColor`      | `string`                                                                | тема / `"#d9d9d9"` | Цвет обычной рамки.                                      |
| `onChange`         | Radio: `(value: string) => void`; Checkbox: `(value: string[]) => void` |                  — | Колбэк изменения выбора.                                 |

```tsx
<Radio options={['Small', 'Medium', 'Large']} value={size} onChange={setSize} />
<Checkbox options={['Email', 'SMS']} value={channels} onChange={setChannels} />
```

Angular: `<canvas-date-picker>`, `<canvas-radio>`, `<canvas-checkbox>`; дата слушается через `(valueChange)` или `(change)`, Radio/Checkbox — через `(change)`.

### `<Slider>`

Перетаскиваемый слайдер. Поддерживает [общие свойства](#общие-свойства).

| Свойство           | Тип                       |       По умолчанию | Описание                             |
| ------------------ | ------------------------- | -----------------: | ------------------------------------ |
| `width` / `height` | `number`                  |       `160` / `32` | Размер слайдера.                     |
| `min` / `max`      | `number`                  |        `0` / `100` | Минимум и максимум.                  |
| `step`             | `number`                  |                `1` | Шаг изменения.                       |
| `value`            | `number`                  |                  — | Контролируемое значение.             |
| `defaultValue`     | `number`                  |              `min` | Неконтролируемое начальное значение. |
| `disabled`         | `boolean`                 |            `false` | Отключает перетаскивание.            |
| `trackColor`       | `string`                  | тема / `"#f0f0f0"` | Цвет дорожки.                        |
| `activeColor`      | `string`                  | тема / `"#1677ff"` | Цвет заполненной части и обводки.    |
| `thumbColor`       | `string`                  |    тема / `"#fff"` | Цвет ползунка.                       |
| `onChange`         | `(value: number) => void` |                  — | Колбэк изменения значения.           |

### `<Switch>`

Переключатель. Поддерживает [общие свойства](#общие-свойства).

| Свойство           | Тип                          |       По умолчанию | Описание                              |
| ------------------ | ---------------------------- | -----------------: | ------------------------------------- |
| `width` / `height` | `number`                     |        `44` / `24` | Размер переключателя.                 |
| `checked`          | `boolean`                    |                  — | Контролируемое состояние.             |
| `defaultChecked`   | `boolean`                    |            `false` | Неконтролируемое начальное состояние. |
| `disabled`         | `boolean`                    |            `false` | Запрещает переключение.               |
| `onColor`          | `string`                     | тема / `"#1677ff"` | Цвет дорожки во включённом состоянии. |
| `offColor`         | `string`                     | тема / `"#d9d9d9"` | Цвет дорожки в выключенном состоянии. |
| `thumbColor`       | `string`                     |    тема / `"#fff"` | Цвет ползунка.                        |
| `onChange`         | `(checked: boolean) => void` |                  — | Колбэк изменения состояния.           |

### `<Button>`

Кнопка на Canvas. Поддерживает [общие свойства](#общие-свойства).

| Свойство           | Тип                |       По умолчанию | Описание                                                                                      |
| ------------------ | ------------------ | -----------------: | --------------------------------------------------------------------------------------------- |
| `width` / `height` | `number`           |       `120` / `40` | Размер кнопки.                                                                                |
| Дети               | `string \| number` |                  — | Текст кнопки; можно заменить на `text`.                                                       |
| `text`             | `string`           |                  — | Текст кнопки; имеет приоритет над `children`.                                                 |
| `fontSize`         | `number`           |               `15` | Кегль.                                                                                        |
| `fontColor`        | `string`           |    тема / `"#fff"` | Цвет текста.                                                                                  |
| `backgroundColor`  | `string`           | тема / `"#1677ff"` | Цвет фона; при нажатии используется цвет темы для нажатого состояния (резервный `"#0958d9"`). |
| `borderColor`      | `string`           |                  — | Цвет рамки; без значения рамка не рисуется.                                                   |
| `borderRadius`     | `number`           |                `6` | Радиус скругления.                                                                            |
| `disabled`         | `boolean`          |            `false` | Отключает кнопку.                                                                             |
| `onClick`          | `() => void`       |                  — | Колбэк клика.                                                                                 |

## Экспорт изображений

Экспортируйте изображение через `ref` с `CanvasHandle`:

```tsx
const canvasRef = useRef<CanvasHandle>(null);

// PNG Data URL — можно сразу присвоить img.src
const dataUrl = canvasRef.current?.toDataURL({
    type: 'image/png',
    width: 840,
    height: 600,
    pixelRatio: 2,
});

// JPEG Blob — для ссылки-скачивания или загрузки
const blob = await canvasRef.current?.toBlob({
    type: 'image/jpeg',
    quality: 0.9,
    pixelRatio: 2,
});

// Получить базовый HTMLCanvasElement
const canvasElement = canvasRef.current?.getCanvas();
```

Параметры `CanvasExportOptions`:

| Свойство     | Тип      |                     По умолчанию | Описание                                                                                                 |
| ------------ | -------- | -------------------------------: | -------------------------------------------------------------------------------------------------------- |
| `width`      | `number` | Текущая логическая ширина Canvas | Логическая ширина экспортируемого изображения.                                                           |
| `height`     | `number` | Текущая логическая высота Canvas | Логическая высота экспортируемого изображения.                                                           |
| `pixelRatio` | `number` |               Pixel ratio Canvas | Плотность пикселей вывода; итоговый bitmap примерно `width × pixelRatio` на `height × pixelRatio`.       |
| `type`       | `string` |                    `"image/png"` | MIME-тип (`image/png`, `image/jpeg`, `image/webp`). При неподдерживаемом формате браузер возвращает PNG. |
| `quality`    | `number` |   значение браузера по умолчанию | Качество для lossy-форматов, 0–1. PNG обычно его не использует.                                          |

Короткая форма вызова тоже поддерживается:

```tsx
canvasRef.current?.toDataURL('image/png');
const jpegBlob = await canvasRef.current?.toBlob('image/jpeg', 0.9);
```

Размер и pixel ratio экспорта должны быть положительными. Если сцена содержит кросс-доменное изображение без CORS-разрешения, `toDataURL()` выбросит `Error` с объяснением причины, `toBlob()` отклонит Promise с той же ошибкой. Настройте сервер изображений, чтобы он возвращал `Access-Control-Allow-Origin` для текущего сайта, или уберите такое изображение перед экспортом.

## Структура файлов

| Файл                      | Назначение                                                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `react/`                  | React-компоненты и адаптер Canvas-контейнера.                                                                                             |
| `vue/`                    | Vue 3 компоненты и адаптер Canvas-контейнера.                                                                                             |
| `svelte/`                 | Svelte 5+ адаптер и template-компоненты.                                                                                                  |
| `angular/`                | Angular standalone `Canvas` и директивы сцены.                                                                                            |
| `components/`             | Реализация общих компонентов; каждый — отдельный каталог с индексом, файлом Props/отрисовки и, при необходимости, логикой взаимодействия. |
| `components/types.ts`     | Свод всех публичных Props-типов.                                                                                                          |
| `theme.css`               | CSS-переменные светлой/тёмной темы Canvas-компонентов.                                                                                    |
| `types.ts`                | Свод Props компонентов, типы узлов сцены и input bridge.                                                                                  |
| `engine.ts`               | Синхронизация сцены, input bridge, hit testing, взаимодействие с контролами.                                                              |
| `renderer.ts`             | Регистрация функций отрисовки компонентов, обход сцены и диспетчер отрисовки Canvas.                                                      |
| `scene.ts`                | Узлы сцены и согласование дочерних узлов.                                                                                                 |
| `input-bridge.ts`         | Прозрачный HTML-мост ввода для Input/Textarea.                                                                                            |
| `engine/transform.ts`     | Чистые операции с матрицами.                                                                                                              |
| `engine/interaction.ts`   | Преобразование pointer/wheel в изменения состояния компонентов.                                                                           |
| `engine/layout.ts`        | Подготовка и нормализация декларативного дерева.                                                                                          |
| `engine/carousel.ts`      | Машина состояний карусели и временная анимация.                                                                                           |
| `engine/images.ts`        | Жизненный цикл подписок на изображения.                                                                                                   |
| `engine/text-controls.ts` | Синхронизация моста DOM-ввода.                                                                                                            |
| `engine/events.ts`        | Генерация общих событий и событий CanvasView.                                                                                             |
| `engine/hit-test.ts`      | Разбор координат и проверка попадания.                                                                                                    |
| `engine/vnodes.ts`        | Примитивы дерева VNode, включая `layoutGridChildren`.                                                                                     |
| `engine/nodes.ts`         | Чистые предикаты и производные функции SceneNode, включая `controlSize`.                                                                  |
| `engine/state.ts`         | Внутренние типы, интерфейс EngineCore и контейнер EngineState.                                                                            |

Для правки внешнего вида в первую очередь редактируйте функцию отрисовки в `components/<Component>/<component>.ts`; логику взаимодействия конкретного контрола держите в `logic.ts` рядом. Меняйте адаптеры, `engine.ts` и `renderer.ts` только если правите общую раскладку, события или поведение экспорта.
