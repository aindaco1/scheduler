import { imageDimensions } from "@dustwave/media-core/image-dimensions";
import { AppError } from "./model";

import { LOGO_MAX_BYTES, LOGO_MAX_DIMENSION, LOGO_TYPES } from "./logo-policy";

export function validateLogo(bytes: Uint8Array, contentType: string) {
  if (bytes.length > LOGO_MAX_BYTES) throw new AppError("logo_too_large", 413);
  if (!LOGO_TYPES.includes(contentType)) throw new AppError("invalid_logo");
  const dimensions = imageDimensions(bytes, contentType);
  if (!dimensions) throw new AppError("invalid_logo");
  const complete =
    contentType === "image/png"
      ? bytes.length >= 45 &&
        [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130].every(
          (byte, i) => bytes[bytes.length - 12 + i] === byte,
        )
      : bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
  if (!complete) throw new AppError("invalid_logo");
  if (
    dimensions.width > LOGO_MAX_DIMENSION ||
    dimensions.height > LOGO_MAX_DIMENSION
  )
    throw new AppError("logo_dimensions");
  return dimensions;
}

// Keep only image data. Work on a bounded copy and never inflate a bitmap
// in the owner object. The admin encoder applies orientation and colour first.
export function cleanLogo(input: Uint8Array, contentType: string) {
  const original = validateLogo(input, contentType);
  const bytes = new Uint8Array(input);
  const view = new DataView(bytes.buffer);
  const png = contentType === "image/png";
  let written = png ? 8 : 2;
  function keep(start: number, end: number) {
    bytes.copyWithin(written, start, end);
    written += end - start;
  }
  function invalid(): never {
    throw new AppError("invalid_logo");
  }
  let complete = false;
  if (png) {
    let pixels = false;
    for (let at = 8; at < bytes.length;) {
      if (at + 12 > bytes.length) invalid();
      const length = view.getUint32(at);
      const end = at + 12 + length;
      if (end > bytes.length) invalid();
      const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
      if ((at === 8) !== (name === "IHDR")) invalid();
      switch (name) {
        case "IHDR":
          if (length !== 13) invalid();
          break;
        case "IDAT":
          if (length) pixels = true;
          break;
        case "PLTE":
          if (pixels || length > 768 || length % 3) invalid();
          break;
        case "tRNS":
          if (pixels || length > 256) invalid();
          break;
        case "IEND":
          if (!pixels || length || end !== bytes.length) invalid();
          complete = true;
          break;
        default:
          // Discard ancillary chunks including text, EXIF and profiles.
          if (!/^[a-z][A-Za-z]{3}$/.test(name)) invalid();
          at = end;
          continue;
      }
      keep(at, end);
      at = end;
    }
  } else {
    let scanned = false;
    for (let at = 2; at < bytes.length;) {
      const start = at;
      if (bytes[at++] !== 0xff) invalid();
      while (bytes[at] === 0xff) at++;
      const marker = bytes[at++];
      if (marker === 0xd9) {
        if (!scanned || at !== bytes.length) invalid();
        keep(start, at);
        complete = true;
        break;
      }
      if (at + 2 > bytes.length) invalid();
      const length = view.getUint16(at);
      if (length < 2 || at + length > bytes.length) invalid();
      at += length;
      // APPn and COM may also occur between progressive scans.
      if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) continue;
      if (![0xc0, 0xc1, 0xc2, 0xc4, 0xda, 0xdb, 0xdd].includes(marker))
        invalid();
      if (marker === 0xda) {
        scanned = true;
        const pixels = at;
        // Inside a scan, FF00 and restart markers are compressed data.
        while (at < bytes.length) {
          if (bytes[at] !== 0xff) {
            at++;
            continue;
          }
          const next = bytes[at + 1];
          if (next !== 0 && !(next >= 0xd0 && next <= 0xd7)) break;
          at += 2;
        }
        if (at === pixels) invalid();
      }
      keep(start, at);
    }
  }
  if (!complete) invalid();
  const result = bytes.subarray(0, written);
  const dimensions = validateLogo(result, contentType);
  if (
    dimensions.width !== original.width ||
    dimensions.height !== original.height
  )
    invalid();
  return { bytes: result, dimensions };
}
