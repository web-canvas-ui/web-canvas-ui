import type { AlertType } from '../components/Alert';
import type { MessageHandle, MessageOptions } from '../components/Message';
export {
    createCarouselController,
    type CarouselController,
} from '../components/Carousel/controller';
export {
    createFormController,
    type FormController,
    type FormValue,
    type FormValues,
} from '../components/Form/controller';

interface UniToastRuntime {
    showToast(options: {
        title: string;
        icon: 'none' | 'success' | 'error' | 'loading';
        duration: number;
        complete?(): void;
    }): void;
    hideToast?(): void;
}

const MAX_TIMEOUT = 2147483647;
let currentClose: (() => void) | null = null;

function show(type: AlertType, content: string, options: MessageOptions = {}): MessageHandle {
    if (typeof content !== 'string' || !content.trim())
        throw new TypeError('Message content must be a non-empty string.');
    if (typeof options !== 'object' || options === null || Array.isArray(options))
        throw new TypeError('Message options must be an object.');
    const duration = options.duration ?? 3;
    if (
        typeof duration !== 'number' ||
        !Number.isFinite(duration) ||
        duration < 0 ||
        duration * 1000 > MAX_TIMEOUT
    )
        throw new RangeError('Message duration must be between 0 and 2147483.647 seconds.');
    const runtime = (globalThis as typeof globalThis & { uni?: UniToastRuntime }).uni;
    if (!runtime || typeof runtime.showToast !== 'function')
        throw new Error('UniApp showToast API is not available.');

    currentClose?.();
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        if (currentClose === close) {
            runtime.hideToast?.();
            currentClose = null;
        }
        options.onClose?.();
    };
    currentClose = close;
    runtime.showToast({
        title: content,
        icon: type === 'success' ? 'success' : type === 'error' ? 'error' : 'none',
        duration: duration > 0 ? Math.round(duration * 1000) : MAX_TIMEOUT,
        complete: close,
    });
    if (duration > 0) setTimeout(close, duration * 1000);
    return { close };
}

export const message = {
    info: (content: string, options?: MessageOptions) => show('info', content, options),
    success: (content: string, options?: MessageOptions) => show('success', content, options),
    error: (content: string, options?: MessageOptions) => show('error', content, options),
    destroy: () => currentClose?.(),
};

export type { MessageHandle, MessageOptions };
