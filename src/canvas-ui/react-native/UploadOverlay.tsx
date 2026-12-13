import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View, type ViewStyle } from 'react-native';
import { UPLOAD_ROW_HEIGHT } from '../components/Upload/upload';
import { nativeIconSegments } from './icon';
import type { NativeCanvasNode } from './scene';
import { pickNativeUploadFiles } from './upload-picker';
import { pickWebUploadFiles } from './upload-web';
import { assertNativeUploadProps } from './upload-props';
import {
    nativeUploadChange,
    removeNativeUploadFile,
    selectNativeUploadFiles,
    validateNativeUploadSize,
    type NativeUploadFile,
} from './upload';

export interface UploadOverlayProps {
    node: NativeCanvasNode;
    onHeightChange?: (height: number) => void;
    transformStyle?: ViewStyle;
    tooltipHint?: string;
    onTooltipFocus?: (focused: boolean) => void;
}

function iconLines(name: string, size: number) {
    const lines: { x: number; y: number; width: number; angle: string }[] = [];
    if (size <= 0) return lines;
    nativeIconSegments(name, size, (x1, y1, x2, y2) => {
        const width = Math.hypot(x2 - x1, y2 - y1);
        lines.push({
            x: (x1 + x2 - width) / 2,
            y: (y1 + y2) / 2 - 1,
            width,
            angle: `${Math.atan2(y2 - y1, x2 - x1)}rad`,
        });
    });
    return lines;
}

export function UploadOverlay({
    node,
    onHeightChange,
    transformStyle,
    tooltipHint,
    onTooltipFocus,
}: UploadOverlayProps): React.ReactElement {
    const props = node.props;
    assertNativeUploadProps(props);
    const [uncontrolled, setUncontrolled] = useState<NativeUploadFile[]>(
        () => props.defaultValue ?? [],
    );
    const [error, setError] = useState(false);
    const files = props.value === undefined ? uncontrolled : props.value;
    const latest = useRef({ props, files });
    latest.current = { props, files };
    const heightCallback = useRef(onHeightChange);
    heightCallback.current = onHeightChange;
    const active = useRef(false);
    const mounted = useRef(false);
    const abort = useRef<AbortController | null>(null);
    const height = props.height ?? 40;
    const width = props.width ?? 120;
    const x = props.x ?? 0;
    const y = props.y ?? 0;
    const totalHeight = height + files.length * UPLOAD_ROW_HEIGHT;
    const fontSize = props.fontSize ?? 15;
    const iconSize = props.iconSize ?? Math.round(fontSize * 1.1);
    const color = props.textColor ?? '#fff';
    const fileColor = typeof props._uploadFileColor === 'string' ? props._uploadFileColor : '#333';

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            abort.current?.abort();
        };
    }, []);

    useEffect(() => {
        heightCallback.current?.(totalHeight);
    }, [totalHeight, width]);

    function update(next: NativeUploadFile[]) {
        const current = latest.current.props;
        const change = nativeUploadChange(next, current.value, !!current.disabled);
        if (!change) return;
        if (change.uncontrolled) {
            latest.current.files = change.displayed;
            setUncontrolled(change.uncontrolled);
        }
        current.onChange?.(change.emitted);
    }

    async function choose() {
        if (active.current || latest.current.props.disabled) return;
        const current = latest.current.props;
        active.current = true;
        const controller = new AbortController();
        abort.current = controller;
        try {
            validateNativeUploadSize(current.maxSize);
            const selected =
                Platform.OS === 'web'
                    ? await pickWebUploadFiles(
                          current.accept,
                          !!current.multiple,
                          controller.signal,
                      )
                    : await pickNativeUploadFiles(!!current.multiple);
            if (
                controller.signal.aborted ||
                !mounted.current ||
                latest.current.props.disabled ||
                !selected.length
            )
                return;
            const currentProps = latest.current.props;
            const result = selectNativeUploadFiles(selected, latest.current.files, currentProps);
            setError(result.rejected.length > 0);
            if (result.next) update(result.next);
            if (result.rejected.length) currentProps.onReject?.(result.rejected);
        } catch (reason) {
            console.error('[web-canvas-ui/react-native] Upload file selection failed:', reason);
        } finally {
            active.current = false;
            if (abort.current === controller) abort.current = null;
        }
    }

    function remove(index: number) {
        if (latest.current.props.disabled) return;
        const next = removeNativeUploadFile(latest.current.files, index);
        if (next) {
            setError(false);
            update(next);
        }
    }

    return (
        <View
            style={[
                {
                    position: 'absolute',
                    display: node.hidden || node.props.visible === false ? 'none' : 'flex',
                    left: x,
                    top: y,
                    width,
                    height: totalHeight,
                    opacity: props.disabled ? 0.55 : 1,
                },
                transformStyle,
            ]}
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={props.ariaLabel ?? props.text ?? 'Choose File'}
                accessibilityHint={tooltipHint}
                accessibilityState={{ disabled: !!props.disabled }}
                disabled={props.disabled}
                onFocus={() => onTooltipFocus?.(true)}
                onBlur={() => onTooltipFocus?.(false)}
                onPress={() => void choose()}
                style={{
                    width,
                    height,
                    borderRadius: props.borderRadius ?? 6,
                    borderWidth: props.borderColor ? 1 : 0,
                    borderColor: props.borderColor,
                    backgroundColor: props.backgroundColor ?? '#1677ff',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 6,
                }}
            >
                <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{ width: iconSize, height: iconSize, marginRight: 6 }}
                >
                    {iconLines(props.icon ?? 'upload', iconSize).map((line, index) => (
                        <View
                            key={index}
                            style={{
                                position: 'absolute',
                                left: line.x,
                                top: line.y,
                                width: line.width,
                                height: 2,
                                borderRadius: 1,
                                backgroundColor: color,
                                transform: [{ rotate: line.angle }],
                            }}
                        />
                    ))}
                </View>
                <Text
                    numberOfLines={1}
                    style={{ color, fontSize, flexShrink: 1, includeFontPadding: false }}
                >
                    {error ? 'Invalid file' : (props.text ?? 'Choose File')}
                </Text>
            </Pressable>
            {files.map((file, index) => (
                <View
                    key={index}
                    style={{
                        height: UPLOAD_ROW_HEIGHT,
                        flexDirection: 'row',
                        alignItems: 'center',
                    }}
                >
                    <Text
                        numberOfLines={1}
                        style={{ flex: 1, paddingLeft: 4, color: fileColor, fontSize: 13 }}
                    >
                        {file.name}
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${file.name}`}
                        accessibilityState={{ disabled: !!props.disabled }}
                        disabled={props.disabled}
                        onPress={() => remove(index)}
                        style={{ width: 24, height: UPLOAD_ROW_HEIGHT, alignItems: 'center' }}
                    >
                        <Text style={{ color: fileColor, fontSize: 18 }}>×</Text>
                    </Pressable>
                </View>
            ))}
        </View>
    );
}
