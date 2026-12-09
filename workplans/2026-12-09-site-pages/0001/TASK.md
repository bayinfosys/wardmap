# Write the deployed version to site/version.json

The pages workflow records which commit it deployed, so the footer can
show it.

Effects:

- .github/workflows/pages.yml:
  - the checkout fetches the full history and tags (fetch-depth: 0)
  - a step before the upload writes site/version.json with python3,
    as one line of ASCII JSON: {"describe": the output of
    `git describe --tags --always`, "commit": the full hash of HEAD,
    "date": the output of `git log -1 --format=%cI`}
- .gitignore lists site/version.json, so it is never committed
- the workflow's header comment and README.md (Deploying) say that
  the workflow writes this one file and changes nothing else in
  site/, replacing "there is no build step"
- `make serve` is unchanged: there is no version.json locally, and
  the footer (task 0006) shows "latest"

Depends: none
Change: feat
Audience: developers
