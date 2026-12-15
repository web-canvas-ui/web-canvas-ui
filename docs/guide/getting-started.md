---
layout: default
title: 'Installation and imports'
description: >-
    Install Web Canvas UI for React, Vue, Svelte, Angular or uni-app x and import the Canvas
    adapters — package names, entries and first-scene setup.
---

{% raw %}
# Environment and Imports

Install the package for your host framework. For uni-app x, use `@web-canvas-ui/uniapp`; framework dependencies are supplied by the host project.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular

npm install @web-canvas-ui/uniapp
```

| Framework   | Entry                    |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |
| uni-app x   | `@web-canvas-ui/uniapp`  |

Components must be placed inside the corresponding adapter's Canvas container and use the scene components exported by that framework's entry. Do not place plain DOM elements inside a Canvas scene.
{% endraw %}

## Next steps

Choose the adapter that matches your application and create your first scene:

[React](react.html) · [Vue](vue.html) · [Svelte](svelte.html) · [Angular](angular.html) · [uni-app x](uniapp.html)

You can also explore the [component and API index](../api/index.html) or the [theme guide](theme.html).
