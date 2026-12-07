# 英語道場 MVP〜全段階 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 30/60/90/5分メニューで回す英語学習PWAを、段階ごとにビルド・動作確認しながら作る。
**Architecture:** Vite+React+TS の静的SPA。ロジック（SRS・メニュー・XP・判定・API制御）は `src/lib/` の純粋関数にして Vitest で検証。画面は `src/features/*`。データは `src/data/*.json`。
**Tech Stack:** Vite, React 18, TypeScript, vite-plugin-pwa, idb-keyval, Vitest, Playwright（動作確認）
**Spec:** docs/superpowers/specs/2026-12-07-eigo-dojo-design.md

## Global Constraints
- 日本語UI、ボタン最小高さ 52px、1画面1タスク、主要操作は画面下半分。
- 外部送信は LanguageTool（ボタン押下時のみ、間隔≥3.5秒）と Gemini（キーがある時のみ）だけ。
- localStorage / IndexedDB アクセスはすべて try/catch。失敗してもアプリは動く。
- 教材はすべてオリジナル。動画・字幕は同梱しない。
- `base: './'`（GitHub Pages のサブパスで動く）、ハッシュルーティング。

## Review Focus
- SpeechRecognition / MediaRecorder 非対応ブラウザ（iOS Safari の一部・Firefox）→ 案内表示、他機能は使える。
- 保存領域が使えない（プライベートブラウズ）→ メモリ上で動作継続、警告のみ。
- 日付またぎ・数日空けた後の連続日数（前日学習なら+1、空いたら1にリセット）。
- 読み込みJSONが壊れている → 既存データを壊さずエラー表示。
- LanguageTool/Gemini の 429・ネット切断 → 日本語メッセージ、Gemini は L1 へ自動切替。

---

### Task 1: 雛形・PWA・保存層
**Files:** package.json, vite.config.ts, index.html, src/main.tsx, src/App.tsx, src/lib/storage.ts, src/lib/profile.ts, CLAUDE.md
- Produces: `loadProfile(): Profile`, `saveProfile(p)`, `kv.get/set`（IndexedDB, 失敗時メモリ）
- [ ] npm create / 依存追加 → `npm run build` 成功
- [ ] commit

### Task 2: 間隔反復（SM-2 簡易）
**Files:** src/lib/srs.ts, src/lib/srs.test.ts
- Produces: `type Grade = 0|1|2|3`（again/hard/good/easy）, `review(card: Card|undefined, grade, now: Date): Card`, `dueCards(keys, cards, now)`
- Tests: again→interval 0（10分後）・lapses+1、good 初回→1日、2回目→3日、以降 interval*ease、easy は *1.3 追加、hard は *1.2、ease 下限 1.3。
- [ ] テスト→実装→PASS→commit

### Task 3: 連続日数・XP・段位・メニュー
**Files:** src/lib/progress.ts(+test), src/lib/menu.ts(+test)
- Produces: `recordStudy(p, minutes, today)`, `rankOf(xp)`, `buildMenu(course: 5|30|60|90, hasVideo): Block[]`
- Tests: 前日→streak+1、同日→不変、2日空き→1。buildMenu(30) = vocab10/phrase10/listen10。
- [ ] テスト→実装→PASS→commit

### Task 4: 教材データ（単語300・定型文150・型30・耳トレ40・音の変化10）
- [ ] JSON作成、件数とid重複をテストで検証→commit

### Task 5: 画面（ホーム・メニュー実行・単語・定型文・耳トレ・診断・設定）＝MVP
- 判定 `matchWords(target, spoken): {rate, missed[]}`（src/lib/match.ts, テストあり）
- [ ] build ＋ Playwright でモバイル表示の確認→commit・push

### Task 6: 文章の型・AI添削（L1→L2）
- `src/lib/languagetool.ts`（間隔制御・エラー文言テスト）、`src/lib/gemini.ts`（429→quota エラー）
- [ ] build＋確認→commit

### Task 7: 動画・グラフ・振り返り・60/90分・Pages 公開ワークフロー
- [ ] build＋確認→commit→公開手順を README に
