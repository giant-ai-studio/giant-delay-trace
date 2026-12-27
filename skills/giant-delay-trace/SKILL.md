---
name: giant-delay-trace
description: Analyze synthetic JSON or JSONL spans by request ID, identify slow stages, or open the local GiAnt Delay Trace timeline.
---

Use the package root's index.html to open the local timeline. For a text result, run node cli.cjs with the user-selected trace path. Use demo.json for a synthetic example.

Use requestId to join rows. Keep independent requests separate even if their timestamps overlap. Report both stage duration and observed elapsed time. Treat gaps as unobserved and a missing end as incomplete. Apply the recorded threshold only to completed spans. No source data needs to leave the machine.
