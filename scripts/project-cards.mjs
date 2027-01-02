import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL('../assets/upstream/' + name, import.meta.url));

// The illustration on the right reflects the patch, not repository metrics.
const cards = {
  archify: {
    name: 'Archify', color: '#1685d1',
    title: 'Less clutter in interactive diagrams',
    summary: 'Made tooltips optional and kept screen reader labels.',
    art: `<path d="M18 40H44Q52 40 52 32V21Q52 14 60 14H90M52 32V59Q52 66 60 66H90"/>
      <rect x="3" y="29" width="24" height="22" rx="6" class="tile"/>
      <rect x="87" y="4" width="32" height="20" rx="6" class="tile"/>
      <rect x="87" y="56" width="32" height="20" rx="6" class="tile"/>
      <circle class="pulse" cx="52" cy="40" r="4" fill="currentColor"/>`,
  },
  'cc-switch': {
    name: 'CC Switch', color: '#e36d36',
    title: 'Accurate token counts for Codex forks',
    summary: 'Fixed undercounts when a session resumes after a pause.',
    art: `<path d="M4 64H119" opacity=".4"/>
      ${[15,29,20,44,31,50,38].map((h,i) =>
        `<rect x="${8+i*16}" y="${59-h}" width="9" height="${h}" rx="3" fill="currentColor" stroke="none" opacity="${i===5 ? 1 : .46}" class="meter" style="animation-delay:-${i*.4}s"/>`).join('')}`,
  },
  hive: {
    name: 'Hive', color: '#0f9e89',
    title: 'Smoother terminal input',
    summary: 'Fixed scrolling in Claude and cursor movement in Codex.',
    art: `<rect x="11" y="8" width="101" height="64" rx="9" class="tile"/>
      <path d="M11 25H112M27 39L36 47L27 55M45 55H60" stroke-width="2.6"/>
      <path d="M22 17H23M30 17H31M38 17H39" stroke-width="3"/>
      <rect x="66" y="41" width="7" height="15" class="pulse" stroke="none" fill="currentColor"/>`,
  },
  ccb: {
    name: 'CCB Bridge', color: '#c58a22',
    title: 'Native Windows support',
    summary: 'Improved startup, reconnection and terminal input.',
    art: `<path d="M4 61H119M24 70V13M99 70V13M4 48Q17 36 24 13Q61 81 99 13Q105 36 119 48"/>
      <path d="M36 32V61M48 43V61M61 47V61M74 43V61M86 32V61M13 38V61M110 38V61" opacity=".55"/>
      <circle cx="24" cy="13" r="3" class="pulse" fill="currentColor"/><circle cx="99" cy="13" r="3" fill="currentColor"/>`,
  },
  verge: {
    name: 'Verge', color: '#8a6bb3',
    title: 'PowerShell and system tray support',
    summary: 'Added a tray startup option and fixed proxy commands.',
    art: `<path d="M14 58H81A12 12 0 0 0 81 34H44A10 10 0 0 1 44 14H108" stroke-dasharray="5 5" class="route"/>
      <circle cx="14" cy="58" r="7" class="tile"/><path d="M100 6L109 14 100 22"/>
      <circle cx="81" cy="34" r="5" fill="currentColor"/>`,
  },
};

function logo(key) {
  if (key === 'archify') {
    const symbol = source('archify-lockup-light.svg').toString().match(/<g [^>]+>([\s\S]*?)<\/g>/)[1];
    return `<g transform="translate(-3 1) scale(.16)">${symbol}</g>`;
  }
  if (key === 'verge') {
    return `<image x="-6" y="-6" width="70" height="70" href="data:image/svg+xml;base64,${source('verge.svg').toString('base64')}"/>`;
  }
  return `<image width="58" height="58" clip-path="url(#icon)" href="data:image/png;base64,${source(key+'-card.png').toString('base64')}"/>`;
}

export function projectCard(key, stars, prs, mobile) {
  const { name, color, title, summary, art } = cards[key];
  const [width, height] = mobile ? [430, 142] : [960, 112];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
  <title>${name} · ${stars} · ${prs}</title>
  <desc>${title}. ${summary}</desc>
  <defs>
    <clipPath id="icon"><rect width="58" height="58" rx="12"/></clipPath>
    <linearGradient id="wash">
      <stop stop-color="${color}" stop-opacity=".065"/>
      <stop offset=".42" stop-color="${color}" stop-opacity="0"/>
      <stop offset="1" stop-color="${color}" stop-opacity=".08"/>
    </linearGradient>
  </defs>
  <style>
    svg { color: ${color} }
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; fill:#211f1d }
    .paper { fill:#fbfaf7; stroke:#e9e5de }
    .detail { fill:#5d5955 }
    .metric { font: 600 15px ui-monospace, Consolas, monospace; fill:#aa530f }
    .merged { fill:#635d58; font-weight:400 }
    .tile { fill:currentColor; fill-opacity:.12 }
    @media (prefers-color-scheme:dark) {
      .paper { fill:#15171b; stroke:#2b3038 }
      text { fill:#f7f4f1 }
      .detail,.merged { fill:#bfc4cc }
      .metric:not(.merged) { fill:#ffc16b }
    }
    @media (prefers-reduced-motion:no-preference) {
      .pulse { animation: breathe 2.8s ease-in-out infinite }
      .meter { transform-origin:0 59px; animation: level 3s ease-in-out infinite }
      .route { animation: flow 3s linear infinite }
    }
    @keyframes breathe { 50% {opacity:.22} }
    @keyframes level { 50% {transform:scaleY(.64)} }
    @keyframes flow { to {stroke-dashoffset:-40} }
  </style>
  <rect class="paper" x=".5" y=".5" width="${width-1}" height="${height-1}" rx="16"/>
  <rect width="${width}" height="${height}" rx="16" fill="url(#wash)"/>
  <g transform="${mobile?'translate(19 15) scale(.76)':'translate(26 27)'}">${logo(key)}</g>
  <text x="${mobile?75:106}" y="${mobile?46:50}" font-size="${mobile?24:26}" font-weight="700" letter-spacing="-.7">${name}</text>
  <g transform="${mobile?'translate(407 32)':'translate(106 78)'}" text-anchor="${mobile?'end':'start'}">
    <text class="metric" id="repo-stars">${stars}</text>
    <text class="metric merged" x="${mobile?0:106}" y="${mobile?21:0}">${prs}</text>
  </g>
  ${mobile ? '<path d="M20 71H410" stroke="currentColor" opacity=".23"/>' : `<path d="M307 24V88" stroke="currentColor" opacity=".25"/>
  <g transform="translate(807 16)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${art}</g>`}
  <text x="${mobile?20:337}" y="${mobile?99:50}" font-size="${mobile?18:21}" font-weight="600" letter-spacing="-.3">${title}</text>
  <text x="${mobile?20:337}" y="${mobile?123:78}" font-size="${mobile?14.5:16.5}" class="detail">${summary}</text>
</svg>
`;
}
