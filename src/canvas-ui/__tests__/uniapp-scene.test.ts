import { h, ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { Button, Group, Rect, Text } from '../uniapp/components';
import { canvasH, defineCanvasScene } from '../uniapp/apis';

describe('uni-app canvas scenes', () => {
    it.each(['function', 'object'] as const)(
        'supports canvasH %s slots with nested reactive children',
        (slotType) => {
            const count = ref(0);
            const children = () => [
                canvasH(Text, { key: 'count', text: `Clicks: ${count.value}` }),
                canvasH(Button, { key: 'button', text: 'Add', onClick: () => count.value++ }),
            ];
            const scene = defineCanvasScene(() =>
                canvasH(
                    Group,
                    { key: 'root' },
                    {
                        default: () => [
                            canvasH(
                                Group,
                                { key: 'content' },
                                slotType === 'function' ? children : { default: children },
                            ),
                        ],
                    },
                ),
            );

            const content = scene.value[0].children[0];
            expect(content.key).toBe('content');
            expect(content.children[0].props.text).toBe('Clicks: 0');
            (content.children[1].props.onClick as () => void)();
            expect(scene.value[0].children[0].children[0].props.text).toBe('Clicks: 1');
        },
    );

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

    it('updates a scene built with Vue h after a button click', () => {
        const count = ref(0);
        const scene = defineCanvasScene(() => [
            h(Rect, { key: 'background', width: 100, height: 40 }),
            h(Group, { key: 'content', x: 16 }, () => [
                h(Text, { key: 'count', text: `Clicks: ${count.value}` }),
                h(Button, { key: 'button', text: 'Add', onClick: () => count.value++ }),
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

    it('compiles a single Vue component tree as the scene root', () => {
        const title = ref('First');
        const scene = defineCanvasScene(() =>
            h(Group, { key: 'root' }, () => h(Text, { key: 'title', text: title.value })),
        );

        expect(scene.value).toHaveLength(1);
        expect(scene.value[0].type).toBe('group');
        expect(scene.value[0].children.map((child) => child.type)).toEqual(['text']);
        expect(scene.value[0].children[0].props.text).toBe('First');

        title.value = 'Updated';
        expect(scene.value[0].children[0].props.text).toBe('Updated');
    });

    it('compiles raw Canvas nodes returned by renderCell-style callbacks', () => {
        const row = { key: 'row-1' };
        const onClick = vi.fn();
        const scene = defineCanvasScene(() => ({
            type: 'group',
            key: 'actions',
            props: { x: 8, y: 4 },
            children: [
                {
                    type: 'button',
                    key: 'edit',
                    props: {
                        width: 64,
                        height: 32,
                        text: `编辑 ${row.key}`,
                        onClick: () => {
                            onClick(row);
                        },
                    },
                },
            ],
        }));

        expect(scene.value).toEqual([
            {
                type: 'group',
                key: 'actions',
                props: { x: 8, y: 4 },
                children: [
                    {
                        type: 'button',
                        key: 'edit',
                        props: {
                            width: 64,
                            height: 32,
                            text: '编辑 row-1',
                            onClick: expect.any(Function),
                        },
                        children: [],
                    },
                ],
            },
        ]);
        (scene.value[0].children[0].props.onClick as () => void)();
        expect(onClick).toHaveBeenCalledWith(row);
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
