---
layout: default
title: Home
seo_title: 'Web Canvas UI — Canvas 2D Component Library for React, Vue, Svelte, Angular & uni-app x'
description: >-
    Cross-framework Canvas 2D component library for React, Vue, Svelte, Angular and uni-app x —
    familiar component APIs, one shared rendering engine.
---

<section class="home-hero">
    <div class="hero-copy">
        <p class="eyebrow">CANVAS-POWERED UI · FIVE ADAPTERS</p>
        <h1>One Canvas engine.<br /><span>Your framework of choice.</span></h1>
        <p class="hero-description">
            Build responsive, interactive interfaces with familiar component APIs — rendered on a
            shared Canvas 2D engine.
        </p>
        <div class="hero-actions">
            <a class="action-button action-primary" href="{{ '/guide/getting-started.html' | relative_url }}">Get started</a>
            <a class="action-button action-secondary" href="{{ '/api/index.html' | relative_url }}">Explore components</a>
        </div>
        <div class="hero-tags" aria-label="Project highlights">
            <span>Canvas 2D</span>
            <span>OffscreenCanvas</span>
            <span>Open source</span>
        </div>
    </div>
    <div class="hero-preview">
        <div class="preview-window">
            <div class="preview-window-bar">
                <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                <span>Live component playground</span>
                <span class="preview-live"><i></i> LIVE</span>
            </div>
            <div class="home-demo-mount" data-live-component="showcase" data-lang="en">
                <div class="demo-loading" aria-label="Loading live component">
                    <span></span>
                    Loading live component
                </div>
            </div>
        </div>
        <p class="preview-caption">Real components. One shared rendering engine.</p>
    </div>
</section>

<section class="home-section">
    <div class="section-heading">
        <p class="eyebrow">BUILT FOR THE WEB</p>
        <h2>Familiar APIs, a different canvas.</h2>
        <p>Keep your framework workflow while the shared engine handles layout, drawing and input.</p>
    </div>
    <div class="feature-grid">
        <article class="feature-card">
            <span class="feature-number">01</span>
            <h3>One shared engine</h3>
            <p>Consistent Canvas rendering and interaction logic across every adapter.</p>
        </article>
        <article class="feature-card">
            <span class="feature-number">02</span>
            <h3>Native framework syntax</h3>
            <p>Build scenes with React, Vue, Svelte, Angular, or uni-app x.</p>
        </article>
        <article class="feature-card">
            <span class="feature-number">03</span>
            <h3>Interactive by design</h3>
            <p>Text input, pointer events, scrolling and controls are handled by the shared runtime.</p>
        </article>
    </div>
</section>

<section class="home-section framework-section">
    <div class="section-heading">
        <p class="eyebrow">CHOOSE YOUR ADAPTER</p>
        <h2>Works with your stack.</h2>
        <p>Use one framework adapter per Canvas tree. The rendering engine stays the same.</p>
    </div>
    <div class="framework-grid">
        <a class="framework-card" href="{{ '/guide/react.html' | relative_url }}"><span class="framework-mark">R</span><span><strong>React</strong><small>React 18+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/guide/vue.html' | relative_url }}"><span class="framework-mark vue-mark">V</span><span><strong>Vue</strong><small>Vue 3</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/guide/svelte.html' | relative_url }}"><span class="framework-mark svelte-mark">S</span><span><strong>Svelte</strong><small>Svelte 5+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/guide/angular.html' | relative_url }}"><span class="framework-mark angular-mark">A</span><span><strong>Angular</strong><small>Angular 17+</small></span><span class="framework-arrow">→</span></a>
        <a class="framework-card" href="{{ '/guide/uniapp.html' | relative_url }}"><span class="framework-mark">U</span><span><strong>uni-app x</strong><small>Native Canvas</small></span><span class="framework-arrow">→</span></a>
    </div>
</section>

<section class="home-cta">
    <div>
        <p class="eyebrow">READY TO BUILD?</p>
        <h2>Start with a scene, not a blank canvas.</h2>
        <p>Install an adapter and render your first interactive component.</p>
    </div>
    <a class="action-button action-primary" href="{{ '/guide/getting-started.html' | relative_url }}">Read the quick start <span aria-hidden="true">→</span></a>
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
