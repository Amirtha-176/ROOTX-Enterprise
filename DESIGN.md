# ROOTX 1.0 | Design and usage declaration

## Observation and investigation

The demo producer and diagnostic code have separate roles. Only simulator.py creates disposable test data. The live adapter opens SQLite with mode=ro and query_only enabled. A single transaction reads the latest alert and related nodes. The browser POST accepts an in-memory snapshot only. No command executor, write tool, model API or remediation endpoint exists.

The agent requests the alerting node, follows returned dependencies breadth first and records each attempted read and path. Cycles are skipped. The limits are 32 reads and 256 discovered nodes. Only the first path to each node is examined. Missing data or exhausted budgets block a specific diagnosis. A ten-minute lookback excludes future events.

An impact observation at the alerting node means high severity. Its local error alone means medium. Two distinct healthy timestamps without observed errors or gaps support a moderate-confidence false alarm. Otherwise a signal without local failure evidence remains inconclusive. This assumes the source has already normalized status events. Recovered incidents and stale feeds require further checks.

## Model and decision policy

ROOTX multinomial naive Bayes 1.0 uses uniform priors, add-one smoothing and binary token presence at inference. The 20 short training phrases in engine.CORPUS are original examples across ten domains. The log-score margin must reach 0.3. Unknown vocabulary yields Unknown. Add a category and example phrases to extend classification. No incident ID lookup is used.

For each error, the agent seeks an error or impact at each downstream step in nondecreasing timestamp order. A known class adds one point, an upstream path adds one and a preceding change in the same class on the same node adds two. The maximum is four. A unique known winner at four receives high confidence, other unique known winners receive moderate confidence. Competing top paths or classes, unknown winners or incomplete retrieval leave the cause unresolved. Scores measure support, not probability. Correlation cannot prove causation. Noise, misleading terms, repeated alerts and short ambiguous messages can mislead this small model.

## Data controls and usage

The report emits generated node IDs, source positions, relative times, fixed labels and scores. It omits raw identifiers, text and credentials in external feeds and imports. Only the bundled simulator includes synthetic message details and batch counts. Input words never become commands, SQL or HTML. The custom editor still displays what its operator enters. Use synthetic or sanitized data only. This localhost prototype has no authentication. Do not expose it publicly.

Test runtime used CPython 3.12.16 and the standard library, including sqlite3. No third-party runtime dependencies. Inference has no stochastic sampling, prompts or seed. Demo batch sizes use Python Random with the alert epoch divided by five and rounded down as the seed. Each of thirteen sample runs uses zero LLM tokens and no external service. Reports 0 through 4 record 3, 1, 2, 2 and 3 logical node reads respectively, followed by eight runs of three reads each. The total is 35. A live run additionally selects the latest alert. These counts describe runtime only. ChatGPT assisted development. Authoring token totals and exact backend model build are unavailable.
