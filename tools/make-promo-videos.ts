/**
 * Make No Sale's two promo videos into `store/`, in the family's look (cream paper, dark ink,
 * Inter, No Sale's terracotta and peach) and in the brand guide's five beats, captions only:
 *
 * - `promo-trailer.mp4`: 40 seconds, 1920x1080, with music (`tools/promo-music.ts`), for the
 *   listing's YouTube video: the name; a product page whose badge, savings and "was" price light
 *   up; the same page with No Sale, one plain price; search results, before and after, with the
 *   shops it works on (`src/shops.ts`); the popup's switch turned off, and the labels back on the
 *   page; the end card, which names the shops too.
 * - `promo-video.mp4`: 19 seconds, 1280x720, silent, for social posts: the same scenes but the
 *   search one, quicker.
 *
 * Every picture of a page or the popup is the real extension, built from this repository, on the
 * made-up demo pages (`tools/promo-shots.ts`), so no shop's look, name or mark appears. Run after
 * `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of both cuts and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SHOP_DISPLAY_NAMES, SHOPS } from "../src/shops.ts";
import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { takePromoShots } from "./promo-shots.ts";
import {
  type Filming,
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
  stills,
} from "./promo-stage.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool, and where the videos go. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** Where `--stills` asks the stills to go, if it does. */
const STILLS_ARGUMENT_INDEX = process.argv.indexOf("--stills");
const STILLS_FOLDER =
  STILLS_ARGUMENT_INDEX >= 0 ? process.argv[STILLS_ARGUMENT_INDEX + 1] : undefined;

/** The family's paper and ink, and No Sale's terracotta and peach (`src/icons/icon.svg`). */
const PAPER_COLOR = "#f5f1e8";
const INK_COLOR = "#1f2430";
const MUTED_COLOR = "#6b6f7b";
const ACCENT_COLOR = "#a33b27";
const BRIGHT_ACCENT_COLOR = "#f2b8a0";

/** The family's closing line, and No Sale's summary sentence for the end card (the brand guide). */
const CLOSING_LINE = "Nothing leaves your browser.";
const SUMMARY_SENTENCE = "Hides the “was” price and the savings.";

/** The shops No Sale works on, by the names shoppers know, as one line: "A, B and C". */
const SHOP_NAMES = SHOPS.map((shop) => SHOP_DISPLAY_NAMES[shop]);
/** A count of shops as a word, for a caption. */
const SHOP_COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const SHOPS_LINE = `${SHOP_NAMES.slice(0, -1).join(", ")} and ${SHOP_NAMES.at(-1) ?? ""}`;

/** The scenes, in order. */
const SCENE_NAMES = ["open", "problem", "fix", "search", "control", "close"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** A cut of the video: when each scene starts and ends, its size, its file and its music. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly scale: number;
  readonly withMusic: boolean;
  /** Each scene's start and end, in seconds; a scene a cut leaves out is absent. */
  readonly sceneSeconds: Partial<Record<SceneName, readonly [number, number]>>;
}

/** The trailer follows the brand guide's outline, a scene on each bar line of the music. */
const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 40,
  scale: 1.5,
  withMusic: true,
  sceneSeconds: {
    open: [0, 3],
    problem: [3, 10],
    fix: [10, 18],
    search: [18, 26],
    control: [26, 34],
    close: [34, 40],
  },
};

/** The short video: the same story, quicker, without the search scene. */
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 19,
  scale: 1,
  withMusic: false,
  sceneSeconds: {
    open: [0, 2],
    problem: [2, 6.5],
    fix: [6.5, 11],
    control: [11, 15.5],
    close: [15.5, 19],
  },
};

