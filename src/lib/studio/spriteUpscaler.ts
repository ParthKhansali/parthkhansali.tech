"use client";

export type SpriteUpscaleMode = "totoro" | "miku" | "shimeji";

export interface UpscaledGifFrame {
  canvas: HTMLCanvasElement;
  durationMs: number;
}

export interface UpscaledGifSequence {
  width: number;
  height: number;
  frames: UpscaledGifFrame[];
}

interface RawGifFrame {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  durationMs: number;
}

const MAX_CACHE_ENTRIES = 96;
const sequenceCache = new Map<string, Promise<UpscaledGifSequence>>();
const resolvedCache = new Map<string, UpscaledGifSequence>();

function cacheKey(url: string, mode: SpriteUpscaleMode): string {
  return `${mode}:${url}`;
}

/**
 * Synchronous lookup for already-upscaled sprite sequences so pose swaps render
 * without any fallback flash.
 */
export function peekUpscaledGifSequence(
  url: string,
  mode: SpriteUpscaleMode = "shimeji"
): UpscaledGifSequence | null {
  return resolvedCache.get(cacheKey(url, mode)) ?? null;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function lumaAt(buf: Uint8ClampedArray, idx: number): number {
  return 0.299 * buf[idx]! + 0.587 * buf[idx + 1]! + 0.114 * buf[idx + 2]!;
}

/**
 * Pads raw sprite by 1px transparent margin and removes muddy GIF alpha fringes,
 * then clarifies eyes, colors, and dark ink cleanly on the 1x pixel grid.
 */
function prepareRawFrame(
  frame: RawGifFrame,
  mode: SpriteUpscaleMode
): { data: Uint8ClampedArray; width: number; height: number } {
  const { width: srcW, height: srcH, data: src } = frame;
  const w = srcW + 2;
  const h = srcH + 2;
  const clean = new Uint8ClampedArray(w * h * 4);

  // Copy with 1px border margin & snap alpha edge cleanly to remove gray fringe
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const s = (y * srcW + x) * 4;
      const a = src[s + 3]!;
      if (a < 88) continue;
      const d = ((y + 1) * w + (x + 1)) * 4;
      clean[d] = src[s]!;
      clean[d + 1] = src[s + 1]!;
      clean[d + 2] = src[s + 2]!;
      clean[d + 3] = 255;
    }
  }

  const out = new Uint8ClampedArray(clean);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (clean[i + 3]! === 0) continue;

      let r = clean[i]!;
      let g = clean[i + 1]!;
      let b = clean[i + 2]!;
      const yVal = lumaAt(clean, i);

      // Local opaque 3x3 stats for halo-free discrete contrast crispness
      let sumY = 0;
      let countY = 0;
      let minR = r;
      let maxR = r;
      let minG = g;
      let maxG = g;
      let minB = b;
      let maxB = b;
      let touchesSkin = false;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const j = ((y + dy) * w + (x + dx)) * 4;
          if (clean[j + 3]! === 0) continue;
          const nr = clean[j]!;
          const ng = clean[j + 1]!;
          const nb = clean[j + 2]!;
          sumY += 0.299 * nr + 0.587 * ng + 0.114 * nb;
          countY++;
          if (nr < minR) minR = nr;
          if (nr > maxR) maxR = nr;
          if (ng < minG) minG = ng;
          if (ng > maxG) maxG = ng;
          if (nb < minB) minB = nb;
          if (nb > maxB) maxB = nb;

          if (Math.abs(dx) + Math.abs(dy) === 1 && nr >= 205 && ng >= 165 && nb >= 165 && nr >= nb) {
            touchesSkin = true;
          }
        }
      }

      if (countY > 1) {
        const sharpGain = mode === "miku" ? 0.44 : mode === "totoro" ? 0.3 : 0.22;
        const delta = (yVal - sumY / countY) * sharpGain;
        r = Math.max(minR, Math.min(maxR, r + delta));
        g = Math.max(minG, Math.min(maxG, g + delta));
        b = Math.max(minB, Math.min(maxB, b + delta));
      }

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const newY = 0.299 * r + 0.587 * g + 0.114 * b;

      if (mode === "miku") {
        // Sharpen eyelash/pupil smudge adjacent to warm skin without muddying skin itself
        if (touchesSkin && sat <= 38 && newY >= 58 && newY <= 162) {
          r *= 0.74;
          g *= 0.74;
          b *= 0.74;
        } else if (touchesSkin && b > r + 18 && g > r + 18 && newY > 100 && newY < 220) {
          // Clarify turquoise eyes against face skin
          g = Math.min(255, g + 12);
          b = Math.min(255, b + 16);
        } else if (newY < 58) {
          r = 15;
          g = 16;
          b = 20;
        } else if (sat >= 16) {
          // Keep teal hair, crimson ribbons, and slate outfit crisp and separated
          r = newY + (r - newY) * 1.18;
          g = newY + (g - newY) * 1.18;
          b = newY + (b - newY) * 1.18;
        }
      } else if (mode === "totoro") {
        if (newY < 56) {
          r = 15;
          g = 16;
          b = 20;
        } else if (sat >= 14) {
          r = newY + (r - newY) * 1.1;
          g = newY + (g - newY) * 1.1;
          b = newY + (b - newY) * 1.1;
        }
      } else if (newY < 82) {
        r = 15;
        g = 16;
        b = 20;
      }

      out[i] = clampByte(r);
      out[i + 1] = clampByte(g);
      out[i + 2] = clampByte(b);
      out[i + 3] = 255;
    }
  }

  return { data: out, width: w, height: h };
}

