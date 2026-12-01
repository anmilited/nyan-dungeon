 # Phase 3 開発記録
3A: イベント配置コア。4800階層の必須経路・ヒント到達性を検証。段階コミット中。

3B: six puzzle generators, 2,880 generated instances validated. 3C/D: items, traps, HP, inventory, equipment, UI connected. Optional visual assets expected in assets/phase3/; when missing, sealed doors reuse current wood art, map uses text labels, missing image nodes are hidden. Original art ZIP prepared separately; binary upload pending. Existing title, controls, map zoom and stair timing retained. Phase4/5 not started. Real-device visual and interaction testing remains required.

統合模擬テスト（WebGL・DOMスタブ、Phase3画像なし）：起動成功、封印扉衝突、誤答拒否、正答解錠、宝箱二重取得防止、装備、罠ダメージと一度限りの作動、階層往復後の開封済み維持を確認。光パズルは回転バリエーション、重量パズルは高難度で石柱を追加し、再度6種×120シード×4難度＝2880問の正解存在確認。実機の画質・タップ操作・難易度所要時間は未検証。
