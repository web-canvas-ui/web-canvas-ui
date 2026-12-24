import type { MessageHandle, MessageOptions } from '../components/Message';
import { uniAppMessage } from './message';
export {
    createCarouselController,
    type CarouselController,
} from '../components/Carousel/controller';
import {
    createFormController as createSharedFormController,
    type FormController as SharedFormController,
    type FormValue as SharedFormValue,
    type FormValues as SharedFormValues,
} from '../components/Form/controller';
import type { UniAppFile } from './runtime';

export {
    canvasH,
    defineCanvasScene,
    type CanvasSceneChild,
    type CanvasSceneNode,
    type CanvasSceneRender,
} from './scene';

export type FormController = SharedFormController<UniAppFile>;
export type FormValue = SharedFormValue<UniAppFile>;
export type FormValues = SharedFormValues<UniAppFile>;
export const createFormController = (): FormController => createSharedFormController<UniAppFile>();

export const message = uniAppMessage;

export type { MessageHandle, MessageOptions };
