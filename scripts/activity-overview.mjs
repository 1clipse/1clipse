// Run from the repository root with an authenticated GitHub CLI.
import { projectCard } from './project-cards.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const types = ['commit', 'pullRequest', 'issue', 'pullRequestReview'];
const fields = types.map(type => `
  ${type}: ${type}ContributionsByRepository(maxRepositories: 100) {
    repository { nameWithOwner visibility }
    contributions { totalCount }
  }`).join('\n');
const projects = {
  archify: 'tt-a1i/archify',
  'cc-switch': 'farion1231/cc-switch',
  hive: 'tt-a1i/hive',
  ccb: 'SeemSeam/claude_codex_bridge',
  verge: 'zzzgydi/verge',
};
const alias = key => key.replaceAll('-', '_');
const starQuery = Object.entries(projects).map(([key, slug]) => {
  const [owner, name] = slug.split('/');
  return `${alias(key)}: repository(owner:"${owner}", name:"${name}") { stargazerCount }`;
}).join('\n');
const query = `query { user(login:"1clipse") { contributionsCollection { ${fields} } } ${starQuery} }`;
const result = JSON.parse(execFileSync('gh', ['api', 'graphql', '-f', 'query=' + query]));
if (result.errors?.length) throw new Error('Incomplete GitHub data');

// The merged-prs workflow maintains these links in the contribution section.
const readme = readFileSync('README.md', 'utf8');
const section = readme.split('## Selected contributions')[1]?.split('<!-- merged-prs:end -->')[0];
if (!section) throw new Error('Missing contributions section');
const merged = new Set(Array.from(section.matchAll(/href="https:\/\/github\.com\/([\w-]+\/[\w.-]+\/pull\/[1-9]\d*)"/g),
  match => match[1].toLowerCase()));

const pending = new Map();
function updateText(file, id, value) {
  const source = pending.get(file) ?? readFileSync(file, 'utf8');
  const field = new RegExp(`(<(?:text|tspan)\\b[^>]*\\bid="${id}"[^>]*>)[^<]*(?=</(?:text|tspan)>)`, 'g');
  if (source.match(field)?.length !== 1) throw new Error(`Expected one #${id} in ${file}`);
  pending.set(file, source.replace(field, (_, opening) => opening + value));
}

const headers = ['assets/header-dark.svg', 'assets/header-light.svg'];
for (const [key, slug] of Object.entries(projects)) {
  const count = result.data[alias(key)]?.stargazerCount;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error(`Missing or invalid stars for ${slug}`);
  const stars = '★ ' + count.toLocaleString('en-US');
  const prs = [...merged].filter(link => link.startsWith(slug.toLowerCase() + '/pull/')).length;
  if (!prs) throw new Error(`Missing merged PRs for ${slug}`);
  const prCount = prs === 1 ? '1 PR' : prs + ' PRs';
  pending.set('assets/' + key + '.svg', projectCard(key, stars, prCount, false));
  pending.set('assets/' + key + '-mobile.svg', projectCard(key, stars, prCount, true));
  for (const header of headers) {
    updateText(header, 'stars-' + key, stars);
    updateText(header, 'prs-' + key, prCount);
  }
}
for (const header of headers) updateText(header, 'merged-total', String(merged.size));

const repositories = new Set();
const groups = result.data.user.contributionsCollection;
const totals = types.map(type => {
  if (groups[type].length >= 100) throw new Error('Check for truncated repository list');
  // An authenticated viewer may have access to private and internal projects.
  groups[type] = groups[type].filter(entry => entry.repository.visibility === 'PUBLIC');
  return groups[type].reduce((total, {repository, contributions}) => {
    if (!/^[\w-]+\/[\w.-]+$/.test(repository.nameWithOwner)) throw new Error('Unexpected repository name');
    repositories.add(repository.nameWithOwner);
    return total + contributions.totalCount;
  }, 0);
});
const total = totals.reduce((sum, count) => sum + count, 0);
if (!Number.isSafeInteger(total) || total <= 0) throw new Error('No activity returned');

