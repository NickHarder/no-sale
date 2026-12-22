/**
 * Make No Sale's promo videos into `store/`, to the family's slower, plainer style: one bag, one
 * idea, in everyday words, for someone who has never heard of the extension.
 *
 * - `promo-trailer.mp4`: 30 seconds, 1920x1080, with music (`tools/promo-music.ts`), for the
 *   listing's YouTube video, in four beats: a bag that is 38% off; what a "was" price does to what
 *   shoppers pay, with its source; No Sale, whose blade cuts the discount away; the question that is
 *   left. Then the end card.
 * - `promo-video.mp4`: 15 seconds, 1280x720, with music, for X and LinkedIn: the bag, the blade, the
 *   question, the end card.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * The bag's card is drawn on the stage from `store/demo-bag.html`, so its parts can be cut; from the
 * question on, the card is the picture of that page with the real extension, built from this
 * repository (`tools/promo-shots.ts`). No shop's look, name or mark appears. Each scene is held at
 * least as long as its words take to read (`requireTimeToRead`). Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { BAG_CARD_SIZES, takePromoShots } from "./promo-shots.ts";
import {
  cornerIconHtml,
  cornerIconShown,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  poppedIn,
  readingSeconds,
  type StageAnimation,
  shownPlainly,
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

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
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
  // Not "hides sale prices": the price a shopper pays stays, and only the discount goes.
  detail: "Hides product discounts at six big US shops.",
};

/** The research the proof scene cites: a dollar on the "was" price, 77 cents more paid. */
const PROOF_SOURCE =
  "Donald Ngwe, \u201cFake Discounts Drive Real Revenues in Retail\u201d, Harvard Business School, 2018";

/** The scenes, in order; a cut plays some of them, then the end card. */
type SceneName = "deal" | "proof" | "cut" | "question";

/** A scene of a cut: when it starts, its caption, and the words its picture newly shows. */
interface Scene {
  readonly name: SceneName;
  readonly startSeconds: number;
  readonly caption: string;
  readonly pictureWords: string;
}

/** A cut of the video: its scenes, when the end card comes, its stage, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly closeSeconds: number;
  readonly upright: boolean;
  readonly scale: number;
  readonly scenes: readonly Scene[];
}

const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 30,
  closeSeconds: 25,
  upright: false,
  scale: 1.5,
  scenes: [
    {
      name: "deal",
      startSeconds: 0,
      caption: "This bag is 38% off.",
      pictureWords: "$49.99 -38% Was $79.99",
    },
    {
      name: "proof",
      startSeconds: 5,
      caption: "Big \u201cwas\u201d prices make you pay more.",
      // The source is there to be checked on a paused frame, not to be read in passing.
      pictureWords:
        "+$1 added to the was price +77\u00a2 more that you pay So ignore the discount.",
    },
    {
      name: "cut",
      startSeconds: 16,
      caption: "No Sale hides the discount.",
      pictureWords: "",
    },
    {
      name: "question",
      startSeconds: 20.5,
      caption: "Is it worth $49.99 to you?",
      pictureWords: "$49.99",
    },
  ],
};

/** The 15-second cuts: the problem, what No Sale does, the question; a word shorter each. */
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  closeSeconds: 10,
  upright: false,
  scale: 1,
  scenes: [
    {
      name: "deal",
      startSeconds: 0,
      caption: "This bag is 38% off.",
      pictureWords: "$49.99 -38% $79.99",
    },
    {
      name: "cut",
      startSeconds: 4.2,
      caption: "No Sale hides the discount.",
      pictureWords: "",
    },
    { name: "question", startSeconds: 7.2, caption: "Is it worth $49.99?", pictureWords: "" },
  ],
};
const UPRIGHT_CUT: Cut = {
  ...SHORT_CUT,
  fileName: "promo-short.mp4",
  upright: true,
  scale: 1.5,
};

/** Seconds from the opening until the shop's percentage lands, and until its "was" price does. */
const DEAL_MOMENTS = { off: 0.7, was: 1.6 } as const;
/** The proof scene's moments, in seconds from its start: each waits until the last one is read. */
const PROOF_MOMENTS = { dollar: 2.6, arrow: 4.8, cents: 5.3, claim: 7.6 } as const;
/** Seconds from the cut scene's start until the blade: time to read the caption first. */
const BLADE_AFTER_SECONDS = { trailer: 1.6, short: 1.1 } as const;

/** When a scene of a cut ends: at the next scene, or at the end card. */
function endOf(cut: Cut, scene: Scene): number {
  return cut.scenes[cut.scenes.indexOf(scene) + 1]?.startSeconds ?? cut.closeSeconds;
}

