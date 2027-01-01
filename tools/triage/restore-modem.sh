#!/bin/bash
set +x
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
cloud="$HOME/Library/Mobile Documents/com~apple~CloudDocs/Aurora-Recovery"
names=(modem-1798645986171 modem-supplement-1230.sealed modem-slack-0101.sealed modem-github-0101.sealed)
for name in "${names[@]}"; do
  [[ -d "$cloud/$name" ]] || { echo "Download Aurora-Recovery/$name first"; exit 1; }
done
node -e 'if(parseInt(process.versions.node)<22) throw Error("Node 22+ required")'
echo "008053643e2bac335f83e4f42e0870f6574966fddf0e20a4a6bd25b452350f9b  tools/dev/recovery-stream.cjs" | shasum -a 256 -c -
out=$(mktemp -d /private/tmp/aurora-drill.XXXXXXXX)
trap 'rm -rf -- "$out"' EXIT
trap 'exit 1' HUP INT TERM
if [[ $# == 0 ]]; then
  IFS= read -rs -p 'Backup key (hidden): ' secret </dev/tty
  echo
  [[ $secret =~ ^[a-fA-F0-9]{64}$ ]] || { echo 'Expected 64 hex characters'; exit 1; }
  builtin printf '%s' "$secret" > "$out/key"
  unset secret
  key="$out/key"
elif [[ $# == 2 && $1 == --rehearse ]]; then
  key=$2
else
  exit 2
fi
i=0
for part in base supp slack github; do
  echo "Checking $part"
  mkdir "$out/$part"
  node tools/dev/recovery-stream.cjs open "$cloud/${names[$i]}" "$key" > "$out/data.tar"
  tar -xf "$out/data.tar" -C "$out/$part"
  i=$((i+1))
done
rm -f "$out/key" "$out/data.tar"
node tools/triage/check-restore.cjs "$out/base" "$out/supp"
node tools/slack/verify.cjs "$out/supp" "$out/slack"
node tools/triage/verify-github.cjs "$out/supp" "$out/github"
echo 'Combined: 86 topics, 121 groups, 2028 messages, 41 full attachments and 2 partial test emails.'
mkdir "$out/review"
textutil -convert txt -output "$out/review/prompts.txt" "$out/supp/workflow-prompts.rtf"
node - "$out" <<'NODE'
const fs = require('node:fs');
process.chdir(process.argv[2]);
const topics = require('node:child_process').execFileSync('unzip',['-p','base/windigo.zip','topics/*.jsonl'],{encoding:'utf8',maxBuffer:128*1024*1024});
const topic = topics.trim().split('\n').map(line=>JSON.parse(line)).find(t=>t.title && t.summary);
fs.writeFileSync('review/topic.txt',topic.title+'\n'+topic.summary);
for(const row of JSON.parse(fs.readFileSync('supp/receipt.json'))) {
  if(row.status!=='saved') continue;
  const data=fs.readFileSync('supp/'+row.sha);
  if(data.subarray(0,8).toString('hex')==='89504e470d0a1a0a'){
    fs.writeFileSync('review/image.png',data);
    break;
  }
}
for(const name of ['prompts.txt','topic.txt','image.png']) if(!fs.statSync('review/'+name).size) throw Error('Empty sample');
NODE
if [[ $# == 0 ]]; then
  open "$out/review"
  read -r -p 'Check five prompts, one topic and one image. Close samples. Type yes if readable: ' answer </dev/tty
  [[ $answer == yes ]] || { echo 'Review incomplete'; exit 1; }
  echo "Reviewed $(date +%F) $(git rev-parse --short HEAD) ${SECONDS}s"
else
  echo "Rehearsal only; no manual review (${SECONDS}s)"
fi
