import React, { createContext, useRef } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { NativeFormTouchCoordinator } from './form-focus';

export const NativeFormTouchContext = createContext<NativeFormTouchCoordinator | null>(null);

export function CanvasTouchRoot({
    children,
    style,
}: {
    children?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
}): React.ReactElement {
    const coordinator = useRef<NativeFormTouchCoordinator | null>(null);
    if (!coordinator.current) coordinator.current = new NativeFormTouchCoordinator();
    return (
        <NativeFormTouchContext.Provider value={coordinator.current}>
            <View
                style={style}
                onStartShouldSetResponderCapture={(event) => {
                    if (Platform.OS !== 'web') coordinator.current?.begin(event.nativeEvent);
                    return false;
                }}
            >
                {children}
            </View>
        </NativeFormTouchContext.Provider>
    );
}