/**
 * Perceptual pixel equivalence that keeps crisp dark ink outlines separated
 * from colored interiors so borders bridge cleanly without smearing details.
 */
function pixelsSimilar(
  buf: Uint8ClampedArray,
  idxA: number,
  idxB: number
): boolean {
  const aA = buf[idxA + 3]!;
  const aB = buf[idxB + 3]!;
  if (aA < 24 && aB < 24) return true;
  if (aA < 24 || aB < 24) return false;

  const yA = lumaAt(buf, idxA);
  const yB = lumaAt(buf, idxB);
  const darkA = yA < 62;
  const darkB = yB < 62;
  if (darkA !== darkB) return false;
  if (darkA && darkB) return true;

  const dr = Math.abs(buf[idxA]! - buf[idxB]!);
  const dg = Math.abs(buf[idxA + 1]! - buf[idxB + 1]!);
  const db = Math.abs(buf[idxA + 2]! - buf[idxB + 2]!);
  return dr + dg + db <= 36 && Math.abs(yA - yB) <= 24;
}

function copyPixel(
  dst: Uint8ClampedArray,
  dstIdx: number,
  src: Uint8ClampedArray,
  srcIdx: number
) {
  dst[dstIdx] = src[srcIdx]!;
  dst[dstIdx + 1] = src[srcIdx + 1]!;
  dst[dstIdx + 2] = src[srcIdx + 2]!;
  dst[dstIdx + 3] = src[srcIdx + 3]!;
}

/**
 * One 2x perceptual Scale2x (EPX) pass.
 */
function scale2xEpx(
  src: Uint8ClampedArray,
  w: number,
  h: number
): { data: Uint8ClampedArray; width: number; height: number } {
  const outW = w * 2;
  const outH = h * 2;
  const dst = new Uint8ClampedArray(outW * outH * 4);

  for (let y = 0; y < h; y++) {
    const yUp = y > 0 ? y - 1 : y;
    const yDn = y < h - 1 ? y + 1 : y;
    for (let x = 0; x < w; x++) {
      const xLt = x > 0 ? x - 1 : x;
      const xRt = x < w - 1 ? x + 1 : x;

      const iP = (y * w + x) * 4;
      const iA = (yUp * w + x) * 4;
      const iB = (y * w + xRt) * 4;
      const iC = (y * w + xLt) * 4;
      const iD = (yDn * w + x) * 4;

      const ab = pixelsSimilar(src, iA, iB);
      const bd = pixelsSimilar(src, iB, iD);
      const dc = pixelsSimilar(src, iD, iC);
      const ca = pixelsSimilar(src, iC, iA);
      const ad = pixelsSimilar(src, iA, iD);
      const bc = pixelsSimilar(src, iB, iC);

      const q0 = ca && !dc && !ab ? iA : iP;
      const q1 = ab && !ca && !bd ? iB : iP;
      const q2 = dc && !bd && !ca ? iC : iP;
      const q3 = bd && !ab && !dc ? iD : iP;

      const keepCenter = ad && bc;
      const d0 = ((y * 2) * outW + x * 2) * 4;
      const d1 = d0 + 4;
      const d2 = ((y * 2 + 1) * outW + x * 2) * 4;
      const d3 = d2 + 4;

      copyPixel(dst, d0, src, keepCenter ? iP : q0);
      copyPixel(dst, d1, src, keepCenter ? iP : q1);
      copyPixel(dst, d2, src, keepCenter ? iP : q2);
      copyPixel(dst, d3, src, keepCenter ? iP : q3);
    }
  }

  return { data: dst, width: outW, height: outH };
}

