FROM ubuntu:24.04 AS builder

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    clang \
    curl \
    git \
    lld \
    tar \
    gzip \
    && rm -rf /var/lib/apt/lists/*

# Fail-closed SHA-256 verified Blood 0.0.25 toolchain install
RUN curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/HEAD/tools/install/install.sh -o /tmp/install.sh \
    && chmod +x /tmp/install.sh \
    && /tmp/install.sh --version 0.0.25 \
    && rm -f /tmp/install.sh

ENV PATH="/root/.blood/bin:${PATH}"
ENV BLOOD_CC="clang"

WORKDIR /src
COPY . .

RUN blood check && blood test && blood build crates/node -o /usr/local/bin/vein-node

FROM ubuntu:24.04 AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home --uid 10001 vein

COPY --from=builder /usr/local/bin/vein-node /usr/local/bin/vein-node

USER vein
EXPOSE 8080 9000
ENTRYPOINT ["/usr/local/bin/vein-node"]
