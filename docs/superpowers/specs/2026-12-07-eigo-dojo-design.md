# 英語道場（eigo-dojo）設計書

## 目的
英語初心者（中学英語があやふや）の日本人社会人が、1日30〜90分（忙しい日は5分）で
「聞ける・覚える・話せる」を伸ばす。ゲーム感覚で毎日続けられることが最優先。
スマホ縦画面メイン、完全無料、サーバー不要（GitHub Pages で公開）。

## ゴール / 非ゴール / アンチゴール
- ゴール：毎日開く理由がある（連続日数・XP・段位）。時間を選ぶだけでメニューが組まれる。音から入り、チャンクで覚え、間隔反復で定着。
- 非ゴール：ユーザー登録、サーバー同期、有料API、動画・字幕の同梱。
- アンチゴール：難しすぎて続かない／完璧主義を強いる（6割で次へ）／ネット・APIが無いと動かない／個人情報やキーの外部保存。

## 学習原則（実装の判断基準）
1. 理解可能なインプット：短く・ゆっくり・やさしい素材から。正答率で自動的にレベル調整（直近の正答率 85%以上で上げ、60%未満で下げる）。
2. 間隔反復＋想起：SM-2 簡易版。評価 again/hard/good/easy。
3. 高頻度語から：頻度順位（rank）の小さい順に新出。
4. チャンク：単語は必ずチャンク例文とセット。
5. 音から：シャドーイング7段階。初心者は①〜③を手厚く。
6. 同じ素材の反復：素材ごとに練習回数を記録し、5〜10回を目安に表示。
7. 続く仕組み：5分でも連続日数が続く。録音で成長が見える。

## 構成（承認済み）
- 置き場所：新規リポジトリ `kouske0517-alt/eigo-dojo`、GitHub Pages で公開。
- 技術：Vite + React + TypeScript、PWA（vite-plugin-pwa）、ハッシュルーティング（Pages でも404にならない）。
- 保存：IndexedDB（録音Blob・学習記録）＋ localStorage（設定・Geminiキー）。すべて try/catch。JSON書き出し・読み込み。

### 画面
```
[ホーム] 連続日数・XP・段位 ／ 30・60・90分・5分だけ ／ 今日の続き
  └ メニュー実行：ブロック毎タイマー → 結果（XP）
[学ぶ] ①耳トレ ②単語 ③定型文 ④文章の型 ⑤海外動画 ⑥AI添削
[記録] 週グラフ ／ 週の振り返り ／ 録音の聴き比べ
[設定] 診断やり直し ／ Geminiキー ／ 書き出し・読み込み ／ 音声速度
初回のみ：レベル診断 → 入門(0)/初級(1)/初中級(2)
```

### メニュー
- 5分：単語復習5分
- 30分：単語10 → 定型文10 → 耳トレ10
- 60分：30分 ＋ 文章の型15 ＋ 動画15
- 90分：60分 ＋ 精聴・シャドーイング20 ＋ AI添削英作文10
- 各ブロックはタイマー付き。中断しても「今日の続き」から再開（進捗は保存）。
- 動画素材が未登録なら動画ブロックは耳トレで代替。

### データ（教材 JSON、`src/data/`）
- words.json（300）: `{id, word, meaning, pos, rank, level, chunk, chunkJa}`
- phrases.json（150）: `{id, scene, ja, en, hint, choices[], slots?: {target, options[]}, level}`
- patterns.json（30）: `{id, name, form, explain, examples[{en, ja}], level}`
- listening.json（40）: `{id, level, en, ja, focus}`
- soundLessons.json（10）: `{id, type, title, explain, examples[{en, note}]}`
- placement は words/listening から出題。

### 学習記録（IndexedDB）
- cards: `{key: "word:w001" | "phrase:p001", ease, interval, due, reps, lapses, last}`
- logs: `{date, mode, minutes, correct, total, matchRate?}`
- recordings: `{id, itemId, date, blob, mime}`
- videos: `{id, url, title, transcript, sentences[], views}`
- materialCounts: 素材ごとの練習回数
- profile（localStorage）: `{level, xp, streak, lastStudyDate, settings}`

## AI添削
- レベル1：LanguageTool 公開API。ボタン押下時のみ送信、最短3.5秒間隔（1分20回以下）、エラーは日本語。
- レベル2：Gemini（ユーザーのキーがある時のみ）。429 → 「今日の無料枠を使い切りました」→ レベル1に自動切替。個人情報を入れない注意書き。
- いずれも失敗してもアプリは動く。

## 判断を任された点（ビルダー判断）
- 教材はすべて自作。NGSL は並び順の参考のみ。
- グラフは SVG 自作（依存を減らす）。
- 発音判定はブラウザの SpeechRecognition のみ。非対応時は案内を出して他機能は利用可。
