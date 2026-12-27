# G2 local retrieval pilot

Run `node tools/pilot-retrieval/pilot.mjs` at repo root with Node 20+,
the baseline commit available and Ollama already serving qwen3-embedding:0.6b
on loopback port 11434. No downloads, persistent index or external calls.
Observed model digest ac6da0dfba84a81fdbfbaf330198c33cd77c4cdfc53e8bc50eb581914a15621d.

One run at f4f64ac7: all 25 title/body cards from tracked player-guide.json
and platinum-guide.json (hosted guides per README). Twelve manually authored
questions and single gold titles in pilot.mjs, fixed before scoring and excluded
from indexing. Not independent of corpus inspection. No tuning or training.
BM25 (k1 1.2, b .75, no stop list) vs raw 1024-dimensional cosine.
Ties use source order, including zero scores; rank alone need not imply
strong relevance. No query instructions or hybrid reranking.

| Method | Top 1 | Top 3 | MRR | Index ms | Median query ms | Max ms |
|---|---:|---:|---:|---:|---:|---:|
| BM25 | 11/12 | 11/12 | .9231 | .301 | .061 | .599 |
| Ollama | 10/12 | 11/12 | .8778 | 3803.765 | 31.963 | 149.946 |

Gold ranks in script order; times include scoring and sort, plus loopback
and query encoding for dense. Index excludes Git reads, includes initial
model request (prior residency unknown). No warmup.

| Gold | BM25 rank / ms | Dense rank / ms |
|---|---:|---:|
| Start A Run | 1 / .167 | 1 / 149.946 |
| Basic Controls | 1 / .050 | 5 / 31.194 |
| Move Early, Not Late | 1 / .075 | 1 / 35.648 |
| Know When To Stop Shooting | 1 / .059 | 1 / 31.160 |
| Recent Replays | 1 / .132 | 1 / 59.061 |
| Bug Report | 13 / .045 | 1 / 32.732 |
| Shell And Presentation | 1 / .046 | 1 / 27.700 |
| Shared Contracts | 1 / .599 | 3 / 21.725 |
| Preflight Coverage | 1 / .117 | 1 / 27.675 |
| Future Tables | 1 / .063 | 1 / 50.136 |
| Current Vocabulary | 1 / .051 | 1 / 26.150 |
| Distribution Evidence | 1 / .046 | 1 / 42.011 |

BM25 returned Basic Controls for reporting a graphical glitch. Dense rescued
that paraphrase but chose Arcade Music for freezing play and Runtime And
Hosting for capability flags. All 19 embedding requests succeeded. Serial
batches of at most four, two threads requested, 30s keep-alive; OS denied
nice priority reduction. Wall time 4.3s; backup impact not measured.

Keep lexical as default for this sample. Before adopting dense fallback,
test on fresh independently labeled questions with more paraphrases and
distractors. This small single pass cannot establish a general winner.
