# Phase 4.4.1 ASSET RESILIENCE UPDATE — 検証記録

基準: 9cb6b3a4a063402322c072b36d8668daa097a1e6。mainの後続変更を保持して段階コミット。画像・音源そのもの・戦闘エンジン・ボス設定・探索生成・アイテム・報酬・メダルの仕様変更なし。

## 実装
- boss-assets.js: 共通画像ローダー。初回＋3再試行（4.5秒/試行、500/1000/2000ms＋ジッター）、画像6/音声2のキュー、低優先度先読み、同一URL進行中Promise共有、バージョン保持キャッシュバスト、96MiB目安の画像LRU、URLメタデータの再利用、AudioContextごとのデコード済み音声Promise、音声失敗時の再試行・中断。
- game.js: デコード済み画像からGPUテクスチャ登録。同系統壁床または簡易テクスチャ、扉・宝箱・商店等の代替。初期最大25秒待機、GPU登録再試行UI、メニューから素材復旧。雑魚・謎解き・ボス素材の先読み。状態リセットを行わない。
- boss-debug.js: 戦闘エンジン準備のみで開始可能。色/形/文字付きSVG代替ノーツ・パッド、名前付き画像代替、既存VFXフォールバック。画像/音声待ちで開始を塞がない。手動復旧とonline時の再取得。
- audio.js, boss-se.js, boss-overdrive-music.js: 共通デコード再試行、失敗prepareの再実行、音声の非同期復帰。既存音量/形式切替/旧曲フォールバック維持。
- title.js: 探索基本素材の先読み、スクリプト取得失敗時の画面内再試行。
- index.html, boss-debug.html: キャッシュバージョン更新。既存冒険中タブの強制更新なし。

## 実行済み（2026-12-02）
GitHub connectorで最新コードを取得し、JS実行環境でテストファイルのテスト本体を実行。ローカルNode CLIそのものではない。
- tests/phase44.test.cjs: 597 + 68 = 665 assertions PASS（9戦闘設定・全リセット分岐）。
- tests/boss-assets.test.cjs: 16 PASS（既存の3試行テストを明示設定で維持。正常、初回失敗、恒久失敗、無応答、重複、再取得）。
- tests/asset-resilience.test.cjs: 13 PASS（初回paw失敗、恒久wall失敗、4試行、待機間隔、バージョン保持、画像実体、6同時上限、LRU、重複排除、SVG代替、音声デコード再試行、コンテキスト分離、音声2上限）。
- 変更JS/CJSの構文検査 PASS。

ローカルで再現するコマンド:
```sh
node tests/phase44.test.cjs
node tests/boss-assets.test.cjs
node tests/asset-resilience.test.cjs
```

## 実ブラウザ障害注入テスト（追加、未実行）
```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/asset-resilience.browser.cjs
```
実ゲームをローカルHTTP配信し、Playwrightでpaw初回失敗、全画像/音声遮断、9ボス設定、PC・スマホ相当縦横、代替ノーツ、探索の初期表示/旋回を確認するテストを追加。Chromiumは存在するが、この作業環境ではGitHubのDNS解決/clone不可のため、チェックアウト一式をブラウザに配信して実行できていない。テストスクリプトの構文のみ確認済み。

## 未検証・残作業
- 実機の勝敗成立、全ボスの個別素材欠落と戦闘途中のerror、実際の中ボス/商店/謎解き操作、統合iframe撤退/再入場、長時間低速通信、音声復旧とミュートの実聴、GitHub Pages配信は未検証。
- DOMの既存直接srcはerror捕捉と再取得で対応する段階移行。ブラウザが開始するすべてのネイティブ画像リクエストやMedia要素の通信を共通キューで制御するわけではない。LRUは共通画像キャッシュの目安であり、GPU/DOM/音声を含む総メモリ上限ではない。
- WebGLのコンテキスト喪失・シェーダー初期化失敗からの完全な復元、必須スクリプト全体の障害、永続オートセーブは未対応。初期テクスチャ登録は画面内再試行可。Phase 5で永続保存を実装予定。F5で冒険を復元できるとは保証しない。
- 正常素材の見た目/操作感を実機確認してからオープンベータ公開判定を行う。
