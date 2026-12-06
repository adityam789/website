---
title: "Where Does the Row Live: Indexing, Partitioning and Sharding"
excerpt: "Indexing, partitioning and sharding sound like three topics. They're one question asked at three sizes: where does this row live, and how do I find it without reading everything? Lessons from moving a case management system onto Spanner, with the deep end optional."
date: "2026-11-28"
tags: ["SWE"]
cover: "/blog/where-does-the-row-live/cover.png"
coverAlt: "One amber row traced with a dashed line from a leaf of a B-tree index, through one column of a partitioned table, to a slot on one of three servers, labelled index, partitions and shards."
---

A while back I helped move a whole case management system from on-prem servers to Google Cloud, onto Spanner. Most of what I learned wasn't about Spanner at all. It was about three words I thought I understood: **indexing**, **partitioning** and **sharding**.

They sound like three topics. They're one question, asked at three sizes:

> Where does this row live, and how do I find it without reading everything?

- **Indexing** answers it inside a table: jump to the row instead of scanning.
- **Partitioning** answers it inside a database: look in one chunk instead of all of them.
- **Sharding** answers it across machines: ask one server instead of every server.

Each answer makes reads faster and sends the bill somewhere else. This post is about where those bills land.

It's written so you don't need to know much SQL. If you do, there are **go deeper** boxes along the way with the Spanner specifics. They're closed by default; open the ones you care about.

One running example keeps it concrete. A generic case management system has three tables:

- `Cases`: one row per case (who, what, status).
- `CaseEvents`: everything that happens to a case, appended in time order. This is the big one.
- `Documents`: files attached to a case, with JSON metadata and, these days, an embedding for search.

## Indexing: find it without reading everything

Start with one table and no index. You ask for every open case assigned to Priya. The database has one option: read every row and check. That's a **full scan**, and it's fine at ten thousand rows and miserable at a hundred million.

An index is a second copy of a few columns, kept **sorted**, with a pointer back to the full row. Because it's sorted, the database can binary-search it: jump to "Priya", read the handful of entries that match, and fetch only those rows. The classic structure is a **B-tree**: a shallow tree where each step down narrows the range, so even a billion entries is only a few hops deep.

```motion-index-scan
```

A few rules cover most of indexing in practice:

- **Column order matters.** An index on `(AssigneeId, Status)` is sorted by assignee first. It helps "Priya's open cases" and "all of Priya's cases", but not "all open cases", for the same reason a phone book sorted by last name can't find everyone named Sam.
- **A covering index skips the second trip.** If the index already holds every column the query needs, the database never goes back to the table. That second trip is often most of the cost.
- **Some stores aren't B-trees.** Write-heavy systems like Cassandra, Bigtable and RocksDB use **LSM-trees**: buffer writes in memory, flush them as sorted files, merge the files later. Cheaper writes, a bit more work on reads.

### What indexes cost

Here's the bill. Every index is another sorted copy that must stay correct, so **every insert, update or delete also writes to every index that covers those columns**. Five indexes on `CaseEvents` means one event becomes six writes. That's write amplification, and it's paid on every write forever, whether or not anyone ever runs the query the index was built for.

```motion-index-fanout
```

The second cost is storage, and the third is the sneaky one: an index nobody uses still slows down everything that writes. Auditing for indexes nobody queries is some of the cheapest performance work there is.

In a distributed database there's a fourth cost, which the deep dive below gets into: the index might not live on the same machine as the row it points to.

### Indexes are eating other systems

The interesting change in the last few years is what an index can index. Search used to mean a separate engine. Similarity search over embeddings used to mean a separate vector database. Both are now moving inside the database:

- **Stored columns** let you make an index covering on purpose, by copying a few extra columns into it.
- **Search indexes** tokenize text, and even JSON, so `Documents` can be filtered by what's inside its metadata.
- **Vector indexes** find the nearest embeddings to a query embedding. Approximately, which is the point: exact nearest-neighbour search means comparing against everything.

