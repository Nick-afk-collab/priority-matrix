# Priority Matrix - Notion Backend

優先度マトリクスのタスク管理アプリ。バックエンドにNotionを使用。

## セットアップ

```bash
cd /Users/tsubasanakada/Downloads/priority-matrix
npm install
```

## 起動

```bash
npm run dev
```

これで：
- フロントエンド: http://localhost:5173
- APIサーバー: http://localhost:3001

## Notionデータベース

- DB ID: `91ad2d60-2f71-4925-ad27-d6a632bccf4a`
- URL: https://www.notion.so/91ad2d602f714925ad27d6a632bccf4a

## 機能

- ✅ タスクの追加・編集・削除（Notionに永続化）
- ✅ ドラッグ&ドロップで位置変更（Notionに保存）
- ✅ カテゴリ管理（ローカル）
- ✅ リアルタイムNotion同期
