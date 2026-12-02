# OVERDRIVE BGM UPDATE
基準 c98599f596d47fef82a99304c6d3b8313681752a。添付ZIP内 NYAN_DUNGEON_OVERDRIVE_BGM_SPEC.md に基づく独立 boss-debug.html?v=od2。
## 実装
- 3曲のAudioBuffer事前fetch/decode、AudioContext.currentTime基準の12秒先までの予約、250msポンプ。初回1→2→3→1循環、equal-power sin/cos、4秒初期値（次戦闘から1–8秒調整）。各Source使い捨て、seq単位の重複防止、デコード長を利用。旧通常BGMフォールバック、既存バーサーカー音源を無加工使用（OGG優先/MP3代替）。
- 音量測定 -13.0/-12.1/-11.3 LUFS、true peak -1.4/-1.2/-.4 dBFS。曲別補正0/-0.9/-1.7dB、共通ヘッドルーム0.75。原本変更なし。3接続のオフライン4秒ミックスサンプルピーク -4.17/-7.34/-5.73 dBFS、100ms最小RMS -25.34/-29.70/-28.59 dBFS。実聴・真の再生環境は未検証。
- 停止時に再生位置を保持して全予約/Sourceを破棄、再開時に両曲のオフセットと途中のフェード曲線を再構築。専用Contextを停止時にsuspendする代わりに、非同期競合回避のため即時破棄・再構成方式を採用。SEは従来Audio。バーサク導入時に通常予約を取消し、再生中の曲を0.5秒フェードアウトし専用曲にフェードイン。旧音源HTML Audioへの最終フォールバック時は即時切替。勝敗/退出/再戦停止、再戦1から、既存音量設定キーと互換のBGM/SEスライダー/個別/全ミュート。ライトの拍発光は支配的な曲の位置を使用、既存通常144 BPMの設定値は暫定維持（新曲の個別実BPM未計測）。ゲーム時計/譜面と独立。
## 検証と残作業
- 等電力/曲順2周127チェック、AudioContext/AudioParam模擬3517チェック（2周超、空白/重複予約、クロスフェード途中の停止復帰、ミュート、バーサク、再戦、ロード失敗）。オフラインPCM解析は実原本使用。実ブラウザ・実機聴感は未確認。
- **音源3ファイルのバイナリ転送は未完了**。ZIPの assets/audio/overdrive/ 以下の MP3 3個をGitHub同パスに登録すること。原本Git blob SHA: 01=9fed6e9b4bdde10e043ad96e7ac6fa72384353a4、02=21e10af343c5aecc6779891e176c64b3be3260f0、03=bcdbfbe73d1e5a72f0a099223329789b6d2984cc。登録前は旧通常曲へフォールバック。公開Pages反映・iPhone Safari/PC Chromeで2周実聴、音量差/拍同期の確認が必要。
- 本編・戦闘エンジン・画像・光・振動・難易度・旧BGM/SE未変更。既存変更はboss-debug.js/htmlのみ。新規boss-overdrive-music.js、playlist.json、本記録。
