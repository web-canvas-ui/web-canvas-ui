import type { ComponentKind } from '../types';
export declare const kindSymbol: unique symbol;
export type MarkedComponent<Props = Record<string, unknown>> = ((props: Props) => null) & {
    displayName?: string;
    [kindSymbol]?: ComponentKind;
};
export declare function createComponent<Props>(kind: ComponentKind): MarkedComponent<Props>;
