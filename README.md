# B·Tr · 流体マスク遷移

> 波打つ液体カーテンが下から立ち上がって画面を覆い、覆い切った裏で作品を差し替え、引いて新作品が現れるギャラリー遷移。覆う色は次作品の色で、新しい色が流れ込んで沈静化するよう見える。横に払うと液体が指についてくる。カーテン通過後にキャプション（作品名・カテゴリ・年・説明）が立ち上がり、サムネイルで直接ジャンプもできる。WebGL なし。

> デモは架空フォトグラファー/スタジオの作品ギャラリー（Tidal Drift / Ember Fields / Moss Protocol / Noct Suite）として実装。ケーススタディや写真シリーズの閲覧に使える実用構成。

**Live demo**: https://torifo.github.io/animation-fluid-mask/

![動きの見本](./preview.gif)

## 概要

| 項目 | 内容 |
|---|---|
| ジャンル | B · 流体・有機 |
| 用途 | Tr · ページ遷移 |
| 主な参考 | Resn.co, Codrops（Gallery Transitions） |
| 依存 | なし（Pure HTML + CSS + Vanilla JS） |
| 推奨配置 | 画像ギャラリー、ケーススタディ、フルスクリーンの章切り替え |


## スキルとして導入 / Install as a skill

このリポジトリは Claude Code / Codex CLI 共通の **`SKILL.md`**（オープン標準）を同梱しており、AI エージェントのスキルとして使えます。リポジトリ自体をスキルディレクトリへリンクするだけです。

This repo ships a cross-agent **`SKILL.md`** (open standard) usable by both Claude Code and Codex CLI. Just link the repo into the agent's skills directory.

```bash
# Claude Code
ln -s "$(pwd)" ~/.claude/skills/anim-fluid-mask
# Codex CLI
ln -s "$(pwd)" ~/.codex/skills/anim-fluid-mask
```

エージェントを再起動すると `description` に基づき自動でマッチします（スキル名: `anim-fluid-mask`）。
Restart the agent; it is matched automatically by the skill's `description` (skill name: `anim-fluid-mask`).

## 仕組み

1. 液体カーテンは塗りつぶした SVG `<path>` 1 本。上端は 2 つの正弦波を重ねた波形をなめらかな曲線でつなぎ、揺らぎを進めて波打たせる。縁に同じ色の半透明の線を重ねて厚みを出す
2. 水位 `level`（0＝枠の下に隠れる / 1＝全面を覆う）で上端の高さを決める：`base = H + 14 - level * (H + amp + 28)`。`level=1` で波の谷まで枠の上＝全面被覆、`level=0` で山まで枠の下＝完全に隠れる
3. **覆う**：`level` を 0→1（`COVER`ms）。覆い色は次パネルの `--c`
4. 覆い切った瞬間に `.fm-panel` の `is-active` を差し替え
5. **引く**：`level` を 1→0（`REVEAL`ms）。波打つカーテンが下へ引き、新パネルが現れる
6. **横に払う**：払った量が水位になり、触れた所が盛り上がってついてくる。枠の幅の 22%（上限 110px）を超えるか、短く払って（300ms 未満で 24px 以上）離すと覆い切り、足りなければ引いて戻る。水位は 1 つの値なので、動いている途中の操作もその場から受け継げる
7. **キャプション立ち上げ**：引く途中で active パネルへ `.is-revealed` を付与 → `.fm-cap` の各行が staggered でフェード/スライドイン
8. **サムネイル / カウンター**：`.fm-thumb`（色スウォッチ + 作品名）を JS が自動生成。押した瞬間に現在地を移し `01 / 04` を更新。選んだ札も下から満ちる
9. **初めて見えたとき**：次パネルの色の波が 1 回だけ寄せて引く（`PEEK`）

塗り path のモーフィングだけで、マスク/フィルタの相互運用問題を避けて流体表現を出す。背景は CSS グラデーション + パターンの「アート」レイヤー（`.fm-art`）で、外部画像なしに作品らしい面を作る。

## 組み込み手順

### 1. 2 ファイルをコピー

