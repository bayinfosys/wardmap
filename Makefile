# Everything that needs npm runs inside the ETL container (etl/, built
# from docker/etl.Dockerfile), so the only host requirements are docker
# and make (and python3 for `make serve` and `make venv`).
#
#   make etl-image             build the ETL container image
#   make data                  rebuild site/assets/data/boundaries from source/2022-05,
#                              check groups/ and publish site/assets/data/groups,
#                              check everything written, then run the
#                              tabular ETL (make tabular)
#   make data VINTAGE=2021-02  add another time layer from source/2021-02
#   make vendor                refresh site/assets/vendor (Leaflet, Bootstrap)
#   make serve                 local preview of site/ on http://localhost:8000
#   make venv                  .venv with workplan (requirements-dev.txt)
#   make test-image            build the test container image
#   make tabular-image         build the tabular ETL container image
#   make tabular               ingest source/census and build the SQL
#                              layers, print the report, save each layer
#                              to build/tabular/<layer>.sqlite, and write
#                              the datasets to site/assets/data/datasets
#   make test                  run the JS tests in the test container,
#                              then tests/tabular in the tabular image
#   make check                 make data, make test, then fail if
#                              site/assets/data differs from the index;
#                              workplan runs it after patch apply and
#                              before merge (workplans/config.toml)

IMAGE   := wardmap-etl
TEST_IMAGE := wardmap-test
TABULAR_IMAGE := wardmap-tabular
VINTAGE ?= 2022-05
RUN     := docker run --rm -u $(shell id -u):$(shell id -g) -v "$(CURDIR)":/work $(IMAGE)

.PHONY: etl-image data vendor serve venv test-image tabular-image tabular test check

etl-image:
	docker build -t $(IMAGE) -f docker/etl.Dockerfile etl

# The tabular ETL runs last: it reads the ward register from the
# boundary files just written and checked.
data: etl-image
	$(RUN) boundaries $(VINTAGE)
	$(RUN) groups
	$(RUN) check
	$(MAKE) --no-print-directory tabular

vendor: etl-image
	$(RUN) vendor

serve:
	python3 -m http.server 8000 -d site

venv:
	python3 -m venv .venv
	.venv/bin/pip install -r requirements-dev.txt

test-image:
	docker build -t $(TEST_IMAGE) -f docker/test.Dockerfile docker

tabular-image:
	docker build -t $(TABULAR_IMAGE) -f docker/tabular.Dockerfile docker

# The repository read-only; only build/ and site/assets/data/datasets
# are writable. Both are made first, so docker does not make them as root.
tabular: tabular-image
	mkdir -p build site/assets/data/datasets
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)":/work:ro \
	  -v "$(CURDIR)/build":/work/build \
	  -v "$(CURDIR)/site/assets/data/datasets":/work/site/assets/data/datasets \
	  $(TABULAR_IMAGE) \
	  python3 etl/tabular/run.py --source source/census --out build/tabular \
	    --site site/assets/data/datasets

# The site and the tests, read-only, at their repository paths (the JS
# tests read site/*.html as well as the modules). Python
# fails a run that finds no tests (exit 5), as the JS container does.
test: test-image tabular-image
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)/site":/work/site:ro \
	  -v "$(CURDIR)/tests":/work/tests:ro \
	  $(TEST_IMAGE)
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)/etl/tabular":/work/etl/tabular:ro \
	  -v "$(CURDIR)/tests/tabular":/work/tests/tabular:ro \
	  $(TABULAR_IMAGE) \
	  python3 -m unittest discover -s tests/tabular -t tests/tabular

# The data rebuilt from the code under test must be what is staged or
# committed: a change to it is reviewed and staged with git add, so
# patch accept commits it with the patch that made it.
check:
	$(MAKE) --no-print-directory data
	$(MAKE) --no-print-directory test
	@if ! git diff --quiet -- site/assets/data || \
	    [ -n "$$(git ls-files --others --exclude-standard -- site/assets/data)" ]; then \
	  echo "site/assets/data differs from the index:" >&2; \
	  git status --short -- site/assets/data >&2; \
	  echo "review it, git add it, then make check again" >&2; \
	  exit 1; \
	fi
