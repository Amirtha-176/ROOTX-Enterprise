# Usage declaration

The submitted evaluation set consists of one SQLite simulation and twelve JSON replays. The [index](INCIDENTS.md) links the individual traces.

| Component | Version or measured usage |
|---|---|
| Runtime | CPython 3.12.16, SQLite 3.55.0, standard library |
| Classifier | RootX multinomial Naive Bayes 1.0, 20 original phrases in 10 classes |
| Planning | RootX advisory policy 3.0, ten domain-specific entries, no learned generator |
| Node retrieval | 35 logical tool calls across 13 runs. Counts in order are 3, 1, 2, 2, 3, then eight runs of 3 each |
| Additional demo reads | Latest alert and aggregate series once each, outside the node counter. The 3 live node lookups plus these 2 reads make 5 SQLite data queries. Other lookups use memory |
| LLM prompts and token totals | No runtime prompts. 0 input and 0 output LLM tokens |
| External services | None at runtime. No API keys, hosted models or network integrations |
| Configuration | 600 s window, 32 node reads, 256 discovered nodes, minimum log-score gap 0.3. Maximum support 4 |
| Seeds | Inference is deterministic. Synthetic counts use Random(alert epoch seconds // 5). IDs and timestamps vary |

The counts describe one pass through the included cases. Each additional investigation is a new run. See engine.py, advisory.py and simulator.py for the full configuration. The HTML, CSS and JavaScript use browser APIs without third-party frontend libraries.

## Development assistance

ChatGPT assisted with implementation, tests, synthetic fixtures, documentation and slides. The authoring service's exact model build and authoring token and tool totals are unavailable. Runtime measurements above exclude development. No external customer dataset or pretrained model is bundled.

## Extended evaluation

One additional pass through challenge.py covers 16 synthetic cases and 64 logical node reads. The combined reference pass over 13 demo and 16 challenge cases therefore uses 99 logical node reads, 0 LLM tokens and 0 hosted services. Unit tests, retries, interactive demo sessions and development activity are separate. The comparison function uses weighted set overlap with fixed weights, no embedding service. Reports use a local Python PDF writer with standard PDF fonts. The local decision database is separate from the inspected source.

## Enterprise 3.0

The 220-case matrix is a separate regression exercise. The lab generates JSON and uses the same ten-domain classifier. Ask RootX uses fixed English intent patterns, with no language model calls. Alternatives use ten policy entries. The browser polls /monitor every five seconds while the view is active and unpaused. The what-if check uses local arithmetic and, for schema drift, synthetic SQLite SELECT queries. These activities are separate from the 99 reference reads above. The prototype has no execution tool.
