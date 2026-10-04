---
id: 99
year: 2026
showInMatch: true
showInHome: true
homeSection: "websites"
category: null
company: "COMPANY OR LINK LABEL"
companyLink: "https://example.com"
context: "client"
client: null
teamSize: 1
imageUrls:
  - "/matchprojects/99slug/cover.webp"
---

# EN

## Title

Project title

## Subtitle

One-line hook shown on the swipe card

## Meta description

What the case study page says in a Google result: what the project is, what I did, one detail worth the click. 110 to 160 characters, plain text, no markers.

## Description

Intro paragraph. Supports **bold**, *italic* and __underline__ markers.

## Role

What I did on this project.

## Duration

3 months

## Technologies

- Figma
- React

## Achievements

- Something measurable

## Steps

### First chapter title

Chapter content. One paragraph per block; blank lines separate paragraphs.

### Second chapter title

Optional external link as the LAST line of a step:

Link: [Label shown to the user](https://example.com)

# IT

## Title

Titolo del progetto

(…same structure as EN: every language must have the same fields,
the same number of list items and the same steps, or the build fails.)

# DK

## Title

Projekttitel

<!--
HOW THIS WORKS
- One file per project in content/projects/, named NN-slug.md (NN = zero-padded id).
- Files starting with "_" (like this template) are ignored by the build.
- Frontmatter fields (all required):
    id           unique number
    year         number
    showInMatch  true/false — appears in the swipe deck
    showInHome   true/false — appears in the home projects section
    homeSection  "websites" | "other" | null
    category     free label shown on "other" cards, or null
    company      label of the external CTA button
    companyLink  URL of the external CTA button
    context      "client" | "internship" | "academic" | "personal" | "hackathon"
    client       client name or null
    teamSize     number
    imageUrls    list of paths under public/ (first one is the cover)
- Optional frontmatter:
    coverPosition  CSS object-position of the cover on the home cards
                   (default "center top", for screenshots; "center" for a centred logo)
    thumb          portrait 3:4 image (1200x1600) used on the cards instead of
                   the cover: home panels, the bento, the first slide of the Match
                   card. Add one whenever the cover has text or a subject near its
                   left and right edges, which the cards would cut off.
- Language sections: # EN, # IT, # DK — all three required.
- Fields per language: Title (required), Subtitle, Meta description, Description, Role, Duration,
  Technologies / Achievements / Hobbies (bullet lists, max 10 each),
  Steps (### heading + content, max 12; optional trailing "Link: [label](url)").
- Meta description is the page's search-result snippet. Optional, but the build
  warns when a showInHome project has none: the page then falls back to the
  subtitle, which is too short for a result and gets rewritten by Google.
- After editing, run:  npm run projects:build
  It regenerates src/data/matchItems.json and the match.items.* keys in
  src/i18n/{en,it,dk}.json. Never edit those by hand.
-->
