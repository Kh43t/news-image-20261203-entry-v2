# Thursday 3 December 2026 — 54 stories, 11 regions

![stories](https://img.shields.io/badge/stories-54-blue)
![regions](https://img.shields.io/badge/regions-11-green)
![size](https://img.shields.io/badge/entry.png-212012_bytes-gold)

One image summing up the world's news of Thursday 3 December 2026:
3 leads, 15 drawn-scene cards, 36 briefs — Kyiv (5 killed, 36 hurt),
Kim Jong Un heading home from China, and NASA's Europa Clipper flying
past Earth at 20:14 UTC. Timeline strip, big-number stat strip,
source-confidence badge on every card, region tally with a numbered
world map, and a DATE CHECK box that honestly lists what is *not*
3 December (Buffett and Caine died 1 Dec; the MSF clinic strike was
27 Nov; Kyiv's "24 killed" was the 2 Dec toll).

`main.ts` (Node 22, stdlib only) validates the image — PNG/JPEG magic
bytes, whole-file tail marker, dimensions ≤ 1024×1024, size ≤ 1 MiB —
copies it to `$MAKEFUN_OUTPUT_DIR/entry.png`, and verifies the output
is byte-identical to the source (sha256 reported on every run).

Run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

License: MIT.
