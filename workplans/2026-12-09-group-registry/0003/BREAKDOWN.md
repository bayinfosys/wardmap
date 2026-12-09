# Breakdown

1. In site/index.html, replace `<h1 id="groupName">` with a label and
   `<select id="group" class="form-select">`; style it in
   site/assets/style.css to sit where the heading did.
2. Add renderGroupOptions(select, groups, selectedId) to a render
   module (render/result.js beside renderVintages, or a new
   render/groups.js), filling options through textContent.
3. In main.js, move the set-up after the index is loaded into
   selectGroup(id), where an empty id is the no-group view from 0001:
   load the group, its authorities, the missing-ward check, the
   outline, showOutline, fitBbox, drawTimeLayer, the title and the
   view log. init calls it once; the select's change event clears the
   pin, highlight and result, calls it, and replaces the URL, with or
   without `?group=`. Add whatever render/map.js needs to clear the pin and redraw
   the group highlight, inside render/map.js.
4. Add the principle to workplans/PRINCIPLES.md, after the URL rule
   that is already there.
5. Rewrite the "Share and keep" goal and the usage text in README.md,
   and the group sentence in site/about.html.
