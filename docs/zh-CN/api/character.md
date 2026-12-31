---
layout: default
title: 'Character'
---

{% raw %}
# `<Character>`

绘制由透明图片组成的侧视角色。组件按关节组合头、身体、前后手臂和前后腿，可将同一图片重复用于上臂与前臂、大腿与小腿。`action` 控制局部姿态；`x`、`y` 和朝向外的坐标由调用方控制。组件不会自行移动角色，也不包含碰撞或物理模拟。

| 属性               | 类型                                            | 必需 | 默认值      | 说明                                                                                          |
| ------------------ | ----------------------------------------------- | ---: | ----------- | --------------------------------------------------------------------------------------------- |
| `parts`            | `CharacterParts`                                |   是 | —           | 角色各部件的图片、关节点和尺寸。                                                              |
| `weapons`          | `CharacterWeapons`                              |   否 | —           | 按角色本体的左手、右手分别配置手持物；也可改为 `<Weapon>` 子组件写法。                        |
| `width` / `height` | `number`                                        |   是 | —           | 角色逻辑边界；`width` 也用作朝左镜像的水平轴。                                                |
| `action`           | `"idle" \| "walk" \| "run" \| "jump" \| "fall"` |   否 | `"idle"`    | 动作姿态。跳跃和下落姿态由调用方根据自己的跳跃状态切换。                                      |
| `combat`           | `boolean`                                       |   否 | `false`     | 保持战斗戒备姿态，可与走跑、跳跃和挥剑叠加。                                                  |
| `combatStyle`      | `CharacterCombatStyle`                          |   否 | `"auto"`    | 战斗与挥武器预设：`"single_weapon"`、`"dual_wield"`、`"sword_shield"`、`"two_handed_spear"`。 |
| `animation`        | `CharacterAnimation`                            |   否 | —           | 一次性全身动作；挥剑时叠加战斗姿势，不打断走跑或跳跃姿态。                                    |
| `facing`           | `"left" \| "right"`                             |   否 | `"right"`   | 角色朝向；朝向与运动方向互相独立。                                                            |
| `direction`        | `"forward" \| "backward"`                       |   否 | `"forward"` | 行走或跑步的移动方向；倒退会反转摆动相位。                                                    |
| `speed`            | `number`                                        |   否 | `1`         | 走跑动画播放倍率，`0` 可暂停动作进度。                                                        |
| `paused`           | `boolean`                                       |   否 | `false`     | 暂停走跑动画。                                                                                |
| `onError`          | `(error: Error) => void`                        |   否 | —           | 任一部件图片加载失败时调用。                                                                  |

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

更换部件图片时，提供 `src`、`width` 和 `height` 即可使用默认关节，不必为每张图片设置锚点。默认规则按绘制尺寸判断肢体长轴：宽度大于或等于高度时按横向处理，否则按纵向处理；它不会识别图片内容或自动调整素材方向。关节不在默认位置时，可通过 `x` / `y` 和 `pivotX` / `pivotY` 单独调整。

跳跃和下落时，前景手臂向角色前方摆动；走跑时前景小臂向前弯曲，同时保持手脚交替摆动。

`weapons.left` 和 `weapons.right` 分别配置角色本体的解剖左手、右手；单手持物时只传对应的一项。也可以改为在 `<Character>` 内声明 `<Weapon hand="left" ... />` / `<Weapon hand="right" ... />`。当 `weapons` 和 `<Weapon>` 同时提供时，以 `<Weapon>` 对应手的配置为准。不再使用单个 `weapon` 属性或 `hand` 字段。每项的 `type` 可设为 `"weapon"` 或 `"shield"`，省略时默认为 `"weapon"`：武器绘制在手臂后面，呈现握在手里的效果；盾牌绘制在手臂前面，遮住手部。小臂握持点 `gripX` / `gripY` 默认位于小臂图片沿长轴、远离肘部锚点的一端。武器锚点 `pivotX` / `pivotY` 默认位于图片宽度中心、长度的 85% 处；盾牌锚点默认位于图片中心，所以盾牌中心会对齐到小臂前端。长枪等握持位置不同的素材，可显式设置这些坐标微调。角色转向时仍由同一只手持握；引擎会按朝向在前景/后景手臂之间切换：按当前素材约定，朝右时右手在前景、左手在后景，朝左时相反。后景盾牌绘制在角色所有其他层的最底部；后景手臂和武器随后绘制，再绘制腿和身体，因此这些后景层可能被遮挡。前后腿均绘制在身体下方。前景绘制顺序为头部、普通武器、大臂、小臂；大臂和小臂都会盖住武器，武器位于头、身体和腿的前面。前景盾牌仍绘制在小臂上方。`rotation` 可覆盖相对前臂的角度（弧度）；省略时盾牌为 `0`，单手和双持武器为 `π/2`，剑盾中的剑为 `5π/9`，`two_handed_spear` 左手为 `π/12`、右手为 `π/18`。默认值按演示素材的图片方向设置；图片方向不同时可自行覆盖。

`animation={{ name: 'swing', hand: 'right', trigger: attackId }}` 会播放一次挥剑动作：上臂先抬起武器，再带动小臂和武器向前下方挥出；小臂小幅跟随，武器与小臂保持设定或默认夹角，之后平滑恢复到当时的姿势。走路、跑步和跳跃姿态在挥剑期间仍继续更新；正常速度下默认持续约 450 毫秒，双持为 900 毫秒。`hand` 默认是 `"right"`。`trigger` 改变时重新播放。无需配置 `weapons` 也能播放手臂动作；若对应手装备武器，则同时挥动武器。

`combat={true}` 持续叠加战斗戒备姿态：站立时双腿开立、屈膝，持剑上臂向前下方，肘部约为 130°，剑斜指前上方，持盾小臂向上弯曲。挥剑主要由上臂带动，小臂会小幅配合，结束后恢复戒备；走跑和跳跃仍使用基础腿部动作。组件按图片矩形近似保持蹲姿的脚部高度，不检测地面或透明留白。切换为 `false` 后恢复普通姿态；进入和退出战斗由调用方控制，不会自动计时切换。

通过 `combatStyle` 可以按武器模式切换战斗姿态和挥武器动作。`"auto"` 会根据装备自动推断（有盾牌用 `sword_shield`，双持武器用 `dual_wield`，其余用 `single_weapon`）；也可以显式传四种模式值。

`dual_wield` 模式挥剑时，主导手先举剑下砍，随后另一只手举剑挥出。`animation.hand` 指定主导手（默认右手），两把武器均保持各自的握持角度。

所有战斗模式下，挥剑过程中重复改变 `trigger` 会缓存一次后续挥剑，不会打断当前动作。请求越快，挥剑越快，最高为配置的 `speed` 的 3 倍；停止请求后加速效果逐渐恢复正常。多次请求只缓存一次，不会无限积压。

```tsx
<Character
    key="player"
    x={80}
    y={40}
    width={140}
    height={160}
    parts={parts}
    animation={{ name: 'swing', hand: 'right', trigger: attackId }}
>
    <Weapon hand="right" src="/assets/sword.png" width={32} height={100} rotation={0.5} />
</Character>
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
import { Canvas, Character, Weapon } from '@web-canvas-ui/react';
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
