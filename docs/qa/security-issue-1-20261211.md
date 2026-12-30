# Issue #1｜2026年12月11〜12日の依存関係調査記録

この資料は当時の `main` と [PR #2](https://github.com/deyama-it/sauna_itta/pull/2) の検証履歴。初回調査、暫定対応、追加対応の順に掲載している。本文の「現行」「未解決」は各実施時点の状態を指す。

| 実施日 | 対象と結果 |
| --- | --- |
| 12月11日 | SDK 56の依存関係を調査。全依存の監査指摘は28件から7件へ減少 |
| 12月12日 | PC-1のNode.js更新、SDK 58移行と限定的な依存指定後、当時の監査では両範囲とも0件 |

現在のWeb版では [package.json](../../package.json) にWeb用依存と `build:web` が含まれる。現在の状態を判断する場合は対象コミットの [ロックファイル](../../package-lock.json) と実行環境を明記して改めて確認する。以下の数値を現在の監査結果として転記しない。

[Web版の手動確認手順](manual-test-environment.md)

## 2026-12-11 の初回調査

2026-12-11 23:12 JST に調査を開始した。対象は [`deyama-it/sauna_itta` の Issue #1](https://github.com/deyama-it/sauna_itta/issues/1) と、開始時の `main` のコミット `8a93e4b2c1b171d0fae24487eae32578b2c93414`。旧オーナー名のリモートは現オーナー名に転送され、両方の `main` が同一のコミットであることを確認した。先行のオープン PR はなかった。

対象はユーザーが指定した PC-1 の開発ツールと、React Native / Expo SDK 56 の npm ロックファイル。直接・間接依存と devDependencies を含む全体、devDependencies を除いた範囲をそれぞれ npm レジストリで監査した。開発ツールの Expo CLI や Metro も `expo` 経由で通常依存に含まれる。件数は npm が示すパッケージ指摘の数で、CVE の数や利用者が受ける影響件数とは異なる。

## PC-1 の判定

| 対象 | 判定と根拠 |
| --- | --- |
| Node.js `24.22.1` | 24 系は LTS。11 月の修正版 `24.22.3` と 12 月の修正版 `24.24.0` より古い。12 月公式告知の 24 系への影響は最高 High。TLS、権限モデル、または同梱部品の該当経路を利用した場合に影響し得る。 [11 月の公式告知](https://nodejs.org/en/blog/vulnerability/november-2026-security-releases/)・[12 月の公式告知](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) |
| npm `12.2.1` | 通常の PATH で実測。プロジェクト自身に npm のバージョン指定はない。npm 本体の全同梱依存の監査は未実施。 [npm CLI の変更履歴](https://github.com/npm/cli/blob/latest/CHANGELOG.md) |
| Git `2.56.1.windows.2`、GitHub CLI `2.106.1` | 確認した Git の配布版と、GitHub CLI の 11 月セキュリティ修正 `2.106.0` 以降に該当する。 [Git 配布ページ](https://git-scm.com/downloads/)・[GitHub CLI リリース](https://github.com/cli/cli/releases) |

React Native `0.85.3` と Metro `0.84.4` が要求する Node.js 24 系の範囲は `^24.3.0` で、`24.24.0` は範囲内にある。公式 Windows x64 ZIP で `24.24.0` を起動し、SHA-256 は公式 `SHASUMS256.txt` の `97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc` と一致した。通常環境への更新は、最初の公式 MSI 実行が既存版の置換権限不足（MSI `1603` / `1730`）で失敗し、管理者としての起動も Windows で取り消された。通常の PATH を再測定した結果は Node.js `24.22.1` / npm `12.2.1`。PC 全体の Node.js 対応は未完了。 [Node.js 24.24.0 LTS](https://nodejs.org/en/blog/release/v24.24.0)

## 依存関係の対応

| 監査範囲 | 更新前 | 更新後 |
| --- | --- | --- |
| 全依存 | 28 件（Critical 2、High 17、Moderate 8、Low 1） | 7 件（High 4、Moderate 3） |
| `--omit=dev` | 27 件（Critical 2、High 17、Moderate 8） | 7 件（High 4、Moderate 3） |

`npm update` で指摘された依存とその親を対象に解決し直した。直接依存と `package.json` の範囲は維持した。`npm audit fix --package-lock-only` も候補として試し、同じ残件数で Expo 本体などの差分が大きかったため、対象を指定した更新結果を採用した。`package-lock.json` に解決版・整合性ハッシュ・ライセンスが記録される。新規の直接依存はない。ソース、保存キー、記録のデータ形式、アプリの構成には変更を加えていない。

| 解消した指摘 | 更新内容と利用経路 |
| --- | --- |
| `cross-spawn`（Critical）、`shell-quote`（Critical） | 開発ツールの子プロセス起動・引数処理。`cross-spawn` は `7.0.6` から `7.1.2`、`shell-quote` は `1.8.4` から `1.12.0`。問題は該当する環境・引数処理に依存する。 [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)・[shell-quote](https://github.com/advisories/GHSA-pqg4-j6r4-53mv) |
| Expo / Metro のビルド、設定・配信ツール | `@xmldom/xmldom` は `0.8.13 → 0.8.15`、`0.9.10 → 0.9.12`。`brace-expansion` は `5.0.6 → 5.1.4`、`compression` は `1.8.1 → 1.8.2`、`js-yaml` は `4.2.0 → 4.3.3`、`node-forge` は `1.4.0 → 1.4.4`、`ws` は `7.5.11 → 7.5.15`、`8.21.0 → 8.23.2`。`@expo/config-plugins` は `56.0.8 → 56.0.17`、`xcode` は `3.0.1 → 4.0.0`、影響を受ける `uuid 7.0.3` の経路は解消した。 |
| ブラウザ対象判定とコード変換 | `baseline-browser-mapping 2.10.34 → 2.11.44`、`browserslist 4.28.2 → 4.29.6`、`nanoid 3.3.12 → 3.3.20`、`postcss 8.5.15 → 8.5.34`、`source-map-js 1.2.1 → 1.3.0`、`terser 5.48.0 → 5.51.4`。開発テスト用の `esbuild` は `0.28.0 → 0.28.2`。 [brace-expansion](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr)・[source-map-js](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) |
| React Navigation の URL 処理 | `@react-navigation/core 7.17.5 → 7.25.1`。監査に挙がった `query-string 7.1.3` と `decode-uri-component 0.2.2` の依存経路は解消した。 [decode-uri-component](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) |

## 残る指摘と暫定対応

| 依存と重大度 | 影響範囲・修正版・利用経路 |
| --- | --- |
| `zod 3.25.76`（High） | `<4.6.6`。修正版 `4.6.6`。Expo CLI が利用し、該当する検証に極端に大きなコレクションが渡るとメモリ消費の影響があり得る。CLI は `^3.25.76` を指定。 [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| `glob 13.0.7`（Moderate） | `13.0.7` で別の指摘が解消した。残る二つの影響範囲は `>=13.0.5 <=14.0.5` と `<=14.0.5`、修正版 `14.0.6`。Expo CLI・設定・ビルドのパターン処理に入り、特定の除外パターンやパス条件で影響する。 [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c)・[GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| `minimatch 10.2.6`（Moderate） | `>=7.0.0 <11.0.1` と `>=7.4.0 <=11.0.7`。両方の修正を含む版は `11.0.8`。Expo fingerprint と `glob` が使い、該当する最適化やエスケープ処理と入力の組み合わせで影響する。 [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)・[GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| `image-size 1.2.1`（High） | `>=1.2.0 <=2.0.2` と `>=0.6.3 <=2.0.2`。修正版 `2.0.3`。Metro が画像アセットを解析する経路で、該当形式の不正な画像を解析すると開発処理が停止し得る。 [GHSA-5p2g-fcmc-qvqq](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq)・[GHSA-w3rx-r6r6-pgpr](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr) |

監査の残り 3 件は、上記を参照する `expo`、`@expo/cli`、`@expo/fingerprint` の依存経路。現行 Expo の許容範囲を越える依存の強制差し替えや、npm が提案した Expo `52.0.49` へのダウングレードは採用していない。未解決の間は、開発サーバーをローカル用途に限定し、出所の確認できる設定と画像を使う。Expo / Metro の対応版へ移行する場合は実機と Web ビルドを確認する。現行のサウナ記録入力から各ライブラリの該当処理へ到達するかは実機・公開環境では未確認。

## 検証結果

対象は PC-1、上記 `main` を起点とする `issue#1-20261211-security` の作業差分。Node.js `24.24.0` / npm `11.21.3` の一時環境を使用した結果を以下に示す。

| コマンド・範囲 | 結果 |
| --- | --- |
| `npm ci --no-audit --no-fund` | PASS。更新後のロックファイルから 494 パッケージをインストール。キャッシュは書き込み可能な一時フォルダを使用。 |
| `npm audit --json`、`npm audit --omit=dev --json` | 指摘あり（終了コード 1）。それぞれ 7 件、Critical 0 件。 |
| `npm run typecheck` | PASS。TypeScript エラー 0 件。 |
| `npm test` | 通常権限で 3 件 PASS。サンドボックス内の初回実行では `tsx` が Windows ユーザー情報を取得できずテスト開始前に失敗。 |
| `npm run start -- --localhost --port 18131` | Metro が起動待機まで進んだ。React Native DevTools はキャッシュへのアクセス拒否でフォールバックに切り替わった。実機接続とアプリ画面の動作は未確認。 |
| `git diff --check` | PASS。 |

lint、build、E2E の専用スクリプトは `package.json` にない。ブラウザ、スマートフォン実機、CI、公開環境、PC-2、PC-3 および脆弱性の攻撃再現は未実施。

[PC-1 の環境記録](manual-test-environment.md)

## 2026-12-12 の PR #2 追加対応

14:23 JST 頃に PR #2 の先頭コミット `22ff58da2c2af598b232572445677cff5b581d5e` とローカルの一致を確認し、未解決だった PC-1 の標準 Node.js、npm 監査の 7 件、画面遷移を検証した。対象は PC-1 上の作業差分。 [PR #2](https://github.com/deyama-it/sauna_itta/pull/2)

PC-1 は公式 Windows x64 MSI で Node.js `24.22.1 → 24.24.0` に更新した。公式チェックサムと MSI の SHA-256 が一致し、インストーラーの終了コードは 0。更新後に通常の PowerShell で `C:\Program Files\nodejs\node.exe` の `24.24.0` と `C:\Program Files\nodejs\npm.cmd` の `12.2.1` を確認した。 [Node.js 12 月セキュリティ告知](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases)・[公式チェックサム](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt)

| 対応 | 結果 |
| --- | --- |
| Expo SDK 56 → 58、React Native `0.85.3 → 0.88.2` | Expo `58.1.3` の対応表に合わせて React、React の型定義、ステータスバー、セーフエリア、画面管理の依存を更新。Expo CLI `58.1.25` と Expo が使う Metro `0.88.2` への移行で、`zod`、`glob`、`image-size` の該当依存経路が解消した。 [Expo SDK 58](https://expo.dev/changelog/sdk-58) |
| `@expo/fingerprint` の `minimatch` のみ `11.0.12` に指定 | SDK 58 の標準構成で残った Moderate 3 件は、`minimatch` への指摘と、それが伝播した `@expo/fingerprint`、`expo`。上流指定の `^10.2.6` を超えるため、対象を絞って修正版を指定し、Android・iOS 向けに依存関係からビルド構成を識別するフィンガープリントを生成した。`minimatch` のライセンスは BlueOak-1.0.0。Expo が修正済みの版を標準にした時点で、この指定は削除候補とする。 [minimatch 変更履歴](https://github.com/isaacs/minimatch/blob/v11.0.12/changelog.md) |

| 検証 | 結果 |
| --- | --- |
| `npm ci --no-audit --no-fund`、`git diff --check` | 一時フォルダで最終ロックファイルから 502 パッケージを再現。差分の空白エラーは 0 件。 |
| `npm audit`、`npm audit --omit=dev` | 両方とも 7 件 → 0 件。npm レジストリで取得した監査結果。 |
| `npm run typecheck`、`npm test`、Expo CLI の `install --check` | 型エラー 0 件、投稿文テスト 3 件成功、Expo の対応バージョンチェック成功。Windows のサンドボックス内で失敗したテストは通常権限で再実行した。 |
| Expo CLI の `export --platform android --platform ios --max-workers 2` | 検証用コピーで Android・iOS の Hermes バイトコード出力に成功。 |
| Expo CLI の `export --platform web --max-workers 2` と Chrome `158.0.8127.109` | Web 用依存を追加した一時コピーでビルド成功。ホーム → 新規入力 → 必須エラー → 保存・詳細 → 編集・詳細 → 再読み込み後に一覧から詳細、を架空データで確認した。 |

スマートフォン実機での起動・画面遷移・削除・OS の共有画面、PC-2、PC-3、CI、公開環境、攻撃再現は未確認。Web 用依存はブラウザ検証の一時環境で使用した。

### 追加差分の再検証（2026-12-12 14:29〜14:31 JST）

PC-1 の通常 PATH で Node.js `24.24.0`、npm `12.2.1`、Git `2.56.1.windows.2`、GitHub CLI `2.106.1` のバージョンと実行パスを再確認した。React Native `0.88.2` と Expo が使う Metro `0.88.2` の Node.js 24 系要件は `^24.3.0` で、実測値は範囲内。[Node.js 24.24.0 のリリース](https://nodejs.org/en/blog/release/v24.24.0)

対象は PR #2 の `22ff58d` に対するローカルの追加差分。Copilot のレビューは `22ff58d` 時点の通常 PATH の Node.js、依存監査の High 4 件、画面遷移の検証範囲を指摘している。Node.js と監査の現行結果は上記のとおり。画面遷移は上記の Chrome の記録までで、実機確認は未実施。[Copilot レビュー](https://github.com/deyama-it/sauna_itta/pull/2#pullrequestreview-6300298753)

| 確認 | 結果 |
| --- | --- |
| `npm ci --no-audit --no-fund` | PASS。`package.json` と `package-lock.json` の SHA-256 が作業ツリーと一致する一時コピーで 502 パッケージをインストール。npm 12 が `esbuild` のインストールスクリプトを許可設定により実行しなかった旨の警告は出たが、テストとバンドル生成は成功した。 |
| `npm audit`、`npm audit --omit=dev` | PASS。作業ツリーとクリーンインストール先で各 0 件、終了コードは各 0。npm レジストリが今回返した指摘の件数。 |
| `npm run typecheck`、`npm test`、`expo install --check` | PASS。型エラー 0 件、投稿文テスト 3 件成功、Expo 対応バージョンの不一致 0 件。テストは通常権限で実行。 |
| `expo export --platform android --platform ios --max-workers 2`、`@expo/fingerprint` の `fingerprint:generate --platform` | PASS。検証用コピーで両 OS の `.hbc` とフィンガープリントを生成。Hermes コンパイラを起動するためエクスポートは通常権限で実行。 |
