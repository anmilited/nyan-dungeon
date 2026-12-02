# Phase 4.4.2 boss start hotfix — 2026-12-03 JST

基準: 3efd0b3c3d200a14a2591b6ac2fd55a4321e9cce

## 原因
本編の開始ボタンが submit で、form.onsubmit の前にHTMLの制約検証が走る。非表示のデバッグ欄も検証対象。ふつうの speed=2182 (min=600, step=50) と density=.625 (min=.25, step=.05) は stepMismatch。その他の難易度にも同種の不整合が存在。素材準備完了でも開始ハンドラが呼ばれない。

実Chromiumで同じフォーム構造・数値を使用した最小再現を実行し、クリック後の開始呼出し0、speed/density双方stepMismatch=trueを確認。開始をtype=buttonの直接clickに変更して呼び出されることを確認。これは製品全体の実ブラウザ試験ではない。

## 修正
- 本編開始ボタンはtype=button、直接click。統合戦闘ではhiddenデバッグ欄の制約検証を経由しない。form.noValidateも統合時に設定。
- デバッグ単体の数値欄は範囲検証を維持しつつ、ボス定義の正確なspeed/density/conflict/rainを入力可能にする(step=any)。
- ホストへの開始登録は初期化の後へ移動し、接続拒否時は準備画面に理由を表示。
- ゲーム・iframeのバージョン更新。ボス設定、戦闘エンジン、素材管理、予測処理、探索状態管理は変更しない。

## 検証
- 変更JS/CJS構文検査: PASS。
- 全9ボスの旧入力刻み幅照合: [{"mode":"easy","invalid":[]},{"mode":"normal","invalid":["speed","density"]},{"mode":"hard","invalid":["speed"]},{"mode":"demon","invalid":[]},{"mode":"hard_slime","invalid":["density","rain"]},{"mode":"hard_golem","invalid":["density","rain"]},{"mode":"demon_slime","invalid":["speed","density"]},{"mode":"demon_golem","invalid":["speed","density"]},{"mode":"demon_dragon","invalid":["speed","rain"]}]。
- 実ブラウザ障害注入ハーネスに全9モードの統合iframe開始（意図的なhidden stepMismatch、開始登録、カウントダウン後の操作有効化）を追加。製品ブラウザ試験は未実行。
- GitHub Pages配信とユーザー実機での確認は未実施。現在の冒険のF5は避けること。既存iframeには修正が即時適用されない。
