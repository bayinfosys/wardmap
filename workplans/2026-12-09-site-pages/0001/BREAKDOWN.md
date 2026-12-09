# Breakdown

1. In pages.yml, set fetch-depth: 0 on the checkout, then add the
   version step between configure-pages and upload-pages-artifact.
2. Run the step's commands in a full local clone, check the JSON, and
   delete the file.
3. Update .gitignore, the workflow's header comment and README.md
   (Deploying).
4. After merge and publish, open
   https://wardmap.bayis.co.uk/version.json and check that it names
   the merge commit.