/** The music: F major, its parts on the trailer's cuts; D minor under the problem. */
const TRAILER_MUSIC_PLAN: MusicPlan = {
  totalSeconds: TRAILER_CUT.totalSeconds,
  problemSeconds: 3,
  fixSeconds: 10,
  closeSeconds: 34,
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

const shots = await takePromoShots();

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

/** A PNG's width in device pixels, from its header. */
function pictureWidthOf(png: Buffer): number {
  return png.readUInt32BE(16);
}

const ICON_ADDRESS = dataAddressOf(
  readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg")),
  "image/svg+xml",
);

/** Where the product page sits on the stage, and its scale (it is 960 CSS pixels wide). */
const PRODUCT_PLACE = { left: 232, top: 150, scale: 0.85 };
const PRODUCT_WIDTH_PIXELS = pictureWidthOf(shots.productWith) / 2;
/** Where the search page sits, and its scale (1120 CSS pixels wide). */
const SEARCH_WIDTH_PIXELS = pictureWidthOf(shots.searchWith) / 2;
const SEARCH_PLACE = { left: 136, top: 150, scale: 0.9 };
/** The popup, larger than life, on the right; the product page small, on the left. */
const POPUP_SCALE = 1.3;
const POPUP_PLACE = { left: 1280 - 110 - shots.popupSize.width * POPUP_SCALE, top: 150 };
const SWITCH_ON_STAGE = {
  x: POPUP_PLACE.left + shots.switchCentre.x * POPUP_SCALE,
  y: POPUP_PLACE.top + shots.switchCentre.y * POPUP_SCALE,
};
const SMALL_PRODUCT_PLACE = { left: 90, top: 290, scale: 0.5 };

/** The sale framing's boxes on the stage, each a little larger than the label it rings. */
const SALE_FRAMING_RINGS = shots.saleFramingBoxes.map((box) => ({
  left: PRODUCT_PLACE.left + (box.x - 8) * PRODUCT_PLACE.scale,
  top: PRODUCT_PLACE.top + (box.y - 6) * PRODUCT_PLACE.scale,
  width: (box.width + 16) * PRODUCT_PLACE.scale,
  height: (box.height + 12) * PRODUCT_PLACE.scale,
}));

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

const STAGE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  * { box-sizing: border-box; }
  body { margin: 0; width: 1280px; height: 720px; overflow: hidden; background: ${PAPER_COLOR};
    color: ${INK_COLOR}; font-family: "Family Inter", sans-serif; }
  .scene { position: absolute; inset: 0; opacity: 0; overflow: hidden; background: ${PAPER_COLOR}; }
  .at { position: absolute; }
  .centered { left: 0; right: 0; text-align: center; }
  .caption { font-size: 52px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
  .sub { font-size: 27px; font-weight: 500; color: ${MUTED_COLOR}; line-height: 1.35; }
  .pop { opacity: 0; }
  .window { border-radius: 14px; overflow: hidden; background: #fff;
    box-shadow: 0 24px 60px rgba(40, 36, 28, .22); }
  .label { position: absolute; top: 14px; right: 14px; padding: 7px 16px; border-radius: 999px;
    font-size: 19px; font-weight: 700; color: #fff; }
  .ring { position: absolute; border: 4px solid ${ACCENT_COLOR}; border-radius: 10px; opacity: 0;
    box-shadow: 0 0 0 6px rgba(242, 184, 160, .55); }
  .pointer { position: absolute; left: 0; top: 0; opacity: 0; z-index: 10; }
  .pointer svg { display: block; filter: drop-shadow(0 3px 4px rgba(0,0,0,.35)); }
</style></head><body>
  <div class="scene" id="open">
    <img class="at pop" id="open-icon" src="${ICON_ADDRESS}" style="left:550px;top:150px;width:180px;height:180px" alt="">
    <div class="at centered pop" id="open-name" style="top:350px;font-size:104px;font-weight:800;letter-spacing:-0.03em">No Sale</div>
  </div>

  <div class="scene" id="problem">
    <div class="at centered caption pop" id="problem-caption" style="top:50px">Is it a deal, or just a label?</div>
    <img class="at window pop" id="problem-page" src="${dataAddressOf(shots.productWithout, "image/png")}" style="left:${PRODUCT_PLACE.left}px;top:${PRODUCT_PLACE.top}px;width:${PRODUCT_WIDTH_PIXELS * PRODUCT_PLACE.scale}px" alt="">
    ${SALE_FRAMING_RINGS.map((ring, ringIndex) => `<div class="ring" id="problem-ring-${ringIndex}" style="left:${ring.left}px;top:${ring.top}px;width:${ring.width}px;height:${ring.height}px"></div>`).join("")}
    <div class="at centered sub pop" id="problem-sub" style="top:${PRODUCT_PLACE.top + 432}px">A countdown badge, a percentage, a “was” price: each one says buy now.</div>
  </div>

  <div class="scene" id="fix">
    <div class="at centered caption pop" id="fix-caption" style="top:50px">One price. Judge it on its own.</div>
    ${beforeAndAfter("fix", shots.productWithout, shots.productWith, PRODUCT_PLACE, PRODUCT_WIDTH_PIXELS)}
    <img class="at pop" id="fix-icon" src="${ICON_ADDRESS}" style="left:${PRODUCT_PLACE.left - 50}px;top:${PRODUCT_PLACE.top - 50}px;width:104px;height:104px" alt="">
    <div class="at centered sub pop" id="fix-sub" style="top:${PRODUCT_PLACE.top + 432}px">No badge. No percentage. No “was” price.</div>
  </div>

  <div class="scene" id="search">
    <div class="at centered caption pop" id="search-caption" style="top:50px">Product pages and search, in ${SHOP_COUNT_WORDS[SHOPS.length] ?? SHOPS.length} shops.</div>
    ${beforeAndAfter("search", shots.searchWithout, shots.searchWith, SEARCH_PLACE, SEARCH_WIDTH_PIXELS)}
    <div class="at centered sub pop" id="search-sub" style="top:${SEARCH_PLACE.top + 412}px">${SHOPS_LINE}.</div>
  </div>

  <div class="scene" id="control">
    <div class="at" style="left:90px;top:120px;width:620px">
      <div class="caption pop" id="control-caption">One switch to see<br>the labels again.</div>
    </div>
    <div class="at window" style="left:${SMALL_PRODUCT_PLACE.left}px;top:${SMALL_PRODUCT_PLACE.top}px;width:${PRODUCT_WIDTH_PIXELS * SMALL_PRODUCT_PLACE.scale}px">
      <img src="${dataAddressOf(shots.productWith, "image/png")}" style="display:block;width:100%" alt="">
      <img class="at" id="control-page-off" src="${dataAddressOf(shots.productSwitchedOff, "image/png")}" style="left:0;top:0;width:100%;opacity:0" alt="">
    </div>
    <img class="at window" src="${dataAddressOf(shots.popupOn, "image/png")}" style="left:${POPUP_PLACE.left}px;top:${POPUP_PLACE.top}px;width:${shots.popupSize.width * POPUP_SCALE}px" alt="">
    <img class="at window" id="control-popup-off" src="${dataAddressOf(shots.popupOff, "image/png")}" style="left:${POPUP_PLACE.left}px;top:${POPUP_PLACE.top}px;width:${shots.popupSize.width * POPUP_SCALE}px;opacity:0" alt="">
    <div class="at sub pop" id="control-sub" style="left:${SMALL_PRODUCT_PLACE.left}px;top:${SMALL_PRODUCT_PLACE.top + 262}px;width:700px;font-size:24px">Open tabs change at once. Turn it back on the same way.</div>
  </div>

  <div class="scene" id="close">
    <img class="at pop" id="close-icon" src="${ICON_ADDRESS}" style="left:565px;top:70px;width:150px;height:150px" alt="">
    <div class="at centered pop" id="close-name" style="top:236px;font-size:92px;font-weight:800;letter-spacing:-0.03em">No Sale</div>
    <div class="at centered pop" id="close-summary" style="top:370px;font-size:36px;font-weight:600">${SUMMARY_SENTENCE}</div>
    <div class="at centered pop" id="close-line" style="top:428px;font-size:36px;font-weight:700;color:${ACCENT_COLOR}">${CLOSING_LINE}</div>
    <div class="at centered sub pop" id="close-shops" style="top:492px;font-size:24px">On ${SHOPS_LINE}.</div>
    <div class="at centered pop" id="close-store" style="top:560px"><span style="display:inline-block;background:${INK_COLOR};color:${PAPER_COLOR};border-radius:999px;padding:14px 32px;font-size:28px;font-weight:700">Free on the Chrome Web Store</span></div>
  </div>

  <div class="pointer" id="pointer"><div id="pointer-press">${pointerSvg}</div></div>
  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;

/** Every animation of a cut: the scenes' own moments are in the trailer's seconds from the scene's start. */
function animationsOf(cut: Cut): StageAnimation[] {
  const animations: StageAnimation[] = [];
  const pointerStops: PointerStop[] = [{ at: 0, x: 1300, y: 760, shown: false }];
  const pointerPressSeconds: number[] = [];
  for (const sceneName of SCENE_NAMES) {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) continue;
    const [startSeconds, endSeconds] = sceneTimes;
    const trailerTimes = TRAILER_CUT.sceneSeconds[sceneName] ?? sceneTimes;
    // A shorter cut plays a scene's moments closer together, in the same proportions.
    const pace = (endSeconds - startSeconds) / (trailerTimes[1] - trailerTimes[0]);
    const at = (trailerOffsetSeconds: number): number => startSeconds + trailerOffsetSeconds * pace;
    animations.push(sceneShown(`#${sceneName}`, startSeconds, endSeconds, cut.totalSeconds));
    if (sceneName === "open") {
      animations.push(poppedIn("#open-icon", at(0.1), "scale(.3) rotate(-12deg)"));
      animations.push(slammedIn("#open-name", at(0.45)));
    }
    if (sceneName === "problem") {
      animations.push(poppedIn("#problem-caption", at(0.05)));
      animations.push(poppedIn("#problem-page", at(0.2), "translateY(40px) scale(.97)"));
      SALE_FRAMING_RINGS.forEach((_ring, ringIndex) => {
        animations.push(
          poppedIn(`#problem-ring-${ringIndex}`, at(1.4 + ringIndex * 0.7), "scale(1.25)"),
        );
      });
      animations.push(poppedIn("#problem-sub", at(1.6 + SALE_FRAMING_RINGS.length * 0.7)));
    }
    if (sceneName === "fix") {
      animations.push(poppedIn("#fix-caption", at(0.05)));
      animations.push(poppedIn("#fix-icon", at(1.0), "scale(.3) rotate(-15deg)"));
      animations.push(
        ...sweepAnimations("fix", at(1.6), PRODUCT_WIDTH_PIXELS * PRODUCT_PLACE.scale),
      );
      animations.push(poppedIn("#fix-sub", at(3.0)));
    }
    if (sceneName === "search") {
      animations.push(poppedIn("#search-caption", at(0.05)));
      animations.push(poppedIn("#search-window", at(0.1), "translateY(40px) scale(.97)"));
      animations.push(
        ...sweepAnimations("search", at(1.8), SEARCH_WIDTH_PIXELS * SEARCH_PLACE.scale),
      );
      animations.push(poppedIn("#search-sub", at(3.0)));
    }
    if (sceneName === "control") {
      animations.push(poppedIn("#control-caption", at(0.05)));
      const clickSeconds = at(2.6);
      pointerStops.push(
        { at: at(1.0), x: SWITCH_ON_STAGE.x - 140, y: SWITCH_ON_STAGE.y + 260, shown: false },
        { at: at(1.1), x: SWITCH_ON_STAGE.x - 140, y: SWITCH_ON_STAGE.y + 260, shown: true },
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
      animations.push(poppedIn("#close-icon", at(0.05), "scale(.3)"));
      animations.push(slammedIn("#close-name", at(0.2)));
      animations.push(poppedIn("#close-summary", at(0.8)));
      animations.push(poppedIn("#close-line", at(1.4)));
      animations.push(poppedIn("#close-shops", at(1.9)));
      animations.push(poppedIn("#close-store", at(2.4)));
    }
  }
  animations.push(pointerPath("#pointer", pointerStops));
  animations.push(pointerPresses("#pointer-press", pointerPressSeconds));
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

if (TRAILER_MUSIC_PLAN.fixSeconds % beatSeconds !== 0) {
  throw new Error("make-promo-videos: the fix must fall on a beat");
}
for (const cut of [TRAILER_CUT, SHORT_CUT]) {
  const filming: Filming = {
    stageHtml: STAGE_HTML,
    animations: animationsOf(cut),
    totalSeconds: cut.totalSeconds,
    framesPerSecond: 30,
    scale: cut.scale,
    outputPath: join(STORE_FOLDER, cut.fileName),
    ...(cut.withMusic && STILLS_FOLDER === undefined
      ? { musicWav: promoMusicWav(TRAILER_MUSIC_PLAN) }
      : {}),
  };
  if (STILLS_FOLDER !== undefined) {
    await saveStills(cut, filming, STILLS_FOLDER);
    continue;
  }
  await film(filming);
  console.log(`store/${cut.fileName}`);
}
