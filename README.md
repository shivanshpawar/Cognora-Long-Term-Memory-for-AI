# Cognora — Trustworthy Long-Term Memory for AI

Cognora stores useful facts from conversations with links to the messages they came from. The dashboard lets you inspect provenance, retrieve current facts, correct them, and keep possible contradictions for review.

This is a Problem 4 prototype. It uses structured records and deterministic keyword scoring; it does not extract facts automatically or call an AI model.

## Features

- Store a structured fact with its source message.
- Search active memories with a bounded, explainable ranking rule.
- Inspect the source text, conversation, role, lifecycle, and retrieval evidence.
- Correct a fact by creating a replacement and marking the old record as superseded.
- Record a possible contradiction as uncertain while keeping the current fact active.
- Soft-delete a memory so it is excluded from retrieval while its record remains available for inspection.
- Run a fixed retrieval benchmark from the server.

## How memories work

A memory is a manually supplied fact with a subject, predicate, and value, plus normalized text, a topic, and keywords. Each record receives its own MongoDB `_id`; equivalent facts are not merged automatically. A source message is stored separately and linked to the memory. Creating a memory requires a source message, and the API checks that the source exists.

| Lifecycle | Meaning | Returned by retrieval? |
| --- | --- | --- |
| `active` | Current fact | Yes, when it matches the query |
| `superseded` | Replaced by a correction | No |
| `uncertain` | Possible contradiction recorded for review | No |
| `deleted` | Soft-deleted record | No |

An explicit correction creates a new active memory. The old one becomes `superseded`, and both records point to each other through `supersedesMemoryId` and `supersededByMemoryId`. The history endpoint follows that chain.

Marking a memory uncertain creates a separate uncertain record with its own source and reason. It does not replace or deactivate the current memory. The system does not detect contradictions on its own; a person or caller chooses when to use this operation.

Deletion is soft in this version. The memory record and its source message stay in MongoDB, but the memory is no longer eligible for retrieval. This supports history inspection, but it is not permanent erasure of personal data.

## Retrieval

Retrieval uses deterministic keyword scoring. The query is lowercased, punctuation is removed, duplicate tokens and common stop words are dropped, and each active memory is scored as follows:

```text
2 points for each query token found in the memory's keywords
3 points if a query token matches the memory's topic
2 points if a query token matches a token in the memory's predicate
```

Only memories with a score above zero are returned. A query with two or more useful tokens must match at least two across the keywords, topic, or predicate. This filters out records that share only a broad word such as `favorite`. Results are ordered by score, then most recently updated, then memory ID. The default limit is 5 and the maximum is 10. Each result includes the score and evidence: matched keywords, topic match, predicate match, query-token coverage, and lifecycle eligibility.

The scorer compares query tokens with keywords, the topic, and individual words in the predicate. It does not search `value` or `normalizedText` directly and does not understand synonyms. Search quality depends on the keywords entered with each memory.

## Project layout

```text
client/                  React and Vite dashboard
  src/App.jsx             Memory workspace and benchmark summary
  src/components/         Memory cards, inspector, and history
  src/services/api.js     API client
server/                  Express and MongoDB API
  src/models/             Memory and source-message schemas
  src/routes/             Memory and retrieval endpoints
  src/services/           Memory lifecycle and retrieval logic
  src/utils/               Tokenizer and scoring rule
  tests/                   API integration tests
  benchmark/               Fixed fixtures and benchmark runner
```

## Run locally

You need Node.js, npm, and a MongoDB instance.

Create `server/.env` with your MongoDB connection string. For a local MongoDB instance:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cognora
PORT=5000
```

Start the API in one terminal:

```sh
cd server
npm install
npm run dev
```

Start the dashboard in another terminal:

```sh
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. The dashboard uses `http://localhost:5000/api` by default. To use another API address, set `VITE_API_BASE_URL` in `client/.env`. Keep local `.env` files out of version control.

## API