`style.css`（`COMPONENT: .fluid` の印から `END COMPONENT` まで）/ `script.js` を移植先へ。外部依存ゼロ、WebGL なし。
見本の絵（砂紋・草・粒子・夜景）は、CSS と JS の「見本の絵」から「見本の絵 ここまで」を消すと外れる。

### 2. マークアップ

```html
<div class="fluid" data-fluid-mask>
  <div class="fm-stage" data-fm-stage aria-live="polite">
    <section class="fm-panel is-active" data-fm-name="TIDE" style="--c:#0a4fb8">
      <span class="fm-art" aria-hidden="true"><img src="tide.jpg" alt=""></span>
      <div class="fm-cap">
        <span class="fm-cap-no">01</span>
        <h2 class="fm-title">TIDE</h2>
        <span class="fm-meta"><span>Photography</span> <span>2025</span></span>
        <p class="fm-desc">…</p>
      </div>
    </section>
    <section class="fm-panel" data-fm-name="EMBER" style="--c:#c4183c">…</section>
    …
    <svg class="fm-veil" data-fm-veil aria-hidden="true"><path data-fm-path d=""/></svg>
  </div>

  <div class="fm-ui">
    <div class="fm-thumbs" data-fm-thumbs role="group" aria-label="作品を選ぶ"></div>
    <div class="fm-step">
      <button class="fm-btn" type="button" data-fm-prev aria-label="前の作品">←</button>
      <span class="fm-count" data-fm-count></span>
      <button class="fm-btn" type="button" data-fm-next aria-label="次の作品">→</button>
    </div>
  </div>
</div>
<script src="./script.js"></script>
```

- パネルは任意枚数。`--c` が覆い色＝パネルの地の色
- 絵は `.fm-art` の中に置く。`<img>` は枠いっぱいに敷かれる（`loading="lazy"` は付けない。差し替えに間に合わなくなる）
- `data-fm-name` は札（自動生成）の名前になる。見出し `.fm-head` と案内の 1 行 `.fm-hint` は任意
- 操作：横に払う（指・マウス）、ステージを押す、`← / →` キー（ステージが視野内）、prev/next、札。端は wrap。動いている途中の操作もその場から受け継ぐ
- 同じ頁に 2 つ置いても別々に動く。JS が動かないときは、横に流して全部読める

## カスタマイズ

### CSS 変数

| 変数 | 役割 | デフォルト |
|---|---|---|
| `--fm-stage-h` | ステージの最小の高さ（文字が多ければ伸びる） | `min(62svh,620px)` |

### JS 定数（`script.js` 冒頭）

| 定数 | 役割 | デフォルト |
|---|---|---|
| `COVER` / `REVEAL` | 覆う / 引く 各フェーズの時間(ms) | `640` / `640` |
| `AMP` | 波の振幅（px。枠の幅の 8% まで） | `46` |
| `WOBBLE` | 縁の揺らぎ（大きいほどゆっくり） | `0.18` |
| `PEEK` | 初めて見えたとき 1 回だけ寄せる波の高さ（0〜1、0 で無し） | `0.34` |

```js
// 振幅を上げて荒い波に
const AMP = 80;
// ゆっくり大きくうねらせる
const WOBBLE = 0.32;
```

## アクセシビリティ

- `prefers-reduced-motion: reduce` のとき、液体カーテンを動かさずパネルを即時切替する。絵も繰り返さず、描き上がった姿で止める
- 札・前後のボタン・`← / →` キーで、払う操作と同じことができる。替わったパネルの文字は `aria-live` で読み上げられる
- 指は横の動きだけを受け取り、縦の流しと拡大は止めない
- JS が動かないときは、パネルを横に流して全部読める

## 制約 / 既知の挙動

- 遷移中の操作は待たせず、覆い切ったときに最後に選んだパネルを出す
- `path` の座標はステージの実寸（px）。大きさが変わると `ResizeObserver` で描き直す
- 描くのは液体が動いている間だけ。画面の外では `is-offscreen` が付き、絵の動きも止まる
- 全パネルは DOM 常駐。非アクティブは `display:none`

## ライセンス

[MIT](LICENSE) © 2026 torifo

ANIMATION DESIGN STUDY の一部として公開（コピペ自由）。
