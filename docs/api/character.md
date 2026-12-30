---
layout: default
title: 'Character'
---

{% raw %}
# `<Character>`

Renders a side-view character assembled from transparent part images. The component poses the head, body, foreground/background arms, and legs. The caller controls the character's position and facing; the component does not move the character or provide collision or physics.

| Prop               | Type                                            | Required | Default     | Description                                                                        |
| ------------------ | ----------------------------------------------- | -------: | ----------- | ---------------------------------------------------------------------------------- |
| `parts`            | `CharacterParts`                                |      Yes | —           | Images, joint positions, and dimensions for the character parts.                   |
| `weapons`          | `CharacterWeapons`                              |       No | —           | Optional items configured by anatomical hand; either hand can be configured alone. |
| `width` / `height` | `number`                                        |      Yes | —           | Logical character bounds; `width` is also the horizontal mirror axis.              |
| `action`           | `"idle" \| "walk" \| "run" \| "jump" \| "fall"` |       No | `"idle"`    | Pose to render. The caller switches jump and fall poses based on its jump state.   |
| `animation`        | `CharacterAnimation`                            |       No | —           | One-shot full-body overlay that preserves locomotion and jump poses.               |
| `facing`           | `"left" \| "right"`                             |       No | `"right"`   | Facing direction, independent from movement direction.                             |
| `direction`        | `"forward" \| "backward"`                       |       No | `"forward"` | Walking/running direction; backward movement reverses the gait phase.              |
| `speed`            | `number`                                        |       No | `1`         | Walk/run animation rate; `0` pauses animation time.                                |
| `paused`           | `boolean`                                       |       No | `false`     | Pauses the walk/run animation.                                                     |
| `onError`          | `(error: Error) => void`                        |       No | —           | Called when any part or weapon image fails to load.                                |

Each `CharacterPart` has `src`, `x`, `y`, `width`, `height`, `pivotX`, and `pivotY`. `x` / `y` locate the joint in character-local coordinates; a lower arm or leg uses coordinates relative to its upper-part joint. The pivot identifies the point in the image that attaches to that joint.

The body's `x` and `y` are optional independently. They default to 50% of the character width and 40% of its height, respectively; explicit values take precedence. By default, the body's top-center image pivot is placed at that joint.

Lower-arm and lower-leg `x` / `y` are optional. If omitted, the connecting joint defaults to the far end of the corresponding upper-part image, based on its dimensions and pivot; explicit coordinates override this for custom overlap or spacing. This lets limb segments of different lengths connect without manually tuning the joint offset.

`pivotX` / `pivotY` are optional. If omitted, the head defaults to the bottom-center of its image, the body to its top-center, upper limbs to a point 10% along their long axis from the starting joint, and lower limbs to the center of their connecting end. This places the lower-part pivot at the same joint as the upper-part endpoint. Explicit values override these defaults. Set them when the source image has transparent padding or a different joint location.

`parts` provides `head`, `body`, `backUpperArm`, `backLowerArm`, `frontUpperArm`, `frontLowerArm`, `backUpperLeg`, `backLowerLeg`, `frontUpperLeg`, and `frontLowerLeg`. Parts can reuse the same image. Reusing an unsplit arm or leg only rotates the images around the elbow or knee; it does not deform them.

The `x` / `y` positions of `head`, both upper arms, and both upper legs are optional. If omitted, the head anchor defaults to the top center of the body, the shoulder joints to the body center 10% below its top, and both hip joints to the bottom center. These defaults suit overlapping side-view limbs. Walking and running poses swing the legs and bend the knees. Specify coordinates explicitly for a front view or custom proportions. Defaults use the body's configured bounds and pivot; transparent padding in the source image is not detected.

`weapons.left` and `weapons.right` configure items for the character's anatomical left and right hands. Configure just one key for a single-handed item. The old singular `weapon` prop and `hand` field are not supported. Each item accepts `type: "weapon" | "shield"`, defaulting to `"weapon"`: weapons render behind the arm so they appear held in the hand, while shields render in front of the arm to cover the hand. The grip point `gripX` / `gripY` defaults to the end of the lower-arm image along its long axis, away from the elbow pivot. Weapon pivots `pivotX` / `pivotY` default to the image's horizontal center and 85% of its height; shield pivots default to the image center. This aligns the shield center or weapon grip with the lower-arm tip. For weapons with a different grip location, such as a spear, set these coordinates explicitly. The same hand keeps its item when the character turns, while its foreground/background arm changes according to facing: with the current art convention, the right hand is foreground when facing right, and background when facing left. Background shields are drawn behind all other character layers. Background arms and weapons are drawn above the shield but before the legs and body, which can obscure them. Foreground drawing order is head, regular weapon, upper arm, lower arm: both arm segments overlay the weapon, which appears in front of the head, body, and legs. Foreground shields remain in front of the lower arm. `rotation` is the item's angle relative to the forearm in radians, defaulting to π/2 for weapons and 0 for shields.

`animation={{ name: 'swing', hand: 'right', trigger: attackId }}` plays a one-shot swing: the character briefly takes a combat stance with a forward lean, a leading leg, and a bent trailing leg, then swings the sword forward in the facing direction with a slight downward blade angle. Walking, running, and jump poses continue underneath; the character smoothly returns to the current base pose after the swing, which lasts about 450 ms by default. `hand` defaults to `"right"`. Change `trigger` to replay it. The arm motion works without a configured weapon; if the selected hand has a weapon, the weapon swings along with it.

```tsx
import { Canvas, Character } from '@web-canvas-ui/react';
import type { CharacterParts } from '@web-canvas-ui/react';

const parts: CharacterParts = /* supply part images, dimensions, and pivots */;

<Canvas width={480} height={240}>
    <Character
        key="player"
        x={80}
        y={40}
        width={140}
        height={160}
        parts={parts}
        action="walk"
        facing="right"
        weapons={{
            right: {
                src: '/assets/sword.png',
                width: 32,
                height: 100,
                rotation: 0.5,
            },
        }}
        animation={{ name: 'swing', hand: 'right', trigger: attackId }}
    />
</Canvas>;
```

For an item in each hand, provide both keys:

```tsx
<Character
    key="player"
    x={80}
    y={40}
    width={140}
    height={160}
    parts={parts}
    weapons={{
        left: {
            type: 'shield',
            src: '/assets/shield.png',
            width: 34,
            height: 44,
        },
        right: {
            src: '/assets/sword.png',
            width: 32,
            height: 100,
            rotation: 0.5,
        },
    }}
/>
```

Changing `action` to `"jump"` or `"fall"` changes the limb pose without changing `x` or `y`. The caller controls jump displacement and switches the pose during ascent and descent, so a physics engine can supply the character position independently.
{% endraw %}