For the case system, that means "find documents like this one, on cases in this region, filed this year" can be one query against one database, with one set of permissions and one backup. That's less glamorous than a new vector store, and a lot easier to run.

:::deep Spanner: stored columns, null filtering, search and vector indexes
**The distributed cost first.** In Spanner, a normal ("global") secondary index is its own table, split and stored like any other. The index entry for a row usually lives on a different split, often on a different server, from the row itself. So a write that touches an indexed column becomes a transaction across splits, which needs two-phase commit. Spanner's docs rate the write overhead of global indexes higher than [interleaved ones](https://docs.cloud.google.com/spanner/docs/secondary-indexes) for exactly this reason.

**Interleaved indexes** fix that when your queries are scoped to one parent. If the index starts with the parent's key, for example `(CaseId, EventType)` interleaved in `Cases`, its entries sit in the same split as the case. Updates usually stay local, with no two-phase commit. The trade: it only helps queries that already know the case.

**`STORING`** copies extra columns into an index so a query can be answered from the index alone, with no "back join" to the base table:

```sql
CREATE INDEX CasesByAssignee
  ON Cases (AssigneeId, Status)
  STORING (Title, UpdatedAt);
```

The [schema design guide](https://docs.cloud.google.com/spanner/docs/whitepapers/optimizing-schema-design) frames it honestly: you're trading storage and write cost for read speed, so use it on hot queries, not everywhere.

**`NULL_FILTERED`** leaves out rows where any indexed column is NULL. For sparse columns, say `EscalatedTo`, which is empty for most cases, the index can be far smaller and cheaper to keep up. Two catches: the filter applies to all key columns, not one, and queries have to say `IS NOT NULL` or the optimizer won't use it. Paired with `STORING`, it works like a small materialized view of just the interesting rows.

**Search indexes** work on `TOKENLIST` columns. For JSON, you add a hidden generated column with `TOKENIZE_JSON` and index that. This matters because JSON [can't be a key in a secondary index](https://docs.cloud.google.com/spanner/docs/full-text-search/search-vs-secondary-index) at all:

```sql
ALTER TABLE Documents ADD COLUMN MetadataTokens TOKENLIST
  AS (TOKENIZE_JSON(Metadata)) HIDDEN;
CREATE SEARCH INDEX DocumentsByMetadata ON Documents (MetadataTokens);
```

Queries such as `JSON_CONTAINS(Metadata, JSON '{"type": "court_order"}')` can then use the index instead of scanning ([working with JSON](https://docs.cloud.google.com/spanner/docs/working-with-json)).

**Vector indexes** do approximate nearest-neighbour search using Google's [ScaNN](https://docs.cloud.google.com/spanner/docs/vector-indexes). A few rules trip people up:

- The index's distance type (`COSINE`, `EUCLIDEAN` or `DOT_PRODUCT`) has to match the function you query with.
- The query needs the distance as its only `ORDER BY` key, plus a `LIMIT`.
- `num_leaves_to_search` is the recall-versus-cost dial. Search more leaves, get closer to exact, pay more.

Without the index, `COSINE_DISTANCE` still works. It just compares against every row, which is the full scan all over again. And since Spanner also does full-text search, the two can be combined in one [hybrid query](https://docs.cloud.google.com/spanner/docs/hybrid-full-text-vector-search).
:::

## Partitioning: narrow it down to one chunk

Indexes get you to the right rows inside one big table. Partitioning cuts the table itself into chunks, by the value of one column: the **partition key**.

The classic case is time. Split `CaseEvents` by month, and a query for "events in March" opens one chunk and ignores the rest. That's called **partition pruning**, and it's often a bigger win than any index, because whole chunks are never touched. The other big win is maintenance: deleting a year of old events becomes "drop twelve chunks", not "delete a hundred million rows one at a time".

```motion-partition-pruning
```

In plain SQL databases this is explicit. Postgres, for example, lets you declare a table [partitioned by range, list or hash](https://www.postgresql.org/docs/current/ddl-partitioning.html) and then prunes chunks that can't match a query. All of it still lives on one server. That's the line between partitioning and sharding, and we'll cross it in the next section.

### Choosing a partition key

The partition key is the most important decision in this whole post, because it's the hardest to change later. A good one has three properties:

1. **Lots of distinct values.** Partitioning by `Status` gives you four chunks, and one of them ("closed") holds 95% of the data.
2. **Even load.** Not just even *data*, but even *traffic*. If every write goes to the same chunk, the others sit idle.
3. **It matches how you read.** If almost every query asks about one case, `CaseId` is a natural key. If almost every query asks about a time window, time is.

Those pull against each other, and time is where they collide hardest.

### The time trap

Time looks like the perfect key: always present, always increasing, and most queries are about recent data. But "always increasing" means **every new write lands at the end**. With range-split storage, the newest chunk takes all the inserts while the rest do nothing. That's a **hotspot**, and adding more servers doesn't help, because the load is all on one key range.

```motion-hotspot
```

The fix is a **composite key**: put something well-spread first, and time second.

- `(CaseId, EventTime)`: events spread across cases, and stay in time order within each case. Great when queries are per case.
- `(Bucket, EventTime)`, where `Bucket` is a hash of something mod, say, 16: writes spread over 16 ranges. Reading "the last hour" now means asking 16 ranges and merging, which is a fair price.

NoSQL stores build this into their data model. In DynamoDB, every table has a [partition key, which is hashed to pick the partition, and an optional sort key](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.CoreComponents.html) that orders items inside it. That's the same `(spread, then order)` shape. Bigtable's [row key design guide](https://cloud.google.com/bigtable/docs/schema-design) is mostly a list of ways to not start a key with a timestamp.

:::deep Spanner: keys, splits and why UUIDs are the default
Spanner doesn't have a separate "partition" concept you manage. Every table is stored **sorted by primary key** and cut into contiguous key ranges called **splits**. Spanner adds and moves split boundaries for you as data grows and as [load concentrates](https://docs.cloud.google.com/spanner/docs/schema-design). So in Spanner, the primary key *is* the partition key, and every rule above applies to it.

That's why the default advice is to make the first key column random:

- **UUIDv4** is Spanner's [default recommendation](https://docs.cloud.google.com/spanner/docs/primary-keys-overview): 122 random bits, so inserts land all over the key space. Not UUIDv1, which puts a timestamp in the high bits and brings the hotspot right back.
- **Bit-reversed sequences** are the integer option. Spanner's sequences reverse the bits of a counter, so consecutive values land far apart. The catch: they're unique and spread out, but not in order.
- **Load-based splitting** can rescue a busy range by cutting it into more splits, but only when the load is spread over many keys. One hot row can't be split any further.

The time trap has a second, sneakier form: **indexes**. An index on `EventTime` alone is a sorted copy keyed by time, so it hotspots exactly like a time-first primary key, even if the table's key is a UUID. Same fix: give the index a spread-out first column.

**Interleaving** is where Spanner's model pays off for a schema like ours:

```sql
CREATE TABLE Cases (
  CaseId STRING(36) NOT NULL,
  Status STRING(20),
  ...
) PRIMARY KEY (CaseId);

CREATE TABLE CaseEvents (
  CaseId STRING(36) NOT NULL,
  EventTime TIMESTAMP NOT NULL,
  ...
) PRIMARY KEY (CaseId, EventTime),
  INTERLEAVE IN PARENT Cases ON DELETE CASCADE;
```

`CaseId` is a UUID, so cases spread across splits. Each case's events are stored right after the case row, in time order. Writes spread out, per-case reads are one contiguous range, and a case plus its history usually lives in one split. The limits: interleaving [can't be undone](https://docs.cloud.google.com/spanner/docs/schema-and-data-model) without dropping the child table, and a single enormous, very busy case can still become its own hotspot.

For the time-window queries that interleaving doesn't help, like "every event in the last hour", the docs suggest adding a **shard column** (a hash mod N) in front of the timestamp, in the table key or in an index.
:::

## Sharding: narrow it down to one machine

Partitioning splits a table into chunks. **Sharding** puts those chunks on different machines. Once one server can't hold the data, or can't keep up with the writes, this is the only way up.

What you get:

- **Write scale.** Each shard takes its own writes. Ten machines, roughly ten times the throughput, if the load is spread (see the time trap).
- **Isolation.** A runaway query or a hot customer hurts one shard, not everything.
- **Locality.** Shards can sit near the people who use them, or in the country whose law says the data has to stay there.

What you pay:

- **Cross-shard joins.** Joining `Cases` to `Documents` is cheap if a case's documents sit on the same machine as the case. If they don't, the database fetches rows across the network and joins them somewhere, for every row.
- **Cross-shard transactions.** Updating rows on two machines atomically needs both to agree, usually with two-phase commit. That's extra network round trips, and extra waiting.
- **Rebalancing.** Load changes. A shard gets too big or too hot and has to be split or moved, ideally without anyone noticing.

```motion-colocated-join
```

### Who decides which shard?

There are two main answers, and they lead to very different systems.

**Hash it.** Hash the key and use the hash to pick a shard. The naive version, `hash(key) mod N`, has a famous flaw: change N and nearly every key moves. **Consistent hashing** fixes that. Put the shards on a ring at hashed positions, hash each key onto the same ring, and walk clockwise to the first shard. Add or remove a shard and only the keys next to it move. Amazon's [Dynamo paper](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) made this famous, and Cassandra uses it with **virtual nodes**: each machine holds many small slices of the ring, so a new machine takes a little from many others instead of a lot from one.

Hashing spreads load beautifully. It also destroys order: "every event for this case in March" is no longer one neighbouring range, because neighbours on the key are scattered on the ring.

**Range it.** Keep keys sorted, cut the sorted list into ranges, and assign ranges to machines. Range scans stay cheap, and a busy range can be split in two and half of it moved. Bigtable and Spanner work this way. The price is that you have to design keys that spread, because the system won't scramble them for you. That's the time trap again.

```motion-ring-vs-ranges
```

### What happens when a machine dies?

On a hash ring with replication, each key range is also stored on the next few machines around the ring. If a machine dies, those replicas keep serving, and a replacement machine [streams its ranges back](https://cassandra.apache.org/doc/stable/cassandra/managing/operating/topo_changes.html) from them.

Spanner does something different: **a server doesn't own its data**. Every split is copied to several replicas in different zones, kept in step by a Paxos group. The files live in Google's distributed file system, not on the server's own disk. If a server dies, another one takes over its splits, and if it held a leader, the group elects a new one. No data has to be copied to recover. Rebalancing works the same way: moving a split moves the responsibility for it, [not the bytes](https://docs.cloud.google.com/spanner/docs/non-relational/cassandra-overview).

I used to describe Spanner as "basically consistent hashing". That's wrong, in a useful way. Spanner solves the same problem, deciding where a key lives and moving it cheaply, with ranges plus replication, not a hash ring.

:::deep Spanner: instance configurations, leaders and geo-partitioning
**Where the replicas live** is set by the instance configuration. Take `nam3`, a common multi-region choice in North America. It has [two read-write regions](https://cloud.google.com/spanner/docs/instance-configurations), Northern Virginia (`us-east4`, the default leader region) and South Carolina (`us-east1`), each with two replicas in different zones, plus a **witness** region in Iowa (`us-central1`). Most multi-region configurations follow the same pattern: two read-write regions, two replicas each, one witness.

A witness replica votes on writes but doesn't keep a full copy of the data and can't serve reads. It exists to break ties, so the database keeps writing if a whole read-write region goes away. If the leader region is lost, the other read-write region takes over.

That layout explains the latency:

- **Writes** commit when a majority of voting replicas agree. With five voters, a write from the leader region needs at least one vote from outside it, so every write pays at least one cross-region round trip.
- **Reads** can be served by a nearby replica.
- So keep most write traffic close to the [default leader region](https://cloud.google.com/blog/topics/developers-practitioners/reduce-latency-with-cloud-spanner-multi-region-leader-placement), and pick a configuration whose read-write regions are near your users. The [multi-region explainer](https://cloud.google.com/blog/topics/developers-practitioners/demystifying-cloud-spanner-multi-region-configurations) has good diagrams.

**Geo-partitioning** is sharding by geography, inside one database. You create extra instance partitions in other regions, define **placements** in the database, and give a table a `PLACEMENT KEY` column. Each row's value for that column decides which region stores it, for example European cases in Europe and American cases in America. A few details from the [docs](https://docs.cloud.google.com/spanner/docs/geo-partitioning) that matter in practice:

- Data residency is committed per placement.
- You can't alter a placement. To move rows you create a new placement, move the rows with partitioned DML, and drop the old one. Moves are slow: roughly ten rows per second per node in the destination partition.
- [Global indexes stay in the default placement](https://docs.cloud.google.com/spanner/docs/index-geo-partitioning), while interleaved indexes follow their parent row. Another reason to interleave.

**Cross-shard transactions** in Spanner use two-phase commit across the Paxos groups involved, plus TrueTime, Google's clock with known error bounds, to give a single global commit order. The [external consistency post](https://cloud.google.com/blog/products/databases/strict-serializability-and-external-consistency-in-spanner) is the readable version; the [original Spanner paper](https://www.usenix.org/conference/osdi12/technical-sessions/presentation/corbett) is the full one. The practical lesson is simpler: a transaction that stays in one split is cheaper than one that crosses splits, so design keys and interleaving so the common transactions stay local.
:::

## The one-screen version

If you only keep one thing, keep the question: **where does this row live, and how do I find it without reading everything?** Then, at each size:

| Layer | Speeds up | Costs you | Decide by |
|---|---|---|---|
| Index | finding rows in a table | a write per index, storage | the queries you actually run |
| Partition | skipping whole chunks, dropping old data | key design, uneven chunks | cardinality, even load, read pattern |
| Shard | write scale, isolation, locality | cross-shard joins and transactions, rebalancing | what has to stay together |

And the rules I'd keep:

- **Design keys for the writes, indexes for the reads.** Keys decide where load lands. Indexes decide what's cheap to ask.
- **Never lead with time.** Not in a primary key, not in an index, not in a partition key, unless something spread-out comes first.
- **Keep together what's used together.** Interleave children with parents, so the common join and the common transaction stay on one machine.
- **Every index is a write you'll pay forever.** Add the ones your queries need. Delete the ones they don't.

None of this is Spanner-specific, which is the nice part. Spanner just makes the costs visible, because on a distributed database, "where does the row live" stops being a metaphor.

## Further reading

- [Spanner schema design best practices](https://docs.cloud.google.com/spanner/docs/schema-design) and [secondary indexes](https://docs.cloud.google.com/spanner/docs/secondary-indexes)
- [Spanner instance configurations](https://cloud.google.com/spanner/docs/instance-configurations) and [geo-partitioning](https://docs.cloud.google.com/spanner/docs/geo-partitioning)
- [Spanner vector indexes](https://docs.cloud.google.com/spanner/docs/vector-indexes) and [search vs. secondary indexes](https://docs.cloud.google.com/spanner/docs/full-text-search/search-vs-secondary-index)
- [PostgreSQL table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)
- [DynamoDB core components](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.CoreComponents.html) and [Bigtable schema design](https://cloud.google.com/bigtable/docs/schema-design)
- DeCandia et al., [Dynamo: Amazon's Highly Available Key-value Store](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) (SOSP 2007)
- Corbett et al., [Spanner: Google's Globally-Distributed Database](https://www.usenix.org/conference/osdi12/technical-sessions/presentation/corbett) (OSDI 2012)
