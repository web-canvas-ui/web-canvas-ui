import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Platform,
    Pressable,
    Text,
    View,
    type GestureResponderEvent,
    type ViewStyle,
} from 'react-native';
import type { VideoRef } from 'react-native-video';
import { formatVideoTime, videoControlsLayout, videoSeekRatio } from '../components/Video/logic';
import { number } from '../components/draw-utils';
import type { NativeCanvasNode } from './scene';
import { nativeImageBounds } from './image';
import { validateNativeVideoProps } from './video';

type VideoComponent = typeof import('react-native-video').default;
declare const require: (id: 'react-native-video') => typeof import('react-native-video');

export function VideoOverlay({
    node,
    transformStyle,
    onSizeChange,
}: {
    node: NativeCanvasNode;
    transformStyle?: ViewStyle;
    onSizeChange?: (width: number, height: number) => void;
}) {
    const props = node.props;
    validateNativeVideoProps(props);
    const { src, onError, onTimeUpdate, onPausedChange, onSeek } = props;
    const webRef = useRef<HTMLVideoElement>(null);
    const nativeRef = useRef<VideoRef>(null);
    const durationRef = useRef(0);
    const pendingSeek = useRef<number | undefined>(props.currentTime);
    const fullscreen = useRef(false);
    const [NativeVideo, setNativeVideo] = useState<VideoComponent>();
    const [failed, setFailed] = useState(false);
    const [metadata, setMetadata] = useState({ width: 0, height: 0, duration: 0 });
    const [time, setTime] = useState(0);
    const [paused, setPaused] = useState(props.paused ?? !props.autoplay);
    const [fullscreenActive, setFullscreenActive] = useState(false);
    const [ended, setEnded] = useState(false);
    const [playbackBlocked, setPlaybackBlocked] = useState(false);
    const [controlsVisible, setControlsVisible] = useState(!props.controlsOnHover);
    const [scrub, setScrub] = useState<number>();
    const scrubRef = useRef<number | undefined>(undefined);
    const width = number(props.width, metadata.width || 300);
    const height = number(props.height, metadata.height || 150);
    const x = number(props.x, 0);
    const y = number(props.y, 0);
    const hidden = node.hidden || props.visible === false;
    const effectivePaused =
        ended || playbackBlocked || (fullscreenActive ? paused : (props.paused ?? paused));
    const sizeCallback = useRef(onSizeChange);
    sizeCallback.current = onSizeChange;

    useEffect(() => {
        sizeCallback.current?.(width, height);
    }, [width, height]);

    const reportError = useCallback(
        (error: unknown, fatal = true) => {
            const value = error instanceof Error ? error : new Error(String(error));
            if (fatal) setFailed(true);
            if (onError) onError(value);
            else console.error('[web-canvas-ui/react-native]', value);
        },
        [onError],
    );

    useEffect(() => {
        setFailed(false);
        setMetadata({ width: 0, height: 0, duration: 0 });
        durationRef.current = 0;
        pendingSeek.current = props.currentTime;
        setTime(0);
        setEnded(false);
        setPlaybackBlocked(false);
        setPaused(props.paused ?? !props.autoplay);
    }, [src]);

    useEffect(() => {
        if (Platform.OS === 'web') return;
        try {
            const Video = require('react-native-video').default;
            setNativeVideo(() => Video);
        } catch (error) {
            reportError(error);
        }
    }, [reportError]);

    useEffect(() => {
        if (fullscreen.current) return;
        if (typeof props.paused === 'boolean') {
            setPaused(props.paused);
            if (!props.paused) setPlaybackBlocked(false);
        } else if (props.autoplay) setPaused(false);
    }, [props.paused, props.autoplay]);
    useEffect(() => {
        setControlsVisible(!props.controlsOnHover);
    }, [props.controlsOnHover]);
    useEffect(() => {
        pendingSeek.current = props.currentTime;
        if (typeof props.currentTime !== 'number' || !Number.isFinite(props.currentTime)) return;
        const target = Math.max(0, props.currentTime);
        if (webRef.current && webRef.current.readyState >= 1) {
            webRef.current.currentTime = target;
            pendingSeek.current = undefined;
        } else if (nativeRef.current && durationRef.current > 0) {
            nativeRef.current.seek(target);
            pendingSeek.current = undefined;
        }
    }, [props.currentTime, src]);
    useEffect(() => {
        const video = webRef.current;
        if (!video) return;
        let active = true;
        if (effectivePaused || hidden) video.pause();
        else
            void video.play().catch((error: unknown) => {
                if (!active) return;
                setPaused(true);
                setPlaybackBlocked(true);
                reportError(error, false);
            });
        return () => {
            active = false;
        };
    }, [effectivePaused, hidden, src, failed, reportError]);
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const syncFullscreen = () => {
            const video = webRef.current;
            if (video) {
                const active = document.fullscreenElement === video;
                fullscreen.current = active;
                setFullscreenActive(active);
                if (active) setPaused(video.paused);
                video.controls = active;
            }
        };
        document.addEventListener('fullscreenchange', syncFullscreen);
        return () => document.removeEventListener('fullscreenchange', syncFullscreen);
    }, [src]);

    const loaded = (naturalWidth: number, naturalHeight: number, duration: number) => {
        const validDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
        durationRef.current = validDuration;
        setMetadata({ width: naturalWidth, height: naturalHeight, duration: validDuration });
        if (typeof pendingSeek.current === 'number' && Number.isFinite(pendingSeek.current)) {
            const target = Math.max(0, pendingSeek.current);
            if (webRef.current) webRef.current.currentTime = target;
            else nativeRef.current?.seek(target);
            pendingSeek.current = undefined;
        }
    };
    const updateTime = (currentTime: number) => {
        setTime(currentTime);
        onTimeUpdate?.(currentTime, durationRef.current);
    };
    const togglePlayback = () => {
        const next = !effectivePaused;
        setEnded(false);
        setPlaybackBlocked(false);
        if (props.paused === undefined || fullscreen.current) setPaused(next);
        onPausedChange?.(next);
    };
    const seek = (ratio: number) => {
        if (!(durationRef.current > 0)) return;
        setEnded(false);
        const target = Math.max(0, Math.min(1, ratio)) * durationRef.current;
        if (webRef.current) webRef.current.currentTime = target;
        else nativeRef.current?.seek(target);
        setTime(target);
        onSeek?.(target);
    };
    const showFullscreen = () => {
        if (webRef.current) {
            const video = webRef.current;
            if (typeof video.requestFullscreen !== 'function') {
                reportError(new Error('Video fullscreen is not available.'), false);
                return;
            }
            void video.requestFullscreen().catch((error: unknown) => reportError(error, false));
        } else if (nativeRef.current) nativeRef.current.presentFullscreenPlayer();
    };

    const fit = props.objectFit ?? 'contain';
    const bounds =
        metadata.width > 0 && metadata.height > 0
            ? nativeImageBounds(width, height, metadata.width, metadata.height, fit)
            : { left: 0, top: 0, width, height };
    const timeLabel = `${formatVideoTime(scrub === undefined ? time : scrub * metadata.duration)} / ${formatVideoTime(metadata.duration)}`;
    const layout = videoControlsLayout(width, height, timeLabel.length * 6.2);
    const ratio =
        metadata.duration > 0
            ? Math.max(0, Math.min(1, scrub === undefined ? time / metadata.duration : scrub))
            : 0;
    const scrubAt = (event: GestureResponderEvent) => {
        const next = videoSeekRatio(layout, layout.track.x - 4 + event.nativeEvent.locationX);
        scrubRef.current = next;
        setScrub(next);
    };

    return (
        <View
            pointerEvents={hidden ? 'none' : 'box-none'}
            onPointerEnter={(event) => {
                if (props.controlsOnHover && event.nativeEvent.pointerType !== 'touch')
                    setControlsVisible(true);
            }}
            onPointerLeave={(event) => {
                if (props.controlsOnHover && event.nativeEvent.pointerType !== 'touch')
                    setControlsVisible(false);
            }}
            style={[
                {
                    position: 'absolute',
                    display: hidden ? 'none' : 'flex',
                    left: x,
                    top: y,
                    width,
                    height,
                    overflow: 'hidden',
                },
                transformStyle,
            ]}
        >
            {failed ? (
                <View
                    style={{
                        width,
                        height,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f5f5f5',
                    }}
                >
                    <Text style={{ color: '#666666' }}>Video failed to load</Text>
                </View>
            ) : Platform.OS === 'web' ? (
                React.createElement('video', {
                    ref: webRef,
                    src,
                    muted: props.muted !== false,
                    loop: props.loop === true,
                    playsInline: true,
                    preload: 'metadata',
                    style: {
                        position: 'absolute',
                        left: bounds.left,
                        top: bounds.top,
                        width: bounds.width,
                        height: bounds.height,
                        objectFit: 'fill',
                    },
                    onLoadedMetadata: (event: React.SyntheticEvent<HTMLVideoElement>) => {
                        const video = event.currentTarget;
                        loaded(video.videoWidth, video.videoHeight, video.duration);
                    },
                    onTimeUpdate: (event: React.SyntheticEvent<HTMLVideoElement>) =>
                        updateTime(event.currentTarget.currentTime),
                    onSeeked: (event: React.SyntheticEvent<HTMLVideoElement>) => {
                        if (document.fullscreenElement === event.currentTarget)
                            onSeek?.(event.currentTarget.currentTime);
                    },
                    onEnded: () => {
                        setEnded(true);
                        setPaused(true);
                    },
                    onError: (event: React.SyntheticEvent<HTMLVideoElement>) =>
                        reportError(
                            new Error(
                                event.currentTarget.error?.message ||
                                    `Video failed to load: ${src}`,
                            ),
                        ),
                    onPlay: (event: React.SyntheticEvent<HTMLVideoElement>) => {
                        if (document.fullscreenElement === event.currentTarget) {
                            setPaused(false);
                            onPausedChange?.(false);
                        }
                    },
                    onPause: (event: React.SyntheticEvent<HTMLVideoElement>) => {
                        if (document.fullscreenElement === event.currentTarget) {
                            setPaused(true);
                            onPausedChange?.(true);
                        }
                    },
                })
            ) : NativeVideo ? (
                <NativeVideo
                    ref={nativeRef}
                    source={{ uri: src }}
                    paused={effectivePaused || hidden}
                    muted={props.muted !== false}
                    repeat={props.loop === true}
                    resizeMode="stretch"
                    controls={fullscreenActive}
                    style={{
                        position: 'absolute',
                        left: bounds.left,
                        top: bounds.top,
                        width: bounds.width,
                        height: bounds.height,
                    }}
                    onLoad={(event) =>
                        loaded(event.naturalSize.width, event.naturalSize.height, event.duration)
                    }
                    onProgress={(event) => updateTime(event.currentTime)}
                    onEnd={() => {
                        if (!props.loop) {
                            setEnded(true);
                            setPaused(true);
                        }
                    }}
                    onError={(event) =>
                        reportError(
                            new Error(
                                event.error.errorString ??
                                    event.error.localizedDescription ??
                                    `Video failed to load: ${src}`,
                            ),
                        )
                    }
                    onFullscreenPlayerDidPresent={() => {
                        fullscreen.current = true;
                        setFullscreenActive(true);
                        setPaused(effectivePaused);
                    }}
                    onFullscreenPlayerDidDismiss={() => {
                        fullscreen.current = false;
                        setFullscreenActive(false);
                    }}
                    onPlaybackStateChanged={(event) => {
                        if (fullscreen.current) {
                            const next = !event.isPlaying;
                            setPaused(next);
                            onPausedChange?.(next);
                        }
                    }}
                />
            ) : null}
            {props.controls && !failed ? (
                <>
                    <Pressable
                        accessible={false}
                        onPress={() => {
                            if (props.controlsOnHover) setControlsVisible((current) => !current);
                        }}
                        style={{ position: 'absolute', left: 0, top: 0, width, height }}
                    />
                    {controlsVisible ? (
                        <View
                            style={{
                                position: 'absolute',
                                left: 0,
                                top: layout.bar.y,
                                width,
                                height: layout.bar.height,
                                backgroundColor: props.controlsBarColor ?? 'rgba(0,0,0,0.55)',
                            }}
                        >
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={effectivePaused ? 'Play video' : 'Pause video'}
                                onPress={togglePlayback}
                                style={{
                                    position: 'absolute',
                                    left: layout.play.x,
                                    top: layout.play.y - layout.bar.y,
                                    width: layout.play.width,
                                    height: layout.play.height,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Text
                                    style={{
                                        color: props.controlsColor ?? '#ffffff',
                                        fontSize: 15,
                                    }}
                                >
                                    {effectivePaused ? '▶' : 'Ⅱ'}
                                </Text>
                            </Pressable>
                            {layout.track.width > 0 ? (
                                <View
                                    accessible
                                    accessibilityRole="adjustable"
                                    accessibilityLabel="Video progress"
                                    accessibilityValue={{
                                        min: 0,
                                        max: metadata.duration,
                                        now: time,
                                    }}
                                    onStartShouldSetResponder={() => metadata.duration > 0}
                                    onResponderGrant={scrubAt}
                                    onResponderMove={scrubAt}
                                    onResponderRelease={(event) => {
                                        scrubAt(event);
                                        const value = scrubRef.current;
                                        setScrub(undefined);
                                        scrubRef.current = undefined;
                                        if (value !== undefined) seek(value);
                                    }}
                                    onResponderTerminate={() => {
                                        scrubRef.current = undefined;
                                        setScrub(undefined);
                                    }}
                                    onResponderTerminationRequest={() => false}
                                    style={{
                                        position: 'absolute',
                                        left: layout.track.x - 4,
                                        top: 0,
                                        width: layout.track.width + 8,
                                        height: layout.bar.height,
                                        justifyContent: 'center',
                                    }}
                                >
                                    <View
                                        pointerEvents="none"
                                        style={{
                                            marginHorizontal: 4,
                                            height: 4,
                                            borderRadius: 2,
                                            backgroundColor:
                                                props.controlsTrackColor ??
                                                'rgba(255,255,255,0.35)',
                                        }}
                                    >
                                        <View
                                            style={{
                                                width: `${ratio * 100}%`,
                                                height: 4,
                                                borderRadius: 2,
                                                backgroundColor: props.controlsColor ?? '#ffffff',
                                            }}
                                        />
                                        <View
                                            style={{
                                                position: 'absolute',
                                                left: `${ratio * 100}%`,
                                                top: -2,
                                                width: 8,
                                                height: 8,
                                                borderRadius: 4,
                                                backgroundColor: props.controlsColor ?? '#ffffff',
                                                transform: [{ translateX: -4 }],
                                            }}
                                        />
                                    </View>
                                </View>
                            ) : null}
                            <Text
                                numberOfLines={1}
                                style={{
                                    position: 'absolute',
                                    right: 36,
                                    top: Math.max(0, (layout.bar.height - 14) / 2),
                                    color: props.controlsColor ?? '#ffffff',
                                    fontSize: 11,
                                }}
                            >
                                {timeLabel}
                            </Text>
                            {layout.fullscreen.width > 0 ? (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Fullscreen video"
                                    onPress={showFullscreen}
                                    style={{
                                        position: 'absolute',
                                        left: layout.fullscreen.x,
                                        top: layout.fullscreen.y - layout.bar.y,
                                        width: layout.fullscreen.width,
                                        height: layout.fullscreen.height,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <Text
                                        style={{
                                            color: props.controlsColor ?? '#ffffff',
                                            fontSize: 16,
                                        }}
                                    >
                                        ⛶
                                    </Text>
                                </Pressable>
                            ) : null}
                        </View>
                    ) : null}
                </>
            ) : null}
        </View>
    );
}
