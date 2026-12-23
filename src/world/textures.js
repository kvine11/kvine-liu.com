// Textures painted in code at load time, plus the
// value noise the terrain shares. Browser-only: World's chunk.
import * as THREE from "three";
import { mulberry32 } from "./layout";
import { PALETTE } from "./palette";

// 2D value noise and fractal sum, deterministic.
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (t) => t * t * (3 - 2 * t);
export function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, octaves = 5) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y);
    norm += amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A texture with its own repeat, sharing the painted image.
export function repeated(texture, x, y) {
  const t = texture.clone();
  t.repeat.set(x, y);
  t.needsUpdate = true;
  return t;
}

function grain(g, w, h, amount, rand) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

// A raised block for a height map: flat top, worn edges sloping into the joints.
function raised(g, x, y, w, h, top) {
  for (let k = 0; k < 4; k++) {
    const v = Math.round(255 * top * (0.35 + k * 0.22));
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x + 1.5 + k, y + 1.5 + k, w - 3 - 2 * k, h - 3 - 2 * k);
  }
}

// A tangent-space normal map from a grey height map (Sobel, wrapping).
function normalTexture(hc, strength) {
  const { width: w, height: h } = hc;
  const src = hc.getContext("2d").getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h);
  const out = g.createImageData(w, h);
  const H = (x, y) => src[((((y + h) % h) * w + ((x + w) % w)) * 4)] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * strength;
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      // Canvas y runs down, texture v runs up: flip the y slope.
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const rgb = (r, g, b, k = 1) => `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;

// A tiling 256 × 256 cloud of value noise, for the shaders: cloud shadows,
// brushwork, gusts and the sky all sample it.
export const tileNoise = () =>
  once("noise", () => {
    const N = 256;
    const data = new Uint8Array(N * N * 4);
    const rand = mulberry32(8);
    const cell = Array.from({ length: 64 * 64 }, rand);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let sum = 0;
        let norm = 0;
        for (let o = 0, f = 4, amp = 1; o < 5; o++, f *= 2, amp *= 0.5) {
          const u = (x / N) * f;
          const v = (y / N) * f;
          const [xi, yi] = [Math.floor(u), Math.floor(v)];
          const [a, b] = [smooth(u - xi), smooth(v - yi)];
          const at = (i, j) => cell[(((j % f) + o * 7) % 64) * 64 + (((i % f) + o * 13) % 64)];
          sum += amp * ((at(xi, yi) * (1 - a) + at(xi + 1, yi) * a) * (1 - b) + (at(xi, yi + 1) * (1 - a) + at(xi + 1, yi + 1) * a) * b);
          norm += amp;
        }
        const k = Math.max(0, Math.min(1, ((sum / norm - 0.5) * 1.5) + 0.5));
        data.fill(k * 255, (y * N + x) * 4, (y * N + x) * 4 + 4);
      }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  });

// Weathered masonry: long, low-contrast courses with the odd stone picked
// out, so a wall reads as one huge surface and not as brickwork.
// Its relief (stoneNormal) is drawn from the same stones: each a raised block
// with worn edges, the joints sunk between them.
export const stone = () =>
  once("stone", () => {
    const [c, g] = canvas(512, 512);
    const [hc, hg] = canvas(512, 512);
    const rand = mulberry32(11);
    g.fillStyle = rgb(206, 200, 190);
    g.fillRect(0, 0, 512, 512);
    hg.fillStyle = "#000";
    hg.fillRect(0, 0, 512, 512);
    const rows = 16;
    const h = 512 / rows;
    for (let row = 0; row < rows; row++) {
      let x = -rand() * 60;
      const y = row * h;
      while (x < 512) {
        const w = 44 + rand() * 60;
        raised(hg, x, y, w, h, 0.75 + rand() * 0.25);
        const k = rand() < 0.14 ? 0.94 + rand() * 0.03 : 0.975 + rand() * 0.04;
        g.fillStyle = rgb(210, 203, 192, k);
        g.fillRect(x, y, w, h);
        g.fillStyle = "rgba(110,98,88,0.16)";
        if (rand() < 0.75) g.fillRect(x, y + 2, 1.6, h - 4 - rand() * 10);
        g.fillStyle = "rgba(255,250,238,0.2)";
        g.fillRect(x + 3, y + 2, w - 8, 1.6);
        x += w;
      }
      g.fillStyle = "rgba(104,92,84,0.18)"; // the bed joint, broken here and there
      for (let j = 0; j < 512; j += 32) if (rand() < 0.86) g.fillRect(j, y, 32, 1.6);
    }
    grain(g, 512, 512, 7, rand);
    grain(hg, 512, 512, 18, rand);
    cache.set("stone-normal", normalTexture(hc, 3.2));
    return toTexture(c);
  });
export const stoneNormal = () => (stone(), cache.get("stone-normal"));

// Rounded clay tiles, near white: the roof's own colour tints them.
export const tiles = () =>
  once("tiles", () => {
    const [c, g] = canvas(512, 512);
    const [hc, hg] = canvas(512, 512);
    hg.fillStyle = "#000";
    hg.fillRect(0, 0, 512, 512);
    const rand = mulberry32(13);
    g.fillStyle = rgb(112, 96, 96);
    g.fillRect(0, 0, 512, 512);
    const rows = 16;
    const h = 512 / rows;
    for (let row = 0; row < rows; row++)
      for (let col = -1; col < 17; col++) {
        const k = rand() < 0.1 ? 0.72 + rand() * 0.1 : 0.9 + rand() * 0.14;
        const x = col * 32 + (row % 2) * 16;
        const y = 512 - (row + 1) * h;
        const grad = g.createLinearGradient(x, 0, x + 32, 0);
        grad.addColorStop(0, rgb(196, 184, 184, k));
        grad.addColorStop(0.35, rgb(246, 240, 236, k));
        grad.addColorStop(1, rgb(206, 192, 190, k));
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(x + 1, y - 6, 30, h + 3, [0, 0, 12, 12]);
        g.fill();
        g.fillStyle = "rgba(60,30,40,0.22)"; // shade from the row above
        g.fillRect(x + 1, y, 30, 5);
        // Relief: a half round across the tile, rising toward its lower lip.
        const hgrad = hg.createLinearGradient(x, 0, x + 32, 0);
        hgrad.addColorStop(0, "rgb(40,40,40)");
        hgrad.addColorStop(0.5, "rgb(230,230,230)");
        hgrad.addColorStop(1, "rgb(40,40,40)");
        hg.fillStyle = hgrad;
        hg.beginPath();
        hg.roundRect(x + 1, y - 6, 30, h + 3, [0, 0, 12, 12]);
        hg.fill();
        hg.fillStyle = "rgba(0,0,0,0.5)";
        hg.fillRect(x + 1, y - 6, 30, 7);
      }
    cache.set("tiles-normal", normalTexture(hc, 2.4));
    return toTexture(c);
  });
export const tilesNormal = () => (tiles(), cache.get("tiles-normal"));

// Rounded cobbles, laid in wandering rows.
export const cobbles = () =>
  once("cobbles", () => {
    const [c, g] = canvas(512, 512);
    const rand = mulberry32(14);
    g.fillStyle = rgb(128, 116, 104);
    g.fillRect(0, 0, 512, 512);
    const rows = 13;
    const h = 512 / rows;
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < 11; col++) {
        const w = 512 / 11;
        const k = 0.86 + rand() * 0.2;
        const x = col * w + (row % 2) * (w / 2) + rand() * 5;
        const y = row * h + rand() * 4;
        for (const shift of [0, -512]) {
          g.fillStyle = rgb(222, 212, 198, k * 0.88);
          g.beginPath();
          g.roundRect(x + shift + 1, y + 1, w - 7, h - 7, 11);
          g.fill();
          g.fillStyle = rgb(240, 230, 214, k);
          g.beginPath();
          g.roundRect(x + shift + 3, y + 1, w - 12, h - 13, 10);
          g.fill();
        }
      }
    return toTexture(c);
  });

// A lettered board for a landmark's set piece (themes.js): the first line in
// the serif, the rest in the sans, or all in `font` when a theme names one.
// The faces may still be loading, so it's drawn again once they arrive.
const SERIF = '"Instrument Serif", Georgia, serif';
const SANS = "Inter, system-ui, sans-serif";
export function lettering({ size: [w, h], lines, bg, ink, font }) {
  const px = Math.min(160, 512 / Math.max(w, h));
  const [c, g] = canvas(Math.round(w * px), Math.round(h * px));
  const t = toTexture(c);
  const draw = () => {
    const [W, H] = [c.width, c.height];
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    grain(g, W, H, 14, mulberry32(lines[0].length));
    const rows = lines.length === 1 ? [1] : lines.map((_, i) => (i ? 1 : 1.5));
    const unit = (H * 0.86) / rows.reduce((a, b) => a + b);
    let y = H * 0.07;
    const parts = lines.map((line) => {
      const box = /^\[(x| |-)\] /.exec(line);
      return { box, text: box ? line.slice(4) : line };
    });
    const setFont = (i, px) => (g.font = font ? `500 ${px}px ${font}` : i ? `500 ${px}px ${SANS}` : `400 ${px}px ${SERIF}`);
    const sizes = parts.map(({ box, text }, i) => {
      let px = unit * rows[i] * 0.86;
      const fits = () => {
        setFont(i, px);
        return g.measureText(text).width + (box ? px * 1.1 : 0) < W * 0.88;
      };
      while (!fits() && px > 6) px *= 0.94;
      return px;
    });
    const body = Math.min(...sizes.slice(1)); // one size for the whole list
    parts.forEach(({ box, text }, i) => {
      const px = i ? body : sizes[0];
      setFont(i, px);
      g.fillStyle = g.strokeStyle = ink;
      g.textBaseline = "middle";
      g.textAlign = box ? "left" : "center";
      const mid = y + (unit * rows[i]) / 2;
      const left = W * 0.08;
      g.fillText(text, box ? left + px * 1.1 : W / 2, mid);
      if (box && box[1] !== "-") {
        const s = px * 0.62;
        g.lineWidth = Math.max(1.5, px * 0.08);
        g.strokeRect(left, mid - s / 2, s, s);
        if (box[1] === "x") {
          g.lineWidth *= 1.7;
          g.beginPath();
          g.moveTo(left + s * 0.18, mid);
          g.lineTo(left + s * 0.45, mid + s * 0.3);
          g.lineTo(left + s * 1.1, mid - s * 0.65);
          g.stroke();
        }
      }
      y += unit * rows[i];
    });
    t.needsUpdate = true;
  };
  draw();
  if (document.fonts) Promise.all([document.fonts.load(`400 40px ${SERIF}`), document.fonts.load(`500 40px ${SANS}`)]).then(draw, () => {});
  return t;
}

// The scout's cloak: forest green, a parchment border band and Kevin's own
// "K" monogram.
export const capeEmblem = () =>
  once("cape", () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = "#35532f";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#e6d5b0";
    g.fillRect(0, 462, 512, 22);
    g.fillRect(14, 0, 10, 484);
    g.fillRect(488, 0, 10, 484);
    // The cloak is wider than it is long, so the badge is drawn narrow.
    g.translate(256, 235);
    g.scale(0.8, 1);
    g.strokeStyle = "#e6d5b0";
    g.lineWidth = 9;
    g.strokeRect(-46, -46, 92, 92);
    g.fillStyle = "#e6d5b0";
    g.font = "700 76px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("K", 0, 4);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

// The scout's face, painted for the front projection in scout.js.
export const scoutFace = () =>
  once("face", () => {
    const [c, g] = canvas(512, 512);
    const oval = (x, y, rx, ry, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    };
    const line = (width, color, from, via, to) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(...from);
      g.quadraticCurveTo(...via, ...to);
      g.stroke();
    };
    g.fillStyle = PALETTE.skin;
    g.fillRect(0, 0, 512, 512);
    for (const s of [-1, 1]) {
      const x = 256 + s * 70;
      oval(x + s * 14, 322, 24, 12, "#e4ad8c"); // cheek
      oval(x, 272, 31, 27, "#fbf6ec");
      oval(x - s * 2, 272, 21, 25, "#4a2c1c");
      oval(x - s * 2, 274, 12, 16, "#1a100c");
      oval(x - 8, 264, 5.5, 6, "#ffffff");
      line(12, "#221713", [x - 34, 262], [x, 230], [x + 34, 262]);
      line(3, "#a8735a", [x - 16, 297], [x, 301], [x + 16, 297]);
      line(13, "#2a2020", [x - s * 28, 216], [x + s * 4, 200], [x + s * 34, 214]);
    }
    line(4, "#c08a6a", [248, 330], [256, 335], [264, 330]);
    line(7, "#8a4b3a", [230, 372], [256, 388], [282, 372]);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

export const puff = () =>
  once("puff", () => {
    const [c, g] = canvas(64, 64);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });
