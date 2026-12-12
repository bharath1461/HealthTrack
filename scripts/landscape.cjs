// Render the dashboard's alpine panorama at 2x. Run with node scripts/landscape.cjs.
const sharp = require("sharp");
let seed = 53;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let svg = `<svg width="2400" height="480" viewBox="0 0 1200 240" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#aeaaff"/><stop offset=".42" stop-color="#e3ceff"/><stop offset=".68" stop-color="#ffe4cd"/></linearGradient>
<linearGradient id="lake" x2="0" y2="1"><stop stop-color="#ead8ff"/><stop offset="1" stop-color="#9995f8"/></linearGradient>
<linearGradient id="haze"><stop stop-color="#efedff"/><stop offset=".29" stop-color="#eeebff"/><stop offset=".58" stop-color="#eae6ff" stop-opacity="0"/></linearGradient>
<radialGradient id="light"><stop stop-color="#fff6d8"/><stop offset="1" stop-color="#ffd8e2" stop-opacity="0"/></radialGradient></defs>
<path fill="url(#sky)" d="M0 0H1200V240H0z"/>
<circle cx="889" cy="111" r="210" fill="url(#light)"/>
<circle cx="889" cy="111" r="48" fill="#fffbe8"/>`;
for (const [x, y, s] of [
  [560, 75, 1],
  [965, 55, 0.7],
  [1020, 66, 1.4],
  [700, 104, 0.6],
  [390, 42, 0.8],
]) {
  svg += `<path transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".4" d="M0 0q16-6 31-5q10-10 23-8q27-31 54 1q22-3 33 7l49 5Z"/>`;
}
function ridge(color, points, trees = 0) {
  let path = "",
    noise = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i];
    for (let x = a; x < c; x++) {
      noise = noise * 0.91 + (rand() - 0.5) * 1.8;
      const y = b + ((d - b) * (x - a)) / (c - a) + noise;
      path += (path ? "L" : "M") + x + " " + y.toFixed(1);
      if (trees && rand() < 0.42) {
        const h =
          Math.min(1, Math.min(Math.abs(x - 806), Math.abs(x - 926)) / 95) *
          trees *
          (0.2 + rand() ** 3) *
          (0.17 + Math.abs(x - 875) / 300);
        svg += `<path fill="${color}" transform="translate(${x} ${y + 3}) scale(${h / 100})" d="M0 -100L-6 -74L-3 -77L-10 -57L-6 -60L-14 -37L-9 -40L-19 -10L-3 -14V1H3V-14L19 -10L9 -40L14 -37L6 -60L10 -57L3 -77L6 -74Z"/>`;
      }
    }
  }
  svg += `<path fill="${color}" d="${path}L${points[0][0] === 425 ? 480 : points[0][0] === 926 ? 1200 : points.at(-1)[0]} 240H${points[0][0] === 926 ? 1200 : points[0][0]}Z"/>`;
}
ridge("#c2a7ef", [
  [320, 130],
  [530, 87],
  [610, 121],
  [742, 83],
  [845, 131],
  [945, 110],
  [984, 88],
  [1010, 96],
  [1130, 43],
  [1200, 69],
]);
ridge("#a18cea", [
  [320, 99],
  [490, 125],
  [622, 85],
  [722, 133],
  [774, 115],
  [890, 153],
  [1040, 99],
  [1095, 105],
  [1200, 63],
]);
ridge(
  "#8474de",
  [
    [340, 89],
    [580, 155],
    [680, 122],
    [793, 160],
    [922, 169],
    [1070, 128],
    [1200, 80],
  ],
  8,
);
ridge(
  "#665bca",
  [
    [330, 164],
    [515, 120],
    [690, 163],
    [827, 179],
    [960, 172],
    [1200, 122],
  ],
  16,
);
svg += '<path fill="url(#lake)" d="M0 175H1200V240H0z"/>';
for (let i = 0; i < 330; i++) {
  const x = i < 100 ? 889 + (rand() - 0.5) * 55 : 570 + rand() * 590;
  svg += `<rect fill="#fffaeb" opacity=".55" x="${x}" y="${175 + rand() * 65}" width="${rand() * 33}" height="${rand() * 1.3}"/>`;
}
ridge(
  "#5147b3",
  [
    [425, 149],
    [620, 179],
    [706, 192],
    [806, 202],
  ],
  34,
);
ridge(
  "#463ba4",
  [
    [926, 209],
    [1010, 189],
    [1160, 157],
    [1200, 130],
  ],
  41,
);
ridge(
  "#30297d",
  [
    [999, 240],
    [1130, 201],
    [1200, 187],
  ],
  85,
);
ridge(
  "#39308f",
  [
    [410, 192],
    [585, 203],
    [743, 241],
  ],
  52,
);
for (const [x, y, s] of [
  [756, 52, 1],
  [794, 38, 0.78],
  [811, 60, 0.55],
  [737, 69, 0.47],
  [975, 84, 0.6],
]) {
  svg += `<path transform="translate(${x} ${y}) scale(${s})" fill="#494282" d="M-12 -5Q-4 -5 0 0Q4 -7 12 -8Q4 -5 0 4Q-4 -2 -12 -5"/>`;
}
svg += '<path fill="url(#haze)" d="M0 0H1200V240H0z"/></svg>';
sharp(Buffer.from(svg))
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
  .then(({ data, info }) => {
    for (let i = 0; i < data.length; i += 3) {
      const delta = (rand() - 0.5) * 10;
      for (let j = i; j < i + 3; j++)
        data[j] = Math.min(255, Math.max(0, data[j] + delta));
    }
    return sharp(data, { raw: info })
      .webp({ quality: 91 })
      .toFile("public/alpine.webp");
  });
