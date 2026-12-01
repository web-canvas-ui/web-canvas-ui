export interface ComponentSize {
    width?: number;
    height?: number;
}
export declare function componentWidth(props: Record<string, unknown>, fallback: number): number;
export declare function componentHeight(props: Record<string, unknown>, fallback: number): number;
