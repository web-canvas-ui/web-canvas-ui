export * from '../vue/components';
import { createComponent } from '../vue/components';
import type { UploadProps, UploadRejection } from '../components/Upload/upload';
import type { FormProps, FormItemProps, FormRule } from '../components/Form/form';
import type { UniAppFile } from './runtime';

export type UniAppUploadProps = UploadProps<UniAppFile>;
export type UniAppUploadRejection = UploadRejection<UniAppFile>;
export type UniAppFormProps = FormProps<UniAppFile>;
export type UniAppFormItemProps = FormItemProps<UniAppFile>;
export type UniAppFormRule = FormRule<UniAppFile>;
export const Upload = createComponent<UniAppUploadProps>('upload');
export const Form = createComponent<Omit<UniAppFormProps, 'children'>>('form');
export const FormItem = createComponent<Omit<UniAppFormItemProps, 'children'>>('formItem');
