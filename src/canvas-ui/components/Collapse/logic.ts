export function collapseHeaderLayout(width: number, height: number) {
    const showIndicator = width >= 48 && height >= 12;
    const textX = Math.min(16, width / 2);
    return {
        showIndicator,
        textX,
        textWidth: Math.max(0, width - textX - (showIndicator ? 36 : 8)),
    };
}

export function toggleCollapseKeys(
    current: readonly string[],
    key: string,
    accordion: boolean,
): string[] {
    const active = new Set(current);
    if (active.has(key)) {
        active.delete(key);
    } else {
        if (accordion) active.clear();
        active.add(key);
    }
    return [...active];
}
