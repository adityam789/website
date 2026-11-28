# Post idea: Indexing, partitioning, sharding (one question, three answers)

Status: DRAFTED 2026-11-28 as src/content/blog/where-does-the-row-live.md (layered post, six motion figures, cover). nam8 / other configs skipped per Aditya; nam3 only. First post in the new **layered** format (see "Format" below).

Tags: [A] Aditya's idea or claim. [R] researched, source linked. [+] angle I'm suggesting, not yet Aditya's. [?] verify before publishing. [!] correction.

## Title and thesis

Working title: Where does the row live? Indexing, partitioning and sharding
Alternates:
- Three ways to not read the whole table
- Find it fast, then find it everywhere

Thesis [+]: indexing, partitioning and sharding answer one question, "where does this row live, and how do I find it without reading everything?", at three scales: inside a table, inside a database, across machines. Each layer speeds up reads and charges you somewhere else (write amplification, key design, cross-node work).

Voice [A]: lessons learned moving a whole case management system from on-prem to GCP (Spanner). Kept generic: no employer, no internal names or numbers. Not tied to the 99.99% story.

Audience [A]: any engineer. Friendly to someone who barely knows SQL; deeper material for people who want it. "Accessible, but more the merrier for depth."

Running example [+]: a case management schema, generic: `Cases`, `CaseEvents` (append-only, time-ordered), `Documents` (JSON metadata, embeddings). One schema evolves through all three sections.

## Format: a layered post (new site feature)

