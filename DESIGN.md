---
name: Robbert van der Burg
description: An editorial design system for a personal mathematics research website
colors:
  paper: '#fbfaf7'
  surface: '#f2efea'
  ink: '#201f20'
  muted: '#55514e'
  wine: '#7b2d3b'
  line: '#d6d2cd'
  strong-line: '#87817c'
  preprint-paper: '#f2ece8'
  cover: '#37232b'
  cover-ink: '#fff9f3'
  cover-accent: '#f0cbd0'
  dark-paper: '#19181a'
  dark-surface: '#242225'
  dark-ink: '#f5efea'
  dark-muted: '#c1bbba'
  dark-wine: '#eba3b1'
  dark-line: '#4a4446'
  dark-strong-line: '#9c9396'
  dark-preprint-paper: '#2c2228'
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(2.35rem, 4.8vw, 4.35rem)"
    fontWeight: 450
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  profile-name:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(3.35rem, 7.7vw, 6rem)"
    fontWeight: 450
    lineHeight: 0.98
  headline:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontSize: "clamp(2rem, 3.15vw, 2.9rem)"
    fontWeight: 650
    lineHeight: 1.13
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(1.32rem, 1.8vw, 1.65rem)"
    fontWeight: 400
    lineHeight: 1.26
  body:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.65
  metadata:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.775rem"
    lineHeight: 1.55
    letterSpacing: "0.045em"
rounded:
  button: "3rem"
  field: "0.45rem"
  figure: "0.85rem"
spacing:
  gutter: "clamp(1rem, 4vw, 3.625rem)"
  section: "clamp(2.8rem, 5.6vw, 5rem)"
components:
  button-primary:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "0.6rem 1.35rem"
  filter-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0.55rem 0.65rem"
---

# Academic website design

## Overview

A journal contributor’s profile sets the tone. The researcher’s name, studio portrait and profile links lead the homepage. The archive, bibliography and CV use the same typefaces, rules and margins to organize denser material.

The original site at commit `0592a04` paired Source Serif 4, DM Sans and JetBrains Mono with a wine-red accent on warm paper. It used a 960px column, a 2.4rem name, a rounded 240px portrait, pill-shaped profile links, bordered research cards and an animated footer canvas. The redesign carries forward the palette, type families and authentic photograph.

## Colors

Warm paper fills the page. Thin rules divide records, while the research figure has a lightly tinted surface. Wine identifies links, controls and dates. The photographic cover uses warm white and pale rose lettering in both themes. The dark theme uses charcoal paper and rose accents. Field outlines use the stronger line token. The lighter line is for editorial separation.

## Typography

Source Serif 4 sets the name, page titles, homepage introduction and academic titles. The italic surname gives the cover its two-line signature. DM Sans sets the body and controls. JetBrains Mono sets dates, years and result counts. Long research paragraphs use a 65ch measure, with 66ch for news and CV descriptions. The name scales down on phones and wraps to fit enlarged text. All three families load locally with `font-display: swap`.

## Layout

A centered 80rem container, including its fluid gutters, anchors the masthead, main content and footer. Section spacing ranges from 2.8rem to 5rem. The photographic cover extends to the viewport edges and reads from application to theory. A mirrored photograph of the Utrecht transmission lines spans most of the banner. A random network with a highlighted random walk fades out from the top left corner, drawn by `scripts/generate_research_network.py`. Faint serif formulas from the research sit around the name: asymptotic normality, the Kemeny constant, the Ising distribution and mean first-passage times. They are decorative, hidden from assistive technology, and appear only when the page is wider than 64rem. A soft shadow behind the name keeps it legible. Robbert’s cut-out portrait stands on the bottom right edge, with its cropped shoulder against the viewport edge. His name, role, affiliation and professional profile links stay centred, and move left only when they would otherwise reach the face. On phones the collage is left out, so the cover shows only the name, links and portrait; the portrait moves below the links and stays in the bottom right corner.

| Available space | Composition |
| --- | --- |
| Masthead up to 52rem | Full name and a menu holding Publications, News, Academic CV, Contact and the theme switch, so new pages add no clutter. Wide layouts show the same links inline in that order. At the narrowest widths the name takes precedence over its mark. |
| Page content up to 36rem | Paper metadata and archive entries stack. At very narrow reading widths the portrait also moves below the name. |
| Homepage up to 42rem | The project photograph precedes its text. News dates and academic years stack above their entries. |
| Homepage up to 56rem | Both projects start collapsed behind buttons with arrows. Opening one closes the other, and a direct link opens its project. Latest news shows dates, titles and links; the text stays on the News page. |
| Page content up to 56rem | The CV starts with an “On this page” disclosure. Wider layouts use a sticky contents rail. |
| Wide page | The project photograph sits beside its text. Publication metadata has a separate column. The capped page width keeps the profile and bibliography aligned on large displays. |

The masthead becomes sticky only when the full menu fits and the viewport has sufficient height. Its measured height provides clearance for reading anchored sections. Both footer groups follow the same outer margins.

## Components

- **Profile and research figure.** Reserve space for the portrait before loading. Supply 160, 320, 512 and 760 pixel WebP sources. The hero loads with high priority. Each project shows its credited location photograph. Direct fragment links select the relevant project.
- **Bibliography.** Keep titles, author order, venue and available links tied to the source record. Emphasize the profile owner's complete name. Label preprint DOIs explicitly. A native citation disclosure contains selectable text and available export actions. Search announces the result count and offers a reset while filters are active.
- **Navigation and controls.** Make the primary action a solid wine pill. Keep supporting actions underlined and important standalone controls at least 44 CSS px high. Mark the current destination with an underline. Use a two-pixel focus outline and preserve focus across changes in navigation layout.
- **Motion and theme.** The homepage opens with a two-beat name animation. The portrait and introduction appear immediately. Scrolling through the storm question brings the grid model into view in proportion to scroll distance. Once the model is fully revealed, the section releases and keeps its final state until the page reloads; reduced motion shows the complete question and model together. Scrolling adds an ink accent to the research introduction when motion is enabled. Menu and control feedback obey the reduced-motion preference. The theme follows the system until the reader chooses an override.
- **Academic CV.** Sections run Research, Talks & presentations, Teaching, Education. On screen the page opens with its title and the PDF download only; the name, department and email appear in the print stylesheet and the downloadable A4 PDF. Keep dates alongside their entries when space allows. Otherwise use the same content for the screen, the print stylesheet and the PDF. The print version keeps academic entries together and suppresses navigation and controls.
