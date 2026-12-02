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

IMAGE   := wardmap-etl
VINTAGE ?= 2022-05
RUN     := docker run --rm -u $(shell id -u):$(shell id -g) -v "$(CURDIR)":/work $(IMAGE)

.PHONY: etl-image data vendor serve venv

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
