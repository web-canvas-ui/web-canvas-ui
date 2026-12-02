# React 物理演示

运行 `npm run dev`，在 `react.html` 中选择 `src/demos/react-physics-demo.tsx` 作为入口，
然后打开 `/react.html`。交互示例支持点击添加、拖拽、暂停、清除动态物体和调节重力；
圆形使用圆形碰撞体，多边形以圆形碰撞体近似。示例使用 Box2D 的 JavaScript 移植版
Planck，不会修改 Canvas 引擎，也不会随框架包发布物理 API。

从本示例的 `react.tsx` 导入 `PhysicsProvider` 和 `RigidBody`。`PhysicsProvider` 接受一个直接
的 React `Canvas` 子组件；`RigidBody` 必须作为 Canvas 的直接子组件声明（允许使用 Fragment），
也可以与普通 Canvas 组件混用。动态添加、删除或排序刚体时，请使用稳定的 React key。

`x` 和 `y` 表示刚体**中心**的 Canvas 逻辑像素坐标；`width` 和 `height` 定义矩形碰撞体。
子组件相对于碰撞体左上角定位，因此宽高相同的 `Rect` 可以与碰撞体对齐。重力单位为米每
二次方秒；示例中 1 米对应 50 个 Canvas 像素，Y 轴正方向向下。`density`、`friction` 和
`restitution` 是 Box2D 夹具属性；`type` 默认为 `dynamic`，也可以设为 `static` 或 `kinematic`。

物理世界以 60 Hz 步进，并更新 Canvas 分组变换。修改刚体声明的物理属性时，会在声明的位置
重新创建该刚体。`PhysicsProvider` 和 `RigidBody` 目前只支持矩形碰撞体，不支持带变换的父分组、
圆形或复合碰撞体、拖拽，也不是可公开发布的生产物理包。
