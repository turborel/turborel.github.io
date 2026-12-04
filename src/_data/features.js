// The features listed on the home page: the names run together as one line
// of type, and picking one shows its text in the card beside them.
// text may hold simple HTML (<code>).
export default [
  {
    name: "Strict SQL conformance",
    text: "Standard SQL is treated as one language, from SQL-86 through SQL:2023, and built clause by clause from the standards’ own text. <a target='_blank' href='https://github.com/turborel/turborel/blob/main/CONFORMANCE.md'>CONFORMANCE.md</a> lists every feature it claims.",
  },
  {
    name: "Highly extensible",
    text: "Storage engines, index methods, data types, functions, optimizer rules, encodings, collations, full-text languages, embedding models, authentication and more are all plug-in points. Each has a built-in version you can replace or add to, and a plug-in can also run as a program of its own, installed from a signed package.",
  },
  {
    name: "Row and columnar engines",
    text: "Each table picks row storage for transactional work or columnar storage for analytics, under the same SQL, and a table can be partitioned. Transactions use multi-version concurrency control, savepoints, a write-ahead log and crash recovery, at any level up to <code>SERIALIZABLE</code>.",
  },
  {
    name: "Massively parallel queries",
    text: "Queries run vectorized on every core, their tables read in morsels by whichever thread is free. On a replica group a query spreads its parallel parts over the other members, each reading its own copy, and a member lost midway costs only time, never rows.",
  },
  {
    name: "Disaggregated compute and storage",
    text: "A cluster splits a database across log, page and compute nodes. A compute node keeps no files, so it starts on any machine with no data copied, and each range of the database gets a writer of its own. Files can live in an object store, where copies of a database as of any point share its files.",
  },
  {
    name: "An index for each kind of data",
    text: "B-link trees and hash tables, over expressions too, R-trees, inverted indexes for full text, JSON and XML, reachability indexes for graphs, and DiskANN, HNSW and IVF for vectors come built in, and each is built in parallel. A cost-based planner picks among them.",
  },
  {
    name: "Vectors",
    text: "Dense and sparse embeddings, with DiskANN, HNSW and IVF indexes, and embedding models defined in the database. Hybrid search combines vector similarity, full-text ranking and SQL filters in one query.",
  },
  {
    name: "Graphs",
    text: "GQL, SQL/PGQ and openCypher over property graphs or native node and edge tables, in the same transactions as the rest of your data. Algorithms such as PageRank, Louvain and betweenness run on many threads.",
  },
  {
    name: "JSON",
    text: "A JSON type, the SQL/JSON path language, <code>JSON_TABLE</code>, <code>JSON_VALUE</code>, <code>JSON_QUERY</code> and <code>JSON_EXISTS</code>, and the JSON constructors and aggregates.",
  },
  {
    name: "XML",
    text: "An XML type queried in XQuery 1.0 by <code>XMLQUERY</code> and <code>XMLTABLE</code>, validated against registered XML Schemas, and published from SQL with <code>XMLELEMENT</code> and <code>XMLAGG</code>.",
  },
  {
    name: "Spatial and full-text search",
    text: "SQL/MM Spatial with geometries in WKT and WKB, topologies, spatial networks and linear referencing. Full-text search in 43 languages, with stemming, thesauri and BM25 ranking.",
  },
  {
    name: "Time-aware data",
    text: "Application-time periods, system-versioned tables and bitemporal queries with <code>FOR SYSTEM_TIME AS OF</code>.",
  },
  {
    name: "Analytics",
    text: "Window functions, grouping sets, recursive queries and <code>MATCH_RECOGNIZE</code>. Sorts and joins spill to disk under one memory budget, and <code>EXPLAIN ANALYZE</code> shows what each operator did.",
  },
  {
    name: "Logic in the database",
    text: "Stored procedures in SQL/PSM, triggers, user-defined and structured types, and polymorphic table functions, with a debugger for routines.",
  },
  {
    name: "Secure",
    text: "Encryption at rest with AES-256-GCM or ChaCha20-Poly1305, LZ4 compression, roles and privileges, and TLS 1.3 with post-quantum key exchange. Each user can be held to limits on connections, statements and workers.",
  },
  {
    name: "Replicated",
    text: "Viewstamped Replication over mutual TLS chooses a new primary within seconds, and a new member is seeded from a backup. Online backups restore to a point in time.",
  },
  {
    name: "Embedded or as a server",
    text: "Run it inside your Rust app as a library, or as the <code>turboreld</code> server over TCP, Unix sockets or Windows named pipes, with several databases in one server.",
  },
];
