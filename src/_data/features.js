// The features on the home page, in order: picking a name shows its text and
// example in the panel beside the list (on phones, under the name).
// text may hold simple HTML (<a>, <code>); example is plain text, shown as
// code with its SQL keywords picked out.
export default [
  {
    name: "Standard SQL",
    text: "SQL-86 in full, SQL-92 nearly so, and SQL:2023 feature by feature, written from the standards’ own text.",
    example: "SELECT NAME, RANK() OVER (ORDER BY SALARY DESC NULLS LAST) AS R\n  FROM STAFF ORDER BY R;",
  },
  {
    name: "Row or columnar",
    text: "The row store, the default, for rows fetched by key and changed. The column store for tables read in bulk. Chosen per table, both take every statement in the same transactions, with MVCC, a write-ahead log and crash recovery, up to <code>SERIALIZABLE</code>.",
    example: "CREATE TABLE VISITS (ID INTEGER PRIMARY KEY, ROOM CHAR(4), MINUTES INTEGER)\n  USING COLUMNSTORE WITH (COLUMNSTORE.ORDER = 'ROOM');",
  },
  {
    name: "Parallel queries",
    text: "Vectorized execution on every core, tables read in morsels by whichever thread is free. On a replica group, one query spreads across the members.",
    example: "SET EXECUTOR.SPREAD_MEMBERS = 2;",
  },
  {
    name: "Indexes",
    text: "B-link trees, hash, R-trees, inverted and reachability indexes, each built in parallel. A cost-based planner picks the right one.",
    example: "CREATE INDEX ZONES_BOUNDARY ON ZONES (BOUNDARY) USING RTREE;\nCREATE INDEX EMPLOYEES_NAME ON EMPLOYEES (NAME) USING HASH;",
  },
  {
    name: "Vectors",
    text: "Dense and sparse embeddings with DiskANN, HNSW and IVF. Hybrid search mixes similarity, text ranking and SQL filters in one query.",
    example: "CREATE VECTOR INDEX RECIPES_V ON RECIPES (EMBEDDING) USING HNSW WITH (METRIC = 'COSINE');\nSELECT TITLE FROM RECIPES\n  ORDER BY EMBEDDING <=> (SELECT EMBEDDING FROM RECIPES WHERE ID = 1) FETCH APPROX FIRST 3 ROWS ONLY;",
  },
  {
    name: "Graphs",
    text: "GQL, SQL/PGQ and openCypher in the same transactions as your tables. PageRank, Louvain, betweenness and more, on as many threads as you allow.",
    example: "SELECT * FROM GRAPH_TABLE (BANK\n  MATCH ANY SHORTEST (a WHERE a.owner = 'Scott')-[t]->+(b WHERE b.owner = 'Jay')\n  COLUMNS (SUM(t.amount) AS MOVED));",
  },
  {
    name: "JSON and XML",
    text: "JSON with SQL/JSON paths and <code>JSON_TABLE</code>. XML with XQuery 1.0 and XML Schema. Both stored as types of their own and queried in SQL.",
    example: "SELECT ID, JSON_VALUE(DOC, 'lax $.customer' RETURNING VARCHAR(10)) AS CUSTOMER\n  FROM ORDERS;",
  },
  {
    name: "Spatial",
    text: "SQL/MM geometries in WKT and WKB, with topologies, spatial networks and linear referencing.",
    example: "SELECT NAME FROM DEPOTS\n  WHERE ST_DISTANCE(LOCATION, ST_POINT(400, 300)) <= 600;",
  },
  {
    name: "Full-text search",
    text: "43 languages, with stemming where a language has it, thesauri and BM25 ranking.",
    example: "SELECT ID, SUBJECT FROM TICKETS WHERE TEXT_MATCHES(BODY, 'password reset');",
  },
  {
    name: "Temporal tables",
    text: "Application time, system versioning or both. Ask what a row held at any moment with <code>FOR SYSTEM_TIME AS OF</code>.",
    example: "SELECT ITEM, PRICE FROM FARES FOR SYSTEM_TIME AS OF DATE '2000-01-01';",
  },
  {
    name: "Analytics",
    text: "Window functions, grouping sets, recursive queries and <code>MATCH_RECOGNIZE</code>. Big sorts and joins spill to disk, and <code>EXPLAIN ANALYZE</code> shows each step.",
    example: "SELECT * FROM PRICES MATCH_RECOGNIZE (PARTITION BY TICKER ORDER BY D\n  MEASURES MATCH_NUMBER() AS N PATTERN (STRT DOWN+ UP+)\n  DEFINE DOWN AS PRICE < PREV(PRICE), UP AS PRICE > PREV(PRICE)) AS M;",
  },
  {
    name: "Stored logic",
    text: "Procedures in SQL/PSM, triggers, user-defined types and polymorphic table functions, with a debugger for routines.",
    example: "CREATE PROCEDURE RAISE_DEPT (IN CODE CHAR(3), IN PERCENT INTEGER) MODIFIES SQL DATA\n  UPDATE EMPLOYEES SET SALARY = SALARY * (100 + PERCENT) / 100 WHERE DEPT = CODE;\nCALL RAISE_DEPT('OPS', 10);",
  },
  {
    name: "Security",
    text: "Encryption at rest, TLS 1.3 with post-quantum key exchange, roles and privileges, a statement log per user you choose, and per-user limits on connections, statements and workers.",
    example: "turboreld --dir db --keys keys --set STORAGE.ENCODINGS=LZ4,AES-256-GCM:MASTER\nturboreld --dir db tls init",
  },
  {
    name: "Extensible",
    text: "Add storage engines, index methods, types, functions, full-text languages and more as plug-ins, each its own process, from packages you can sign.",
    example: "CREATE EXTENSION EXAMPLE;",
  },
];
