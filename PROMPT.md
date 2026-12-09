# Prompt: Educational platform on natural sciences (frontend only)

## Role and working rules

You are helping me build the frontend of an educational website. Work step by step with me:

- Before you create, install or change anything, propose the step and wait for my OK.
- Ask questions whenever something is unclear. Don't guess.
- Explain less common technical concepts briefly. I'm at an intermediate level.
- Don't write educational content as fact. Use clearly marked placeholder text (e.g. `[Content: what is a neuron]`). I'll write or review the real content myself.

## Project goal

An educational platform on natural sciences for students and the general public (bachelor level and curious adults), in English. It starts with two fields, **neuroscience** and **cognitive science**, and must be easy to extend later with other fields (e.g. biology, chemistry).

## Scope for now

- Frontend only. No backend, database, login or user accounts.
- The code lives in a GitHub repository (https://github.com/dalibor-git/Educational_platform.git). Use clean commits with clear messages.
- Runs locally first. Later it will be deployed on **Cloudflare Workers** (static assets). Choose a setup that builds to static files and deploys there without major changes.

## Tech stack

Recommend a stack before starting and give your reasons (e.g. React + Vite, Astro, or plain HTML/CSS/JS). Criteria:

- Content-heavy site with many topic pages. Adding a topic should mean adding a content file, not writing new code.
- Smooth animation for the interactive map.
- Beginner-friendly to maintain, with good documentation.
- Static build that works with Cloudflare Workers.

List what I need to install locally (WSL2 Linux, fish shell).

## Site structure

1. **Landing page: interactive moving map** of the main topics. Hovering highlights a topic, and clicking opens its library.
2. **Topic library page**: a list or grid of deeper subtopics for the chosen main topic, with short descriptions, simple filtering or search, and breadcrumbs back to the map.
3. **Subtopic page**: an article template with title, short summary, sections, figures, key terms and related topics.
4. Simple header and footer (logo/name placeholder, About page placeholder).

## Landing map: show options first

Before building, make 2 quick, clickable prototypes I can compare:

- **Option A, floating bubble network:** main topics as soft pastel bubbles that drift gently, connected by thin lines to related topics (like a mind map). Neuroscience and cognitive science form two clusters with overlapping links where they share topics.
- **Option B, interactive brain illustration:** a stylised, simple brain where regions or areas are clickable topics. Suggest how cognitive science topics (which don't map neatly onto brain regions) fit into this view.

For each option, describe the pros, cons, the library you'd use (e.g. D3, SVG + CSS animation) and how it behaves on mobile. I'll choose one or a combination.

## Initial topics (proposal for me to approve)

Suggest a starting list of about 6–10 main topics across both fields, with 3–5 subtopics each, as a draft. Mark which field each belongs to and which topics are shared. Store the topics in a single data file (e.g. JSON or Markdown with frontmatter) so the map and library are generated from it.

## Design

- Simple, calm, clean. Colour palette leaning towards **pastels** (e.g. soft blue, mint, lavender, peach) on a light background, with enough contrast for readable text.
- Propose a palette (with hex codes) and 1–2 readable fonts before applying them.
- Motion should be gentle, not distracting. Respect the "reduced motion" setting.
- Responsive for desktop, tablet and phone.
- Accessible: keyboard navigation of the map, alt text, sufficient colour contrast.

## Process

1. Recommend the stack and project structure, then wait for OK.
2. Set up the project locally and connect it to GitHub, then wait for OK.
3. Build the map prototypes A and B. I choose.
4. Propose the palette and fonts. I approve.
5. Build the landing map, library page and subtopic template using placeholder content.
6. Add a README covering how to run locally, how to add a new topic, and notes for later Cloudflare Workers deployment.

At each step, summarise what you did and what comes next.
