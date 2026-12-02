# Build container for wardmap. Everything that needs npm runs in here,
# so nothing is installed on the host. See ../Makefile for how it is run.
FROM node:22-slim

WORKDIR /tools
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY run.sh build-boundaries.sh make-manifest.mjs vendor.sh ./
RUN chmod +x run.sh build-boundaries.sh vendor.sh

ENV PATH=/tools/node_modules/.bin:$PATH
ENV TOOLS=/tools

# The project is mounted here by the Makefile.
WORKDIR /work
ENTRYPOINT ["/tools/run.sh"]
