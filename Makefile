# Everything that needs npm runs inside the ETL container (etl/, built
# from docker/etl.Dockerfile), so the only host requirements are docker
# and make (and python3 for `make serve` and `make venv`).
#
#   make etl-image             build the ETL container image
#   make data                  rebuild site/assets/data/boundaries from source/2022-05,
#                              check and copy etl/definitions/groups.json,
#                              then check everything written
#   make data VINTAGE=2021-02  add another time layer from source/2021-02
#   make vendor                refresh site/assets/vendor/leaflet
#   make serve                 local preview of site/ on http://localhost:8000
#   make venv                  .venv with workplan (requirements-dev.txt)
#   make test-image            build the test container image
#   make tabular-image         build the tabular ETL container image
#   make tabular               ingest source/census and build the SQL
#                              layers, print the report, save each layer
#                              to build/tabular/<layer>.sqlite
#   make test                  run the JS tests in the test container,
#                              then tests/tabular in the tabular image

IMAGE   := wardmap-etl
TEST_IMAGE := wardmap-test
TABULAR_IMAGE := wardmap-tabular
VINTAGE ?= 2022-05
RUN     := docker run --rm -u $(shell id -u):$(shell id -g) -v "$(CURDIR)":/work $(IMAGE)

.PHONY: etl-image data vendor serve venv test-image tabular-image tabular test

etl-image:
	docker build -t $(IMAGE) -f docker/etl.Dockerfile etl

data: etl-image
	$(RUN) boundaries $(VINTAGE)
	$(RUN) groups
	$(RUN) check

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

# The repository read-only; only build/ is writable.
tabular: tabular-image
	mkdir -p build
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)":/work:ro \
	  -v "$(CURDIR)/build":/work/build \
	  $(TABULAR_IMAGE) \
	  python3 etl/tabular/run.py --source source/census --out build/tabular

# The modules and the tests, read-only, at their repository paths. Python
# fails a run that finds no tests (exit 5), as the JS container does.
test: test-image tabular-image
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)/site/assets/js":/work/site/assets/js:ro \
	  -v "$(CURDIR)/tests":/work/tests:ro \
	  $(TEST_IMAGE)
	docker run --rm -u $(shell id -u):$(shell id -g) \
	  -v "$(CURDIR)/etl/tabular":/work/etl/tabular:ro \
	  -v "$(CURDIR)/tests/tabular":/work/tests/tabular:ro \
	  $(TABULAR_IMAGE) \
	  python3 -m unittest discover -s tests/tabular -t tests/tabular
