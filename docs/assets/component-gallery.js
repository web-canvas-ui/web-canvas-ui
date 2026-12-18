const gallery = document.querySelector('.component-gallery');

if (gallery) {
    const mounts = gallery.querySelectorAll('[data-gallery-component]');
    const chinese = gallery.dataset.lang === 'zh-CN';
    let queue = Promise.resolve();
    let previewId = 0;

    const load = (mount) => {
        queue = queue.then(async () => {
            const component = mount.dataset.galleryComponent;
            mount.dataset.liveComponent = component;
            try {
                await import(
                    `${gallery.dataset.demoBase}${encodeURIComponent(component)}.js?v=${gallery.dataset.demoVersion}&preview=${previewId++}`
                );
            } catch (error) {
                console.error(`Failed to load the ${component} component preview.`, error);
                mount.textContent = chinese
                    ? '预览加载失败，请刷新页面重试。'
                    : 'Preview failed to load. Refresh the page to try again.';
                mount.classList.add('gallery-demo-error');
            } finally {
                delete mount.dataset.liveComponent;
            }
        });
    };

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    observer.unobserve(entry.target);
                    load(entry.target);
                }
            },
            { rootMargin: '300px' },
        );
        mounts.forEach((mount) => observer.observe(mount));
    } else {
        mounts.forEach(load);
    }
}
