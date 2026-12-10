// "Latest research": newest papers for each topic from Europe PMC (https://europepmc.org),
// fetched when the site is built. The search for each topic is the `research` field in
// src/content/topics/<slug>.md (Europe PMC search syntax, e.g. TITLE:"working memory").
//
// Copyright (see https://europepmc.org/Copyright): titles, authors, journal and a link are always
// shown. The abstract is shown only when the paper has an open licence that allows it (below),
// word for word, with the licence named. Full texts and figures are never copied.
import { fetchJson } from './fetch.js';
import { topics } from './topics.js';

// How far back to look, and how many papers per topic
const DAYS = 90;
const PER_TOPIC = 5;
// CC "NC" (non-commercial) licences only allow reuse on a non-commercial site.
// Set to false if the site ever gets ads or paid features.
const SITE_IS_NON_COMMERCIAL = true;

const OPEN_LICENCES = ['cc0', 'cc by', 'cc by-sa', 'cc by-nd'];
const NC_LICENCES = ['cc by-nc', 'cc by-nc-sa', 'cc by-nc-nd'];

export function abstractAllowed(licence) {
  const l = (licence ?? '').toLowerCase().trim();
  return OPEN_LICENCES.includes(l) || (SITE_IS_NON_COMMERCIAL && NC_LICENCES.includes(l));
}

const day = (d) => d.toISOString().slice(0, 10);

// Europe PMC turns away bursts of requests and is sometimes very slow, so requests go out
// one at a time with a short pause, a failed request is tried once more, and after
// several failures in a row the rest are skipped (the lists then say "no recent papers"
// until the next build) so a bad day at Europe PMC can't make the build take forever.
const GIVE_UP_AFTER = 3;
let failuresInARow = 0;
let queue = Promise.resolve();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
function politeFetch(url) {
  const run = queue.then(async () => {
    if (failuresInARow >= GIVE_UP_AFTER) return null;
    const data = (await fetchJson(url)) ?? (await pause(3000), await fetchJson(url));
    failuresInARow = data ? 0 : failuresInARow + 1;
    if (failuresInARow === GIVE_UP_AFTER) console.warn('[data] Europe PMC is not responding, skipping the remaining research lists');
    await pause(400);
    return data;
  });
  queue = run.catch(() => {});
  return run;
}

// Abstracts come with some HTML (headings, <b>). Keep only the words.
const plainText = (html) =>
  (html ?? '')
    .replace(/<\/(h\d|p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

function toPaper(r) {
  const preprint = r.source === 'PPR';
  return {
    id: `${r.source}-${r.id}`,
    title: plainText(r.title).replace(/\.$/, ''),
    authors: r.authorString ?? '',
    journal: r.journalInfo?.journal?.title ?? r.bookOrReportDetails?.publisher ?? '',
    date: r.firstPublicationDate ?? '',
    preprint,
    url: r.doi ? `https://doi.org/${r.doi}` : `https://europepmc.org/article/${r.source}/${r.id}`,
    licence: r.license ?? '',
    abstract: abstractAllowed(r.license) ? plainText(r.abstractText) : '',
  };
}

const cache = new Map();

// Newest papers for one topic ([] when the topic has no search, or Europe PMC can't be reached)
export function researchFor(topic) {
  if (!topic.research) return Promise.resolve([]);
  if (!cache.has(topic.slug)) {
    const today = new Date();
    const from = new Date(today.getTime() - DAYS * 864e5);
    const query = `(${topic.research}) AND FIRST_PDATE:[${day(from)} TO ${day(today)}] AND LANG:eng AND (SRC:MED OR SRC:PPR)`;
    const params = new URLSearchParams({ query, format: 'json', resultType: 'core', pageSize: String(PER_TOPIC), sort: 'P_PDATE_D desc' });
    cache.set(
      topic.slug,
      politeFetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params}`).then(
        (data) => data?.resultList?.result?.map(toPaper) ?? [],
      ),
    );
  }
  return cache.get(topic.slug);
}

// Newest papers across all topics, each listed once, with the topics it came from
export async function latestResearch(limit = 12) {
  const byId = new Map();
  for (const topic of topics) {
    for (const paper of await researchFor(topic)) {
      const entry = byId.get(paper.id) ?? { ...paper, topics: [] };
      entry.topics.push(topic);
      byId.set(paper.id, entry);
    }
  }
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}
