// News posts from src/content/news/, newest first. Posts marked draft are left out.
import { getCollection } from 'astro:content';
import { topicBySlug } from './topics.js';

export const news = (await getCollection('news', (p) => !p.data.draft))
  .sort((a, b) => b.data.date - a.data.date || a.id.localeCompare(b.id))
  .map((p) => ({ ...p.data, slug: p.id, entry: p, topics: p.data.topics.map(topicBySlug) }));

export const newsForTopic = (topic) => news.filter((p) => p.topics.includes(topic));

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
