import type { NativeCanvasNode } from './scene';

export function activeNativeDialog(nodes: NativeCanvasNode[], width: number, height: number) {
    const node = [...nodes]
        .reverse()
        .find(
            (item) =>
                item.type === 'dialog' &&
                item.props.open === true &&
                !item.hidden &&
                item.props.visible !== false,
        );
    if (!node) return null;
    const panelWidth = node.props.width ?? 420;
    const panelHeight = node.props.height ?? 240;
    if (
        typeof panelWidth !== 'number' ||
        typeof panelHeight !== 'number' ||
        !Number.isFinite(panelWidth) ||
        !Number.isFinite(panelHeight) ||
        panelWidth <= 0 ||
        panelHeight <= 0
    ) {
        throw new RangeError('Dialog width and height must be positive finite numbers.');
    }

    return {
        node,
        x: (width - panelWidth) / 2,
        y: (height - panelHeight) / 2,
        width: panelWidth,
        height: panelHeight,
        bodyWidth: Math.max(0, panelWidth - 24),
        bodyHeight: Math.max(
            0,
            panelHeight -
                (node.props.title == null ? 0 : 56) -
                (node.props.footer === null ? 0 : 56),
        ),
    };
}

export function cancelNativeDialog(props: Record<string, unknown>, backdrop: boolean) {
    if ((!backdrop || props.closeOnBackdrop !== false) && typeof props.onCancel === 'function') {
        props.onCancel();
    }
}
