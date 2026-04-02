#!/usr/bin/env node
/**
 * Run: node generate-icons.js
 * Generates PWA icons from the SVG using sharp (npm install sharp)
 * OR just use https://realfavicongenerator.net with the vv-icon.svg
 */

const fs = require("fs");
const path = require("path");

const SIZES = [72, 96, 128, 144, 192, 512];
const OUT = path.join(__dirname, "public", "icons");

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

try {
  const sharp = require("sharp");
  const svgBuf = fs.readFileSync(path.join(__dirname, "public", "vv-icon.svg"));
  Promise.all(
    SIZES.map(size =>
      sharp(svgBuf).resize(size, size).png().toFile(path.join(OUT, `icon-${size}.png`))
    )
  ).then(() => console.log("✅ Icons generated in public/icons/"));
} catch {
  console.log(`
⚠️  'sharp' not installed. To generate icons automatically:
   npm install sharp --save-dev
   node generate-icons.js

OR manually upload public/vv-icon.svg to:
   https://realfavicongenerator.net
and place the output PNGs in public/icons/ as:
   icon-72.png, icon-96.png, icon-128.png,
   icon-144.png, icon-192.png, icon-512.png
`);
}
