# Encrypted transfer of Aurora PR 266

The snapshot targets main f4f64ac7. Get the directory Aurora-Recovery/aurora-f4f64ac7
from iCloud Drive. Download every part before starting. Keep the recovery key
outside this folder. Use the existing Apple Passwords entry documented in
ICLOUD_RECOVERY_2026-10-31.md. Store its 64 hex characters in a private
file with mode 0600 on the destination. Do not paste the key into chat or a command.

Use Node 22+, Git and tar. Before executing the downloaded recovery-stream.cjs,
confirm it matches tools/dev/recovery-stream.cjs from commit 75be9193 on
codex/recovery-pilot. Its SHA-256 is
008053643e2bac335f83e4f42e0870f6574966fddf0e20a4a6bd25b452350f9b.
Check it with `shasum -a 256 recovery-stream.cjs`. From the downloaded directory run the following with
KEY_FILE pointing to the separate key file. Use a new private destination
with room for both the archive and unpacked files. A failed stream can leave
partial output. Discard that output before retrying.

    umask 077
    mkdir restored
    node recovery-stream.cjs open sealed266 "$KEY_FILE" > restored/snapshot.tar
    tar -xf restored/snapshot.tar -C restored
    git clone restored/main266.bundle aurora
    git -C aurora rev-parse HEAD
    git -C aurora switch -c codex/restored-266
    mkdir -p aurora/private-artifacts/portability
    cp restored/quality26.json restored/cleanup26.json aurora/private-artifacts/portability/
    cd aurora
    node tools/dev/portability.js verify cleanup26 ../restored
    node tools/dev/portability.js verify quality26 ../restored

Stop on any error. Confirm HEAD f4f64ac7a816484a13bd85067a39f5b91a8fc564.
See PORTABILITY.md for handoff. Keep the clone's tracked files. Restore private
evidence selectively. Install with npm ci and build with npm run build.
Use npm run local:restart for the game. Credentials and models require separate setup.

Scope covers private-artifacts excluding worktrees, portability and the old iCloud
recovery directory, plus harness-artifacts and reference-artifacts. The tar
excludes RECOVERY-KEY.txt. The bundled commit predates the new pilot tools.
Each part is authenticated with AES-256-GCM using an archive-specific HKDF
key and its sequence number. The final empty authenticated part is required.
The manifests check selected evidence only. Local verification cannot establish
cloud replication, independent key access or completeness of earlier deleted files.
