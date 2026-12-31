import React from 'react';
import { Comment, Fragment, Text as VueText, createVNode, h } from 'vue';
import { describe, expect, it } from 'vitest';
import {
    Button,
    Character,
    Grid,
    GridItem,
    Group,
    Icon,
    Image,
    Rect,
    Text,
    Weapon,
    compileChildren,
} from '../react/components';
import { reuseVirtualGrids } from '../engine/vnodes';
import { compileVueChildren } from '../vue/compile';
import {
    Button as VueButton,
    Character as VueCharacter,
    Group as VueGroup,
    Icon as VueIcon,
    Image as VueImage,
    Rect as VueRect,
    Text as VueTextComponent,
    Weapon as VueWeapon,
} from '../vue/components';
import { buildTree, createRootScope, registerNode } from '../svelte/registry';

const characterPart = { src: 'part.png', width: 10, height: 20 };
const characterParts = {
    head: characterPart,
    body: characterPart,
    backUpperArm: characterPart,
    backLowerArm: characterPart,
    frontUpperArm: characterPart,
    frontLowerArm: characterPart,
    backUpperLeg: characterPart,
    backLowerLeg: characterPart,
    frontUpperLeg: characterPart,
    frontLowerLeg: characterPart,
};

describe('leaf click callback forwarding', () => {
    it('preserves click callbacks in React and Vue compiled nodes', () => {
        const click = () => {};
        const reactNodes = [
            React.createElement(Text, { text: 'a', onClick: click }),
            React.createElement(Image, { src: 'a.png', width: 10, height: 10, onClick: click }),
            React.createElement(Icon, { name: 'home', onClick: click }),
        ];
        const vueNodes = [
            h(VueTextComponent, { text: 'a', onClick: click }),
            h(VueImage, { src: 'a.png', width: 10, height: 10, onClick: click }),
            h(VueIcon, { name: 'home', onClick: click }),
        ];
        expect(compileChildren(reactNodes).map((node) => node.props.onClick)).toEqual([
            click,
            click,
            click,
        ]);
        expect(compileVueChildren(vueNodes).map((node) => node.props.onClick)).toEqual([
            click,
            click,
            click,
        ]);
    });

    it('updates Svelte node click callbacks', () => {
        const scope = createRootScope(() => {});
        const first = () => {};
        const second = () => {};
        const registration = registerNode(scope, 'icon', { onClick: first });
        expect(buildTree(scope)[0].props.onClick).toBe(first);
        registration.update({ onClick: second });
        expect(buildTree(scope)[0].props.onClick).toBe(second);
    });
});

