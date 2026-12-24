import { h, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { Button, Group, Rect, Text } from '../uniapp/components';
import { canvasH, defineCanvasScene } from '../uniapp/apis';

describe('uni-app canvas scenes', () => {
    it('defines reactive Vue component scenes and compiles them to engine nodes', () => {
        const title = ref('First');
        const scene = defineCanvasScene(() => [
            h(Rect, { key: 'background', width: 100, height: 40 }),
            h(Text, { key: 'title', text: title.value }),
        ]);

        expect(scene.value).toEqual([
            {
                type: 'rect',
                key: 'background',
                props: { width: 100, height: 40 },
                children: [],
            },
            { type: 'text', key: 'title', props: { text: 'First' }, children: [] },
        ]);

        title.value = 'Updated';
        expect(scene.value[1].props.text).toBe('Updated');
    });

    it('compiles mini-program canvasH nodes without Vue runtime VNodes', () => {
        const count = ref(0);
        const scene = defineCanvasScene(() => [
            canvasH(Rect, { key: 'background', width: 100, height: 40 }),
            canvasH(Group, { key: 'content', x: 16 }, () => [
                canvasH(Text, { key: 'count', text: `Clicks: ${count.value}` }),
                canvasH(Button, { key: 'button', text: 'Add', onClick: () => count.value++ }),
            ]),
        ]);

        expect(scene.value[0]).toEqual({
            type: 'rect',
            key: 'background',
            props: { width: 100, height: 40 },
            children: [],
        });
        const group = scene.value[1];
        expect(group.key).toBe('content');
        expect(group.children.map((child) => child.type)).toEqual(['text', 'button']);
        (group.children[1].props.onClick as () => void)();
        expect(scene.value[1].children[0].props.text).toBe('Clicks: 1');
    });

    it.each(['function', 'object'] as const)(
        'compiles nested container %s slots and updates them after a button click',
        (slotType) => {
            const count = ref(0);
            const children = () => [
                h(Text, { key: 'count', text: `Clicks: ${count.value}` }),
                h(Button, { key: 'button', y: 40, onClick: () => count.value++ }),
            ];
            const scene = defineCanvasScene(() => [
                h(
                    Group,
                    { key: 'content', x: 16, y: 20 },
                    slotType === 'function' ? children : { default: children },
                ),
            ]);

            expect(scene.value[0].type).toBe('group');
            expect(scene.value[0].children.map((child) => child.type)).toEqual(['text', 'button']);
            expect(scene.value[0].children[0].props.text).toBe('Clicks: 0');
            (scene.value[0].children[1].props.onClick as () => void)();
            expect(scene.value[0].children[0].props.text).toBe('Clicks: 1');
        },
    );
});
