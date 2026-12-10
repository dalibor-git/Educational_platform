// Content collections: every topic and every subtopic article is one Markdown file.
// The fields below are checked at build time, so a typo in a file stops the build with a clear message.
// The admin page (/admin, config in public/admin/config.yml) edits these same files.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// src/content/topics/<slug>.md — the file name is the topic's URL: /topics/<slug>
const topics = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/topics' }),
  schema: z.object({
    // For a brain part, the name must match the part's name on the map (src/data/brain.json)
    name: z.string(),
    kind: z.enum(['brain', 'cognitive']),
    // Position in lists (smaller first)
    order: z.number().default(100),
    // One or two sentences under the title of the library page
    description: z.string(),
    // Cognitive topics only: slugs of the brain parts they are linked to on the map
    links: z.array(z.string()).default([]),
    // Europe PMC search for the "Latest research" list. Leave empty to hide the list.
    // Example: TITLE_ABS:"working memory" (see src/data/research.js)
    research: z.string().default(''),
  }),
});

// src/content/subtopics/<topic slug>/<slug>.md — URL: /topics/<topic slug>/<slug>
// The Markdown body is the article itself: use "## Heading" for each section.
const subtopics = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/subtopics' }),
  schema: z.object({
    title: z.string(),
    // Slug of the topic this article belongs to (same as its folder name)
    topic: z.string(),
    order: z.number().default(100),
    // One line, shown on the topic's library card and under the article title
    summary: z.string(),
    keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
    // Slugs of topics to suggest at the end of the article
    related: z.array(z.string()).default([]),
  }),
});

// src/content/news/<date>-<slug>.md — your own picks from the news, URL: /news/<file name>
// The Markdown body is your write-up.
const news = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    // A paper's DOI (e.g. 10.1038/s41586-024-07000-0): title, authors and journal are filled in
    // automatically when the site is built (src/data/papers.js)
    doi: z.string().default(''),
    // Or any other source, e.g. a news article
    sourceName: z.string().default(''),
    sourceUrl: z.string().default(''),
    // Slugs of related topics: shown as tags, and the post appears on those topic pages
    topics: z.array(z.string()).default([]),
    // Optional picture: a path like /media/photo.jpg (uploaded through the admin)
    image: z.string().default(''),
    imageAlt: z.string().default(''),
    // Hide the post from the site without deleting it
    draft: z.boolean().default(false),
  }),
});

export const collections = { topics, subtopics, news };
