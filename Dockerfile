# syntax=docker/dockerfile:1

# Container for the local pyRPC MCP server (`pyrpc mcp`).
#
# Glama builds the repository root and starts the server over stdio to run its
# build, safety and quality checks, so this image has to answer `initialize`
# and `tools/list` with nothing mounted. Point an MCP client at the container
# to use it against a project:
#
#   docker build -t pyrpc-mcp .
#   docker run --rm -i -v "$PWD:/project" -w /project pyrpc-mcp
#
# The project is mounted at runtime, not baked into the image: the server
# imports the project's own backend module and dependencies, so a container
# built from this repository only ships the pyRPC packages.

FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    UV_LINK_MODE=copy

RUN pip install --no-cache-dir "uv==0.13.12"

RUN useradd --create-home --uid 1000 app
WORKDIR /app

# Every workspace member's pyproject is needed to resolve the lockfile, and
# pyrpc-core depends on pyrpc-codegen by path, so the packages are copied whole.
COPY pyproject.toml uv.lock ./
COPY packages ./packages

RUN uv sync --frozen --no-dev --package pyrpc-core --extra mcp
ENV PATH="/app/.venv/bin:$PATH" \
    HOME="/home/app"

USER app

CMD ["pyrpc", "mcp"]