const shares = totals.map(n => 100 * n / total);
const percentages = shares.map(Math.floor);
const order = types.map((_, i) => i).sort((a, b) => shares[b] % 1 - shares[a] % 1);
for (const i of order.slice(0, 100 - percentages.reduce((a, b) => a + b))) percentages[i]++;
const [left, bottom, right, top] = totals.map(n => Math.round(92 * n / Math.max(...totals)));
const points = [[-left, 0], [0, bottom], [right, 0], [0, -top]];
const labels = ['Commits', 'Pull requests', 'Issues', 'Code reviews'];
const positions = [[-114, -4, 'end'], [0, 120, 'middle'], [114, -4, 'start'], [0, -124, 'middle']];
const prs = groups.pullRequest.toSorted((a, b) =>
  b.contributions.totalCount - a.contributions.totalCount ||
  a.repository.nameWithOwner.localeCompare(b.repository.nameWithOwner)
).slice(0, 3);
const maxPr = Math.max(1, ...prs.map(p => p.contributions.totalCount));
const rows = prs.map(({repository, contributions}, i) => {
  const slug = repository.nameWithOwner;
  const name = slug.length > 34 ? slug.slice(0, 31) + '…' : slug;
  const barW = Math.max(16, Math.round(140 * contributions.totalCount / maxPr));
  return `    <g transform="translate(0 ${160 + 48 * i})">
      <path class="icon" d="M5 -8v10m12 0v-8q0-4-4-4h-2m2-3-3 3 3 3M5 -8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M5 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M17 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5"/>
      <text x="32" y="2" class="repo">${name}</text>
      <rect x="230" y="-8" width="140" height="8" rx="4" class="track"/>
      <rect x="230" y="-8" width="${barW}" height="8" rx="4" class="bar"/>
      <text x="394" y="3" text-anchor="end" class="count">${contributions.totalCount}</text>
    </g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="324" viewBox="0 0 960 324" role="img" aria-labelledby="title desc">
  <title id="title">Activity overview</title>
  <desc id="desc">Public GitHub contributions over the past year. ${labels.map((label, i) => totals[i] + ' ' + label.toLowerCase()).join(', ')}.</desc>
  <defs>
    <linearGradient id="polyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e06d44" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0.34"/>
    </linearGradient>
    <linearGradient id="barGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e06d44"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <style>
    text { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif; font-size:15px; fill:#27272a }
    .mono { font-family:ui-monospace,SFMono-Regular,'Cascadia Code',Consolas,monospace }
    .title { font-size:21px; font-weight:700; letter-spacing:-0.4px }
    .note { fill:#71717a; font-size:14px }
    .repo { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; fill:#18181b; font-size:13.5px; font-weight:500 }
    .count { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; fill:#cf5c36; font-size:14px; font-weight:700 }
    .card { fill:#f8f6f1 }
    .rule { stroke:#e4e0d8 }
    .grid-ring { fill:none; stroke:#e4e0d8; stroke-dasharray:3 5 }
    .icon { stroke:#cf5c36; fill:none; stroke-width:1.7; stroke-linejoin:round }
    .axis { stroke:#cf5c36; stroke-width:1.8; stroke-linecap:round; stroke-opacity:0.45 }
    .area { fill:url(#polyGrad); stroke:#e06d44; stroke-width:2; stroke-linejoin:round }
    .node { fill:#f8f6f1; stroke:#e06d44; stroke-width:2.2 }
    .track { fill:#ebe6dc }
    .bar { fill:url(#barGrad); transform-origin:230px 0; animation:grow 1s ease-out both }
    .pulse-poly { transform-origin:0 0; animation:breath 5s ease-in-out infinite }
    @keyframes breath { 0%,100% { transform:scale(0.97); opacity:0.88 } 50% { transform:scale(1.03); opacity:1 } }
    @keyframes grow { from { transform:scaleX(0) } to { transform:scaleX(1) } }
    @media (prefers-color-scheme: dark) {
      text { fill:#f4f4f5 }
      .note { fill:#a1a1aa }
      .repo { fill:#e4e4e7 }
      .count { fill:#f59e0b }
      .card { fill:#09090b }
      .rule { stroke:#232329 }
      .grid-ring { stroke:#232329 }
      .icon { stroke:#e06d44 }
      .axis { stroke:#e06d44; stroke-opacity:0.4 }
      .node { fill:#09090b; stroke:#f59e0b }
      .track { fill:#18181b }
    }
    @media (prefers-reduced-motion: reduce) {
      .bar, .pulse-poly { animation:none }
    }
  </style>
  <rect class="card rule" x=".5" y=".5" width="959" height="323" rx="16"/>
  <path class="rule" d="M472 28V296"/>
  <g transform="translate(36 0)">
    <text class="title" y="52">Activity overview</text>
    <text class="note" y="80">${total} public contributions across ${repositories.size} repositories</text>
    <text class="note mono" y="122" font-size="11.5" letter-spacing="1.2">TOP PULL REQUEST REPOSITORIES</text>
${rows.join('\n')}
  </g>
  <g transform="translate(720 162)">
    <polygon class="grid-ring" points="-92,0 0,92 92,0 0,-92"/>
    <polygon class="grid-ring" points="-52,0 0,52 52,0 0,-52"/>
    <path class="axis" d="M-96 0H96M0 -96V96"/>
    <g class="pulse-poly">
      <polygon class="area" points="${points.map(p => p.join(',')).join(' ')}"/>
${points.map(([x, y]) => `      <circle class="node" cx="${x}" cy="${y}" r="4"/>`).join('\n')}
    </g>
${positions.map(([x, y, anchor], i) => `    <text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="700" font-size="14">${percentages[i]}%<tspan class="note" font-weight="400" font-size="12.5" x="${x}" dy="19">${labels[i]}</tspan></text>`).join('\n')}
  </g>
</svg>
`;
// Validate every project, SVG field and activity group before replacing any files.
pending.set('assets/activity-overview.svg', svg);
for (const [path, content] of pending) {
  if (!existsSync(path) || readFileSync(path, 'utf8') !== content) writeFileSync(path, content);
}
