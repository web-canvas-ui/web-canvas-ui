import type { TransformProps } from '../../types';
export declare const ICON_NAMES: readonly ["home", "house", "building", "apartment", "store", "mapPin", "map", "globe", "compass", "navigation", "flag", "mountain", "tree", "leaf", "flower", "sun", "moon", "cloud", "rain", "snow", "fire", "water", "wind", "car", "bus", "train", "plane", "bicycle", "ship", "rocket", "truck", "walk", "phone", "message", "mail", "bell", "calendar", "clock", "alarm", "camera", "image", "video", "music", "microphone", "headphones", "play", "pause", "stop", "record", "volume", "wifi", "bluetooth", "battery", "signal", "power", "monitor", "laptop", "tablet", "keyboard", "mouse", "printer", "folder", "file", "document", "download", "upload", "share", "link", "search", "settings", "sliders", "menu", "close", "check", "plus", "minus", "edit", "trash", "copy", "save", "lock", "unlock", "key", "user", "users", "heart", "star", "bookmark", "cart", "bag", "gift", "creditCard", "wallet", "chart", "pieChart", "barChart", "analytics", "shield", "warning", "info", "help", "question", "tag", "puzzle", "code", "database", "cloudDownload"];
export type IconName = (typeof ICON_NAMES)[number];
export type IconVariant = 'outline' | 'solid';
export interface IconProps extends TransformProps {
    name: IconName;
    size?: number;
    color?: string;
    variant?: IconVariant;
    strokeWidth?: number;
    onClick?: () => void;
}
export declare const Icon: import("../shared").MarkedComponent<IconProps>;
export declare function drawIcon(context: CanvasRenderingContext2D, props: IconProps): void;
