// All topics of the platform, read from the Markdown files in src/content/
// (topics/<slug>.md and subtopics/<topic>/<slug>.md, fields defined in src/content.config.ts).
// To add or change a topic, edit those files (or use /admin), not this one.
// The map links its parts and bubbles here by slug (see slugify), so a part named
// "Frontal lobe" on the map opens /topics/frontal-lobe.
import { getCollection } from 'astro:content';
import brain from './brain.json';

export const slugify = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const byOrder = (a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id);

const topicFiles = (await getCollection('topics')).sort(byOrder);
const subtopicFiles = (await getCollection('subtopics')).sort(byOrder);

export const topics = topicFiles.map((t) => ({
  ...t.data,
  slug: t.id,
  subtopics: subtopicFiles
    .filter((s) => s.id.startsWith(`${t.id}/`))
    .map((s) => ({ ...s.data, name: s.data.title, slug: s.id.split('/')[1], entry: s })),
}));

export const kindLabel = { brain: 'Brain part', cognitive: 'Cognitive science' };

export const topicBySlug = (slug) => {
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) throw new Error(`No topic "${slug}": add src/content/topics/${slug}.md`);
  return topic;
};

// Topics linked to this one, in both directions (brain part <-> cognitive topic)
export const related = (topic) =>
  topic.kind === 'cognitive'
    ? topic.links.map(topicBySlug)
    : topics.filter((t) => t.links.includes(topic.slug));

// Checks at build time, so a mistake in a content file stops the build with a clear message
// instead of producing a broken link or a grey topic.
const mapParts = [...brain.outside.layers, ...brain.inside.layers].filter((l) => l.clickable).map((l) => l.name);
for (const name of mapParts) topicBySlug(slugify(name)); // every clickable map part needs a topic
for (const t of topics) {
  if (t.kind === 'brain' && !mapParts.includes(t.name))
    throw new Error(`Topic "${t.slug}" is a brain part, but no map part is named "${t.name}" (src/data/brain.json)`);
  t.links.forEach(topicBySlug);
}
for (const s of subtopicFiles) {
  const folder = s.id.split('/')[0];
  if (s.data.topic !== folder)
    throw new Error(`Subtopic "${s.id}" says topic: ${s.data.topic}, but it is in the folder "${folder}"`);
  topicBySlug(folder);
  s.data.related.forEach(topicBySlug);
}
