interface TextareaSegment {
    text: string;
    x: number;
    start: number;
}

interface TextareaLine {
    segments: TextareaSegment[];
    y: number;
}

export interface TextareaLayout {
    lines: TextareaLine[];
    caret: { row: number; x: number };
}

export interface TextareaLayoutSnapshot {
    text: string;
    font: string;
    width: number;
    cursor: number;
    layout: TextareaLayout;
}

interface CachedLayout {
    text: string;
    font: string;
    width: number;
    lines: TextareaLine[];
    starts: number[];
    carets: Map<number, TextareaLayout['caret']>;
}

const cache: CachedLayout[] = [];
let fontEventsDocument: Document | undefined;

/**
 * Use the browser's line-breaking rules rather than approximating them with Canvas text metrics.
 * The mirror has the same content width and text styling as the transparent textarea.
 */
export function measureTextareaLayout(
    text: string,
    font: string,
    width: number,
    cursor: number,
): TextareaLayout | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (fontEventsDocument !== document) {
        fontEventsDocument = document;
        cache.length = 0;
        document.fonts?.addEventListener('loadingdone', () => {
            cache.length = 0;
        });
    }
    const cached = cache.find(
        (entry) => entry.text === text && entry.font === font && entry.width === width,
    );
    const cachedCaret = cached?.carets.get(cursor);
    if (cached && cachedCaret) return { lines: cached.lines, caret: cachedCaret };

    const mirror = document.createElement('div');
    Object.assign(mirror.style, {
        all: 'initial',
        display: 'block',
        position: 'fixed',
        left: '-10000px',
        top: '0',
        visibility: 'hidden',
        pointerEvents: 'none',
        width: `${width}px`,
        font,
        lineHeight: '1.35',
        letterSpacing: '0px',
        fontKerning: 'auto',
        textRendering: 'auto',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
        wordBreak: 'break-all',
        tabSize: '8',
    });
    const node = document.createTextNode(text);
    mirror.appendChild(node);
    document.body.appendChild(mirror);

    try {
        const range = document.createRange();
        const bounds = mirror.getBoundingClientRect();
        const scale = bounds.width > 0 ? bounds.width / width : 1;
        const horizontalPosition = (position: number): number => (position - bounds.left) / scale;
        const characterRect = (index: number): DOMRect => {
            range.setStart(node, index);
            range.setEnd(node, index + 1);
            return range.getBoundingClientRect();
        };
        let entry = cached;
        if (!entry) {
            const lines: TextareaLine[] = [{ segments: [], y: 0 }];
            const starts = [0];
            let start = 0;
            let row = 0;
            let firstTop = 0;
            while (start < text.length) {
                const first = characterRect(start);
                if (row === 0) firstTop = first.top;
                lines[row].y = (first.top - firstTop) / scale;
                let step = 1;
                while (
                    start + step < text.length &&
                    characterRect(start + step).top <= first.top + 1
                ) {
                    step *= 2;
                }
                let low = start + Math.floor(step / 2) + 1;
                let high = Math.min(start + step, text.length);
                while (low < high) {
                    const middle = Math.floor((low + high) / 2);
                    if (characterRect(middle).top <= first.top + 1) {
                        low = middle + 1;
                    } else {
                        high = middle;
                    }
                }
                const end = high;
                let segmentStart = start;
                for (let index = start; index <= end; index++) {
                    if (index === end || text[index] === '\n' || text[index] === '\t') {
                        if (index > segmentStart) {
                            lines[row].segments.push({
                                text: text.slice(segmentStart, index),
                                x: horizontalPosition(characterRect(segmentStart).left),
                                start: segmentStart,
                            });
                        }
                        segmentStart = index + 1;
                    }
                }
                start = end;
                if (start < text.length) {
                    row += 1;
                    starts.push(start);
                    lines.push({ segments: [], y: 0 });
                }
            }
            if (text.endsWith('\n')) {
                starts.push(text.length);
                const lastY = lines[row].y;
                const leading = row > 0 ? lastY - lines[row - 1].y : parseFloat(font) * 1.35;
                lines.push({ segments: [], y: lastY + leading });
            }
            entry = { text, font, width, lines, starts, carets: new Map() };
            cache.unshift(entry);
            if (cache.length > 8) cache.pop();
        }
        let row = 0;
        for (let index = 1; index < entry.starts.length; index++) {
            if (cursor < entry.starts[index]) break;
            row = index;
        }
        const x =
            cursor < text.length
                ? horizontalPosition(characterRect(cursor).left)
                : text && !text.endsWith('\n')
                  ? horizontalPosition(characterRect(text.length - 1).right)
                  : 0;
        const caret = { row, x };
        entry.carets.set(cursor, caret);
        if (entry.carets.size > 16) {
            const oldest = entry.carets.keys().next().value;
            if (oldest !== undefined) entry.carets.delete(oldest);
        }
        return { lines: entry.lines, caret };
    } finally {
        mirror.remove();
    }
}
