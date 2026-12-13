import { createComponent } from './shared';
import type { FormItemProps, FormProps } from './types';

export const Form = createComponent<FormProps>('form');
export const FormItem = createComponent<FormItemProps>('formItem');
