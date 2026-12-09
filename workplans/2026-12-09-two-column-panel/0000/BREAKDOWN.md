# Breakdown

1. In site/index.html, remove the "Boundary checker" label, label the
   select "Group", replace div#result with div#ward, add div#verdict
   after div#figures, and replace tpl-result with tpl-ward (a dl of
   Ward, Authority and Located by, then a notes list) and tpl-verdict
   (the verdict line, a dl with To boundary, then a notes list).
2. In render/result.js, replace renderResult with renderWard(el, w)
   ({ wardName, authorityName, source, label, notes }) and
   renderVerdict(el, v) ({ inside, groupName, distanceM, notes }, or
   null to empty el); keep verdictText, formatDistance and
   renderMessage; move the inside and outside classes to the verdict
   card. Update the module's header comment.
3. In main.js, build ward notes and verdict notes separately in
   checkLocation, render the ward card, the figures and the verdict
   (null when there is no group), and point every renderMessage at
   #ward, emptying #figures and #verdict with it.
4. Move the result-card styles in site/assets/style.css to the two
   cards; the verdict card keeps the inside and outside colours.
5. Update README.md's "How it works".