All routes use the `/api` prefix.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check that the API is running |
| `POST` | `/source-messages` | Save a source message |
| `POST` | `/memories` | Create a memory linked to a source message |
| `GET` | `/memories` | List active memories; pass `?includeInactive=true` to include other lifecycle states |
| `GET` | `/memories/:id` | Inspect a memory and its populated source message |
| `GET` | `/memories/:id/history` | Read the memory's correction chain |
| `POST` | `/memories/:id/correct` | Create a replacement memory and supersede the current one |
| `POST` | `/memories/:id/mark-uncertain` | Store a possible contradiction without replacing the current fact |
| `DELETE` | `/memories/:id` | Soft-delete a memory |
| `POST` | `/retrieve` | Retrieve matching active memories; accepts `query` and optional `limit` |

## Tests and benchmark

Run the server integration tests with:

```sh
cd server
npm test
```

The test file covers source provenance, relevant retrieval, correction history, superseded-memory exclusion, uncertain contradictions, deletion, result limits, and stable ordering. It defines eight integration test cases.

Run the benchmark with:

```sh
cd server
npm run benchmark
```

The fixtures contain 31 baseline memories, 5 correction chains, 2 ambiguous cases, and 29 fixed retrieval queries. Every query has expected inclusion and exclusion lists. The fixture includes both superseded and deleted facts as exclusions, and the runner checks that repeated identical queries return the same order. It prints per-query results and a total pass count. It clears the `Memory` and `SourceMessage` collections in the database named by `MONGODB_URI` before loading its fixtures. Use a disposable database; running it against a database with data will remove those records.

For this revision, the server tests passed **8/8**, and the benchmark passed **29/29** against a temporary in-memory MongoDB database. The client lint and production build also completed successfully.

The dashboard shows fixture sizes but does not execute the benchmark or load a saved result. It labels the status **CLI only**; the actual report appears in the terminal when the command runs.

## Status against Problem 4

| Problem requirement | Current state |
| --- | --- |
| Store stable memories with structured facts and source provenance | Implemented with MongoDB IDs and a required `SourceMessage` reference |
| Retrieve a bounded set of relevant active memories | Implemented with a default limit of 5 and maximum of 10; relevance is keyword-based |
| Correct outdated facts and keep understandable history | Implemented through replacement records and supersession links |
| Exclude superseded facts from current retrieval | Implemented; retrieval queries only `active` memories |
| Handle uncertain contradictions conservatively | Implemented as a manual operation; the existing active fact stays current |
| Delete a memory from current retrieval | Implemented as soft deletion; the record and source are retained |
| Inspect provenance and lifecycle | Implemented in the memory inspector and API |
| Explain retrieval and keep fixed runs deterministic | Implemented through score evidence, stable tie-breaking, and fixed fixtures |
| Meet the benchmark fixture size | The checked-in fixture has 31 baseline memories, 5 correction chains, 2 ambiguous cases, and 29 queries |

The core challenge behavior is present and covered by integration tests and a fixed benchmark. This is a challenge prototype, not a production memory service.

## Current limits

- Memory candidates are entered as structured data in the dashboard or API. There is no automatic extraction from free-form conversation.
- Retrieval is a small lexical scorer. It can miss relevant facts when their keywords differ from the query and may rank broad keyword matches above a better semantic match.
- The service has no authentication or tenant isolation. All records in one configured MongoDB database share the same API access.
- There is no sensitive-data classifier or retention policy. Do not use this version for sensitive production memories without adding access, consent, and retention controls.
- Soft deletion removes a memory from retrieval but retains the memory text and source message. A true forget request would need an explicit erasure policy and implementation.
- The benchmark command clears its configured collections. It must run against a disposable database.
- Retrieval loads all active memories into the server process before scoring. Larger datasets will need indexed candidate selection and pagination or another bounded search strategy.
- Correction writes are not wrapped in a database transaction. Concurrent corrections to the same memory need additional protection before production use.