[A] Keep it to one post if it reads in ~10–12 min; if longer, split or layer. Estimate: covering all three with Spanner detail is ~6,000+ words (~27 min at the site's 220 wpm), so **layer it**:

- Main path ~2,500 words (~11 min): the intuition, the trade-offs, the decision rules, the animations. Reads complete on its own.
- "Go deeper" layers inline, collapsed by default, one per topic area (~2–4 min each): the Spanner specifics, DDL, edge cases.
- Header shows both: "11 min read · +15 min if you open the deep dives".
- Implementation sketch: a `deep-dive` fence or `:::deep` block in markdown → `<details>`-based card in PostBody (works without JS), counted separately in `readMinutes`, listed under its parent h2 in the TOC with a marker.

## Outline

### 1. The question (hook)
- One slow query on a migrated table. Full scan vs. what you wanted. [A] generic migration story.

### 2. Indexing: find it without reading everything
Main path:
- What an index is: a sorted copy of some columns pointing back to rows. B-tree (most SQL), LSM-tree (write-heavy stores; Spanner, Bigtable, Cassandra), hash.
- Composite index column order (leftmost prefix), covering indexes.
- Costs: every write updates every index (write amplification), storage, unused indexes are pure cost.
- Modern indexes are absorbing other systems: stored columns, JSON, full-text, vectors.
Deep dive (Spanner):
- `STORING` columns make an index covering, so no back-join to the base table. [R?] check docs page.
- `NULL_FILTERED`, interleaved indexes (co-located with the parent row). [?]
- Global index rows usually live on different splits from the base row, so an indexed write becomes a cross-split transaction. [?] confirm wording in docs.
- Search indexes: `TOKENLIST` columns, `TOKENIZE_JSON` + `CREATE SEARCH INDEX` accelerates JSON predicates; JSON can't be a secondary-index key. [R] https://docs.cloud.google.com/spanner/docs/full-text-search/search-vs-secondary-index , https://docs.cloud.google.com/spanner/docs/working-with-json
- Vector indexes: ANN built on Google's ScaNN; distance type (COSINE / EUCLIDEAN / DOT_PRODUCT) must match the query function; query needs ORDER BY distance + LIMIT; `num_leaves_to_search` tunes recall vs. cost. [R] https://docs.cloud.google.com/spanner/docs/vector-indexes , https://cloud.google.com/blog/products/databases/spanner-now-supports-approximate-nearest-neighbor-search/
- Hybrid full-text + vector search. [R] https://docs.cloud.google.com/spanner/docs/hybrid-full-text-vector-search

### 3. Partitioning: narrow it to one chunk
Main path:
- Split one table into chunks by a key; queries skip chunks that can't match (pruning); old data drops a chunk at a time.
- Range / list / hash partitioning (Postgres declarative partitioning as the plain-SQL example). [?] link Postgres docs.
- Choosing a partition key: high cardinality, even load, matches your access pattern.
- Time: time-only keys pile every new write onto the newest chunk (hotspot). Fix: composite key (bucket/hash prefix + time) or a random-leading key.
- NoSQL parallel: DynamoDB partition key + sort key; Bigtable row-key design. [?] link both.
Deep dive (Spanner):
- Spanner range-partitions tables by primary key into splits automatically; load-based splitting adds boundaries under load; a single hot row can't be split. [R] https://docs.cloud.google.com/spanner/docs/schema-design
- Monotonic keys hotspot; recommended keys are UUIDv4 (not v1, which puts time in the high bits) or bit-reversed sequences (spread, but not ordered). [R] https://docs.cloud.google.com/spanner/docs/primary-keys-overview , https://docs.cloud.google.com/spanner/docs/schemas-overview (check exact URL)
- Interleaving: child rows stored with the parent key, so `CaseEvents` lives next to its `Case`. [?]
- Time-ordered reads without hotspots: shard-prefix + timestamp, or index on time. [?]

### 4. Sharding: narrow it to one machine
Main path:
- Partitions spread across nodes. Benefits [A]: scale writes, isolation, speed, data locality/residency.
- Costs [A]: joins across shards (non-interleaved tables) are expensive; transactions across shards need two-phase commit; rebalancing moves data.
- Two ways to decide which shard [!][+]: **hash ring** (consistent hashing; Dynamo paper, Cassandra with virtual nodes) vs. **range splits** (Spanner, Bigtable). Aditya's framing was "Spanner is like consistent hashing"; it isn't, and the contrast is the better story.
- What happens when a node dies: in a hash ring, its token ranges move to neighbours. In Spanner, compute and storage are separate and every split is replicated by a Paxos group, so a lost server means leadership moves and splits get reassigned; nothing is rebuilt from scratch. [?] cite replication docs.
Deep dive (Spanner):
- Replication and Paxos groups per split; leaders; witness replicas vote on writes but don't serve reads. [R] https://docs.cloud.google.com/spanner/docs/replication
- Instance configurations [A asked]: nam3 = read-write regions us-east4 (default leader) + us-east1, witness us-central1. Most multi-region configs = two read-write regions × two replicas + one witness region; if the leader region is lost, the other read-write region serves. Write latency = quorum round trip between regions; keep traffic near the default leader. [R] https://cloud.google.com/spanner/docs/instance-configurations , https://cloud.google.com/blog/topics/developers-practitioners/demystifying-cloud-spanner-multi-region-configurations , https://cloud.google.com/blog/topics/developers-practitioners/reduce-latency-with-cloud-spanner-multi-region-leader-placement
  - [?] nam4 topology not yet confirmed. [?] "nam80": no such config found; ask Aditya (maybe nam8 or a custom config).
- Geo-partitioning: instance partitions + placements; a `PLACEMENT KEY` column decides which region holds a row; residency committed per placement; can't alter a placement (create new, move rows with partitioned DML, drop old); global indexes stay in the default placement, interleaved indexes follow the parent. [R] https://docs.cloud.google.com/spanner/docs/geo-partitioning , https://docs.cloud.google.com/spanner/docs/index-geo-partitioning
- TrueTime and external consistency: one paragraph, link the Spanner paper. [?]

### 5. Decision card
- A one-screen checklist: when to add an index, when to partition, when you need to shard, and the key-design rules that apply to all three.

## Figures (animated, motion kit)
1. Full scan vs. B-tree lookup (count rows touched).
2. One insert fanning out to N index writes.
3. Partition pruning: chunks grey out for a date-range query.
4. Hotspot: timestamp key piling onto one split vs. hashed prefix spreading.
5. Hash ring vs. range splits: add load → split → move; kill a node → reassignment.
6. Cross-shard join vs. interleaved parent/child.
7. (deep dive) nam3 map: leader, read-write replicas, witness, quorum path.

## Open questions for Aditya
- nam80: which config did you mean?
- OK with the case-management running example, kept generic?
- Any migration lesson you want as the hook (a specific slow query, a hotspot you hit)?
