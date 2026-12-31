---
layout: default
title: 'Character'
---

{% raw %}
# `<Character>`

Renders a side-view character assembled from transparent part images. The component poses the head, body, foreground/background arms, and legs. The caller controls the character's position and facing; the component does not move the character or provide collision or physics.

| Prop               | Type                                            | Required | Default     | Description                                                                                         |
| ------------------ | ----------------------------------------------- | -------: | ----------- | --------------------------------------------------------------------------------------------------- |
| `parts`            | `CharacterParts`                                |      Yes | —           | Images, joint positions, and dimensions for the character parts.                                    |
| `weapons`          | `CharacterWeapons`                              |       No | —           | Optional items configured by anatomical hand; can also be declared with `<Weapon>` children.        |
| `width` / `height` | `number`                                        |      Yes | —           | Logical character bounds; `width` is also the horizontal mirror axis.                               |
| `action`           | `"idle" \| "walk" \| "run" \| "jump" \| "fall"` |       No | `"idle"`    | Pose to render. The caller switches jump and fall poses based on its jump state.                    |
| `combat`           | `boolean`                                       |       No | `false`     | Holds a combat stance alongside movement, jumping, and swinging.                                    |
| `combatStyle`      | `CharacterCombatStyle`                          |       No | `"auto"`    | Combat and swing preset: `"single_weapon"`, `"dual_wield"`, `"sword_shield"`, `"two_handed_spear"`. |
| `animation`        | `CharacterAnimation`                            |       No | —           | One-shot full-body overlay that preserves locomotion and jump poses.                                |
| `facing`           | `"left" \| "right"`                             |       No | `"right"`   | Facing direction, independent from movement direction.                                              |
| `direction`        | `"forward" \| "backward"`                       |       No | `"forward"` | Walking/running direction; backward movement reverses the gait phase.                               |
| `speed`            | `number`                                        |       No | `1`         | Walk/run animation rate; `0` pauses animation time.                                                 |
| `paused`           | `boolean`                                       |       No | `false`     | Pauses the walk/run animation.                                                                      |
| `onError`          | `(error: Error) => void`                        |       No | —           | Called when any part or weapon image fails to load.                                                 |

Each `CharacterPart` has `src`, `x`, `y`, `width`, `height`, `pivotX`, and `pivotY`. `x` / `y` locate the joint in character-local coordinates; a lower arm or leg uses coordinates relative to its upper-part joint. The pivot identifies the point in the image that attaches to that joint.

The body's `x` and `y` are optional independently. They default to 50% of the character width and 40% of its height, respectively; explicit values take precedence. By default, the body's top-center image pivot is placed at that joint.

Lower-arm and lower-leg `x` / `y` are optional. If omitted, the connecting joint defaults to the far end of the corresponding upper-part image, based on its dimensions and pivot; explicit coordinates override this for custom overlap or spacing. This lets limb segments of different lengths connect without manually tuning the joint offset.

`pivotX` / `pivotY` are optional. If omitted, the head defaults to the bottom-center of its image, the body to its top-center, upper limbs to a point 10% along their long axis from the starting joint, and lower limbs to the center of their connecting end. This places the lower-part pivot at the same joint as the upper-part endpoint. Explicit values override these defaults. Set them when the source image has transparent padding or a different joint location.

Replacement part images can use these default joints by supplying only `src`, `width`, and `height`. The configured dimensions determine the limb's long axis: width greater than or equal to height is horizontal; otherwise it is vertical. The defaults do not detect image content or automatically reorient the artwork. Use `x` / `y` and `pivotX` / `pivotY` to adjust parts whose joints differ from the defaults.

`parts` provides `head`, `body`, `backUpperArm`, `backLowerArm`, `frontUpperArm`, `frontLowerArm`, `backUpperLeg`, `backLowerLeg`, `frontUpperLeg`, and `frontLowerLeg`. Parts can reuse the same image. Reusing an unsplit arm or leg only rotates the images around the elbow or knee; it does not deform them.

