/**
 * Make No Sale's promo videos into `store/`, to the family's promo plan ("Promo review and
 * relaunch plan"): one idea, *Judge the price, not the discount.*, opened on the viewer's own
 * problem rather than the logo, with the family's brand codes (the icon in the corner from the
 * first frame, the subtract stroke and its sting, the shared end card):
 *
 * - `promo-trailer.mp4`: 40 seconds, 1920x1080, with music (`tools/promo-music.ts`), for the
 *   listing's YouTube video: a price dressed as a deal ("Good deal?", "The discount makes it feel
 *   like one."); the research on what a "was" price does to what shoppers pay, slow enough to
 *   read; the subtract, whose blade cuts the badge, the percentage, the "was" price and the
 *   countdown in two and lets the halves fall; one price, and the question
 *   that is left ("Is it worth $49.99 to you?") on the real extension's page; search results in
 *   six shops; the switch; the end card.
 * - `promo-video.mp4`: 15 seconds, 1280x720, with music, for X and LinkedIn: the deal, the
 *   subtract, the question, the end card.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * The deal card is drawn on the stage to match the demo product page; every picture of a page or
 * the popup is the real extension, built from this repository, on the made-up demo pages
 * (`tools/promo-shots.ts`), so no shop's look, name or mark appears. Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SHOP_DISPLAY_NAMES, SHOPS } from "../src/shops.ts";
import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { takePromoShots } from "./promo-shots.ts";
import {
  cornerIconHtml,
  cornerIconShown,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  type PointerStop,
  pointerPath,
  pointerPresses,
  pointerSvg,
  poppedIn,
  type StageAnimation,
  sceneShown,
  shownBetween,
  slammedIn,
  stageSize,
  stills,
  subtractAnimations,
  subtractStrokeHtml,
  uprightStageSize,
} from "./promo-stage.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool, and where the videos go. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** Where `--stills` asks the stills to go, if it does. */
const STILLS_ARGUMENT_INDEX = process.argv.indexOf("--stills");
const STILLS_FOLDER =
  STILLS_ARGUMENT_INDEX >= 0 ? process.argv[STILLS_ARGUMENT_INDEX + 1] : undefined;

/** No Sale's terracotta and peach (`src/icons/icon.svg`), and the family's muted text. */
const ACCENT_COLOR = "#a33b27";
const BRIGHT_ACCENT_COLOR = "#f2b8a0";
const MUTED_COLOR = "#666a76";
/** The red a shop's sale framing is drawn in, as on the demo page. */
const SALE_RED = "#c4332d";

/** The shops No Sale works on, by the names shoppers know, as one line: "A, B and C". */
const SHOP_NAMES = SHOPS.map((shop) => SHOP_DISPLAY_NAMES[shop]);
const SHOP_COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const SHOPS_LINE = `${SHOP_NAMES.slice(0, -1).join(", ")} and ${SHOP_NAMES.at(-1) ?? ""}`;
const SHOP_COUNT_WORD = SHOP_COUNT_WORDS[SHOPS.length] ?? String(SHOPS.length);

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

/** A PNG's width in device pixels, from its header. */
function pictureWidthOf(png: Buffer): number {
  return png.readUInt32BE(16);
}

const BRAND: FamilyBrand = {
  name: "No Sale",
  iconAddress: dataAddressOf(
    readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg")),
    "image/svg+xml",
  ),
  deepAccent: ACCENT_COLOR,
  brightAccent: BRIGHT_ACCENT_COLOR,
  tagline: "Judge the price, not the discount.",
  detail: `On ${SHOPS_LINE}.`,
};

/** The research the proof scene cites, word for word with its source. */
const PROOF = {
  source:
    "Donald Ngwe, \u201cFake Discounts Drive Real Revenues in Retail\u201d, Harvard Business School, 2018",
};

/** The scenes, in order; a cut plays some of them. */
const SCENE_NAMES = ["deal", "proof", "strip", "search", "control", "close"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** A cut of the video: when each scene starts and ends, its stage, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly upright: boolean;
  readonly scale: number;
  /** Each scene's start and end, in seconds; a scene a cut leaves out is absent. */
  readonly sceneSeconds: Partial<Record<SceneName, readonly [number, number]>>;
}

/** The trailer: the plan's beat sheet. */
const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 40,
  upright: false,
  scale: 1.5,
  sceneSeconds: {
    deal: [0, 7],
    proof: [7, 15],
    strip: [15, 23],
    search: [23, 28],
    control: [28, 33],
    close: [33, 40],
  },
};

