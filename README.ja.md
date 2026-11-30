<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [ドキュメント](https://web-canvas-ui.github.io/web-canvas-ui/)

Canvas 2D ベースの宣言的コンポーネントライブラリで、**React**、**Vue 3**、**Svelte 5+**、**Angular 17+** のアダプターを提供します。各フレームワークは専用のエントリからインポートし、ネイティブのコンポーネント／テンプレート構文を使用します。内部の Canvas エンジンとコントロール描画ロジックは共通で、コントロールの外観は Canvas が描画します。

> **アダプターについて：** React、Vue、Svelte、Angular は、それぞれ `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` からインポートします。ホスト Canvas プロジェクトのフレームワークに合ったエントリを選び、アダプター間でコンポーネントを混在させないでください。各アダプターは同じエンジンとコントロール描画実装を共有します。

> **共有コンポーネント契約：** 各コントロールは `src/canvas-ui/components/<Component>/` 配下に配置します。`<component>.ts` が Props 型と Canvas 描画関数を定義し、`logic.ts`（必要な場合）がコントロール固有のインタラクション／ビジネスロジックを保持します。公開型は `components/types.ts` に集約され、`src/canvas-ui/types.ts` と各フレームワークのエントリから再エクスポートされます。React、Vue、Svelte、Angular の各アダプターはこの型契約を共有します。詳しくは[コンポーネント開発ガイド](https://web-canvas-ui.github.io/web-canvas-ui/guide/development.html)を参照してください。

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

## 環境とインポート

`web-canvas-ui` は「コアエンジン + フレームワークアダプター」のアーキテクチャを採用しています。最適なパフォーマンスとネイティブな開発体験のため、ホスト Canvas プロジェクトが対応するフレームワーク（React 19+、Vue 3、Svelte 5+、Angular 17+）用に設定されていることを確認してください。

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| フレームワーク | エントリ                 |
| -------------- | ------------------------ |
| React          | `@web-canvas-ui/react`   |
| Vue 3          | `@web-canvas-ui/vue`     |
| Svelte 5+      | `@web-canvas-ui/svelte`  |
| Angular 17+    | `@web-canvas-ui/angular` |

コンポーネントは対応するアダプターの Canvas コンテナ内に配置し、そのフレームワークのエントリからエクスポートされたシーンコンポーネントを使用してください。Canvas シーン内に通常の DOM 要素を配置しないでください。
