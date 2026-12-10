// Looks up a paper by its DOI when the site is built, so a news post only needs the DOI.
// Data from OpenAlex (free, no key: https://openalex.org). Titles, authors and journal names
// are bibliographic facts, fine to show with a link to the paper.
// If the lookup fails (offline, unknown DOI), the post simply shows the DOI link.
import { fetchJson } from './fetch.js';

const cache = new Map();

// "https://doi.org/10.1/abc", "doi:10.1/abc" or "10.1/abc" -> "10.1/abc"
export const cleanDoi = (doi) => doi.trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:)/i, '');

export function paperByDoi(rawDoi) {
  const doi = cleanDoi(rawDoi);
  if (!doi) return Promise.resolve(null);
  if (!cache.has(doi)) cache.set(doi, lookup(doi));
  return cache.get(doi);
}

async function lookup(doi) {
  const fallback = { doi, url: `https://doi.org/${doi}`, title: '', authors: [], journal: '', year: null };
  const work = await fetchJson(`https://api.openalex.org/works/doi:${encodeURIComponent(doi)}`);
  if (!work) return fallback;
  return {
    ...fallback,
    title: work.title ?? work.display_name ?? '',
    authors: (work.authorships ?? []).map((a) => a.author?.display_name).filter(Boolean),
    journal: work.primary_location?.source?.display_name ?? '',
    year: work.publication_year ?? null,
  };
}

// "A. Smith, B. Jones, C. Lee et al."
export const shortAuthors = (authors, max = 3) =>
  authors.length > max ? `${authors.slice(0, max).join(', ')} et al.` : authors.join(', ');
