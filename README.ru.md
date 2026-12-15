# Web Canvas UI (React, Vue 3, Svelte, Angular, uni-app x)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [Документация](https://web-canvas-ui.github.io/web-canvas-ui/)

Декларативная библиотека компонентов на базе Canvas 2D с адаптерами для **React**, **Vue 3**, **Svelte 5+**, **Angular 17+** и **uni-app x**. Каждый фреймворк импортирует компоненты из собственного входа и использует нативный синтаксис компонентов/шаблонов. Движок Canvas и логика отрисовки контролов общие, а внешний вид контролов рисуется самим Canvas.

![Сравнение производительности Virtual DOM, Real DOM и Canvas UI](./docs/assets/performance-comparison-chart.ru.png)

| Метрика                          | Real DOM | Virtual DOM | Canvas UI | Преимущество                                                              |
| -------------------------------- | -------- | ----------- | --------- | ------------------------------------------------------------------------- |
| Первый рендеринг (10k элементов) | 139.2 ms | 418.3 ms    | 143.5 ms  | Canvas почти равен нативному DOM; Virtual DOM медленнее примерно в 3 раза |
| FPS в простое (1k узлов)         | 58.2     | 55.8        | 59.5      | Все три решения близки к пределу в 60 FPS                                 |
| FPS в простое (10k узлов)        | 42.5     | 28.3        | 58.7      | Canvas сохраняет высокий FPS, тогда как DOM заметно замедляется           |
| FPS в анимации (1k узлов)        | 56.8     | 52.1        | 58.9      | Canvas немного впереди                                                    |
| FPS в анимации (10k узлов)       | 35.2     | 18.7        | 55.3      | Canvas значительно превосходит Virtual DOM — почти в 3 раза               |

Основные преимущества Canvas UI видны сразу:
<ol>
    <li>Первый рендеринг: на уровне нативного DOM, без накладных расходов Virtual DOM</li>
    <li>Масштабирование на большом числе узлов: около 55–59 FPS при 10k узлах, тогда как DOM падает до 18–42 FPS</li>
    <li>Анимация: нет накладных расходов на layout/reflow; отрисовка в immediate mode подходит для GPU</li>
    <li>Эффективность памяти: нет дерева Virtual DOM, узлов Fiber и накладных расходов композитных слоёв</li>
</ol>

> **Об адаптерах:** React, Vue, Svelte, Angular и uni-app x импортируются из `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, `@web-canvas-ui/angular` и `@web-canvas-ui/uniapp` соответственно. Выберите вход для основного Canvas-проекта и не смешивайте компоненты разных адаптеров. Все адаптеры используют один и тот же движок и реализацию отрисовки контролов.

### Клонирование проекта

Сначала клонируйте код локально и перейдите в каталог проекта:

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

Или
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

[▶️ table-demo](https://codesandbox.io/p/sandbox/table-demo-x3gtxx)

[▶️ Box2D-physics-demo](https://codesandbox.io/p/sandbox/22x9m6)

[▶️ bounce-demo](https://codesandbox.io/p/sandbox/bounce-demo-rcv23w)

## Окружение и импорт

`web-canvas-ui` использует архитектуру «общее ядро + адаптеры фреймворков». Для проекта uni-app x используйте `@web-canvas-ui/uniapp`; остальные входы предназначены для React 18+, Vue 3, Svelte 5+ и Angular 17+ соответственно.

| Фреймворк                   | Вход                          |
| --------------------------- | ----------------------------- |
| React                       | `@web-canvas-ui/react`        |
| Vue 3                       | `@web-canvas-ui/vue`          |
| Svelte 5+                   | `@web-canvas-ui/svelte`       |
| Angular 17+                 | `@web-canvas-ui/angular`      |
| uni-app x                   | `@web-canvas-ui/uniapp`       |
| React Native (experimental) | `@web-canvas-ui/react-native` |

Компоненты необходимо размещать внутри Canvas-контейнера соответствующего адаптера и использовать компоненты сцены, экспортируемые из входа этого фреймворка. Не помещайте обычные DOM-элементы внутрь Canvas-сцены.
