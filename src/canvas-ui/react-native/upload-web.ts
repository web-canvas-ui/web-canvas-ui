export function pickWebUploadFiles(
    accept: string | undefined,
    multiple: boolean,
    signal: AbortSignal,
): Promise<File[]> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) {
            resolve([]);
            return;
        }
        const input = document.createElement('input');
        input.type = 'file';
        input.style.display = 'none';
        input.multiple = multiple;
        if (accept) input.accept = accept;
        const finish = (files: File[]) => {
            signal.removeEventListener('abort', abort);
            input.remove();
            resolve(files);
        };
        const abort = () => finish([]);
        input.addEventListener('change', () => finish(Array.from(input.files ?? [])), {
            once: true,
        });
        input.addEventListener('cancel', abort, { once: true });
        signal.addEventListener('abort', abort, { once: true });
        try {
            document.body.appendChild(input);
            input.click();
        } catch (error) {
            signal.removeEventListener('abort', abort);
            input.remove();
            reject(error);
        }
    });
}
