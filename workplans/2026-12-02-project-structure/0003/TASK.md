# Publish site/ with a Pages workflow

A GitHub Actions workflow publishes site/ to GitHub Pages on every push
to main.

Effects:

- .github/workflows/pages.yml, in the shape of workplan-web's: on push
  to main and by hand; one deployment at a time; a build job
  (checkout, configure-pages, upload-pages-artifact with path site)
  and a deploy job (deploy-pages, with pages write and id-token
  write); no Jekyll step
- .nojekyll is removed: no Jekyll build runs
- README.md's Deploying section: the workflow publishes site/; the
  Pages source must be set to GitHub Actions in the repository
  settings, with the custom domain wardmap.bayis.co.uk kept there

Depends: 0000
Change: chore
Audience: developers
