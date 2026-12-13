import type { UploadFileInfo } from '../components/Upload/upload';
import { resolveNativeUploadSelection } from './upload';

declare const require: (
    id: '@react-native-documents/picker',
) => typeof import('@react-native-documents/picker');

export async function pickNativeUploadFiles(multiple: boolean): Promise<UploadFileInfo[]> {
    return resolveNativeUploadSelection(async () => {
        const picker = require('@react-native-documents/picker');
        return picker.pick({ allowMultiSelection: multiple });
    });
}
