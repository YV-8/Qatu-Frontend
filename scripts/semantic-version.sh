#!/usr/bin/env bash
# Calcula, crea y publica el siguiente tag DEV-X.Y.Z para el commit actual.
#
# - stdout: SOLO el tag (para usar con RELEASE_TAG="$(bash scripts/semantic-version.sh)")
# - stderr: logs
# - Idempotente: si el commit ya tiene un tag DEV-X.Y.Z (reintento del job), lo reutiliza.
# - Seguro ante concurrencia: si otro pipeline toma el mismo tag, recalcula y reintenta.
#
# Variables:
#   VERSION_BUMP      major | minor | patch (default: patch)
#   GIT_PUSH_TOKEN    (opcional) token con write_repository; si no, usa CI_JOB_TOKEN
#   GIT_PUSH_USER     (opcional) usuario para el token (default: gitlab-ci-token)
#   GIT_REMOTE_URL    (opcional) fuerza la URL del remoto (útil para pruebas locales)
#   DRY_RUN           1 = solo muestra el tag que se generaría, sin crear ni empujar nada.
#                     Por defecto: 0 en GitLab CI (GITLAB_CI=true), 1 fuera de CI.
set -euo pipefail

readonly TAG_RE='^DEV-([0-9]+)\.([0-9]+)\.([0-9]+)$'
readonly MAX_ATTEMPTS=5

log() { printf '%s\n' "$*" >&2; }

bump="${VERSION_BUMP:-patch}"
case "$bump" in
  major|minor|patch) ;;
  *) log "VERSION_BUMP must be major, minor, or patch (received: $bump)"; exit 2 ;;
esac

# Modo por defecto: en GitLab CI (GITLAB_CI=true) se crea y empuja el tag de verdad;
# fuera de CI (tu máquina) solo simula. DRY_RUN=0/1 fuerza cualquiera de los dos.
if [[ -n "${DRY_RUN:-}" ]]; then
  dry_run="$DRY_RUN"
elif [[ "${GITLAB_CI:-}" == "true" ]]; then
  dry_run="0"
else
  dry_run="1"
fi

if [[ "$dry_run" == "1" ]]; then
  # Prueba local: no crea ni empuja nada, solo muestra el tag que se generaría.
  CI_COMMIT_SHA="${CI_COMMIT_SHA:-$(git rev-parse HEAD)}"
else
  : "${CI_COMMIT_SHA:?CI_COMMIT_SHA is required (this script is meant to run in GitLab CI; use DRY_RUN=1 locally)}"
fi

token=""
if [[ -n "${GIT_REMOTE_URL:-}" ]]; then
  remote_url="$GIT_REMOTE_URL"
elif [[ "$dry_run" == "1" && -z "${CI_SERVER_HOST:-}" ]]; then
  remote_url="origin"
else
  : "${CI_SERVER_HOST:?CI_SERVER_HOST is required}"
  : "${CI_PROJECT_PATH:?CI_PROJECT_PATH is required}"
  token="${GIT_PUSH_TOKEN:-${CI_JOB_TOKEN:-}}"
  if [[ -z "$token" ]]; then
    log "No token available: set GIT_PUSH_TOKEN or enable CI_JOB_TOKEN git push."
    exit 2
  fi
  remote_url="${CI_SERVER_PROTOCOL:-https}://${GIT_PUSH_USER:-gitlab-ci-token}:${token}@${CI_SERVER_HOST}:${CI_SERVER_PORT:-443}/${CI_PROJECT_PATH}.git"
fi

# Evita filtrar el token en los logs.
redact() {
  local text="$1"
  if [[ -n "$token" ]]; then text="${text//"$token"/***}"; fi
  printf '%s' "$text"
}

fetch_tags() {
  local out
  if ! out="$(git fetch --quiet --force "$remote_url" '+refs/tags/*:refs/tags/*' 2>&1)"; then
    log "Could not fetch tags: $(redact "$out")"
    exit 1
  fi
}

# Primer tag DEV-X.Y.Z válido (orden semver descendente); vacío si no hay.
first_valid_tag() {
  git tag --list 'DEV-*' --sort=-version:refname "$@" | { grep -E "$TAG_RE" || true; } | sed -n '1p'
}

next_tag() {
  local latest major=0 minor=0 patch=0
  latest="$(first_valid_tag)"
  if [[ "$latest" =~ $TAG_RE ]]; then
    major=$((10#${BASH_REMATCH[1]}))
    minor=$((10#${BASH_REMATCH[2]}))
    patch=$((10#${BASH_REMATCH[3]}))
  fi
  case "$bump" in
    major) major=$((major + 1)); minor=0; patch=0 ;;
    minor) minor=$((minor + 1)); patch=0 ;;
    patch) patch=$((patch + 1)) ;;
  esac
  printf 'DEV-%d.%d.%d' "$major" "$minor" "$patch"
}

fetch_tags

# Reintento del job sobre el mismo commit: reutilizar el tag existente.
existing="$(first_valid_tag --points-at "$CI_COMMIT_SHA")"
if [[ -n "$existing" ]]; then
  log "Commit already tagged: $existing (reusing)"
  printf '%s\n' "$existing"
  exit 0
fi

for ((attempt = 1; attempt <= MAX_ATTEMPTS; attempt++)); do
  tag="$(next_tag)"

  if [[ "$dry_run" == "1" ]]; then
    log "DRY_RUN: would create and push tag $tag (bump: $bump)"
    printf '%s\n' "$tag"
    exit 0
  fi

  git tag "$tag" "$CI_COMMIT_SHA"

  if out="$(git push "$remote_url" "refs/tags/$tag" 2>&1)"; then
    log "Created and pushed tag $tag (bump: $bump)"
    printf '%s\n' "$tag"
    exit 0
  fi

  git tag -d "$tag" >/dev/null
  # Solo se reintenta si el tag ya existe en el remoto. Un rechazo por permisos
  # o por tag protegido ("remote rejected", "not allowed") NO es una carrera: falla de inmediato.
  if grep -qiE 'already exists|stale info' <<<"$out"; then
    log "Tag $tag was taken by another pipeline (attempt $attempt/$MAX_ATTEMPTS), retrying..."
    fetch_tags
    continue
  fi

  log "Failed to push tag $tag: $(redact "$out")"
  exit 1
done

log "Could not allocate a release tag after $MAX_ATTEMPTS attempts. Last git output: $(redact "${out:-}")"
exit 1