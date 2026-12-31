import { botEyeColor, lightTokens } from "@boro/ui-tokens";
import type { AvatarEyes } from "./avatar-shape.js";
import { contrastRatio } from "./bot-avatar-colors.js";

export const LOGO_AVATAR_VIEWBOX = "0 0 100 100";

/** The body (and the eyes on it) sits this far down its plate, which leaves room for the antenna. */
export const LOGO_AVATAR_BODY_Y = 12;

/** Large round eyes, in the body's own coordinates. */
export const LOGO_AVATAR_EYES: AvatarEyes = {
  width: 15.6,
  height: 19.6,
  leftCx: 37.4,
  rightCx: 62.6,
  cy: 41.5,
};

/** Dark eyes while they read on the body, otherwise whichever page color contrasts more. */
export function logoAvatarEyeInk(
  bodyColor: string,
  page: { background: string; foreground: string } = lightTokens,
): string {
  if (contrastRatio(bodyColor, botEyeColor) >= 3.5) return botEyeColor;
  return contrastRatio(bodyColor, page.foreground) >= contrastRatio(bodyColor, page.background)
    ? page.foreground
    : page.background;
}

/** The character's dome: two cubics that meet smoothly at the crown; no raster image is embedded. */
export const LOGO_BODY_PATH = "M11 90C6 46 28 12 50 12C72 12 94 46 89 90L89 100H11Z";
/** The two paws, resting on the lower edge of the plate. */
export const LOGO_LEFT_HAND_PATH =
  "M19.5 87C19.5 79 24.9 77.2 30 77.2C35.1 77.2 40.5 79 40.5 87V94H19.5Z";
export const LOGO_RIGHT_HAND_PATH =
  "M59.5 87C59.5 79 64.9 77.2 70 77.2C75.1 77.2 80.5 79 80.5 87V94H59.5Z";
/** The antenna's stalk, drawn behind the dome in the body's colour. */
export const LOGO_ANTENNA_PATH =
  "M47.7 15C47.1 7.6 44.6 4.2 40.4 2.6L41.6 -0.2C46.4 1.8 50.1 6.4 50.7 15Z";
/** The spark at the antenna's tip. */
export const LOGO_ANTENNA_TIP = { cx: 39.3, cy: 0.4, r: 4 } as const;
/** The spark as a path, for renderers that draw it without a circle element. */
export const LOGO_SPARK_PATH = `M${LOGO_ANTENNA_TIP.cx - LOGO_ANTENNA_TIP.r} ${LOGO_ANTENNA_TIP.cy}a${LOGO_ANTENNA_TIP.r} ${LOGO_ANTENNA_TIP.r} 0 1 0 ${LOGO_ANTENNA_TIP.r * 2} 0a${LOGO_ANTENNA_TIP.r} ${LOGO_ANTENNA_TIP.r} 0 1 0 ${-LOGO_ANTENNA_TIP.r * 2} 0Z`;
/** The spark is yellow at rest, blue while the bot works, and orange when it waits for you or failed. */
export const LOGO_SPARK_COLORS = {
  idle: "#ffe27a",
  working: "#7cc0ff",
  attention: "#ff9d4d",
} as const;
/** The shine in a dark eye. */
export const LOGO_EYE_SHINE = "#ffffff";

/** Shared vector paint palette for web SVG and react-native-svg. */
export function logoAvatarPaint(hex: string) {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex;
  const rgb = [1, 3, 5].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
  const shade = (factor: number) =>
    `#${rgb
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v * factor)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  return {
    base: shade(1),
    light: shade(1.12),
    mid: shade(1),
    shadow: shade(0.8),
    edge: shade(0.96),
    deep: shade(0.55),
    flank: shade(0.58),
    contact: shade(0.42),
    rim: `#${rgb
      .map((v) =>
        Math.round(v + (255 - v) * 0.9)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`,
  };
}

/** Shared, directional surface lighting for web and native SVG bodies. */
export const LOGO_AVATAR_LIGHTING = {
  body: { cx: "57%", cy: "30%", r: "76%" },
  flank: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1,
    gradientTransform: "matrix(45 0 0 46 0 40)",
  },
  crown: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1,
    gradientTransform: "matrix(34 0 0 34 58 33)",
    peak: 0.28,
    shoulder: 0.12,
  },
  leftHand: { cx: "60%", cy: "35%", r: "76%" },
  rightHand: { cx: "40%", cy: "35%", r: "76%" },
  leftContact: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1,
    gradientTransform: "matrix(16 0 0 13 30 87)",
  },
  rightContact: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1,
    gradientTransform: "matrix(16 0 0 13 70 87)",
  },
  rimUpper: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1.1,
    gradientTransform: "matrix(36.9 0 0 56 50 68)",
  },
  rimLeftTrim: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1,
    gradientTransform: "matrix(8.4 0 0 10.5 34 27)",
  },
  rimLeft: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1.1,
    gradientTransform: "matrix(39 0 0 58 51 70)",
  },
  rimRight: {
    gradientUnits: "userSpaceOnUse",
    cx: 0,
    cy: 0,
    r: 1.1,
    gradientTransform: "matrix(39 0 0 58 49 70)",
  },
  handLight: { leftPeak: 0.15, rightPeak: 0.24, radius: "62%" },
} as const;
