export interface MessageOptions {
    /** Seconds before dismissal; 0 disables automatic dismissal. */
    duration?: number;
    closable?: boolean;
    closeLabel?: string;
    onClose?: () => void;
}
export interface MessageHandle {
    close(): void;
}
export declare const message: {
    info: (content: string, options?: MessageOptions) => MessageHandle;
    success: (content: string, options?: MessageOptions) => MessageHandle;
    warning: (content: string, options?: MessageOptions) => MessageHandle;
    error: (content: string, options?: MessageOptions) => MessageHandle;
    destroy: () => void;
};
