// Run from the repository root with an authenticated GitHub CLI.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const types = ['commit', 'pullRequest', 'issue', 'pullRequestReview'];
const fields = types.map(type => `
  ${type}: ${type}ContributionsByRepository(maxRepositories: 100) {
    repository { nameWithOwner visibility }
    contributions { totalCount }
  }`).join('\n');
const query = `query { user(login:"1clipse") { contributionsCollection { ${fields} } } }`;
const result = JSON.parse(execFileSync('gh', ['api', 'graphql', '-f', 'query=' + query]));
if (result.errors) throw new Error('Incomplete contribution data');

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
const [left, bottom, right, top] = totals.map(n => Math.round(96 * n / Math.max(...totals)));
const points = [[-left, 0], [0, bottom], [right, 0], [0, -top]];
const labels = ['Commits', 'Pull requests', 'Issues', 'Code reviews'];
const positions = [[-114, -3, 'end'], [0, 122, 'middle'], [114, -3, 'start'], [0, -128, 'middle']];
const prs = groups.pullRequest.toSorted((a, b) =>
  b.contributions.totalCount - a.contributions.totalCount ||
  a.repository.nameWithOwner.localeCompare(b.repository.nameWithOwner)
).slice(0, 3);
const rows = prs.map(({repository, contributions}, i) => {
  const slug = repository.nameWithOwner;
  const name = slug.length > 34 ? slug.slice(0, 31) + '…' : slug;
  return `    <g transform="translate(0 ${166 + 44 * i})">
      <path class="icon" d="M5 -8v10m12 0v-8q0-4-4-4h-2m2-3-3 3 3 3M5 -8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M5 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M17 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5"/>
      <text x="34" y="3" class="repo">${name}</text>
      <text x="390" y="3" text-anchor="end" font-weight="600">${contributions.totalCount}</text>
    </g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="940" height="324" viewBox="0 0 940 324" role="img" aria-labelledby="title desc">
  <title id="title">Activity overview</title>
  <desc id="desc">Public GitHub contributions over the past year. ${labels.map((label, i) => totals[i] + ' ' + label.toLowerCase()).join(', ')}.</desc>
  <style>
    text { font-family:'Segoe UI','DejaVu Sans',sans-serif; font-size:18px; fill:#1f2328 }
    .title { font-size:24px; font-weight:600 }
    .note { fill:#59636e; font-size:16px }
    .repo { fill:#0969da; font-size:17px }
    .card { fill:#fff }
    .rule { stroke:#d1d9e0 }
    .icon { stroke:#59636e; fill:none; stroke-width:1.8; stroke-linejoin:round }
    .axis { stroke:#116329; stroke-width:2.5; stroke-linecap:round }
    .area { fill:#40c463; fill-opacity:.52 }
    @media (prefers-color-scheme: dark) {
      text { fill:#f0f6fc }
      .note { fill:#b1bac4 }
      .repo { fill:#58a6ff }
      .card { fill:#0d1117 }
      .rule { stroke:#3d444d }
      .icon { stroke:#b1bac4 }
      .axis { stroke:#56d364 }
      .area { fill:#2ea043; fill-opacity:.68 }
    }
  </style>
  <rect class="card rule" x=".5" y=".5" width="939" height="323" rx="10"/>
  <path class="rule" d="M463 24V300"/>
  <g transform="translate(34 0)">
    <text class="title" y="52">Activity overview</text>
    <text class="note" y="84">${total} contributions to ${repositories.size} public repositories</text>
    <text class="note" y="126" font-weight="600">Most pull requests this past year</text>
${rows.join('\n')}
  </g>
  <g transform="translate(710 156)">
    <polygon class="area" points="${points.map(p => p.join(',')).join(' ')}"/>
    <path class="axis" d="M-96 0H96M0 -96V96"/>
${points.map(([x, y]) => `    <circle class="card axis" cx="${x}" cy="${y}" r="4"/>`).join('\n')}
${positions.map(([x, y, anchor], i) => `    <text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="600">${percentages[i]}%<tspan class="note" font-weight="400" x="${x}" dy="21">${labels[i]}</tspan></text>`).join('\n')}
  </g>
</svg>
`;
writeFileSync('assets/activity-overview.svg', svg);
