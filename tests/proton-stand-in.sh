#!/usr/bin/env bash
# Takes the place of cnf's proton.sh in the tests: says what that one says, and runs the stand-in for cnf.exe as it is.
here=$(dirname "$(realpath "$0")")
echo "Downloading GE-Proton into nowhere"
printf '####     12.5%%\r' >&2; sleep 2
echo "Running $1 under nothing"
export CNF_LOG_DIR=$here/logs
cd "$here/bin" && exec "./$1" "${@:2}"
