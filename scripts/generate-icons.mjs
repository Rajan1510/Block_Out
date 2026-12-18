/**
 * Pure Node.js icon generator for BLOCK OUT!
 * Generates PWA PNGs, apple-touch-icon, favicon.ico, Android adaptive icons,
 * and iOS AppIcon.appiconset from our orange LEGO studded block design.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeICO(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(1, 4); // 1 image
  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, pngBuf]);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function blendPixel(buf, idx, r, g, b, a) {
  const alpha = clamp(a, 0, 1);
  if (alpha <= 0) return;
  const inv = 1 - alpha;
  buf[idx] = Math.round(buf[idx] * inv + r * alpha);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * alpha);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * alpha);
  buf[idx + 3] = Math.round(clamp(buf[idx + 3] / 255 + alpha * (1 - buf[idx + 3] / 255), 0, 1) * 255);
}

function sdRoundBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdEllipse(px, py, cx, cy, rx, ry) {
  const nx = (px - cx) / rx;
  const ny = (py - cy) / ry;
  return (Math.hypot(nx, ny) - 1) * Math.min(rx, ry);
}

function renderIconRGBA(size, options = {}) {
  const { maskable = false, foregroundOnly = false, backgroundOnly = false, roundCorners = true } = options;
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const safeScale = maskable || foregroundOnly ? 0.76 : 1.0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x + 0.5) / scale;
      const v = (y + 0.5) / scale;

      if (!foregroundOnly) {
        // Background gradient #FF9A1F -> #DF4600
        const t = v / 512;
        const br = mix(255, 223, t);
        const bg = mix(154, 70, t);
        const bb = mix(31, 0, t);

        let bgAlpha = 1;
        if (roundCorners && !maskable && !backgroundOnly) {
          const dBg = sdRoundBox(u, v, 256, 256, 256, 256, 112);
          bgAlpha = 1 - smoothstep(-1.5, 1.5, dBg);
        }
        rgba[idx] = Math.round(br);
        rgba[idx + 1] = Math.round(bg);
        rgba[idx + 2] = Math.round(bb);
        rgba[idx + 3] = Math.round(bgAlpha * 255);

        if (rgba[idx + 3] === 0 || backgroundOnly) continue;
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }

      // Transform to inner logo coordinate space
      const lx = (u - 256) / safeScale + 256;
      const ly = (v - 256) / safeScale + 256;

      // Shadow
      const dSh = sdRoundBox(lx, ly, 256, 277, 150, 139, 44);
      if (dSh < 4) {
        const a = (1 - smoothstep(-2, 4, dSh)) * 0.38;
        blendPixel(rgba, idx, 110, 30, 0, a);
      }

      // 3D Bottom Lip
      const dLip = sdRoundBox(lx, ly, 256, 272, 150, 126, 42);
      if (dLip < 2) {
        const lt = clamp((ly - 146) / 252, 0, 1);
        const a = 1 - smoothstep(-1.5, 1.5, dLip);
        blendPixel(rgba, idx, mix(217, 154, lt), mix(104, 59, lt), 0, a);
      }

      // Main block top face
      const dTop = sdRoundBox(lx, ly, 256, 232, 150, 126, 42);
      if (dTop < 2) {
        const ft = clamp((lx - 106 + ly - 106) / 552, 0, 1);
        const a = 1 - smoothstep(-1.5, 1.5, dTop);
        blendPixel(rgba, idx, 255, mix(224, 168, ft), mix(102, 0, ft), a);
        // Subtle top rim highlight
        const dRim = Math.abs(dTop + 3);
        if (dRim < 3) {
          blendPixel(rgba, idx, 255, 240, 168, (1 - dRim / 3) * 0.7 * a);
        }
      }

      // 2x2 LEGO Studs
      const studs = [
        [186, 172],
        [326, 172],
        [186, 282],
        [326, 282],
      ];
      for (const [sx, sy] of studs) {
        const dStudBase = sdEllipse(lx, ly, sx, sy + 14, 44, 38);
        if (dStudBase < 2) {
          blendPixel(rgba, idx, 201, 100, 0, 1 - smoothstep(-1.5, 1.5, dStudBase));
        }
        const dStudTop = sdEllipse(lx, ly, sx, sy, 44, 36);
        if (dStudTop < 2) {
          const st = clamp((ly - (sy - 36)) / 72, 0, 1);
          const a = 1 - smoothstep(-1.5, 1.5, dStudTop);
          blendPixel(rgba, idx, mix(255, 230, st), mix(245, 138, st), mix(184, 0, st), a);
        }
        const dGloss = sdEllipse(lx, ly, sx - 12, sy - 10, 15, 9);
        if (dGloss < 2) {
          blendPixel(rgba, idx, 255, 255, 255, (1 - smoothstep(-1.5, 1.5, dGloss)) * 0.65);
        }
      }

      // Exit arrow badge
      const distBadge = Math.hypot(lx - 384, ly - 378);
      if (distBadge < 60) {
        const borderA = 1 - smoothstep(56, 60, distBadge);
        blendPixel(rgba, idx, 255, 255, 255, borderA);
        if (distBadge < 52) {
          const innerA = 1 - smoothstep(49, 52, distBadge);
          blendPixel(rgba, idx, 49, 46, 129, innerA);
        }
        // Arrow stem + chevron
        const dStem = sdRoundBox(lx, ly, 382, 378, 22, 5.5, 5.5);
        const ax = lx - 404;
        const ay = ly - 378;
        const dTopArm = Math.abs((ax + ay) / Math.SQRT2) < 5.5 && lx >= 386 && lx <= 410 && ly >= 356 && ly <= 382 ? 0 : 99;
        const dBotArm = Math.abs((ax - ay) / Math.SQRT2) < 5.5 && lx >= 386 && lx <= 410 && ly >= 374 && ly <= 400 ? 0 : 99;
        if (dStem < 1.5 || dTopArm === 0 || dBotArm === 0) {
          const aa = dStem < 1.5 ? 1 - smoothstep(-1, 1.5, dStem) : 1;
          blendPixel(rgba, idx, 255, 255, 255, aa);
        }
      }
    }
  }
  return rgba;
}

function writePNG(outPath, size, options = {}) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const rgba = renderIconRGBA(size, options);
  fs.writeFileSync(outPath, encodePNG(size, size, rgba));
}

// 1. PWA & Web Icons
writePNG('public/pwa-192x192.png', 192);
writePNG('public/pwa-512x512.png', 512);
writePNG('public/pwa-maskable-512x512.png', 512, { maskable: true, roundCorners: false });
writePNG('public/apple-touch-icon.png', 180, { roundCorners: false });
writePNG('public/favicon-32x32.png', 32);
writePNG('public/favicon-16x16.png', 16);

const fav64 = encodePNG(64, 64, renderIconRGBA(64));
fs.writeFileSync('public/favicon.ico', encodeICO(fav64, 64));

// 2. Android Adaptive Icons & Legacy Mipmaps
const androidDensities = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
];

for (const [density, legacySize, adaptiveSize] of androidDensities) {
  const dir = `resources/android/mipmap-${density}`;
  writePNG(`${dir}/ic_launcher.png`, legacySize);
  writePNG(`${dir}/ic_launcher_round.png`, legacySize);
  writePNG(`${dir}/ic_launcher_foreground.png`, adaptiveSize, { foregroundOnly: true });
  writePNG(`${dir}/ic_launcher_background.png`, adaptiveSize, { backgroundOnly: true, roundCorners: false });
}

fs.mkdirSync('resources/android/mipmap-anydpi-v26', { recursive: true });
fs.writeFileSync(
  'resources/android/mipmap-anydpi-v26/ic_launcher.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@mipmap/ic_launcher_background"/>
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`
);
fs.writeFileSync(
  'resources/android/mipmap-anydpi-v26/ic_launcher_round.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@mipmap/ic_launcher_background"/>
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`
);

// 3. iOS AppIcon.appiconset
const iosDir = 'resources/ios/AppIcon.appiconset';
fs.mkdirSync(iosDir, { recursive: true });
const iosSizes = [
  ['20', 2, 40, 'iphone'],
  ['20', 3, 60, 'iphone'],
  ['29', 2, 58, 'iphone'],
  ['29', 3, 87, 'iphone'],
  ['40', 2, 80, 'iphone'],
  ['40', 3, 120, 'iphone'],
  ['60', 2, 120, 'iphone'],
  ['60', 3, 180, 'iphone'],
  ['20', 1, 20, 'ipad'],
  ['20', 2, 40, 'ipad'],
  ['29', 1, 29, 'ipad'],
  ['29', 2, 58, 'ipad'],
  ['40', 1, 40, 'ipad'],
  ['40', 2, 80, 'ipad'],
  ['76', 1, 76, 'ipad'],
  ['76', 2, 152, 'ipad'],
  ['83.5', 2, 167, 'ipad'],
  ['1024', 1, 1024, 'ios-marketing'],
];

const imagesJson = [];
for (const [pt, scale, px, idiom] of iosSizes) {
  const filename = `AppIcon-${pt}@${scale}x.png`;
  writePNG(`${iosDir}/${filename}`, px, { roundCorners: false });
  imagesJson.push({
    filename,
    idiom,
    scale: `${scale}x`,
    size: `${pt}x${pt}`,
  });
}

fs.writeFileSync(
  `${iosDir}/Contents.json`,
  JSON.stringify({ images: imagesJson, info: { author: 'xcode', version: 1 } }, null, 2)
);

console.log('Generated all PWA, favicon, Android adaptive, and iOS AppIcon assets.');
