# 手動確認環境

## PC-1

- 確認日 2026-12-11（JST）。作業開始時にユーザーが PC-1 と回答。
- OS は Windows x64、ビルド `10.0.26300.0`。OS の更新適用状況と端末機種は未確認。

| ツール | 通常の PATH での実測値 | 実行パス |
| --- | --- | --- |
| Node.js | `24.22.1` | `C:\Program Files\nodejs\node.exe` |
| npm | `12.2.1` | `C:\Program Files\nodejs\npm.cmd` |
| Git for Windows | `2.56.1.windows.2` | `C:\Program Files\Git\cmd\git.exe` |
| GitHub CLI | `2.106.1` | `C:\Program Files\GitHub CLI\gh.exe` |

今回のリポジトリ検証では、公式 ZIP の SHA-256 を照合した Node.js `24.24.0` と同梱 npm `11.21.3` を一時的に使用した。実行パスは PC-1 の一時フォルダ配下の `sauna-itta-node-24.24.0\node-v24.24.0-win-x64\node.exe` と `npm.cmd`。通常の PATH の再測定は個別記録を参照。

[Issue #1 の脆弱性調査と検証結果](security-issue-1-20261211.md)

PC-2、PC-3、CI、公開環境、スマートフォン実機は今回未確認。
