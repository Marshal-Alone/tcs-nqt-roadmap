import fs from 'node:fs';

const mdPath =
  'C:/Users/marsh/.gemini/antigravity/brain/e13b65df-eb63-470d-b851-2b38757fb0d4/.user_uploaded/media_1798797989428_bad2bd9b.md';
const md = fs.readFileSync(mdPath, 'utf8');
const start = md.indexOf('## Original question and answer key');
const section = md.slice(start);
const lines = section.split(/\r?\n/);

const items = [];
for (let i = 0; i < lines.length; i += 1) {
  const m = lines[i].match(/^- \*\*([^*·]+) · ([^*]+):\*\*\s*(.+?)\s*$/);
  if (m) {
    const id = m[1].trim();
    const topic = m[2].trim();
    const prompt = m[3].trim();
    const next = lines[i + 1] || '';
    const am = next.match(/^\s*\*\*Answer:\*\*\s*(.+?)\s*\*\*Why:\*\*\s*(.+)$/);
    const answer = am
      ? am[1].trim()
      : next.replace(/^\s*\*\*Answer:\*\*\s*/, '').trim();
    const explanation = am ? am[2].trim() : '';

    let category = 'quant';
    if (id.startsWith('R-')) category = 'reasoning';
    else if (id.startsWith('V-')) category = 'verbal';
    else if (id.startsWith('E-')) category = 'edge';
    else if (id.startsWith('W')) category = 'weekly';
    else if (id.startsWith('M')) category = 'mock';

    items.push({ id, topic, category, prompt, answer, explanation });
  }
}

const grouped = [
  {
    setId: 'quant-checks',
    title: 'Quant Foundation & Topic Checks (Q-*)',
    category: 'quant',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'quant'),
  },
  {
    setId: 'reasoning-checks',
    title: 'Reasoning Topic Checks (R-*)',
    category: 'reasoning',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'reasoning'),
  },
  {
    setId: 'verbal-checks',
    title: 'Verbal Topic Checks (V-*)',
    category: 'verbal',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'verbal'),
  },
  {
    setId: 'edge-checks',
    title: 'Extra & Edge Practice Checks (E-*)',
    category: 'edge',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'edge'),
  },
  {
    setId: 'weekly-papers',
    title: 'Weekly Review Papers (W1-W6)',
    category: 'weekly',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'weekly'),
  },
  {
    setId: 'mock-papers',
    title: 'Full Mock Papers (M1-M5)',
    category: 'mock',
    source: 'TCS Prep 45-Day Plan',
    items: items.filter((x) => x.category === 'mock'),
  },
].filter((g) => g.items.length > 0);

fs.writeFileSync(
  new URL('./practiceSets.json', import.meta.url),
  JSON.stringify(grouped, null, 2)
);
console.log(
  'Extracted practice sets:',
  grouped.map((g) => `${g.setId}=${g.items.length}`).join(', ')
);
