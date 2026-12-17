FROM python:3
LABEL authors="esecules"

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
COPY --from=clevercloud/clever-tools /usr/local/bin/clever /usr/local/bin/clever

RUN apt update &&  \
    apt install -y jq
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl gnupg \
    && install -d /usr/share/postgresql-common/pgdg \
    && curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc \
        -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \
    && echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo $VERSION_CODENAME)-pgdg main" \
        > /etc/apt/sources.list.d/pgdg.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client-18 \
    && apt-get purge -y gnupg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/chargercoverage

RUN mkdir resources
COPY src/ ./src/
COPY pyproject.toml ./pyproject.toml
COPY run_pipeline.sh .
RUN uv sync

ENTRYPOINT ["./run_pipeline.sh"]