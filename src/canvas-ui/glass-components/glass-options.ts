import { themeColor } from '../components/draw-utils';

export interface GlassSurfaceProps {
    frosted?: boolean;
    gradient?: { from: string; to: string };
}

function themeColorHex(color: string, token: string): string {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color);
    if (hex) {
        const value = hex[1];
        const rgb =
            value.length <= 4
                ? value
                      .slice(0, 3)
                      .split('')
                      .map((channel) => `${channel}${channel}`)
                      .join('')
                : value.slice(0, 6);
        return `#${rgb}`;
    }

    const rgb = /^rgba?\((.+)\)$/i.exec(color);
    const channels = rgb?.[1]
        .replace(/\//g, ' ')
        .split(/[\s,]+/)
        .filter(Boolean);
    if (!channels || channels.length < 3) {
        throw new TypeError(`The ${token} theme color must be a hex or RGB color.`);
    }
    const values = channels.slice(0, 3).map((channel) => {
        const percentage = channel.endsWith('%');
        const numeric = Number.parseFloat(channel);
        if (!Number.isFinite(numeric)) {
            throw new TypeError(`The ${token} theme color must be a hex or RGB color.`);
        }
        return Math.round(Math.max(0, Math.min(255, percentage ? numeric * 2.55 : numeric)));
    });
    return `#${values.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

export function glassThemeGradient(
    context: CanvasRenderingContext2D,
    token: string,
    fallback: string,
): NonNullable<GlassSurfaceProps['gradient']> {
    const color = themeColor(context, token, fallback);
    const opaque = themeColorHex(color, token);
    return { from: `${opaque}00`, to: opaque };
}

export function glassGradient(value: unknown): GlassSurfaceProps['gradient'] {
    if (value === undefined) return undefined;
    if (
        !value ||
        typeof value !== 'object' ||
        !('from' in value) ||
        !('to' in value) ||
        typeof value.from !== 'string' ||
        typeof value.to !== 'string' ||
        !/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.from) ||
        !/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.to)
    ) {
        throw new TypeError('Glass gradient colors must be #RRGGBB or #RRGGBBAA.');
    }
    return { from: value.from, to: value.to };
}
