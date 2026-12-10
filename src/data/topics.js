// All topics of the platform: brain parts (neuroscience) and cognitive science topics.
// DRAFT: every name, link and subtopic here is a draft for review, not checked content.
// The map links its parts and bubbles here by slug (see slugify), so a part named
// "Frontal lobe" on the map opens /topics/frontal-lobe.

export const slugify = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Same three draft subtopics for every brain part, until real ones are chosen
const partSubtopics = ['Structure', 'Functions', 'Connections'];

const brainParts = [
  'Frontal lobe',
  'Parietal lobe',
  'Occipital lobe',
  'Temporal lobe',
  'Cerebellum',
  'Brainstem',
  'Cerebral cortex',
  'Corpus callosum',
  'Thalamus',
  'Hypothalamus and pituitary',
];

// links: brain parts shown as connections on the map (draft)
const cognitive = [
  { name: 'Attention', links: ['Frontal lobe', 'Parietal lobe'], subtopics: ['Selective attention', 'Divided attention', 'Measuring attention'] },
  { name: 'Decision making', links: ['Frontal lobe'], subtopics: ['Choices under risk', 'Habits and goals', 'Measuring decisions'] },
  { name: 'Language', links: ['Frontal lobe', 'Temporal lobe'], subtopics: ['Speech production', 'Language comprehension', 'Reading'] },
  { name: 'Perception', links: ['Occipital lobe', 'Parietal lobe', 'Temporal lobe'], subtopics: ['Vision', 'Hearing', 'Touch'] },
  { name: 'Memory', links: ['Temporal lobe'], subtopics: ['Working memory', 'Long-term memory', 'Forgetting'] },
  { name: 'Emotion', links: ['Temporal lobe', 'Frontal lobe'], subtopics: ['Basic emotions', 'Emotion regulation', 'Stress'] },
];

const withSlugs = (t) => ({
  ...t,
  slug: slugify(t.name),
  subtopics: t.subtopics.map((name) => ({ name, slug: slugify(name) })),
});

export const topics = [
  ...brainParts.map((name) => withSlugs({ name, kind: 'brain', subtopics: partSubtopics })),
  ...cognitive.map((t) => withSlugs({ ...t, kind: 'cognitive', links: t.links.map(slugify) })),
];

export const kindLabel = { brain: 'Brain part', cognitive: 'Cognitive science' };

export const topicBySlug = (slug) => {
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) throw new Error(`No topic "${slug}" in src/data/topics.js`);
  return topic;
};

// Topics linked to this one, in both directions (brain part <-> cognitive topic)
export const related = (topic) =>
  topic.kind === 'cognitive'
    ? topic.links.map(topicBySlug)
    : topics.filter((t) => t.links?.includes(topic.slug));