describe('React leaf children', () => {
    it('uses stable serializable cache tokens for virtual grids', () => {
        const grid = (text: string) =>
            React.createElement(
                Grid,
                { columns: 1, cellHeight: 20, virtual: true },
                React.createElement(GridItem, null, React.createElement(Text, { text })),
            );
        const firstGrid = grid('first');
        const firstToken = compileChildren(firstGrid)[0].props._gridCacheToken;

        expect(typeof firstToken).toBe('number');
        expect(compileChildren(firstGrid)[0].props._gridCacheToken).toBe(firstToken);
        expect(compileChildren(grid('second'))[0].props._gridCacheToken).not.toBe(firstToken);
    });

    it('reuses recreated virtual grids only while their content and callbacks are unchanged', () => {
        const click = () => {};
        const grid = (labels: string[], onClick: () => void, width = 100) =>
            React.createElement(
                Group,
                null,
                React.createElement(
                    Grid,
                    { columns: 1, cellHeight: 20, width, height: 100, virtual: true },
                    labels.map((text) =>
                        React.createElement(
                            GridItem,
                            { key: text },
                            React.createElement(Text, { text, onClick }),
                        ),
                    ),
                ),
            );
        const first = compileChildren(grid(['first', 'second'], click));
        const repeated = reuseVirtualGrids(
            compileChildren(grid(['first', 'second'], click)),
            first,
        );
        expect(repeated[0].children[0]).toBe(first[0].children[0]);

        for (const changed of [
            grid(['first', 'changed'], click),
            grid(['second', 'first'], click),
            grid(['first', 'second'], () => {}),
            grid(['first', 'second'], click, 200),
        ]) {
            const next = reuseVirtualGrids(compileChildren(changed), first);
            expect(next[0].children[0]).not.toBe(first[0].children[0]);
            expect(next[0].children[0].props._gridCacheToken).not.toBe(
                first[0].children[0].props._gridCacheToken,
            );
        }
    });

    it('does not reuse a grid whose nested props contain mutable objects', () => {
        const options = { value: 1 };
        const grid = () => ({
            type: 'grid' as const,
            key: null,
            props: { virtual: true, options },
            children: [],
        });
        const first = grid();
        options.value = 2;
        const next = grid();
        expect(reuseVirtualGrids([next], [first])[0]).toBe(next);
    });

    it('uses the text property and rejects text and component children on Text', () => {
        expect(compileChildren(React.createElement(Text, { text: 'hello' }))[0].props.text).toBe(
            'hello',
        );
        expect(() => compileChildren(React.createElement(Text, null, 'hello'))).toThrow(
            'Use the text prop instead',
        );
        expect(() =>
            compileChildren(
                React.createElement(Text, { text: 'hello' }, React.createElement(Button)),
            ),
        ).toThrow('does not accept children');
    });

    it('rejects children on other leaves and preserves container children', () => {
        expect(() =>
            compileChildren(React.createElement(Rect, null, React.createElement(Button))),
        ).toThrow('does not accept children');
        expect(
            compileChildren(React.createElement(Group, null, React.createElement(Rect)))[0]
                .children,
        ).toHaveLength(1);
    });

    it('retains Button text children, but rejects elements even with an explicit text prop', () => {
        expect(compileChildren(React.createElement(Button, null, 'click'))[0].props.text).toBe(
            'click',
        );
        expect(
            compileChildren(React.createElement(Button, { text: 'first' }, 'second'))[0].props.text,
        ).toBe('first');
        expect(() =>
            compileChildren(
                React.createElement(Button, { text: 'click' }, React.createElement(Rect)),
            ),
        ).toThrow('accepts only text children');
    });

    it('allows Weapon children on Character', () => {
        const [node] = compileChildren(
            React.createElement(
                Character,
                { parts: characterParts, width: 80, height: 120 },
                React.createElement(Weapon, {
                    hand: 'right',
                    src: 'sword.png',
                    width: 20,
                    height: 60,
                }),
            ),
        );
        expect(node.children).toMatchObject([
            {
                type: 'weapon',
                props: { hand: 'right', src: 'sword.png', width: 20, height: 60 },
            },
        ]);
    });
});

describe('Vue leaf children', () => {
    it('uses text and rejects text or component slots on Text', () => {
        expect(compileVueChildren(h(VueTextComponent, { text: 'hello' }))[0].props.text).toBe(
            'hello',
        );
        expect(() => compileVueChildren(h(VueTextComponent, null, () => 'hello'))).toThrow(
            'Use the text prop instead',
        );
        expect(() =>
            compileVueChildren(h(VueTextComponent, { text: 'hello' }, () => h(VueButton))),
        ).toThrow('does not accept children');
    });

    it('rejects other leaf elements while allowing whitespace and container slots', () => {
        expect(() => compileVueChildren(h(VueRect, null, () => h(VueButton)))).toThrow(
            'does not accept children',
        );
        expect(() =>
            compileVueChildren(
                h(VueRect, null, () => [createVNode(Comment), createVNode(VueText, null, ' ')]),
            ),
        ).not.toThrow();
        expect(compileVueChildren(h(VueGroup, null, () => h(VueRect)))[0].children).toHaveLength(1);
        expect(() => compileVueChildren(h(VueRect, { children: h(VueButton) }))).toThrow(
            'does not accept children',
        );
        expect(() => compileVueChildren(h(VueRect, null, { extra: () => h(VueButton) }))).toThrow(
            'does not accept children',
        );
    });

    it('retains Button text slots and rejects nested elements', () => {
        const text = () => [createVNode(Fragment, null, [createVNode(VueText, null, 'click')])];
        expect(compileVueChildren(h(VueButton, null, text))[0].props.text).toBe('click');
        expect(compileVueChildren(h(VueButton, { text: 'first' }, text))[0].props.text).toBe(
            'first',
        );
        expect(() => compileVueChildren(h(VueButton, { text: 'click' }, () => h(VueRect)))).toThrow(
            'accepts only text children',
        );
    });

    it('allows Weapon slots on Character', () => {
        const [node] = compileVueChildren(
            h(VueCharacter, { parts: characterParts, width: 80, height: 120 }, () =>
                h(VueWeapon, {
                    hand: 'left',
                    src: 'shield.png',
                    width: 30,
                    height: 30,
                    type: 'shield',
                }),
            ),
        );
        expect(node.children).toMatchObject([
            {
                type: 'weapon',
                props: {
                    hand: 'left',
                    src: 'shield.png',
                    width: 30,
                    height: 30,
                    type: 'shield',
                },
            },
        ]);
    });
});
