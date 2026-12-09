---
layout: default
title: 'Installation and imports'
---

{% raw %}
# Environment and Imports

Install the package for your framework: React 18+, Vue 3, Svelte 5+, or Angular 17+. Framework dependencies are supplied by the host project.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| Framework   | Entry                    |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |

Components must be placed inside the corresponding adapter's Canvas container and use the scene components exported by that framework's entry. Do not place plain DOM elements inside a Canvas scene.
{% endraw %}

## Next steps

Choose the adapter that matches your application and create your first scene:

[React](react.html) · [Vue](vue.html) · [Svelte](svelte.html) · [Angular](angular.html)

You can also explore the [component and API index](../api/index.html) or the [theme guide](theme.html).
