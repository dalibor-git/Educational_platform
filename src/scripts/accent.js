// Colours for topic pages, taken from the brain map so a topic looks the same everywhere:
// a brain part uses its own colour, a cognitive topic blends the parts it is linked to.
import brain from '../data/brain.json';
import { related } from '../data/topics.js';

const parts = [...brain.outside.layers, ...brain.inside.layers].filter((l) => l.clickable);
const partColours = (name) => parts.find((l) => l.name === name) ?? { c1: '#ffffff', c2: '#dcdae8' };

// Returns CSS custom properties: --accent (solid colour) and --accent-bg (for larger areas)
export function accentStyle(topic) {
  if (topic.kind === 'brain') {
    const { c1, c2 } = partColours(topic.name);
    return `--accent: ${c2}; --accent-bg: radial-gradient(circle at 35% 30%, ${c1}, ${c2})`;
  }
  const colours = related(topic).map((t) => partColours(t.name).c2);
  const bg = colours.length > 1 ? `linear-gradient(135deg, ${colours.join(', ')})` : colours[0];
  return `--accent: ${colours[0]}; --accent-bg: ${bg}`;
}
