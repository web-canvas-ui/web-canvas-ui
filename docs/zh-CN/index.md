---
layout: default
title: 首页
seo_title: 'Web Canvas UI — Canvas 2D 跨框架组件库（React · Vue · Svelte · Angular · uni-app x）'
description: >-
    Web Canvas UI 是基于 Canvas 2D 的跨框架组件库，提供 React、Vue、Svelte、Angular 与 uni-app x
    适配器，共享同一渲染引擎与组件 API。
---

<section class="home-hero">
    <div class="hero-copy">
        <p class="eyebrow">Canvas UI · 支持五种适配器</p>
        <h1>一个 Canvas 引擎。<br /><span>熟悉的框架，随你选择。</span></h1>
        <p class="hero-description">
            使用熟悉的组件 API 构建响应式交互界面，并由共享的 Canvas 2D 引擎统一渲染。
        </p>
        <div class="hero-actions">
            <a class="action-button action-primary" href="{{ '/zh-CN/guide/getting-started.html' | relative_url }}">快速开始</a>
            <a class="action-button action-secondary" href="{{ '/zh-CN/api/index.html' | relative_url }}">浏览组件</a>
        </div>
        <div class="hero-tags" aria-label="项目特性">
            <span>Canvas 2D</span>
            <span>OffscreenCanvas</span>
            <span>开源项目</span>
        </div>
    </div>
    <div class="hero-preview">
        <div class="preview-window">
            <div class="preview-window-bar">
                <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                <span>实时组件体验</span>
                <span class="preview-live"><i></i> LIVE</span>
            </div>
            <div class="home-demo-mount" data-live-component="showcase" data-lang="zh-CN">
                <div class="demo-loading" aria-label="正在加载演示组件">
                    <span></span>
                    正在加载演示组件
                </div>
            </div>
        </div>
        <p class="preview-caption">真实组件 · 共享渲染引擎</p>
    </div>
</section>

<section class="home-section">
    <div class="section-heading">
        <p class="eyebrow">为 Web 而构建</p>
        <h2>熟悉的 API，不一样的画布。</h2>
        <p>保留框架开发习惯，布局、绘制和输入交互交给共享引擎处理。</p>
    </div>
    <div class="feature-grid">
        <article class="feature-card">
            <span class="feature-number">01</span>
            <h3>共享的渲染引擎</h3>
            <p>所有适配器共用一致的 Canvas 渲染与交互逻辑。</p>
        </article>
        <article class="feature-card">
            <span class="feature-number">02</span>
            <h3>原生框架语法</h3>
            <p>使用 React、Vue、Svelte、Angular 或 uni-app x 构建 Canvas 场景。</p>
        </article>
        <article class="feature-card">
            <span class="feature-number">03</span>
            <h3>交互从设计之初就内置</h3>
            <p>文本输入、指针事件、滚动和控件交互由共享运行时处理。</p>
        </article>
    </div>
</section>

<section class="home-section framework-section">
    <div class="section-heading">
        <p class="eyebrow">选择适配器</p>
        <h2>适配你的技术栈。</h2>
        <p>一个 Canvas 树中使用一种框架适配器，底层渲染引擎保持一致。</p>
    </div>
    <div class="framework-grid">
        <a class="framework-card" href="{{ '/zh-CN/guide/react.html' | relative_url }}"><span class="framework-mark">R</span><span><strong>React</strong><small>React 18+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/zh-CN/guide/vue.html' | relative_url }}"><span class="framework-mark vue-mark">V</span><span><strong>Vue</strong><small>Vue 3</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/zh-CN/guide/svelte.html' | relative_url }}"><span class="framework-mark svelte-mark">S</span><span><strong>Svelte</strong><small>Svelte 5+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/zh-CN/guide/angular.html' | relative_url }}"><span class="framework-mark angular-mark">A</span><span><strong>Angular</strong><small>Angular 17+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/zh-CN/guide/uniapp.html' | relative_url }}"><span class="framework-mark">U</span><span><strong>uni-app x</strong><small>原生 Canvas</small></span><span class="framework-arrow">→</span></a>
    </div>
</section>

<section class="home-cta">
    <div>
        <p class="eyebrow">开始构建</p>
        <h2>从一个场景开始，而不是空白画布。</h2>
        <p>安装适配器，渲染你的第一个交互组件。</p>
    </div>
    <a class="action-button action-primary" href="{{ '/zh-CN/guide/getting-started.html' | relative_url }}">阅读快速开始 <span aria-hidden="true">→</span></a>
</section>

<script type="module">
    (() => {
        const mount = document.querySelector('[data-live-component]');
        if (!mount) return;

        const loadDemo = () =>
            import(
                '{{ '/assets/component-demo/showcase.js' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}'
            );

        if (!('IntersectionObserver' in window)) {
            loadDemo();
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                observer.disconnect();
                loadDemo();
            },
            { rootMargin: '300px' },
        );
        observer.observe(mount);
    })();
</script>