/**
 * Pure pixel-art Scale3x (AdvMAME3x) pass: subdivides pixels cleanly along
 * diagonal curves at 3x density with zero bilinear blur.
 */
function scale3xEpx(
  src: Uint8ClampedArray,
  w: number,
  h: number
): { data: Uint8ClampedArray; width: number; height: number } {
  const outW = w * 3;
  const outH = h * 3;
  const dst = new Uint8ClampedArray(outW * outH * 4);

  for (let y = 0; y < h; y++) {
    const yUp = y > 0 ? y - 1 : y;
    const yDn = y < h - 1 ? y + 1 : y;

    for (let x = 0; x < w; x++) {
      const xLt = x > 0 ? x - 1 : x;
      const xRt = x < w - 1 ? x + 1 : x;

      const iA = (yUp * w + xLt) * 4;
      const iB = (yUp * w + x) * 4;
      const iC = (yUp * w + xRt) * 4;
      const iD = (y * w + xLt) * 4;
      const iE = (y * w + x) * 4;
      const iF = (y * w + xRt) * 4;
      const iG = (yDn * w + xLt) * 4;
      const iH = (yDn * w + x) * 4;
      const iI = (yDn * w + xRt) * 4;

      const db = pixelsSimilar(src, iD, iB);
      const dh = pixelsSimilar(src, iD, iH);
      const bf = pixelsSimilar(src, iB, iF);
      const fh = pixelsSimilar(src, iF, iH);

      const ec = pixelsSimilar(src, iE, iC);
      const ea = pixelsSimilar(src, iE, iA);
      const eg = pixelsSimilar(src, iE, iG);
      const ei = pixelsSimilar(src, iE, iI);

      const s0 = db && !dh && !bf ? iD : iE;
      const s1 = (db && !dh && !bf && !ec) || (bf && !db && !fh && !ea) ? iB : iE;
      const s2 = bf && !db && !fh ? iF : iE;
      const s3 = (dh && !fh && !db && !ea) || (db && !dh && !bf && !eg) ? iD : iE;
      const s4 = iE;
      const s5 = (bf && !db && !fh && !ei) || (fh && !bf && !dh && !ec) ? iF : iE;
      const s6 = dh && !fh && !db ? iD : iE;
      const s7 = (fh && !bf && !dh && !eg) || (dh && !fh && !db && !ei) ? iH : iE;
      const s8 = fh && !bf && !dh ? iF : iE;

      const bx = x * 3;
      const by = y * 3;
      copyPixel(dst, (by * outW + bx) * 4, src, s0);
      copyPixel(dst, (by * outW + bx + 1) * 4, src, s1);
      copyPixel(dst, (by * outW + bx + 2) * 4, src, s2);
      copyPixel(dst, ((by + 1) * outW + bx) * 4, src, s3);
      copyPixel(dst, ((by + 1) * outW + bx + 1) * 4, src, s4);
      copyPixel(dst, ((by + 1) * outW + bx + 2) * 4, src, s5);
      copyPixel(dst, ((by + 2) * outW + bx) * 4, src, s6);
      copyPixel(dst, ((by + 2) * outW + bx + 1) * 4, src, s7);
      copyPixel(dst, ((by + 2) * outW + bx + 2) * 4, src, s8);
    }
  }

  return { data: dst, width: outW, height: outH };
}

/**
 * Ensures every upscaled character carries an unbroken, crisp pixelated outer black
 * contour matching oneko cat's border contrast with zero fuzzy edge artifacts.
 */
