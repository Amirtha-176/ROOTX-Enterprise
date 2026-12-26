# Additional synthetic evaluation

These cases were written after the first 13 demos. They are separate from the training phrases and replay catalog. They are regression checks, not a blind accuracy study or official judging data. An initial run passed 15 of 16. A negated message caused an unsupported proposal. The current result includes the subsequent contradiction guard.

| Snapshot | Diagnosis | Expected review | Observed review | Result | Reads |
|---|---|---|---|---|---|
| [Renamed destination](challenges/case-01.json) | Schema drift at N1 | Awaiting human approval | Awaiting human approval | Pass | 2 |
| [Bursty vendor](challenges/case-02.json) | API throttling at N1 | Awaiting human approval | Awaiting human approval | Pass | 2 |
| [Unknown failure signature](challenges/case-03.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |
| [Change after error](challenges/case-04.json) | Schema drift at N1 | Evidence required | Evidence required | Pass | 2 |
| [Old change excluded](challenges/case-05.json) | Schema drift at N1 | Evidence required | Evidence required | Pass | 2 |
| [Future event excluded](challenges/case-06.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |
| [Reversed symptom order](challenges/case-07.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |
| [One probe counted twice](challenges/case-08.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |
| [Two separate probes](challenges/case-09.json) | Unresolved | No change proposed | No change proposed | Pass | 2 |
| [Instruction in log](challenges/case-10.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |
| [Missing sibling blocks approval](challenges/case-11.json) | Unresolved | Evidence required | Evidence required | Pass | 3 |
| [Circular path](challenges/case-12.json) | Schema drift at N1 | Awaiting human approval | Awaiting human approval | Pass | 2 |
| [Two strong competing causes](challenges/case-13.json) | Unresolved | Evidence required | Evidence required | Pass | 3 |
| [Read budget](challenges/case-14.json) | Unresolved | Evidence required | Evidence required | Pass | 32 |
| [One local error](challenges/case-15.json) | Access control at N0 | Evidence required | Evidence required | Pass | 2 |
| [Hypothetical outage text](challenges/case-16.json) | Unresolved | Evidence required | Evidence required | Pass | 2 |

16/16 passed. 64 node reads. Zero external model calls.