/** When the blade comes in a cut. */
function bladeSecondsOf(cut: Cut): number {
  const cutScene = cut.scenes.find(({ name }) => name === "cut");
  if (cutScene === undefined) throw new Error(`${cut.fileName} has no blade`);
  return cutScene.startSeconds + BLADE_AFTER_SECONDS[cut === TRAILER_CUT ? "trailer" : "short"];
}

/** Fails a cut with a scene that ends before a first-time viewer has read it. */
function requireTimeToRead(cut: Cut): void {
  for (const scene of cut.scenes) {
    const words = `${scene.caption} ${scene.pictureWords}`.split(/\s+/).filter(Boolean);
    const heldSeconds = endOf(cut, scene) - scene.startSeconds;
    // A thousandth of a second of slack, for the subtraction's rounding.
    if (heldSeconds + 0.001 < readingSeconds(words.length)) {
      throw new Error(
        `${cut.fileName}: "${scene.name}" is held ${heldSeconds.toFixed(1)} s, but its ${words.length} words take ${readingSeconds(words.length).toFixed(1)} s to read`,
      );
    }
  }
}

/** The music: F major from the blade on, D minor under the deal. */
function musicPlanOf(cut: Cut): MusicPlan {
  const bladeSeconds = bladeSecondsOf(cut);
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    // The groove starts on the first beat after the subtract's things have fallen.
    fixSeconds: Math.ceil((bladeSeconds + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: cut.closeSeconds,
    subtractSeconds: bladeSeconds,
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

/** What a pattern captures in the bag's page. */
function partOfBagPage(pattern: RegExp): string {
  const part = readFileSync(join(STORE_FOLDER, "demo-bag.html"), "utf8").match(pattern)?.[1];
  if (part === undefined) throw new Error(`store/demo-bag.html has no ${pattern.source}`);
  return part;
}
const BAG_CARD_CSS = partOfBagPage(/<style>([\s\S]*?)<\/style>/).replace(/^\s*body \{.*\}$/m, "");
const BAG_CARD_HTML = partOfBagPage(/(<main[\s\S]*<\/main>)/);

const shots = await takePromoShots();

/** Where the caption, the bag's card and the blade's row in it sit on a stage. */
const WIDE_LAYOUT = {
  ...stageSize,
  captionTop: 60,
  card: { left: (stageSize.width - BAG_CARD_SIZES.wide.width) / 2, top: 180 },
  bladeBox: { left: 440, top: 250, width: 430, height: 84 },
};
const UPRIGHT_LAYOUT = {
  ...uprightStageSize,
  captionTop: 200,
  card: { left: (uprightStageSize.width - BAG_CARD_SIZES.upright.width) / 2, top: 350 },
  bladeBox: { left: 20, top: 610, width: 500, height: 84 },
};

/** The stage for a cut: the captions, the bag's card, the proof, the corner icon and the end card. */
function stageHtmlOf(cut: Cut): string {
  const layout = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
  const cardSize = cut.upright ? BAG_CARD_SIZES.upright : BAG_CARD_SIZES.wide;
  const realPage = cut.upright ? shots.upright : shots.wide;
  const captions = cut.scenes
    .filter(({ name }) => name !== "proof")
    .map(
      ({ name, caption }) =>
        `<div class="at centered caption" id="${name}-caption" style="top:${layout.captionTop}px;opacity:0">${caption}</div>`,
    )
    .join("\n  ");
  const proof = cut.scenes.find(({ name }) => name === "proof");
  // The short cuts leave out the word "Was", which only the trailer's second scene talks about.
  const cardHtml = proof === undefined ? BAG_CARD_HTML.replace(">Was <", "><") : BAG_CARD_HTML;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  ${BAG_CARD_CSS}
  #bag { border-radius: 20px; box-shadow: 0 24px 60px rgba(40, 36, 28, .22); }
  #bag .bag-card, #bag-real { border-radius: 20px; }
  .proof-number { font-size: 150px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: ${ACCENT_COLOR}; }
  .proof-label { font-size: 32px; font-weight: 600; color: ${MUTED_COLOR}; margin-top: 8px; }
</style></head><body>
  ${cornerIconHtml(BRAND)}
  ${captions}

  <div class="at" id="bag" style="left:${layout.card.left}px;top:${layout.card.top}px;width:${cardSize.width}px;height:${cardSize.height}px">
    ${cardHtml}
    <img class="at" id="bag-real" alt="" src="${dataAddressOf(realPage, "image/png")}" style="left:0;top:0;width:100%;opacity:0">
    ${subtractStrokeHtml("cut-stroke", BRAND, layout.bladeBox)}
  </div>

  ${
    proof === undefined
      ? ""
      : `<div class="scene" id="proof" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 60px">
    <div class="caption" style="margin-bottom:44px;white-space:nowrap">${proof.caption}</div>
    <div style="display:flex;gap:56px;align-items:center">
      <div class="pop" id="proof-dollar"><div class="proof-number" style="color:#1f2430">+$1</div><div class="proof-label">added to the \u201cwas\u201d price</div></div>
      <div class="pop" id="proof-arrow" style="font-size:90px;font-weight:800;color:${MUTED_COLOR};margin-bottom:34px">\u2192</div>
      <div class="pop" id="proof-cents"><div class="proof-number">+77\u00a2</div><div class="proof-label">more that you pay</div></div>
    </div>
    <div class="pop" id="proof-claim" style="margin-top:44px"><div style="font-size:56px;font-weight:800;letter-spacing:-0.02em;color:${ACCENT_COLOR}">So ignore the discount.</div>
    <div style="margin-top:18px;font-size:20px;font-weight:500;color:${MUTED_COLOR}">${PROOF_SOURCE}</div></div>
  </div>`
  }

  ${endCardHtml(BRAND, cut.upright)}

  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** Every animation of a cut: plain cuts between scenes, and one thing moving at a time in each. */
function animationsOf(cut: Cut): StageAnimation[] {
  const animations: StageAnimation[] = [
    cornerIconShown(cut.closeSeconds),
    shownPlainly("#close", cut.closeSeconds, cut.totalSeconds, cut.totalSeconds),
    ...endCardAnimations(cut.closeSeconds, BRAND.detail !== null),
  ];
  for (const scene of cut.scenes) {
    const { name, startSeconds } = scene;
    const shown = (selector: string): StageAnimation =>
      shownPlainly(selector, startSeconds, endOf(cut, scene), cut.totalSeconds);
    if (name === "proof") {
      // The scene covers the bag, which waits under it.
      animations.push(
        shown("#proof"),
        poppedIn("#proof-dollar", startSeconds + PROOF_MOMENTS.dollar),
        poppedIn("#proof-arrow", startSeconds + PROOF_MOMENTS.arrow, "translateX(-30px)"),
        poppedIn("#proof-cents", startSeconds + PROOF_MOMENTS.cents),
        poppedIn("#proof-claim", startSeconds + PROOF_MOMENTS.claim),
      );
      continue;
    }
    animations.push(shown(`#${name}-caption`));
    if (name === "question") animations.push(shown("#bag-real"));
    if (name === "cut") {
      animations.push(
        ...subtractAnimations("cut-stroke", bladeSecondsOf(cut), ["#bag-off", "#bag-was"]),
      );
    }
  }
  // The shop's two additions land on the bag's price, and later the blade takes the same two away.
  for (const [selector, landsAt] of [
    ["#bag-off", DEAL_MOMENTS.off],
    ["#bag-was", DEAL_MOMENTS.was],
  ] as const) {
    const cutAway = animations.find((animation) => animation.selector === selector);
    if (cutAway === undefined) throw new Error(`Nothing cuts ${selector} away.`);
    animations[animations.indexOf(cutAway)] = {
      selector,
      keyframes: [...slammedIn(selector, landsAt).keyframes, ...cutAway.keyframes],
    };
  }
  return animations;
}

/** Save four stills of every scene of a cut, and one of its end card. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const moments = cut.scenes.flatMap((scene) =>
    [0.05, 0.35, 0.65, 0.95].map((share, shareIndex) => ({
      name: `${scene.name}-${shareIndex}`,
      seconds: scene.startSeconds + (endOf(cut, scene) - scene.startSeconds) * share,
    })),
  );
  moments.push({ name: "close", seconds: cut.totalSeconds - 1 });
  const pictures = await stills(
    filming,
    moments.map((moment) => moment.seconds),
  );
  pictures.forEach((picture, pictureIndex) => {
    const moment = moments[pictureIndex];
    if (moment === undefined) return;
    const order = String(pictureIndex).padStart(2, "0");
    writeFileSync(join(stillsFolder, `${cut.fileName}-${order}-${moment.name}.png`), picture);
  });
}

for (const cut of [TRAILER_CUT, SHORT_CUT, UPRIGHT_CUT]) {
  requireTimeToRead(cut);
  const filming: Filming = {
    stageHtml: stageHtmlOf(cut),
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
