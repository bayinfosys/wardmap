# Workplan 2026-12-09-panel-polish: easier columns, a still map, and clearing a found place

Small changes to the page's panel and map wiring: no data, ETL or URL
changes.

## Goal

A column opens or collapses from anywhere on its header, or anywhere
on its strip when collapsed, as the Data and Groups sections do.
Opening Explore no longer narrows the map: Explore opens over the map's
left edge, and the map stays where it is; fitting a group and centring
a found place allow for the part Explore covers. Escape, or a clear
button on the ward card, removes the found place (pin, highlight, ward
card, figures and verdict) and leaves the selected group as it is.

## Context

- site/index.html: each column, aside#find and aside#explore, has a
  div.column__head holding an h2.column__title and a small
  button.column__toggle (the chevron) with data-column, aria-controls
  and aria-expanded. The sections of Explore already use a full-width
  button inside an h3 as their header.
- render/panel.js showColumn(app, button, open) toggles main#app's
  classes (find-collapsed, explore-open), the button's aria-expanded,
  aria-label and chevron text, the body's hidden, and the column's
  column--collapsed class. main.js calls it from each chevron's click,
  then view.resize().
- site/assets/style.css: #app is a grid of the two columns and the
  map, 24rem or 2.5rem for Find and 2.5rem or 20rem for Explore, so
  opening Explore narrows the map. Under 760 px everything stacks.
- render/map.js: fitBbox(bbox) calls fitBounds with 20 px padding;
  focus(lat, lng, zoom) calls setView; Leaflet's controls sit inside the
  map at z-index up to 1000.
- main.js: checkLocation sets the pin, highlights the ward and renders
  the ward card, figures and verdict; showMessage puts a prompt in the
  ward card's place and empties the figures and verdict; the group
  drop-down's change handler already clears the pin and highlight.
- tpl-ward in site/index.html is the ward card.

## Findings

1. The chevron is a small target; the header beside it and the strip
   around it do nothing (0000).
2. Opening or closing Explore narrows or widens the map, which jumps
   under the user's eye (0001).
3. Once a place is found there is no way to clear it, short of
   finding another (0002).

## Decisions

1. Each column's header is one full-width button, inside the h2, as
   the sections' headers are: the title and the chevron are its
   content, the chevron in a span with aria-hidden. Its name is the
   title; aria-expanded says whether it is open, so the aria-label
   goes. Collapsed, the button fills the whole strip.
2. Explore overlays the map: its grid track stays 2.5rem, the strip,
   open or not, and open it is 20rem wide, overflowing the track over
   the map, above Leaflet's panes and controls. The map's width changes
   only when Find opens or collapses. Under 760 px nothing overlays.
3. While Explore is open, fitBbox pads the left by the width it covers
   beyond its strip, and focus centres the point in the part of the map
   left in view. render/map.js takes that width as an argument; main.js
   measures it. Opening or closing Explore never pans the map.
4. Clearing a found place removes the pin, the highlighted ward, the
   ward card, figures and verdict (back to the prompt), and empties the
   search box. The group, the colouring and the columns stay as they
   are.
5. Escape clears, from anywhere on the page, except while focus is in
   a select, where Escape belongs to the select. The ward card has a
   clear button, an x in its top-right corner labelled "Clear", for the
   mouse. Later, ward selection's own use of Escape comes first.

## Tasks

0000  Open and collapse a column from anywhere on its header or strip
0001  Open Explore over the map, without moving or narrowing it
0002  Clear a found place with Escape or the ward card's clear button

## Dropped
