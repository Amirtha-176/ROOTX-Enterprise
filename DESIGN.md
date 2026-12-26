# RootX 3.0 | Design and usage declaration

## Observation and investigation

The demo producer and diagnostic code have separate roles. Only simulator.py creates disposable test data. The live adapter opens SQLite with mode=ro and query_only enabled. A single transaction reads the latest alert and related nodes. The snapshot route analyzes JSON in memory. The only persistent application write is a separate local review ledger. No remediation tool exists.

The agent requests the alerting node, follows returned dependencies breadth first and records each attempted read and path. Cycles are skipped. The limits are 32 reads and 256 discovered nodes. Only the first path to each node is examined. Missing data or exhausted budgets block a specific diagnosis. A ten-minute lookback excludes future events.

An impact observation at the alerting node means high severity. Its local error alone means medium. Two distinct healthy timestamps without observed errors or gaps support a moderate-confidence false alarm. Otherwise a signal without local failure evidence remains inconclusive. This assumes the source has already normalized status events. Recovered incidents and stale feeds require further checks.

## Model and decision policy

ROOTX multinomial naive Bayes 1.0 uses uniform priors, add-one smoothing and binary token presence at inference. The 20 short training phrases in engine.CORPUS are original examples across ten domains. The log-score margin must reach 0.3. Unknown vocabulary yields Unknown. A conservative English rule flags potentially negated or hypothetical records for review. It can miss unfamiliar phrasing or hold valid failures. Add a category and example phrases to extend classification. No incident ID lookup is used.

For each error, the agent seeks an error or impact at each downstream step in nondecreasing timestamp order. A known class adds one point, an upstream path adds one and a preceding change in the same class on the same node adds two. The maximum is four. A unique known winner at four receives high confidence, other unique known winners receive moderate confidence. Competing top paths or classes, unknown winners, unclassified errors on a separate branch or incomplete retrieval leave the cause unresolved. Scores measure support, not probability. Correlation cannot prove causation. Noise, misleading terms, repeated alerts and short ambiguous messages can mislead this small model.

## Data controls and usage

The report emits generated node IDs, source positions, relative times, fixed labels and scores. It omits raw identifiers, text and credentials in external feeds and imports. Only the bundled simulator includes synthetic message details and batch counts. Input words never become commands, SQL or HTML. The custom editor still displays what its operator enters. Use synthetic or sanitized data only. This localhost prototype has no authentication. Do not expose it publicly.

## Recommendation and human review

The investigation engine passes its report to advisory.package. A plan requires a confirmed incident, a unique high-confidence path with four support points, valid evidence references, a known policy and no gaps. Other cases request evidence or recommend observation. Policies map failure classes to a proposed change, risk, validation and rollback text. The proposal is conditional on an engineer verifying implementation details. No case names or record IDs select a policy.

The server validates a selected role and choice against its own pending report. A lock and unique review ID prevent duplicate decisions. Approval, rejection and evidence requests are terminal for that review. There is no service mutation endpoint. Each investigation gets a new ID. The receipt is unsigned and the role is self-declared.

## Traceability and playback

The package contains the timeline, source references, candidate paths, support, omissions and gate status. Playback steps through observations followed by the recorded stages. It does not infer tool durations. PDF reports include the eight highest ranked paths at most. JSON retains all hypotheses. See USAGE.md for runtime and development details.

## Storage and case matching

The newest 100 pending reports are held in memory. Completed decisions and their sanitized reports persist in a separate local SQLite database. The monitored connection remains read-only. Saved examples cannot enter the decision endpoint. The prototype does not provide authentication, encryption at rest or a tamper-proof audit log.

Similar cases uses weighted Jaccard overlap on feature sets. Each known domain has weight six. Event types, verdict, severity, candidate path lengths and the presence of gaps have weight one each. The shared weight divided by the union weight yields the displayed percentage. The current ID is excluded. Similarity never contributes to a diagnostic score or review eligibility.

## Evaluation and limits

The API replay suite covers 13 scenarios. Sixteen additional synthetic inputs test novel combinations and failure boundaries. A negated message was initially misclassified. An English contradiction guard corrected that regression. These checks cannot establish performance on hidden incidents or real production feeds. The simulator is isolated and the field rename creates a real SQLite query error.

The rehearsal clock runs in the current browser page. Navigating within the app retains progress. A full browser reload resets it. Human reviewers can download the incident PDF and JSON or reopen a completed record in Decisions.

## Impact and options

The blast radius view reverses the observed dependency edges. Starting at a diagnosed origin, a breadth-first traversal finds reachable consumers and their minimum hop counts. Error and impact observations are counted separately. The graph covers only inspected services. A service may be reachable without showing a failure. A tie leaves the origin unknown.

The recommendation policy provides a primary plan. A domain-specific alternative and a hold option explain tradeoffs and prerequisites. Only the primary plan can receive approval. None of these options carries a command. The comparison uses fixed review criteria, without invented cost estimates or predicted downtime.

## Isolated simulation

The experiment accepts a pending proposal ID, a processing rate and a duration. It models the smaller of the backlog and rate times minutes as processed. It assumes constant throughput after recovery and zero new arrivals. The initial count comes from simulated failures when available. Other cases use 100 hypothetical items.

For schema drift a separate in-memory SQLite connection in query-only mode reads synthetic rows from a recursive expression. The first query requests the absent status column. The second aliases state to status. The check counts output rows, unique IDs and mismatches against a constant test value. It cannot verify business meaning or production readiness. It never opens the monitored database. Completed reports cannot start experiments.

## Interactive tools

Live monitor polls a fresh snapshot every five seconds. The demo flags any batch with failed rows. The active investigation stays frozen until a new run. The executive view counts recorded decisions, including repeated runs, by UTC day and severity. Analysis time measures the server reader and packaging call and excludes display and review time.

Ask RootX matches English question patterns and retrieves fields from the active report. It cites source IDs and declines unsupported questions. No generative service runs. The incident lab builds JSON with 11 signatures, five evidence conditions and one to four upstream hops. Its 220 combinations share the normal investigation code. These structured scenarios test the review rules and cannot establish accuracy on unseen production incidents.
