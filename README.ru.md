<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [Документация](https://web-canvas-ui.github.io/web-canvas-ui/)

Декларативная библиотека компонентов на базе Canvas 2D с адаптерами для **React**, **Vue 3**, **Svelte 5+** и **Angular 17+**. Каждый фреймворк импортирует компоненты из собственного входа и использует нативный синтаксис компонентов/шаблонов. Движок Canvas и логика отрисовки контролов общие, а внешний вид контролов рисуется самим Canvas.

> **Об адаптерах:** React, Vue, Svelte и Angular импортируются из `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte` и `@web-canvas-ui/angular` соответственно. Выберите вход для основного Canvas-фреймворка и не смешивайте компоненты разных адаптеров. Все адаптеры используют один и тот же движок и реализацию отрисовки контролов.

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

## Окружение и импорт

`web-canvas-ui` использует архитектуру «общее ядро + адаптеры фреймворков». Для оптимальной производительности и привычного процесса разработки убедитесь, что основной Canvas-проект настроен для выбранного фреймворка: React 19+, Vue 3, Svelte 5+ или Angular 17+.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| Фреймворк   | Вход                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`      |
| Svelte 5+   | `@web-canvas-ui/svelte`   |
| Angular 17+ | `@web-canvas-ui/angular`  |

Компоненты необходимо размещать внутри Canvas-контейнера соответствующего адаптера и использовать компоненты сцены, экспортируемые из входа этого фреймворка. Не помещайте обычные DOM-элементы внутрь Canvas-сцены.
