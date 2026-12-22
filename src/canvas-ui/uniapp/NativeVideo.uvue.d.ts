import type { DefineComponent, StyleValue } from 'vue';

type OverlayStyle = StyleValue | Record<string, string | number | undefined>;

type Props = {
    id: string;
    src: string;
    controls: boolean;
    autoplay: boolean;
    muted: boolean;
    loop: boolean;
    objectFit: string;
    overlayStyle?: OverlayStyle;
};

type Emits = {
    play: [];
    pause: [];
    ended: [];
    timeupdate: [event: { detail?: { currentTime?: number; duration?: number } }];
    loadedmetadata: [event: { detail?: { width?: number; height?: number; duration?: number } }];
    progress: [];
    error: [event: { detail?: { errMsg?: string } }];
};

declare const NativeVideo: DefineComponent<Props, {}, {}, {}, {}, {}, {}, Emits>;

export default NativeVideo;
