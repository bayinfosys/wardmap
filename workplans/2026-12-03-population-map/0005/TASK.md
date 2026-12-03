# Colour the wards by a measure, with a legend

A "Colour wards by" select colours every drawn ward by a measure in
five classes, with breaks computed across all wards of the dataset,
and a legend shows the ranges, unit and source.

Effects:

- core/datasets.js: `quantileBreaks(values, classes)` over the
  non-null values, and `classOf(breaks, value)` (null for null);
  repeated values give fewer distinct breaks, never empty classes out
  of order
- style.css: --map-scale-1 to --map-scale-5, a sequential scale that
  stays in order in greyscale and for common colour blindness, and
  --map-no-value for wards with none
- render/map.js: `setFill(fillOf)` restyles every drawn ward, and new
  wards as they are drawn, from fillOf(code), a colour or null for the
  default style; the group outline stays drawn and the group fill is
  used only when fillOf is null
- index.html: a "Colour wards by" select (None, then each measure of
  each dataset) and a `tpl-legend` template; render/legend.js fills
  the legend (five ranges with their colours, "no value", unit and
  source) through textContent
- main.js: choosing a measure computes the breaks once and calls
  setFill; None clears the colouring and the legend
- tests: quantileBreaks and classOf on hand-made values, including
  ties and nulls
- README.md: How it works mentions the colouring and how the breaks
  are found

Depends: 0004
Change: feat
Audience: users
