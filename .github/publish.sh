#!/usr/bin/env bash
# publish.sh <tag, such as v1.1> : one release with both launchers, which are in this folder. Run by release.yml once every test has passed.
set -euo pipefail
tag=$1 version=${1#v} windows=cnf-launcher.exe linux=cnf-launcher-linux-x64.tar.gz
notes=$(mktemp)
sum() { sha256sum "$1" | cut -d' ' -f1; }

grep -qE "^version = \"$version(\.0)?\"$" src-tauri/Cargo.toml || { echo "$tag isn't the version in Cargo.toml."; exit 1; }
grep -qxF "## New in $version" docs/release-notes.md || { echo "docs/release-notes.md isn't about $version."; exit 1; }
[ -s $windows ] && [ -s $linux ] || { echo "A launcher is missing."; exit 1; }

# Linux launchers 1.0 and 1.0.1 only look at releases tagged linux-v. They get one more of those, which brings them to this release.
# It comes first: if it fails, nothing is released yet, and the whole job can be run again.
all=$(gh release list --limit 100 --json tagName --jq '.[].tagName')
others=$(grep '^linux-v' <<< "$all" | grep -vxE 'linux-v1\.0(\.1)?' || true)
if [ -z "$others" ] || [ "$others" = "linux-$tag" ]; then
  {
    echo "This one is only here so that Linux launchers 1.0 and 1.0.1 can update."
    echo
    echo "From now on, Windows and Linux share one release: **[CNF Launcher $version](https://github.com/ChampsDJ/cnf-launcher/releases/tag/$tag)**."
    printf '\nSHA-256: `%s`\n' "$(sum $linux)"
  } > "$notes"
  [ -n "$others" ] || gh release create "linux-$tag" $linux --target "$GITHUB_SHA" --latest=false --title "CNF Launcher $version for Linux (Update From 1.0)" --notes-file "$notes"
fi

{
  cat docs/release-notes.md
  printf '\n| File | SHA-256 |\n| --- | --- |\n'
  for f in $windows $linux; do printf '| `%s` | `%s` |\n' $f "$(sum $f)"; done
} > "$notes"
gh release create "$tag" $windows $linux --verify-tag --latest --title "CNF Launcher $version" --notes-file "$notes"