function applyOnekoPixelatedOutline(
  src: Uint8ClampedArray,
  w: number,
  h: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = src[i + 3]!;

      if (a > 0) {
        // Snap darkish outer silhouette pixels cleanly to crisp oneko ink
        if (lumaAt(src, i) < 96) {
          let touchesTrans = false;
          for (let dy = -1; dy <= 1 && !touchesTrans; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || nx >= w || ny < 0 || ny >= h || src[(ny * w + nx) * 4 + 3]! === 0) {
                touchesTrans = true;
                break;
              }
            }
          }
          if (touchesTrans) {
            out[i] = 15;
            out[i + 1] = 16;
            out[i + 2] = 20;
            out[i + 3] = 255;
          }
        }
        continue;
      }

      // Repair any missing outer black contour (8-connected so diagonals never split)
      let touchesBrightInterior = false;
      for (let dy = -1; dy <= 1 && !touchesBrightInterior; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const j = (ny * w + nx) * 4;
          if (src[j + 3]! === 255 && lumaAt(src, j) >= 72) {
            touchesBrightInterior = true;
            break;
          }
        }
      }

      if (touchesBrightInterior) {
        out[i] = 15;
        out[i + 1] = 16;
        out[i + 2] = 20;
        out[i + 3] = 255;
      }
    }
  }

  return out;
}

function upscaleFrameToCanvas(
  frame: RawGifFrame,
  mode: SpriteUpscaleMode
): UpscaledGifFrame {
  const prep = prepareRawFrame(frame, mode);
  let { data, width, height } = prep;
  const maxDim = Math.max(width, height);

  if (maxDim <= 108) {
    const up = scale3xEpx(data, width, height);
    data = applyOnekoPixelatedOutline(up.data, up.width, up.height);
    width = up.width;
    height = up.height;
  } else if (maxDim <= 192) {
    const up = scale2xEpx(data, width, height);
    data = applyOnekoPixelatedOutline(up.data, up.width, up.height);
    width = up.width;
    height = up.height;
  } else {
    data = applyOnekoPixelatedOutline(data, width, height);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const imgData = new ImageData(new Uint8ClampedArray(data), width, height);
    ctx.putImageData(imgData, 0, 0);
  }

  return {
    canvas,
    durationMs: Math.max(30, frame.durationMs),
  };
}

async function decodeWithImageDecoder(
  bytes: Uint8Array
): Promise<RawGifFrame[] | null> {
  const Decoder = (
    globalThis as unknown as {
      ImageDecoder?: {
        isTypeSupported: (mime: string) => Promise<boolean>;
        new (init: { data: BufferSource; type: string }): {
          tracks: {
            ready: Promise<void>;
            selectedTrack?: { frameCount: number } | null;
          };
          decode: (opts: { frameIndex: number }) => Promise<{
            image: CanvasImageSource & {
              displayWidth?: number;
              displayHeight?: number;
              codedWidth?: number;
              codedHeight?: number;
              duration?: number | null;
              close: () => void;
            };
          }>;
          close: () => void;
        };
      };
    }
  ).ImageDecoder;

  if (!Decoder) return null;
  try {
    const supported = await Decoder.isTypeSupported("image/gif");
    if (!supported) return null;

    const ab = bytes.slice().buffer as ArrayBuffer;
    const decoder = new Decoder({
      data: ab,
      type: "image/gif",
    });
    await decoder.tracks.ready;
    const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
    const out: RawGifFrame[] = [];
    let scratch: HTMLCanvasElement | null = null;
    let sctx: CanvasRenderingContext2D | null = null;

    try {
      for (let i = 0; i < frameCount; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        try {
          const w = image.displayWidth ?? image.codedWidth ?? 1;
          const h = image.displayHeight ?? image.codedHeight ?? 1;
          if (!scratch || scratch.width !== w || scratch.height !== h) {
            scratch = document.createElement("canvas");
            scratch.width = w;
            scratch.height = h;
            sctx = scratch.getContext("2d", { willReadFrequently: true });
          }
          if (!sctx) continue;
          sctx.clearRect(0, 0, w, h);
          sctx.drawImage(image, 0, 0, w, h);
          const imgData = sctx.getImageData(0, 0, w, h);
          const durUs = typeof image.duration === "number" ? image.duration : 100_000;
          out.push({
            width: w,
            height: h,
            data: imgData.data,
            durationMs: Math.max(20, Math.round(durUs / 1000)),
          });
        } finally {
          image.close();
        }
      }
    } finally {
      decoder.close();
    }
    return out.length > 0 ? out : null;
  } catch {
    return null;
  }
}

