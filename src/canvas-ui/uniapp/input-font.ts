import { isInputKind } from '../components/shared';
import type { VNode } from '../types';

const MINI_PROGRAM_INPUT_FONT_FAMILY = 'Arial, sans-serif';

// Keep Canvas-drawn input text and the Mini Program's native caret on the same font.
export function withMiniProgramInputFontFamily(nodes: VNode[]): VNode[] {
    const visit = (node: VNode): VNode => {
        const children = node.children.map(visit);
        const isTextInput =
            isInputKind(node.type) || node.type === 'inputNumber' || node.type === 'textarea';
        const hasFontFamily =
            typeof node.props.fontFamily === 'string' && node.props.fontFamily.trim() !== '';
        const props =
            isTextInput && !hasFontFamily
                ? { ...node.props, fontFamily: MINI_PROGRAM_INPUT_FONT_FAMILY }
                : node.props;
        if (
            props === node.props &&
            children.every((child, index) => child === node.children[index])
        )
            return node;
        return { ...node, props, children };
    };

    return nodes.map(visit);
}
