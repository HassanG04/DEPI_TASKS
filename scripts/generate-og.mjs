// Generates public/og-image.png (1200x630) from an inline SVG using Astro's sharp dependency.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'og-image.png');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="a1" cx="15%" cy="15%" r="55%">
      <stop offset="0%" stop-color="#7C3AED" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#07040D" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="a2" cx="88%" cy="80%" r="50%">
      <stop offset="0%" stop-color="#C026D3" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#07040D" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#A78BFA"/>
      <stop offset="50%" stop-color="#C084FC"/>
      <stop offset="100%" stop-color="#F0ABFC"/>
    </linearGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8B5CF6"/>
      <stop offset="100%" stop-color="#E879F9"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#07040D"/>
  <rect width="1200" height="630" fill="url(#a1)"/>
  <rect width="1200" height="630" fill="url(#a2)"/>
  <rect x="44" y="44" width="1112" height="542" rx="28" fill="#140B24" fill-opacity="0.68" stroke="#A78BFA" stroke-opacity="0.28" stroke-width="1.5"/>

  <rect x="92" y="96" width="54" height="54" rx="15" fill="url(#ring)"/>
  <text x="119" y="131" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="800">HG</text>
  <text x="164" y="119" fill="#C084FC" font-family="Consolas, monospace" font-size="16" font-weight="700" letter-spacing="2.4">MY DEPI'S JOURNEY - HASSAN</text>
  <text x="164" y="144" fill="#B0A2C9" font-family="Segoe UI, Arial, sans-serif" font-size="17">Digital Egypt Pioneers Initiative · Microsoft Data Engineering · Round 5</text>

  <text x="92" y="252" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="60" font-weight="800">Ten modules. One capstone.</text>
  <text x="92" y="324" fill="url(#brand)" font-family="Segoe UI, Arial, sans-serif" font-size="60" font-weight="800">Engineered data systems.</text>

  <text x="92" y="388" fill="#B0A2C9" font-family="Segoe UI, Arial, sans-serif" font-size="24">Python · SQL Server · Data Pipelines · Big Data · Azure · AI · NVIP</text>

  <rect x="92" y="456" width="212" height="48" rx="24" fill="#10B981" fill-opacity="0.16" stroke="#34D399" stroke-opacity="0.5"/>
  <text x="198" y="486" text-anchor="middle" fill="#34D399" font-family="Consolas, monospace" font-size="17" font-weight="700">✓ TRACK COMPLETE</text>

  <text x="1108" y="486" text-anchor="end" fill="#A78BFA" font-family="Consolas, monospace" font-size="19" font-weight="700">depi-tasks-pi.vercel.app</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
console.log('[og-image] wrote public/og-image.png (1200x630)');
