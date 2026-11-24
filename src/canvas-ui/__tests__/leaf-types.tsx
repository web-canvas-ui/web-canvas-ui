import { Button, Rect, Text } from '../react/components';

export function leafTypeExamples() {
    const text = <Text text="hello" />;
    const button = <Button>click</Button>;
    // @ts-expect-error Text accepts its content only through the text prop.
    const textChild = <Text>hello</Text>;
    // @ts-expect-error Canvas components cannot be children of Text.
    const nestedTextChild = <Text children={<Button />} />;
    // @ts-expect-error Rect is a leaf component.
    const rectChild = <Rect children={<Button />} />;
    // @ts-expect-error Button children must be plain text.
    const buttonChild = <Button children={<Rect />} />;
    return [text, button, textChild, nestedTextChild, rectChild, buttonChild];
}
