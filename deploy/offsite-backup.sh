#!/usr/bin/env bash
# Copies the newest nightly backup off the VPS: encrypts it with age, uploads it to an
# S3-compatible bucket with rclone, and deletes uploads older than OFFSITE_RETENTION_DAYS.
# Run nightly after app-backup (see deploy/README.md, "Backups").
#
# Settings come from the environment (the systemd unit's EnvironmentFile), never from this file:
#   OFFSITE_BUCKET             bucket name
#   OFFSITE_ENDPOINT           S3 endpoint URL of the provider (a UK or EEA region)
#   OFFSITE_ACCESS_KEY_ID      key id, scoped to this bucket only
#   OFFSITE_SECRET_ACCESS_KEY  its secret
#   OFFSITE_AGE_RECIPIENT      age public key the archive is encrypted to (the private key stays off the server)
#   BACKUP_DIR                 folder app-backup writes to
# Optional:
#   OFFSITE_PREFIX             folder inside the bucket (default: fixture)
#   OFFSITE_RETENTION_DAYS     days to keep (default: 30)
set -euo pipefail

: "${OFFSITE_BUCKET:?}" "${OFFSITE_ENDPOINT:?}" "${OFFSITE_ACCESS_KEY_ID:?}"
: "${OFFSITE_SECRET_ACCESS_KEY:?}" "${OFFSITE_AGE_RECIPIENT:?}" "${BACKUP_DIR:?}"
prefix="${OFFSITE_PREFIX:-fixture}"
days="${OFFSITE_RETENTION_DAYS:-30}"

# rclone reads the remote's whole definition from these, so no config file holds a secret.
export RCLONE_CONFIG_OFFSITE_TYPE=s3
export RCLONE_CONFIG_OFFSITE_PROVIDER=Other
export RCLONE_CONFIG_OFFSITE_ENDPOINT="$OFFSITE_ENDPOINT"
export RCLONE_CONFIG_OFFSITE_ACCESS_KEY_ID="$OFFSITE_ACCESS_KEY_ID"
export RCLONE_CONFIG_OFFSITE_SECRET_ACCESS_KEY="$OFFSITE_SECRET_ACCESS_KEY"

latest="$(ls -1t "$BACKUP_DIR" | head -n 1)"
[ -n "$latest" ] || { echo "offsite-backup: nothing in $BACKUP_DIR" >&2; exit 1; }
src="$BACKUP_DIR/$latest"
# Refuse a backup older than 36 hours: the nightly one did not run, and sending last week's would hide that.
[ -n "$(find "$src" -maxdepth 0 -mmin -2160)" ] || { echo "offsite-backup: $latest is older than 36 hours" >&2; exit 1; }

name="fixture-$(date -u +%Y-%m-%d).tar.age"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

tar -C "$BACKUP_DIR" -cf - "$latest" | age -r "$OFFSITE_AGE_RECIPIENT" -o "$tmp/$name"
rclone copyto "$tmp/$name" "offsite:$OFFSITE_BUCKET/$prefix/$name"
rclone delete "offsite:$OFFSITE_BUCKET/$prefix" --min-age "${days}d"
echo "offsite-backup: uploaded $name"
