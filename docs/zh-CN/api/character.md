---
layout: default
title: 'Character'
---

{% raw %}
# `<Character>`

绘制由透明图片组成的侧视角色。组件按关节组合头、身体、前后手臂和前后腿，可将同一图片重复用于上臂与前臂、大腿与小腿。`action` 控制局部姿态；`x`、`y` 和朝向外的坐标由调用方控制。组件不会自行移动角色，也不包含碰撞或物理模拟。

| 属性               | 类型                                            | 必需 | 默认值      | 说明                                                       |
| ------------------ | ----------------------------------------------- | ---: | ----------- | ---------------------------------------------------------- |
| `parts`            | `CharacterParts`                                |   是 | —           | 角色各部件的图片、关节点和尺寸。                           |
| `weapons`          | `CharacterWeapons`                              |   否 | —           | 按角色本体的左手、右手分别配置手持物；可只配置一只手。     |
| `width` / `height` | `number`                                        |   是 | —           | 角色逻辑边界；`width` 也用作朝左镜像的水平轴。             |
| `action`           | `"idle" \| "walk" \| "run" \| "jump" \| "fall"` |   否 | `"idle"`    | 动作姿态。跳跃和下落姿态由调用方根据自己的跳跃状态切换。   |
| `animation`        | `CharacterAnimation`                            |   否 | —           | 一次性全身动作；挥剑时叠加战斗姿势，不打断走跑或跳跃姿态。 |
| `facing`           | `"left" \| "right"`                             |   否 | `"right"`   | 角色朝向；朝向与运动方向互相独立。                         |
| `direction`        | `"forward" \| "backward"`                       |   否 | `"forward"` | 行走或跑步的移动方向；倒退会反转摆动相位。                 |
| `speed`            | `number`                                        |   否 | `1`         | 走跑动画播放倍率，`0` 可暂停动作进度。                     |
| `paused`           | `boolean`                                       |   否 | `false`     | 暂停走跑动画。                                             |
| `onError`          | `(error: Error) => void`                        |   否 | —           | 任一部件图片加载失败时调用。                               |

`CharacterPart` 包含：

| 属性                | 类型     | 说明                                                                   |
| ------------------- | -------- | ---------------------------------------------------------------------- |
| `src`               | `string` | 图片 URL。                                                             |
| `x` / `y`           | `number` | 关节位置；省略小臂或小腿的坐标时，默认连接到对应上臂或大腿的图像远端。 |
| `width` / `height`  | `number` | 图片绘制尺寸。                                                         |
| `pivotX` / `pivotY` | `number` | 可选的图片内关节锚点；省略时按部件类型使用默认位置。                   |

`parts` 需提供 `head`、`body`、`backUpperArm`、`backLowerArm`、`frontUpperArm`、`frontLowerArm`、`backUpperLeg`、`backLowerLeg`、`frontUpperLeg`、`frontLowerLeg`。同一图片可以用于多个部件；如果复用一张未分段的手臂或腿，肘部、膝部只是图片之间的旋转连接，不会自动变形。

身体的 `x`、`y` 可分别省略，默认关节点为角色宽度的 50%、高度的 40%；显式坐标优先。身体图片默认以顶边中心对齐该关节点，`pivotX` / `pivotY` 可覆盖图片内的锚点。

省略头部、上臂和大腿的 `x` / `y` 时，会按身体边界放置头部、肩部和髋部；省略小臂或小腿的 `x` / `y` 时，会按对应上臂或大腿的尺寸和锚点，将连接点放在其图像远端。因此大小不同的肢体也会自动接续，显式坐标仍可覆盖默认值。`pivotX` / `pivotY` 同样可以省略：头部默认使用底边中心，身体使用顶边中心；上臂和大腿默认使用距起始关节端 10% 的位置，小臂和小腿默认使用连接端中心，使两段围绕同一个关节点转动。需要自定义关节或素材带有透明留白时，再设置对应位置；默认值不会识别图片中的透明留白。

`weapons.left` 和 `weapons.right` 分别配置角色本体的解剖左手、右手；单手持物时只传对应的一项，不再使用单个 `weapon` 属性或 `hand` 字段。每项的 `type` 可设为 `"weapon"` 或 `"shield"`，省略时默认为 `"weapon"`：武器绘制在手臂后面，呈现握在手里的效果；盾牌绘制在手臂前面，遮住手部。小臂握持点 `gripX` / `gripY` 默认位于小臂图片沿长轴、远离肘部锚点的一端。武器锚点 `pivotX` / `pivotY` 默认位于图片宽度中心、长度的 85% 处；盾牌锚点默认位于图片中心，所以盾牌中心会对齐到小臂前端。长枪等握持位置不同的素材，可显式设置这些坐标微调。角色转向时仍由同一只手持握；引擎会按朝向在前景/后景手臂之间切换：按当前素材约定，朝右时右手在前景、左手在后景，朝左时相反。后景盾牌绘制在角色所有其他层的最底部；后景手臂和武器随后绘制，再绘制后景腿和身体，因此这些后景层可能被遮挡。前景绘制顺序为头部、普通武器、大臂、小臂；大臂和小臂都会盖住武器，武器位于头、身体和腿的前面。前景盾牌仍绘制在小臂上方。`rotation` 设置相对前臂的角度（弧度）；普通武器默认 `π/2`，盾牌默认 `0`。

`animation={{ name: 'swing', hand: 'right', trigger: attackId }}` 会播放一次挥剑动作：先摆出短暂的战斗姿势（身体前倾、前腿前探、后腿弯曲），再沿角色当前面向方向出剑，之后平滑恢复到当时的基础姿势。走路、跑步和跳跃姿态在挥剑期间仍继续更新；默认持续约 450 毫秒。`hand` 默认是 `"right"`。`trigger` 改变时重新播放。无需配置 `weapons` 也能播放手臂动作；若对应手装备武器，则同时挥动武器。

```tsx
<Character
    key="player"
    x={80}
    y={40}
    width={140}
    height={160}
    parts={parts}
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
```

双手持物时分别配置 `left` 和 `right`：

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

```tsx
import { Canvas, Character } from '@web-canvas-ui/react';
import type { CharacterParts } from '@web-canvas-ui/react';

const parts: CharacterParts = /* 每个部件指定 src、关节位置、尺寸和图片内锚点 */;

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
    />
</Canvas>;
```

切换 `action="jump"` 或 `"fall"` 只改变角色四肢姿态，不改变 `x`、`y`。如需跳跃位移，调用方应单独计算位置，并在上升、下落时切换姿态；将来接入物理引擎时也可直接传入物理世界计算的位置。

示例角色部分素材来自 Kenney 的 [Platformer Characters 1](https://opengameart.org/content/platformer-characters-1-5-characters)，按 CC0 授权使用；上下臂、大腿及演示刀盾为项目内自制示意图。当前素材为演示用途，细节见 `public/character-demo/LICENSE.txt`。
{% endraw %}
