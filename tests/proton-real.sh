#!/usr/bin/env bash
# Takes the place of cnf's proton.sh in the test with the real GE-Proton: the same version, prefix and way to start it.
set -euo pipefail
here=$(dirname "$(realpath "$0")")
data=${XDG_DATA_HOME:-$HOME/.local/share}/cnf
build=GE-Proton11-16-x86_64
sum=ea6d7c8b0f9f1bda56d89887674491cdf23f197b23be6c559e932469c47216dd321ca2bc7d12d4f63bc985e2e9b390464749bbb421b7d30026fa4b8fda264822
mkdir -p "$data/proton" "$data/prefix"
if [[ ! -x $data/proton/$build/proton ]]; then
    echo "Downloading $build into $data/proton"
    curl -fL --progress-bar -o "$data/proton/p.tar.gz" "https://github.com/GloriousEggroll/proton-ge-custom/releases/download/${build%-x86_64}/$build.tar.gz"
    echo "$sum  $data/proton/p.tar.gz" | sha512sum -c -
    tar -xzf "$data/proton/p.tar.gz" -C "$data/proton"
    rm "$data/proton/p.tar.gz"
fi
echo "Running $1 under $build"
export STEAM_COMPAT_DATA_PATH=$data/prefix STEAM_COMPAT_CLIENT_INSTALL_PATH=$data
export CNF_LOG_DIR="Z:${here//\//\\}\\logs"
cd "$here/bin"
exec "$data/proton/$build/proton" run "$@"
