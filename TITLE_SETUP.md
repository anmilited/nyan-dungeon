# Phase 1 タイトル追加・運用メモ

タイトル画面は index.html / title.css / title.js に分離。game.js / style.css は変更なし。
扉絵は提供された PNG を WebP に変換した assets/title_portrait.webp と assets/title_landscape.webp を使用する。
**画像2枚は別途 assets/ にアップロードが必要。** 画像欠損時は装飾ロゴと開始ボタンを表示し、探索を開始できる。
開始前は game を inert にし、300ms フェードの後 game.js を一度だけ挿入する。画面回転は picture/CSS による切り替えのみ。セーブ、難易度、BGM、Firebase、Phase 2 は未変更。
実機での描画・タイトルの縦横表示・長押しと開始遷移は要確認。
