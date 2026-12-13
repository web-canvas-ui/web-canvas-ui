import { useEffect, useRef } from 'react';
import { createNativeCarouselBindings, type NativeCarouselBinding } from './carousel';

export function useNativeCarouselControllers(bindings: readonly NativeCarouselBinding[]): void {
    const ref = useRef<ReturnType<typeof createNativeCarouselBindings> | null>(null);
    if (!ref.current) ref.current = createNativeCarouselBindings();
    const manager = ref.current;

    useEffect(() => {
        manager.sync(bindings);
    }, [manager, bindings]);
    useEffect(() => () => manager.dispose(), [manager]);
}