function decodeGifLzw(
  minCodeSize: number,
  subBlocksData: Uint8Array,
  pixelCount: number
): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const output = new Uint8Array(pixelCount);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let codeMask = (1 << codeSize) - 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  const resetDict = () => {
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
    codeMask = (1 << codeSize) - 1;
    for (let i = 0; i < clearCode; i++) {
      prefix[i] = -1;
      suffix[i] = i;
    }
  };

  resetDict();

  let bitBuf = 0;
  let bitCount = 0;
  let bytePos = 0;
  let outPos = 0;
  let prevCode = -1;
  let firstChar = 0;

  while (bytePos < subBlocksData.length || bitCount >= codeSize) {
    while (bitCount < codeSize && bytePos < subBlocksData.length) {
      bitBuf |= subBlocksData[bytePos++]! << bitCount;
      bitCount += 8;
    }
    if (bitCount < codeSize) break;

    const code = bitBuf & codeMask;
    bitBuf >>= codeSize;
    bitCount -= codeSize;

    if (code === clearCode) {
      resetDict();
      prevCode = -1;
      continue;
    }
    if (code === eoiCode) break;
    if (code > nextCode) break;

    if (prevCode === -1) {
      if (outPos < pixelCount) output[outPos++] = suffix[code]!;
      prevCode = code;
      firstChar = suffix[code]!;
      continue;
    }

    let inCode = code;
    let stackTop = 0;
    if (code >= nextCode) {
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }
    while (inCode >= clearCode && stackTop < 4096) {
      stack[stackTop++] = suffix[inCode]!;
      inCode = prefix[inCode]!;
    }
    firstChar = suffix[inCode]!;
    stack[stackTop++] = firstChar;

    while (stackTop > 0 && outPos < pixelCount) {
      output[outPos++] = stack[--stackTop]!;
    }

    if (nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return output;
}

/**
 * Compact GIF87a/GIF89a decoder fallback when ImageDecoder is unavailable.
 */
function decodeGifPure(bytes: Uint8Array): RawGifFrame[] {
  if (
    bytes.length < 13 ||
    bytes[0] !== 0x47 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46
  ) {
    return [];
  }
  let pos = 6; // Skip "GIF87a" / "GIF89a"
  const screenW = bytes[pos]! | (bytes[pos + 1]! << 8);
  const screenH = bytes[pos + 2]! | (bytes[pos + 3]! << 8);
  const packed = bytes[pos + 4]!;
  pos += 7;

  const hasGct = (packed & 0x80) !== 0;
  const gctSize = 1 << ((packed & 0x07) + 1);
  let gct: Uint8Array | null = null;
  if (hasGct) {
    gct = bytes.subarray(pos, pos + gctSize * 3);
    pos += gctSize * 3;
  }

  const canvas = new Uint8ClampedArray(screenW * screenH * 4);
  let previousSnapshot: Uint8ClampedArray | null = null;
  const frames: RawGifFrame[] = [];

  let gceDelayMs = 100;
  let gceDisposal = 0;
  let gceTransparent = -1;

  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const len = bytes[pos++]!;
      if (len === 0) break;
      pos += len;
    }
  };

  while (pos < bytes.length) {
    const block = bytes[pos++]!;
    if (block === 0x3b) break;

    if (block === 0x21) {
      const label = bytes[pos++]!;
      if (label === 0xf9) {
        const size = bytes[pos++]!;
        const flags = bytes[pos]!;
        const delayCs = bytes[pos + 1]! | (bytes[pos + 2]! << 8);
        const transIdx = bytes[pos + 3]!;
        pos += size + 1;
        gceDisposal = (flags >> 2) & 0x07;
        gceTransparent = (flags & 0x01) !== 0 ? transIdx : -1;
        gceDelayMs = Math.max(20, delayCs * 10);
      } else {
        skipSubBlocks();
      }
      continue;
    }

    if (block === 0x2c) {
      const left = bytes[pos]! | (bytes[pos + 1]! << 8);
      const top = bytes[pos + 2]! | (bytes[pos + 3]! << 8);
      const imgW = bytes[pos + 4]! | (bytes[pos + 5]! << 8);
      const imgH = bytes[pos + 6]! | (bytes[pos + 7]! << 8);
      const lPacked = bytes[pos + 8]!;
      pos += 9;

      let palette = gct;
      if ((lPacked & 0x80) !== 0) {
        const lctSize = 1 << ((lPacked & 0x07) + 1);
        palette = bytes.subarray(pos, pos + lctSize * 3);
        pos += lctSize * 3;
      }

      const minCodeSize = bytes[pos++]!;
      const chunks: Uint8Array[] = [];
      let totalLen = 0;
      while (pos < bytes.length) {
        const len = bytes[pos++]!;
        if (len === 0) break;
        const slice = bytes.subarray(pos, pos + len);
        chunks.push(slice);
        totalLen += len;
        pos += len;
      }
      const joined = new Uint8Array(totalLen);
      let jOff = 0;
      for (const ch of chunks) {
        joined.set(ch, jOff);
        jOff += ch.length;
      }

      if (gceDisposal === 3) {
        previousSnapshot = new Uint8ClampedArray(canvas);
      }

      const indices = decodeGifLzw(minCodeSize, joined, imgW * imgH);
      const interlaced = (lPacked & 0x40) !== 0;

      const rowOrder: number[] = [];
      if (interlaced) {
        for (const [start, step] of [
          [0, 8],
          [4, 8],
          [2, 4],
          [1, 2],
        ] as const) {
          for (let r = start; r < imgH; r += step) rowOrder.push(r);
        }
      } else {
        for (let r = 0; r < imgH; r++) rowOrder.push(r);
      }

      if (palette) {
        for (let row = 0; row < imgH; row++) {
          const destY = top + rowOrder[row]!;
          if (destY < 0 || destY >= screenH) continue;
          for (let col = 0; col < imgW; col++) {
            const colorIdx = indices[row * imgW + col]!;
            if (colorIdx === gceTransparent) continue;
            const destX = left + col;
            if (destX < 0 || destX >= screenW) continue;
            const pOff = colorIdx * 3;
            const cOff = (destY * screenW + destX) * 4;
            canvas[cOff] = palette[pOff] ?? 0;
            canvas[cOff + 1] = palette[pOff + 1] ?? 0;
            canvas[cOff + 2] = palette[pOff + 2] ?? 0;
            canvas[cOff + 3] = 255;
          }
        }
      }

      frames.push({
        width: screenW,
        height: screenH,
        data: new Uint8ClampedArray(canvas),
        durationMs: gceDelayMs,
      });

      if (gceDisposal === 2) {
        for (let r = top; r < top + imgH && r < screenH; r++) {
          for (let c = left; c < left + imgW && c < screenW; c++) {
            const cOff = (r * screenW + c) * 4;
            canvas[cOff] = 0;
            canvas[cOff + 1] = 0;
            canvas[cOff + 2] = 0;
            canvas[cOff + 3] = 0;
          }
        }
      } else if (gceDisposal === 3 && previousSnapshot) {
        canvas.set(previousSnapshot);
        previousSnapshot = null;
      }

      gceDelayMs = 100;
      gceDisposal = 0;
      gceTransparent = -1;
    }
  }

  return frames;
}

