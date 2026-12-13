import type { PopupPlacement } from './popup';

export function popupPosition(
    anchor: { left: number; top: number; right: number; bottom: number },
    width: number,
    height: number,
    canvasWidth: number,
    canvasHeight: number,
    preferred: PopupPlacement,
) {
    const gap = 6;
    let placement = preferred;
    if (
        placement === 'top' &&
        anchor.top - gap - height < 0 &&
        anchor.bottom + gap + height <= canvasHeight
    )
        placement = 'bottom';
    else if (
        placement === 'bottom' &&
        anchor.bottom + gap + height > canvasHeight &&
        anchor.top - gap - height >= 0
    )
        placement = 'top';
    else if (
        placement === 'left' &&
        anchor.left - gap - width < 0 &&
        anchor.right + gap + width <= canvasWidth
    )
        placement = 'right';
    else if (
        placement === 'right' &&
        anchor.right + gap + width > canvasWidth &&
        anchor.left - gap - width >= 0
    )
        placement = 'left';
    const desiredX =
        placement === 'left'
            ? anchor.left - gap - width
            : placement === 'right'
              ? anchor.right + gap
              : (anchor.left + anchor.right - width) / 2;
    const desiredY =
        placement === 'top'
            ? anchor.top - gap - height
            : placement === 'bottom'
              ? anchor.bottom + gap
              : (anchor.top + anchor.bottom - height) / 2;
    return {
        x: Math.max(0, Math.min(Math.max(0, canvasWidth - width), desiredX)),
        y: Math.max(0, Math.min(Math.max(0, canvasHeight - height), desiredY)),
    };
}