/** The 15-second cuts: the deal, the subtract and the question, the end card. */
const SHORT_SCENES = { deal: [0, 4], strip: [4, 10], close: [10, 15] } as const;
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  upright: false,
  scale: 1,
  sceneSeconds: SHORT_SCENES,
};
const UPRIGHT_CUT: Cut = {
  fileName: "promo-short.mp4",
  totalSeconds: 15,
  upright: true,
  scale: 1.5,
  sceneSeconds: SHORT_SCENES,
};

/** The deal scene's moments, in seconds from its start in the trailer. */
const DEAL_MOMENTS = { question: 0.05, ring: 2.8, feel: 2.8 } as const;
/** The strip scene's moments: the subtract, the question, the real page. */
const STRIP_MOMENTS = { subtract: 0.5, question: 1.9, realPage: 5.0 } as const;

/** The music: F major, its parts on the trailer's cuts; D minor under the deal. */
function musicPlanOf(cut: Cut): MusicPlan {
  const strip = cut.sceneSeconds.strip ?? [0, 0];
  const close = cut.sceneSeconds.close ?? [cut.totalSeconds, cut.totalSeconds];
  const pace = (strip[1] - strip[0]) / 9;
  const subtractAt = strip[0] + STRIP_MOMENTS.subtract * pace;
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    // The groove starts on the first beat after the subtract's things have fallen.
    fixSeconds: Math.ceil((subtractAt + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: close[0],
    subtractSeconds: subtractAt,
    problemChords: [
      [62, 65, 69],
      [58, 62, 65],
      [62, 65, 69],
      [57, 61, 64],
    ],
    grooveChords: [
      [65, 69, 72],
      [60, 64, 67],
      [62, 65, 69],
      [58, 62, 65],
    ],
    closingChord: [65, 69, 72],
  };
}

const shots = await takePromoShots();

/** The product page's width in CSS pixels (960), and the search page's (1120). */
const PRODUCT_WIDTH_PIXELS = pictureWidthOf(shots.productWith) / 2;
const SEARCH_WIDTH_PIXELS = pictureWidthOf(shots.searchWith) / 2;

/**
 * The deal card: the demo product's photo, name and price, dressed the way shops dress a sale
 * (a deal badge, the share off, a struck "was" price, a countdown), 820x440 CSS pixels. Its parts
 * carry ids under a prefix, so the subtract can take them away.
 */
function dealCardHtml(
  prefix: string,
  left: number,
  top: number,
  scale: number,
  upright: boolean,
): string {
  const ticks = ["2:14:07", "2:14:06", "2:14:05", "2:14:04", "2:14:03", "2:14:02", "2:14:01"];
  return `<div class="at deal-card${upright ? " upright" : ""}" id="${prefix}-card" style="left:${left}px;top:${top}px;transform:scale(${scale});transform-origin:0 0">
    <div class="deal-photo"><svg width="210" height="250" viewBox="0 0 210 250" aria-hidden="true">
      <path d="M70 40 C70 10 140 10 140 40" fill="none" stroke="#3f6b5e" stroke-width="10" />
      <rect x="30" y="40" width="150" height="200" rx="40" fill="#4f8a77" />
      <rect x="55" y="130" width="100" height="80" rx="18" fill="#3f6b5e" />
      <rect x="70" y="150" width="70" height="8" rx="4" fill="#9cc7b8" /></svg></div>
    <div class="deal-text">
      <div class="deal-title">Trailhead 24 L Daypack</div>
      <div class="deal-stars">\u2605\u2605\u2605\u2605\u2606 <span>1,284 ratings</span></div>
      <div class="deal-badge" id="${prefix}-badge">Limited time deal</div>
      <div class="deal-price-row"><span class="deal-off" id="${prefix}-off">-38%</span><span class="deal-price" id="${prefix}-price">$49.99</span></div>
      <div class="deal-was" id="${prefix}-was">Was: <s>$79.99</s><div class="ring" id="${prefix}-ring"></div></div>
      <div class="deal-timer" id="${prefix}-timer">Deal ends in <span class="deal-ticks">${ticks
        .map(
          (tick, tickIndex) =>
            `<span class="tick" id="${prefix}-tick-${tickIndex}" style="opacity:${tickIndex === 0 ? 1 : 0}">${tick}</span>`,
        )
        .join("")}</span></div>
    </div>
  </div>`;
}

/** The countdown's ticks, one a second from a time, for a number of seconds. */
function tickAnimations(prefix: string, startSeconds: number, tickCount: number): StageAnimation[] {
  return Array.from({ length: tickCount }, (_unused, tickIndex) => ({
    selector: `#${prefix}-tick-${tickIndex}`,
    keyframes: [
      { at: startSeconds + tickIndex - 0.001, opacity: tickIndex === 0 ? 1 : 0 },
      { at: startSeconds + tickIndex, opacity: 1 },
      { at: startSeconds + tickIndex + 0.999, opacity: 1 },
      { at: startSeconds + tickIndex + 1, opacity: tickIndex === tickCount - 1 ? 1 : 0 },
    ],
  }));
}

/** A page before and after, the after revealed by a sweep from the left. */
function beforeAndAfter(
  idPrefix: string,
  before: Buffer,
  after: Buffer,
  place: { left: number; top: number; scale: number },
  widthPixels: number,
): string {
  const shownWidth = widthPixels * place.scale;
  return `<div class="at window" id="${idPrefix}-window" style="left:${place.left}px;top:${place.top}px;width:${shownWidth}px">
    <img src="${dataAddressOf(before, "image/png")}" style="display:block;width:${shownWidth}px" alt="">
    <img class="at" id="${idPrefix}-after" src="${dataAddressOf(after, "image/png")}" style="left:0;top:0;width:${shownWidth}px;clip-path:inset(0 100% 0 0)" alt="">
    <div class="at" id="${idPrefix}-sweep" style="top:0;left:0;bottom:0;width:6px;background:${BRIGHT_ACCENT_COLOR};box-shadow:0 0 24px ${BRIGHT_ACCENT_COLOR};opacity:0"></div>
    <span class="label pop" id="${idPrefix}-label-before" style="background:#8a8f98">Without No Sale</span>
    <span class="label pop" id="${idPrefix}-label-after" style="background:${ACCENT_COLOR}">With No Sale</span>
  </div>`;
}

/** The sweep from before to after, at a time, across a width. */
function sweepAnimations(
  idPrefix: string,
  sweepSeconds: number,
  widthPixels: number,
): StageAnimation[] {
  return [
    {
      selector: `#${idPrefix}-label-before`,
      keyframes: [
        { at: sweepSeconds - 1.4, opacity: 0, transform: "translateY(20px)" },
        { at: sweepSeconds - 1.1, opacity: 1, transform: "none" },
        { at: sweepSeconds, opacity: 1, transform: "none" },
        { at: sweepSeconds + 0.1, opacity: 0, transform: "none" },
      ],
    },
    {
      selector: `#${idPrefix}-after`,
      keyframes: [
        { at: sweepSeconds, clipPath: "inset(0 100% 0 0)", easing: "cubic-bezier(.65,0,.35,1)" },
        { at: sweepSeconds + 0.8, clipPath: "inset(0 0% 0 0)" },
      ],
    },
    {
      selector: `#${idPrefix}-sweep`,
      keyframes: [
        { at: sweepSeconds - 0.001, opacity: 0, transform: "translateX(0px)" },
        {
          at: sweepSeconds,
          opacity: 1,
          transform: "translateX(0px)",
          easing: "cubic-bezier(.65,0,.35,1)",
        },
        { at: sweepSeconds + 0.8, opacity: 1, transform: `translateX(${widthPixels - 6}px)` },
        { at: sweepSeconds + 1.0, opacity: 0, transform: `translateX(${widthPixels - 6}px)` },
      ],
    },
    poppedIn(`#${idPrefix}-label-after`, sweepSeconds + 0.85),
  ];
}

/** Where things sit on a stage, wide or upright. */
interface Layout {
  readonly width: number;
  readonly height: number;
  readonly captionTop: number;
  readonly captionSize: number;
  readonly card: { left: number; top: number; scale: number };
  /** The real product page, cropped to its panel and enlarged, under the question. */
  readonly realPage: { left: number; top: number; scale: number };
}

const DEAL_CARD_SIZE = { width: 820, height: 440 };
const PANEL = shots.productPanelBox;
const PANEL_CROP = { x: PANEL.x - 24, y: PANEL.y - 20, width: PANEL.width + 48, height: 330 };

const WIDE_LAYOUT: Layout = {
  width: stageSize.width,
  height: stageSize.height,
  captionTop: 64,
  captionSize: 60,
  card: { left: (stageSize.width - DEAL_CARD_SIZE.width * 1.15) / 2, top: 168, scale: 1.15 },
  realPage: { left: (stageSize.width - PANEL_CROP.width * 1.45) / 2, top: 180, scale: 1.45 },
};
const UPRIGHT_LAYOUT: Layout = {
  width: uprightStageSize.width,
  height: uprightStageSize.height,
  captionTop: 190,
  captionSize: 64,
  card: { left: 40, top: 360, scale: 1 },
  realPage: {
    left: (uprightStageSize.width - PANEL_CROP.width * 1.25) / 2,
    top: 520,
    scale: 1.25,
  },
};

/** The box the subtract sweeps across: the card's text column, in stage pixels. */
function subtractBox(
  layout: Layout,
  upright: boolean,
): { left: number; top: number; width: number; height: number } {
  const { left, top, scale } = layout.card;
  // The stroke runs along the "was" line, under the price, so it never seems to strike the price.
  if (upright) return { left: left + 34, top: top + 525, width: 560, height: 80 };
  return {
    left: left + 360 * scale,
    top: top + 215 * scale,
    width: 440 * scale,
    height: 80 * scale,
  };
}

/** The stage for a layout: every scene, the corner icon and the pointer. */
function stageHtmlOf(layout: Layout, upright: boolean): string {
  const { card, realPage } = layout;
  const caption = (id: string, text: string, extraStyle = ""): string =>
    `<div class="at centered caption pop" id="${id}" style="top:${layout.captionTop}px;${extraStyle}">${text}</div>`;
  const searchPlace = { left: 136, top: 190, scale: 0.9 };
  const popupScale = POPUP_SCALE;
  const popupPlace = { left: 1280 - 110 - shots.popupSize.width * popupScale, top: 190 };
  const smallProductPlace = { left: 90, top: 330, scale: 0.5 };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  .caption { font-size: ${layout.captionSize}px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.08; padding: 0 40px; }
  .sub { font-size: 27px; font-weight: 500; color: ${MUTED_COLOR}; line-height: 1.35; padding: 0 40px; }
  .window { border-radius: 14px; overflow: hidden; background: #fff; box-shadow: 0 24px 60px rgba(40, 36, 28, .22); }
  .label { position: absolute; top: 14px; right: 14px; padding: 7px 16px; border-radius: 999px; font-size: 19px; font-weight: 700; color: #fff; }
  .ring { position: absolute; left: -12px; top: -8px; right: -12px; bottom: -8px; border: 5px solid ${ACCENT_COLOR}; border-radius: 12px; opacity: 0; box-shadow: 0 0 0 8px rgba(242, 184, 160, .6); }
  .pointer { position: absolute; left: 0; top: 0; opacity: 0; z-index: 10; }
  .pointer svg { display: block; filter: drop-shadow(0 3px 4px rgba(0,0,0,.35)); }
  .deal-card { width: ${DEAL_CARD_SIZE.width}px; height: ${DEAL_CARD_SIZE.height}px; background: #fff; border-radius: 20px; display: flex; gap: 36px; padding: 34px; box-shadow: 0 24px 60px rgba(40, 36, 28, .22); font-family: system-ui, sans-serif; color: #1f2328; }
  .deal-card.upright { width: 640px; height: auto; flex-direction: column; gap: 26px; }
  .deal-card.upright .deal-photo { width: 572px; height: 300px; }
  .deal-photo { flex: none; width: 300px; height: 372px; border-radius: 14px; background: #eef0f2; display: grid; place-items: center; }
  .deal-text { flex: 1; padding-top: 4px; }
  .deal-title { font-size: 30px; font-weight: 600; }
  .deal-stars { color: #d9902b; letter-spacing: 2px; margin: 4px 0 14px; font-size: 18px; }
  .deal-stars span { color: #59636e; letter-spacing: 0; }
  .deal-badge { display: inline-block; background: ${SALE_RED}; color: #fff; font-weight: 700; font-size: 18px; padding: 5px 12px; border-radius: 5px; }
  .deal-price-row { display: flex; align-items: baseline; gap: 16px; margin-top: 10px; }
  .deal-off { color: ${SALE_RED}; font-size: 44px; font-weight: 300; }
  .deal-price { display: inline-block; transform-origin: 0 50%; font-size: 64px; font-weight: 600; letter-spacing: -0.02em; }
  .deal-was { position: relative; display: inline-block; color: #59636e; font-size: 24px; margin-top: 4px; }
  .deal-timer { display: table; margin-top: 16px; background: #fdecea; color: ${SALE_RED}; font-weight: 700; font-size: 20px; padding: 8px 14px; border-radius: 8px; }
  .deal-ticks { position: relative; display: inline-block; width: 86px; height: 1.2em; vertical-align: bottom; }
  .deal-ticks .tick { position: absolute; left: 0; top: 0; }
  .proof-number { font-size: 150px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: ${ACCENT_COLOR}; }
  .proof-label { font-size: 26px; font-weight: 600; color: ${MUTED_COLOR}; margin-top: 8px; }
</style></head><body>
  ${cornerIconHtml(BRAND)}

  <div class="scene" id="deal">
    ${caption("deal-question", "Good deal?")}
    ${caption("deal-feel", "The discount makes it feel like one.")}
    ${dealCardHtml("deal", card.left, card.top, card.scale, upright)}
  </div>

  <div class="scene" id="proof" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px">
    <div class="pop" id="proof-headline" style="font-size:54px;font-weight:800;letter-spacing:-0.025em;line-height:1.1;margin-bottom:40px;white-space:nowrap">Big \u201cwas\u201d prices make you pay more.</div>
    <div style="display:flex;gap:56px;align-items:center">
      <div class="pop" id="proof-dollar"><div class="proof-number" style="color:#1f2430">+$1</div><div class="proof-label">added to the \u201cwas\u201d price</div></div>
      <div class="pop" id="proof-arrow" style="font-size:90px;font-weight:800;color:${MUTED_COLOR};margin-bottom:34px">\u2192</div>
      <div class="pop" id="proof-cents"><div class="proof-number">+77\u00a2</div><div class="proof-label">more that you pay</div></div>
    </div>
    <div class="pop" id="proof-claim" style="margin-top:40px;font-size:52px;font-weight:800;letter-spacing:-0.02em;color:${ACCENT_COLOR}">So ignore the discount.</div>
    <div class="pop" id="proof-source" style="margin-top:16px;font-size:19px;font-weight:500;color:${MUTED_COLOR}">${PROOF.source}</div>
  </div>

  <div class="scene" id="strip">
    ${dealCardHtml("strip", card.left, card.top, card.scale, upright)}
    ${subtractStrokeHtml("strip-stroke", BRAND, subtractBox(layout, upright))}
    ${caption("strip-question", "Now: is it worth $49.99 to you?")}
    <div class="at window pop" id="strip-real" style="left:${realPage.left}px;top:${realPage.top}px;width:${PANEL_CROP.width * realPage.scale}px;height:${PANEL_CROP.height * realPage.scale}px">
      <img alt="" src="${dataAddressOf(shots.productWith, "image/png")}" style="position:absolute;left:${-PANEL_CROP.x * realPage.scale}px;top:${-PANEL_CROP.y * realPage.scale}px;width:${PRODUCT_WIDTH_PIXELS * realPage.scale}px">
      <span class="label" style="top:auto;bottom:14px;background:${ACCENT_COLOR}">With No Sale</span>
    </div>
    ${caption("strip-only", "That\u2019s the only question.")}
  </div>

  ${
    upright
      ? ""
      : `<div class="scene" id="search">
    ${caption("search-caption", `Every result. ${SHOP_COUNT_WORD[0]?.toUpperCase()}${SHOP_COUNT_WORD.slice(1)} shops.`)}
    ${beforeAndAfter("search", shots.searchWithout, shots.searchWith, searchPlace, SEARCH_WIDTH_PIXELS)}
    <div class="at centered sub pop" id="search-sub" style="top:${searchPlace.top + 412}px">${SHOPS_LINE}.</div>
  </div>

  <div class="scene" id="control">
    <div class="at" style="left:90px;top:120px;width:620px">
      <div class="caption pop" id="control-caption" style="padding:0">Want the labels back?<br>One click.</div>
    </div>
    <div class="at window" style="left:${smallProductPlace.left}px;top:${smallProductPlace.top}px;width:${PRODUCT_WIDTH_PIXELS * smallProductPlace.scale}px">
      <img src="${dataAddressOf(shots.productWith, "image/png")}" style="display:block;width:100%" alt="">
      <img class="at" id="control-page-off" src="${dataAddressOf(shots.productSwitchedOff, "image/png")}" style="left:0;top:0;width:100%;opacity:0" alt="">
    </div>
    <img class="at window" src="${dataAddressOf(shots.popupOn, "image/png")}" style="left:${popupPlace.left}px;top:${popupPlace.top}px;width:${shots.popupSize.width * popupScale}px" alt="">
    <img class="at window" id="control-popup-off" src="${dataAddressOf(shots.popupOff, "image/png")}" style="left:${popupPlace.left}px;top:${popupPlace.top}px;width:${shots.popupSize.width * popupScale}px;opacity:0" alt="">
    <div class="at sub pop" id="control-sub" style="left:${smallProductPlace.left}px;top:${smallProductPlace.top + 262}px;width:700px;font-size:24px;padding:0">Open tabs change at once. Turn it back on the same way.</div>
  </div>`
  }

  ${endCardHtml(BRAND, upright)}

  <div class="pointer" id="pointer"><div id="pointer-press">${pointerSvg}</div></div>
  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** The control scene's pointer target: the popup's switch, on the wide stage. */
const POPUP_SCALE = 1.3;
const SWITCH_ON_STAGE = {
  x: 1280 - 110 - shots.popupSize.width * POPUP_SCALE + shots.switchCentre.x * POPUP_SCALE,
  y: 190 + shots.switchCentre.y * POPUP_SCALE,
};

/** Every animation of a cut. A scene's moments are seconds from its start in the trailer. */
function animationsOf(cut: Cut): StageAnimation[] {
  const animations: StageAnimation[] = [];
  const pointerStops: PointerStop[] = [{ at: 0, x: 1300, y: 760, shown: false }];
  const pointerPressSeconds: number[] = [];
  const closeStart = cut.sceneSeconds.close?.[0] ?? cut.totalSeconds;
  animations.push(cornerIconShown(closeStart));
  for (const sceneName of SCENE_NAMES) {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) continue;
    const [startSeconds, endSeconds] = sceneTimes;
    const trailerTimes = TRAILER_CUT.sceneSeconds[sceneName] ?? sceneTimes;
    // A shorter cut plays a scene's moments closer together, in the same proportions.
    const pace = (endSeconds - startSeconds) / (trailerTimes[1] - trailerTimes[0]);
    const at = (trailerOffsetSeconds: number): number => startSeconds + trailerOffsetSeconds * pace;
    animations.push(sceneShown(`#${sceneName}`, startSeconds, endSeconds, cut.totalSeconds));
    if (sceneName === "deal") {
      animations.push(
        shownBetween("#deal-question", at(DEAL_MOMENTS.question), at(DEAL_MOMENTS.feel)),
      );
      animations.push(shownBetween("#deal-feel", at(DEAL_MOMENTS.feel), endSeconds + 1));
      animations.push(poppedIn("#deal-ring", at(DEAL_MOMENTS.ring) + 0.3, "scale(1.3)"));
      animations.push(...tickAnimations("deal", startSeconds, 7));
    }
    if (sceneName === "proof") {
      // Slow enough to read: the dollar, a beat, the cents, then the claim and its source.
      // One read: the point first, then the numbers that prove it, then what to do about it.
      animations.push(slammedIn("#proof-headline", at(0.2)));
      animations.push(poppedIn("#proof-dollar", at(1.3)));
      animations.push(poppedIn("#proof-arrow", at(1.9), "translateX(-30px)"));
      animations.push(slammedIn("#proof-cents", at(2.3)));
      animations.push(slammedIn("#proof-claim", at(4.0)));
      animations.push(poppedIn("#proof-source", at(4.4)));
    }
    if (sceneName === "strip") {
      const subtractAt = at(STRIP_MOMENTS.subtract);
      animations.push(...tickAnimations("strip", startSeconds, 2));
      animations.push(
        ...subtractAnimations("strip-stroke", subtractAt, [
          "#strip-badge",
          "#strip-off",
          "#strip-was",
          "#strip-timer",
        ]),
      );
      // The price grows where the removed parts were, so it is all that is left to look at.
      animations.push({
        selector: "#strip-price",
        keyframes: [
          { at: subtractAt + 0.6, transform: "none", easing: "cubic-bezier(.2,.8,.2,1)" },
          { at: subtractAt + 1.1, transform: "translateY(40px) scale(1.35)" },
        ],
      });
      const trailerCut = !cut.upright && cut.totalSeconds === TRAILER_CUT.totalSeconds;
      const questionEnd = trailerCut ? at(STRIP_MOMENTS.realPage) : endSeconds + 1;
      animations.push(shownBetween("#strip-question", at(STRIP_MOMENTS.question), questionEnd));
      if (!trailerCut) continue;
      animations.push(
        shownBetween("#strip-card", at(0), at(STRIP_MOMENTS.realPage) + 0.25, 0.001),
        poppedIn("#strip-real", at(STRIP_MOMENTS.realPage), "translateY(30px) scale(.97)"),
        poppedIn("#strip-only", at(STRIP_MOMENTS.realPage) + 0.2),
      );
    }
    if (sceneName === "search") {
      animations.push(poppedIn("#search-caption", at(0.05)));
      animations.push(poppedIn("#search-window", at(0.1), "translateY(40px) scale(.97)"));
      animations.push(...sweepAnimations("search", at(1.8), SEARCH_WIDTH_PIXELS * 0.9));
      animations.push(poppedIn("#search-sub", at(3.0)));
    }
    if (sceneName === "control") {
      animations.push(poppedIn("#control-caption", at(0.05)));
      const clickSeconds = at(2.2);
      pointerStops.push(
        { at: at(0.8), x: SWITCH_ON_STAGE.x - 140, y: SWITCH_ON_STAGE.y + 260, shown: false },
        { at: at(0.9), x: SWITCH_ON_STAGE.x - 140, y: SWITCH_ON_STAGE.y + 260, shown: true },
        {
          at: clickSeconds - 0.3,
          x: SWITCH_ON_STAGE.x + 16,
          y: SWITCH_ON_STAGE.y + 2,
          shown: true,
        },
        {
          at: endSeconds - 0.001,
          x: SWITCH_ON_STAGE.x + 16,
          y: SWITCH_ON_STAGE.y + 2,
          shown: true,
        },
        { at: endSeconds, x: SWITCH_ON_STAGE.x + 16, y: SWITCH_ON_STAGE.y + 2, shown: false },
      );
      pointerPressSeconds.push(clickSeconds);
      animations.push(
        shownBetween("#control-popup-off", clickSeconds + 0.05, endSeconds + 1, 0.12),
      );
      animations.push(shownBetween("#control-page-off", clickSeconds + 0.4, endSeconds + 1, 0.25));
      animations.push(poppedIn("#control-sub", clickSeconds + 0.9));
    }
    if (sceneName === "close") {
      animations.push(...endCardAnimations(startSeconds, BRAND.detail !== null));
    }
  }
  animations.push(pointerPath("#pointer", pointerStops));
  if (pointerPressSeconds.length > 0) {
    animations.push(pointerPresses("#pointer-press", pointerPressSeconds));
  }
  return animations;
}

/** Save two stills of every scene of a cut. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const moments = SCENE_NAMES.flatMap((sceneName) => {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) return [];
    const [startSeconds, endSeconds] = sceneTimes;
    return [
      { name: `${sceneName}-a`, seconds: startSeconds + (endSeconds - startSeconds) * 0.3 },
      { name: `${sceneName}-b`, seconds: endSeconds - 0.3 },
    ];
  });
  const pictures = await stills(
    filming,
    moments.map((moment) => moment.seconds),
  );
  pictures.forEach((picture, pictureIndex) => {
    const moment = moments[pictureIndex];
    if (moment !== undefined) {
      writeFileSync(join(stillsFolder, `${cut.fileName}-${moment.name}.png`), picture);
    }
  });
}

for (const cut of [TRAILER_CUT, SHORT_CUT, UPRIGHT_CUT]) {
  const layout = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
  const filming: Filming = {
    stageHtml: stageHtmlOf(layout, cut.upright),
    animations: animationsOf(cut),
    totalSeconds: cut.totalSeconds,
    framesPerSecond: 30,
    scale: cut.scale,
    outputPath: join(STORE_FOLDER, cut.fileName),
    ...(cut.upright ? { stage: uprightStageSize } : {}),
    ...(STILLS_FOLDER === undefined ? { musicWav: promoMusicWav(musicPlanOf(cut)) } : {}),
  };
  if (STILLS_FOLDER !== undefined) {
    await saveStills(cut, filming, STILLS_FOLDER);
    continue;
  }
  await film(filming);
  console.log(`store/${cut.fileName}`);
}
