# 英語道場（eigo-dojo）— 開発メモ

英語初心者の日本人社会人が、1日30〜90分（忙しい日は5分）で「聞ける・覚える・話せる」を伸ばすPWA。
設計書：`docs/superpowers/specs/2026-12-07-eigo-dojo-design.md`

## コマンド
```bash
npm install
npm run dev      # 開発サーバー
npm test         # ロジックのテスト（Vitest）
npm run build    # 型チェック＋本番ビルド（dist/）
```

## 学習原則（機能を足すときの判断基準）
1. **理解可能なインプット**：短く・ゆっくり・やさしい素材から。正答率（直近7日、単語＋定型文で30問以上）が85%以上でレベルを上げ、60%未満で下げる（`lib/queue.ts adaptLevel`）。
2. **間隔反復＋想起**：SM-2 簡易版（`lib/srs.ts`）。もう一回=10分後、難しい/OK/簡単で間隔を伸ばす。「答えを見る」前に必ず思い出させる。
3. **高頻度語から**：単語は `rank` 順に新出。レベルが高い人は基本語を後回し（初級は61位から、初中級は121位から）。
4. **チャンク**：単語には必ずチャンク例文。定型文は丸ごと言う。
5. **音から**：シャドーイング7段階。入門は①〜③で完了できる。
6. **同じ素材を繰り返す**：素材ごとの練習回数（`playCounts`）を表示し、5〜10回を目安に、練習途中の素材を優先して出す。
7. **続く仕組み**：5分でも連続日数が続く。完璧より回転数（6割で次へ）。録音で成長を見える化。

## 構成
- `src/data/*.json` 教材（すべてオリジナル）。型は `src/data/index.ts`。追加するときは id を重複させない（`data.test.ts` が検査）。
  - words.json：`{id, word, pos, meaning, chunk, chunkJa, rank, level}`
  - phrases.json：`{id, scene, level, ja, en, slot?}` — slot は入れ替えドリル用（`en`/`ja` が文中に含まれること）
  - idioms.json（熟語）：`{id, en, ja, example, exampleJa, level}` — 穴埋めは例文に `en` がそのまま含まれるときだけ出る
  - grammar.json（文法4択）：`{id, level, topic, q, choices, ja, explain}` — `q` に `___` を1つ、`choices[0]` が正解（表示時にシャッフル）
  - patterns.json / listening.json / soundLessons.json
- `src/lib/` 画面に依存しない純粋なロジック（テストあり）。storage / srs / progress / menu / queue / match / speech / recorder / run / languagetool / gemini / video
- `src/store.tsx` アプリ全体の状態（プロフィール・カード・学習ログ・追加単語・練習回数）と保存
- `src/features/` 画面。モード画面は `embedded` を受け取り、今日のメニュー（`Run.tsx`）の中にも埋め込める
- クイズ（`#/quiz?k=word|idiom|phrase|grammar|mix`）：問題は `lib/quiz.ts` の `buildQuiz` が作る（乱数を渡せるのでテストで固定できる）。SRSキーは `word:` `idiom:` `phrase:` `grammar:`。正解=grade 2、不正解=grade 0。自己ベストは `playCounts['best:quiz:<k>']`。
- 音なしモード（`settings.silent`）：自動の読み上げは必ず `autoSpeak()` を使う（`speak()` は▶ボタンなど明示操作のときだけ）。今日のメニューの耳トレ・動画は `quiz` ブロックに置きかわり、発音チェックは自己判定になる。
- ルーティングはハッシュ（`#/vocab` など）。GitHub Pages のサブパスで動くよう `base: './'`

## 保存
- localStorage：`profile`（設定・Geminiキー含む）、`run`（今日のメニューの進み具合）、`videos`
- IndexedDB（idb-keyval）：`cards`、`logs`（日付×モードで1件に集計）、`userWords`、`playCounts`、`recIndex`、`rec:<id>`（録音Blob）
- どちらも失敗時はメモリで動作を続け、ホームに警告を出す。
- バックアップ（JSON書き出し）には録音とGeminiキーを含めない。

## 外部通信のルール
- LanguageTool（api.languagetool.org）：「添削する」ボタンを押したときだけ。3.5秒以上の間隔（1分20回以下）。
- Gemini：ユーザーが設定でキーを入れたときだけ。429 は「今日の無料枠を使い切りました」→ LanguageTool に自動で切り替える。
- キーはコード・リポジトリに書かない。音声認識・読み上げはブラウザ内蔵のみ（有料APIは使わない）。
- 動画・字幕は同梱しない（ユーザーが貼ったURL・テキストのみ扱う）。

## UI
- 日本語、スマホ縦画面、ボタン高さ52px以上、1画面1タスク、主要ボタンは下側。
- 音声認識・録音の非対応ブラウザでは案内を出し、自己判定で続けられるようにする。
