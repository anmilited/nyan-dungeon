# にゃんジョン！！ Phase 5 ポータル連携依頼

## 最新共通規格との照合
取得済み: GAME_INTEGRATION.md v0.3 / SPECTATE_INTEGRATION.md v0.4、portal-sdk.js、spectate-sdk.js。ゲームID dungeon は現時点のカタログ/観戦許可リストに未登録。既存ポータル・Firebaseは変更していません。以下をポータル開発室で実装し、ルールをFirebaseコンソールで公開してください。

## ゲーム登録
- game: dungeon
- title: にゃんジョン！！
- path: nyan-dungeon
- URL: https://anmilited.github.io/nyan-dungeon/
- ranking metric: reach / 最高到達難易度・階層 / 最大値（type:max）
- 受付値は101〜103、201〜205、301〜310、401〜430の整数のみ。カタログ min:101,max:430 に加え、DBルールで範囲の隙間も拒否する。
- 表示: 101=びぎにゃー B1F、205=ふつう B5F、310=むずかしい B10F、430=魔王 B30F。数値ではなく難易度名＋階。降順、同値同順位。最終討伐による加点なし。
- 送信時点: 新規冒険B1到達、階移動、再開時の未送信最高到達。解放だけでは加点しない。ゲーム側のUID固定・最高値ローカル記録・安定ID（runId-reach-value）・再送を実装済み。サーバーは最大値で集計し古い端末値で下げない。履歴保存先は rankingEvents/dungeon/reach/{uid}/{resultId}、従来と同じ本人ルール/不変イベント。
- ポータルのランキングカタログ（ranking-catalog.js）、ゲーム選択・カード・リンク、順位表示の同値処理、database.rules.jsonの指標許可、GAME_INTEGRATION.mdの表を追加。既存ゲームの値域・集計を変更しない。

## 観戦
- spectate-sdk.js の LIVE_GAMES に dungeon:{title:'にゃんジョン！！',path:'nyan-dungeon'} を追加。観戦リンクはルートURLの ?watch=<session>&host=<uid> を維持。ゲームは watch.html へ分岐。
- liveSessions/liveFrames/liveViewers の既存ゲーム許可リスト・公開者のみ書込/登録者のみ読取ルールへ dungeon を追加。管理者/プレイヤー認証を変更しない。16,000文字上限と1秒送信制御、20秒heartbeat、90秒期限を維持。
- mode: びぎにゃー/ふつう/むずかしい/魔王、detail: B<n>F または B<n>F ボス戦。
- 公開初期OFF。game側で本人の明示操作、同一UID、遅延開始の終了処理、read-only viewerを実装。秘密ID/乱数/全階層/未発見の秘密/謎解き解答/所持品は送らない。
- 公開フレームversion=1。explore: mode,level,total,hp,maxHp,x,z,dir,width,height,cells:[[x,z]],events:[{x,z,kind}],encounter:nullまたはtype,name。boss: mode,level,total,boss,hp,maxHp,bossHP,maxBoss,bars,phase,time,combo,gauge,berserk,notes:[{kind,lane,at,lead}],last:nullまたはtype,grade,kind,time,damage,healed。詳細スキーマは phase5-portal.js。SDK側でも可能なら許可フィールドの再抽出を行う。
- SPECTATE_INTEGRATION.mdの対象一覧・フレーム表へ追加。既存ゲームの観戦を維持。
- 登録、ランキング同値、再送、ポータル観戦広場掲載、別UIDの観戦、停止、期限切れ、ルール公開後の実接続を確認。

## 公開手順
1. ポータル側コードを更新・コミット。
2. 更新した database.rules.json をFirebaseコンソールへ公開。
3. Pages両側の反映を確認。
4. 登録済みの別ブラウザ2つで最高到達記録・観戦ON/OFFを確認。
5. ゲストおよびアカウント変更・通信断時に通常冒険が継続することを確認。

連携以外のゲームバランス・冒険セーブはポータルから操作しない。無料枠の実測は別途行う。
