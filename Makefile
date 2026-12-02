# Everything that needs npm runs inside the build container, so the only
# host requirements are docker and make (and python3 for `make serve`).
#
#   make data                  rebuild data/boundaries from source/2022-05
#   make data VINTAGE=2021-02  add another time layer from source/2021-02
#   make vendor                refresh assets/vendor/leaflet
#   make serve                 local preview on http://localhost:8000
#   make venv                  .venv with workplan (requirements-dev.txt)

IMAGE   := wardmap-build
VINTAGE ?= 2022-05
RUN     := docker run --rm -u $(shell id -u):$(shell id -g) -v "$(CURDIR)":/work $(IMAGE)

.PHONY: image data vendor serve venv

image:
	docker build -t $(IMAGE) build

data: image
	$(RUN) boundaries $(VINTAGE)

vendor: image
	$(RUN) vendor

serve:
	python3 -m http.server 8000

venv:
	python3 -m venv .venv
	.venv/bin/pip install -r requirements-dev.txt
