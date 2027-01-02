# Codex実装指示書｜Web版

[開発ガイド](../AGENTS.md) の順に資料を読み、今回の依頼と [現行仕様](MVP_specification.md) の差を特定する。新規プロジェクト作成は不要。Web版の変更は `web-app` を基点とし、対象Issueに対応する既存PRがあれば差分を確認する。

## 変更箇所の見つけ方

| 作業 | 主なファイル | 確認すること |
| --- | --- | --- |
| 画面追加・URL変更 | [App.tsx](../App.tsx)、[遷移型](../src/navigation/types.ts)、[Vercel設定](../vercel.json) | 画面名、引数、Webパス、直接アクセス時の書き換えを揃える |
| ホーム・一覧 | [HomeScreen](../src/screens/HomeScreen.tsx) | フォーカス時の再取得、空・エラー状態、訪問日順（同日は作成日時順） |
| 新規記録・編集 | [CreateLogScreen](../src/screens/CreateLogScreen.tsx)、[EditLogScreen](../src/screens/EditLogScreen.tsx)、[共通フォーム](../src/components/SaunaLogForm.tsx) | 入力と検証を共通化し、保存後は対象の詳細を表示 |
| 詳細・前後移動・削除 | [LogDetailScreen](../src/screens/LogDetailScreen.tsx) | IDで現在位置を特定。両端、同日複数件、確認のキャンセルを検証 |
| 記録データ | [型](../src/types/saunaLog.ts)、[選択肢](../src/constants/saunaOptions.ts)、[保存処理](../src/storage/saunaLogStorage.ts) | フォーム入力と保存済み記録の違い、既存データの互換性 |
| 日付 | [displayDate](../src/utils/displayDate.ts)、[visitDate](../src/utils/visitDate.ts)、[VisitDateField](../src/components/VisitDateField.tsx) | 端末上の今日と保存日時を区別。旧データの文字列も表示 |
| 施設名候補 | [FacilityField](../src/components/FacilityField.tsx)、[候補抽出](../src/utils/facilitySuggestions.ts) | 部分一致、重複除去、最新5件。詳細の通算回数は完全一致で集計 |
| Web画像共有 | [XShareDialog](../src/components/XShareDialog.tsx)、[PNG生成](../src/utils/shareImage.ts) | Web Share APIと手動添付、記録ごとの柄、メモの都度選択。ネイティブはShareで文面を共有 |
| 投稿文 | [generateXPostText](../src/utils/generateXPostText.ts)、[テスト](../src/utils/generateXPostText.test.ts) | 改行、絵文字、任意項目の省略、メモの初期除外と明示選択 |
| 設定 | [SettingsScreen](../src/screens/SettingsScreen.tsx)、[WardrobeScreen](../src/screens/WardrobeScreen.tsx)、[SettingsProvider](../src/components/SettingsProvider.tsx)、[設定保存](../src/storage/settings.ts) | 起動時の復元、変更の即時反映、保存失敗時の復帰 |
| 配色・イラスト | [appearance](../src/constants/appearance.ts)、[HatImage](../src/components/HatImage.tsx)、[hatPattern](../src/utils/hatPattern.ts) | 共通配色、透過PNG、Webでの模様の描画、標準画像への切り替え |

## 実装の進め方

1. `git status -sb` でブランチと未保存の作業を確認する。Issueの完了条件を画面操作とデータ変更に分ける。
2. 変更が必要な範囲だけを扱う。データを変える場合は型と選択肢、保存処理、画面の順に進める。既存の保存値を変更するときは移行時と再読み込み時の両方を確認する。
3. 追加・編集で共通の入力操作はフォームにまとめる。任意項目の解除、更新後の再表示、保存失敗後の再試行を確認する。
4. 見た目の変更は共通の `themedStyles` と `useSettings` を使用する。Web専用APIはプラットフォームを分け、ネイティブでブラウザのグローバル変数を参照しない。
5. 仕様を変更したらREADME、仕様書、タスク一覧、必要な手動確認項目を同期する。初回プロンプトを変更するときはルートとdocsの2部を揃える。

## 画像の扱い

- [app_logo.png](../app_logo.png) はホームの原画とアプリアイコンに使用する。[app.json](../app.json) のAndroid用前景とWeb用ファビコン、[public/index.html](../public/index.html) のAppleタッチアイコンは別ファイル。
- [ハットさんの原画](../assets/hat-san/) はととのい度の保存値に対応する5枚。設定変更では元画像を書き換えない。
- [デザイン試作](mockups/README.md) は検討の履歴。現行画面の判定には実際のアプリを使う。

## 検証と引き継ぎ

Node.js 24系を使う。起動とプレビューのOS別手順は [README](../README.md) を参照。

| 目的 | macOS | Windows PowerShell |
| --- | --- | --- |
| 依存関係の復元 | `npm ci` | `npm.cmd ci` |
| 開発サーバー | `npm run web` | `npm.cmd run web` |
| 型チェック | `npm run typecheck` | `npm.cmd run typecheck` |
| 自動テスト | `npm test` | `npm.cmd test` |
| Webビルド | `npm run build:web` | `npm.cmd run build:web` |

現行の [package.json](../package.json) では投稿文生成と[施設名候補](../src/utils/facilitySuggestions.test.ts)、模様の解放条件、表示モード、日付と並び順のテストを実行する。テストを追加したら実行対象に含まれるか確認する。lint専用スクリプトは未定義。

`git diff --check` と [手動確認](qa/manual-test-environment.md) を組み合わせる。PRには変更目的、影響する画面、保存形式への影響、実行した確認、実機や公開環境などで未確認の点を書く。
