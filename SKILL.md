---
name: anim-fluid-mask
description: "Fluid / organic page-transition animation (pure HTML/CSS/JS, no deps). Use when you need a page-transition effect with a fluid / organic feel — e.g. 画像ギャラリー、ケーススタディ、フルスクリーンの章切り替え. 波打つ液体カーテンが下から立ち上がって画面を覆い、覆い切った裏で作品を差し替え、引いて新作品が現れるギャラリー遷移。覆う色は次作品の色で、新しい色が流れ込んで沈静化するよう見える。横に払うと液体が指についてくる。カーテン通過後にキャプション（作品名・カテゴリ・年・説明）が立ち上がり、サムネイルで直接ジャンプもできる。WebGL なし。"
---

# anim-fluid-mask (B·Tr · 流体マスク遷移)

Pure HTML + CSS + vanilla JS, **zero dependencies**. 波打つ液体カーテンが下から立ち上がって画面を覆い、覆い切った裏で作品を差し替え、引いて新作品が現れるギャラリー遷移。覆う色は次作品の色で、新しい色が流れ込んで沈静化するよう見える。横に払うと液体が指についてくる。カーテン通過後にキャプション（作品名・カテゴリ・年・説明）が立ち上がり、サムネイルで直接ジャンプもできる。WebGL なし。

## When to use / 使いどころ
- **EN:** a *page-transition* effect with a *fluid / organic* feel.
- **JP:** 流体・有機 × ページ遷移。推奨配置: 画像ギャラリー、ケーススタディ、フルスクリーンの章切り替え

## Bundled assets / 同梱アセット
This skill folder is the reference implementation — copy from these files:
- `index.html` — full working demo (open to preview)
- `style.css` — component styles
- `script.js` — the self-contained logic
- `README.md` — full human-facing doc (JP): mechanism, accessibility, constraints

## How to apply / 組み込み手順
Copy the component CSS block from `style.css` and the script from `script.js` (no build step), then follow the markup/parameters below.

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

## Customize / カスタマイズ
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

## 流用するときの決まり / Rules when reusing
- **使う所 / Where:** 見せ場が 3〜8 枚の作品・章の切り替え。読み進める本文や、待たせたくない操作（表・フォーム・絞り込み）には使わない。 / For 3–8 showcase panels, not for reading flows or task UI.
- **文字 / Text:** 題は 2 語まで（幅 360px で 1 行）、説明は 3 行ほど。文字の下の影（`.fm-art::after`）は消さず、明るい写真では濃くして、白い文字を 4.5:1 以上に保つ。 / Keep the scrim; darken it for bright photos.
- **指 / Touch:** 横の動きだけを受け取り、縦の流しと拡大は止めない（`touch-action:pan-y pinch-zoom`）。枠の幅の 22%（上限 110px）か、短い払い（300ms 未満で 24px 以上）で切り替わり、足りなければ戻る。払うだけにせず、札とボタンを必ず残す。 / Swipe is an extra; always keep the buttons.
- **動きを減らす設定 / Reduced motion:** 液体を出さずに即時に差し替え、絵は止まった完成の姿を見せる。足した絵の動きは `@media(prefers-reduced-motion:no-preference)` の中に書く。 / Swap instantly, show the finished still.
- **軽さ / Cost:** 描くのは液体が動いている間だけ。画面の外では `is-offscreen` が付いて `.fm-art` の CSS の動きが止まる。JS で描く絵は `arts` に足し、同じ合図で止める。 / Register JS-drawn art in `arts` so it stops off screen.
- **やってはいけないこと / Don't:** 自動で送り続けない。`is-ready` が付く前に文字を隠さない。覆い色を次のパネルと違う色にしない（色が流れ込んで見えなくなる）。 / No autoplay, no hiding before `is-ready`, no unrelated veil color.

---
> Full mechanism, accessibility and known constraints: see **`README.md`** / 詳細・機構・アクセシビリティは README.md 参照。
