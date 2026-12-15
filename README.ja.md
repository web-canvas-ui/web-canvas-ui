# Web Canvas UI (React, Vue 3, Svelte, Angular, uni-app x)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [ドキュメント](https://web-canvas-ui.github.io/web-canvas-ui/)

Canvas 2D ベースの宣言的コンポーネントライブラリで、**React**、**Vue 3**、**Svelte 5+**、**Angular 17+**、**uni-app x** のアダプターを提供します。各フレームワークは専用のエントリからインポートし、ネイティブのコンポーネント／テンプレート構文を使用します。内部の Canvas エンジンとコントロール描画ロジックは共通で、コントロールの外観は Canvas が描画します。

![仮想 DOM・実 DOM・Canvas UI の描画性能比較](./docs/assets/performance-comparison-chart.ja.png)

| 指標                              | 実 DOM   | 仮想 DOM | Canvas UI | 優位性                                                     |
| --------------------------------- | -------- | -------- | --------- | ---------------------------------------------------------- |
| 初回描画 (10k 要素)               | 139.2 ms | 418.3 ms | 143.5 ms  | Canvas はネイティブ DOM とほぼ同等、仮想 DOM は約 3 倍遅い |
| アイドル時 FPS (1k ノード)        | 58.2     | 55.8     | 59.5      | 3 方式とも 60 FPS の上限に近い                             |
| アイドル時 FPS (10k ノード)       | 42.5     | 28.3     | 58.7      | DOM の FPS が大きく低下する一方、Canvas は高い FPS を維持  |
| アニメーション時 FPS (1k ノード)  | 56.8     | 52.1     | 58.9      | Canvas がわずかに優位                                      |
| アニメーション時 FPS (10k ノード) | 35.2     | 18.7     | 55.3      | Canvas が大幅に優位：仮想 DOM の約 3 倍                    |

Canvas UI の主な利点は一目瞭然です：
<ol>
    <li>初回描画：ネイティブ DOM と同等で、仮想 DOM のオーバーヘッドなし</li>
    <li>大量ノードへの拡張性：10k ノードでも約 55～59 FPS を維持し、DOM は 18～42 FPS に低下</li>
    <li>アニメーション性能：レイアウト／リフローのオーバーヘッドがなく、GPU に適した即時モード描画</li>
    <li>メモリ効率：仮想 DOM ツリー、Fiber ノード、コンポジットレイヤーのオーバーヘッドなし</li>
</ol>

> **アダプターについて：** React、Vue、Svelte、Angular、uni-app x は、それぞれ `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular`、`@web-canvas-ui/uniapp` からインポートします。ホスト Canvas プロジェクトに合ったエントリを選び、アダプター間でコンポーネントを混在させないでください。各アダプターは同じエンジンとコントロール描画実装を共有します。

### プロジェクトのクローン

まず、コードをローカルにクローンしてプロジェクトディレクトリに移動します：

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

または
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

[▶️ table-demo](https://codesandbox.io/p/sandbox/table-demo-x3gtxx)

[▶️ Box2D-physics-demo](https://codesandbox.io/p/sandbox/22x9m6)

[▶️ bounce-demo](https://codesandbox.io/p/sandbox/bounce-demo-rcv23w)

## 環境とインポート

`web-canvas-ui` は「コアエンジン + フレームワークアダプター」のアーキテクチャを採用しています。uni-app x プロジェクトでは `@web-canvas-ui/uniapp` を使用してください。ほかのエントリは React 18+、Vue 3、Svelte 5+、Angular 17+ に対応します。

| フレームワーク              | エントリ                      |
| --------------------------- | ----------------------------- |
| React                       | `@web-canvas-ui/react`        |
| Vue 3                       | `@web-canvas-ui/vue`          |
| Svelte 5+                   | `@web-canvas-ui/svelte`       |
| Angular 17+                 | `@web-canvas-ui/angular`      |
| uni-app x                   | `@web-canvas-ui/uniapp`       |
| React Native (experimental) | `@web-canvas-ui/react-native` |

コンポーネントは対応するアダプターの Canvas コンテナ内に配置し、そのフレームワークのエントリからエクスポートされたシーンコンポーネントを使用してください。Canvas シーン内に通常の DOM 要素を配置しないでください。