The `x` / `y` positions of `head`, both upper arms, and both upper legs are optional. If omitted, the head anchor defaults to the top center of the body, the shoulder joints to the body center 10% below its top, and both hip joints to the bottom center. These defaults suit overlapping side-view limbs. Walking and running poses swing the legs and bend the knees. Specify coordinates explicitly for a front view or custom proportions. Defaults use the body's configured bounds and pivot; transparent padding in the source image is not detected.

The foreground arm swings forward during jump and fall poses. While walking and running, its forearm bends forward while the arms and legs alternate.

`weapons.left` and `weapons.right` configure items for the character's anatomical left and right hands. Configure just one key for a single-handed item. You can also declare them as `<Weapon hand="left" ... />` and `<Weapon hand="right" ... />` children under `<Character>`. If both `weapons` and `<Weapon>` are provided, `<Weapon>` overrides the same hand. The old singular `weapon` prop and `hand` field are not supported. Each item accepts `type: "weapon" | "shield"`, defaulting to `"weapon"`: weapons render behind the arm so they appear held in the hand, while shields render in front of the arm to cover the hand. The grip point `gripX` / `gripY` defaults to the end of the lower-arm image along its long axis, away from the elbow pivot. Weapon pivots `pivotX` / `pivotY` default to the image's horizontal center and 85% of its height; shield pivots default to the image center. This aligns the shield center or weapon grip with the lower-arm tip. For weapons with a different grip location, such as a spear, set these coordinates explicitly. The same hand keeps its item when the character turns, while its foreground/background arm changes according to facing: with the current art convention, the right hand is foreground when facing right, and background when facing left. Background shields are drawn behind all other character layers. Background arms and weapons are drawn above the shield but before the legs and body, which can obscure them. Both legs are drawn behind the body. Foreground drawing order is head, regular weapon, upper arm, lower arm: both arm segments overlay the weapon, which appears in front of the head, body, and legs. Foreground shields remain in front of the lower arm. `rotation` overrides the item's angle relative to the forearm in radians; when omitted, it defaults to 0 for shields, π/2 for single or dual weapons, 5π/9 for a sword with shield, and π/12 (left hand) or π/18 (right hand) for `two_handed_spear`. These defaults assume the same image orientation as the demo; override them for differently oriented artwork.

`animation={{ name: 'swing', hand: 'right', trigger: attackId }}` plays a one-shot swing: the upper arm raises the weapon and then leads it forward and down, with a small follow-through movement at the elbow. The weapon maintains its configured or default angle relative to the forearm. Walking, running, and jump poses continue underneath; the character smoothly returns to its current pose after the swing, which lasts about 450 ms by default, or 900 ms for dual wield at normal speed. `hand` defaults to `"right"`. Change `trigger` to replay it. The arm motion works without a configured weapon; if the selected hand has a weapon, the weapon swings along with it.

Set `combat={true}` to maintain a combat stance and return to it after a swing. While idle, the legs spread with bent knees, the sword arm points down and forward with the elbow near 130°, the sword points diagonally upward, and the shield forearm bends upward. The upper arm leads the swing while the forearm moves slightly; walking, running, and jumping keep their base leg motions. The crouch approximately preserves foot height using image rectangles; it does not detect the ground or transparent padding. Set `combat` to `false` to return to the ordinary pose. The caller controls entry and exit; there is no automatic timeout.

Use `combatStyle` to switch stance and swing profiles by weapon mode. `"auto"` infers a profile from equipped items (shield → `sword_shield`, two weapons → `dual_wield`, otherwise `single_weapon`). For explicit control, pass one of the four mode values directly.

In `dual_wield` mode, the leading hand raises and strikes first, followed by the other hand. `animation.hand` selects the leading hand (right by default); each weapon keeps its configured grip angle.

For every combat style, repeated trigger changes during a swing buffer one subsequent swing instead of interrupting the current one. Faster requests increase swing speed up to three times the configured `speed`; after requests stop, the extra speed gradually returns to normal. Repeated requests are coalesced, so they cannot build an unlimited queue.

```tsx
import { Canvas, Character, Weapon } from '@web-canvas-ui/react';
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
        animation={{ name: 'swing', hand: 'right', trigger: attackId }}
    >
        <Weapon
            hand="right"
            src="/assets/sword.png"
            width={32}
            height={100}
            rotation={0.5}
        />
    </Character>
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
