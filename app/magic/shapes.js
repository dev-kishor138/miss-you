export const COUNT = 3500;
const rand = (a) => (Math.random() - 0.5) * a;

export function heart(i) {
  const t = Math.random() * Math.PI * 2;
  const r = i % 3 === 0 ? Math.sqrt(Math.random()) : 1; // kichu bhitore, baki border e
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [(x * r) / 17, (y * r) / 17, rand(0.15), 0xff3d7f];
}

export function flower(i) {
  const t = Math.random() * Math.PI * 2;
  if (i % 6 === 0) return [Math.cos(t) * Math.random() * 0.2, Math.sin(t) * Math.random() * 0.2, rand(0.1), 0xffd84d];
  const r = Math.abs(Math.cos(3 * t)) * (0.35 + 0.65 * Math.sqrt(Math.random()));
  return [r * Math.cos(t), r * Math.sin(t), rand(0.15), r > 0.6 ? 0xff8fc8 : 0xc56bff];
}

export function cloud() {
  return [rand(3), rand(3), rand(1), 0x7a6cff];
}

// text ke dot e bhange
export function textPoints(text) {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 260;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  let size = 180;
  do ctx.font = `bold ${size}px system-ui, sans-serif`;
  while (ctx.measureText(text).width > 860 && (size -= 6) > 30);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 450, 130);
  const data = ctx.getImageData(0, 0, 900, 260).data;
  const points = [];
  for (let y = 0; y < 260; y += 3)
    for (let x = 0; x < 900; x += 3)
      if (data[(y * 900 + x) * 4 + 3] > 128) points.push([(x - 450) / 430, (130 - y) / 430]);
  return points;
}