async function decodeAndUpscaleInternal(
  url: string,
  mode: SpriteUpscaleMode
): Promise<UpscaledGifSequence> {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) {
    throw new Error(`Failed to fetch sprite ${url}: ${res.status}`);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  const rawFrames =
    (await decodeWithImageDecoder(bytes)) ?? decodeGifPure(bytes);

  if (!rawFrames || rawFrames.length === 0) {
    throw new Error(`No frames decoded for ${url}`);
  }

  const frames = rawFrames.map((f) => upscaleFrameToCanvas(f, mode));
  return {
    width: frames[0]!.canvas.width,
    height: frames[0]!.canvas.height,
    frames,
  };
}

/**
 * Fetches, decodes, and upscales an animated GIF frame-by-frame with crisp
 * pixel art scaling and oneko-style black ink outlines.
 */
export function getUpscaledGifSequence(
  url: string,
  mode: SpriteUpscaleMode = "shimeji"
): Promise<UpscaledGifSequence> {
  const key = cacheKey(url, mode);
  const existing = sequenceCache.get(key);
  if (existing) {
    sequenceCache.delete(key);
    sequenceCache.set(key, existing);
    return existing;
  }

  const promise = decodeAndUpscaleInternal(url, mode)
    .then((seq) => {
      resolvedCache.set(key, seq);
      return seq;
    })
    .catch((err) => {
      sequenceCache.delete(key);
      resolvedCache.delete(key);
      throw err;
    });

  if (sequenceCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = sequenceCache.keys().next().value;
    if (oldestKey !== undefined) {
      sequenceCache.delete(oldestKey);
      resolvedCache.delete(oldestKey);
    }
  }
  sequenceCache.set(key, promise);
  return promise;
}
