import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
import { type IconName } from '../Icon';
export interface UploadProps extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    text?: string;
    icon?: IconName;
    iconSize?: number;
    accept?: string;
    multiple?: boolean;
    value?: File[];
    defaultValue?: File[];
    maxSize?: number;
    disabled?: boolean;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    borderRadius?: number;
    fontSize?: number;
    onChange?: (files: File[]) => void;
    onReject?: (files: UploadRejection[]) => void;
}
export interface UploadRejection {
    file: File;
    reason: 'type' | 'size';
}
export declare const UPLOAD_ROW_HEIGHT = 28;
export declare function uploadHeight(props: Record<string, unknown>): number;
export declare const Upload: import("../shared").MarkedComponent<UploadProps>;
export declare function drawUpload(context: CanvasRenderingContext2D, props: UploadProps): void;
