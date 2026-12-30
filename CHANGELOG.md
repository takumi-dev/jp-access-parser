# Changelog / 変更履歴

## 0.1.1

- Improve parsing of explicit railway labels with quoted station names without a trailing 駅, including parentheses, full-width characters, and station names containing 駅.
- Preserve separate routes and multiple timed bus legs; unknown text remains available for review.
- Support CommonJS `require()` alongside existing ESM imports. The public API and result types remain unchanged.
- Refresh the browser demo and direct npm installation instructions.

日本語:

- 「駅」の省略、括弧・全角表記、駅名内部の「駅」を含む明示的な鉄道案内の解析を改善。
- 複数の経路やバス区間を分けて保持し、解析できない内容は確認できるように残す。
- 従来のESMに加えてCommonJSの `require()` に対応。公開APIと結果の型は変更なし。
- ブラウザデモとnpmからのインストール手順を更新。

## 0.1.0

- Initial release / 初回公開。
