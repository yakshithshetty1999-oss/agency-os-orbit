# Part 3G.7B — Supported migration workflow: evidence and plan

Read-only investigation. Nothing was changed: no files, no SQL beyond one SELECT on the ledger, no ledger writes, no Git operations, no deployment.

Verdict: NOT BLOCKED. A supported runner exists and is evidenced. Three unknowns are listed at the end and are checked before anything runs.

## Facts verified in this turn

| Item | Value | Source |
|---|---|---|
| HEAD, tree | `ee9a5b6b846ed699e725cc4cc5367480294bde9f`, clean | `git rev-parse`, `git status` |
| Journal tail | idx 46 `0046_part_3d_activation_noop`, idx 47 `0047_brand_foundation` (when 1797559254069), idx 48 `0048_brand_workspace_rls_hardening` (when 1797633443866); no idx 49 | `drizzle/migrations/meta/_journal.json` |
| 0048 file | 35,452 bytes, SHA-256 `99ac6980…b158ae` | `drizzle/migrations/0048_brand_workspace_rls_hardening.sql` |
| 0047 file | SHA-256 `7f5014e7…fe2f6f` | `drizzle/migrations/0047_brand_foundation.sql` |
| 0030 file | 27,951 bytes, `bcfbc647…` (differs from ledger hash `779f8e0d…`) | `drizzle/migrations/0030_access_requests_waitlist.sql` |
| Live ledger | newest row id 48, created_at 1797559254069, hash `7f5014e7…` (= 0047); ids 47 and 46 below it | read-only SELECT on `drizzle.__drizzle_migrations` |
| Snapshots | newest is `0047_snapshot.json`; 0030 and 0048 snapshots missing | `drizzle/migrations/meta/` |
| Tooling | `drizzle-kit` 0.31.11, config reads `LOVABLE_DB_MIGRATION_URL` | `package.json`, `drizzle.config.ts` |
| Inspector | 47 applied entries; 0030 = `edited`; 0048 = `pending` (`database_row_missing`), objects `unchecked`; a ready `restore_applied` plan for 0030 | Lovable migration-history inspection (read-only) |

## Answers

### 1. What applies pending entries and writes the ledger
The Lovable agent's managed migration tool (`lov_database--migration`). Its documented behaviour: it creates one new empty Drizzle custom migration, writes the supplied SQL into it byte for byte, runs `drizzle-kit check` on the whole migration set, then applies with Drizzle's migrator over a privileged connection that the tool itself supplies. The migrator first applies, in the same transaction, every earlier journal entry that has no ledger row and a `when` above the newest ledger `created_at`, and writes one ledger row per entry (hash = SHA-256 of the file bytes, `created_at` = journal `when`). On failure the whole run rolls back.

Project evidence: this is exactly how 0032–0045 reached the database. The call that added `0046_part_3d_activation_noop` (`SELECT 1;`) applied all fourteen pending entries and the ledger went to 47 rows.

### 2. Is a runner available here
Yes, as an agent workflow, not a button.
- Runner: the managed migration tool above, called by the Lovable agent in Build mode.
- Inspector/repair: the migration-history tool (`inspect`, then `repair` with a plan id). It returned live results this turn.
- There is no UI control that runs pending Drizzle entries. `LOVABLE_DB_MIGRATION_URL` is supplied only inside the tool; running `drizzle-kit migrate` in the sandbox is not a supported path.

Two limits that matter for your gates:
- The runner cannot be invoked with zero new SQL. Every call adds one new journal entry.
- The runner cannot be restricted to 0048. It applies all pending entries in journal order, then the new one.

### 3. SQL editor
Lovable's documentation (docs.lovable.dev/features/database, "Run SQL queries" and "How migrations run") states that the SQL editor executes SQL directly and does not save a migration file or add to the migration record. It does not invoke the Drizzle migrator and records no hash. This matches the observed state: 0048's objects exist, its ledger row does not.

### 4. Approved way to add migration source and journal entries
The rule in `AGENTS.md` line 19 forbids hand-editing `drizzle/`. The supported route is the managed tool, which owns the journal and snapshots. It accepts SQL in two forms:
- inline SQL, or
- `source_path`: a `.sql` file already in the project, outside `drizzle/migrations`, copied byte for byte into the new migration.

History repair is the only case where the agent changes existing files under `drizzle/migrations`, and only through the migration-history repair or the platform's documented repair procedure.

### 5. Running neutralized 0048
Confirmed, with one precision. When the runner is next called, 0048 is pending (when 1797633443866 > newest ledger created_at 1797559254069), so the migrator sends the file's statements. Everything else is inside one block comment, so PostgreSQL executes only `SELECT 1;`. The ledger gains a row with hash `99ac69802e7710f9227a818431313f2dc5c9d0d82847cac7ac51a5942bb158ae` and created_at `1797633443866`. The original hash `26c8e96b…` never enters the ledger. The original 0048 is not replayed.

### 6. Bringing local 0049 into the Lovable source
Do not push the locally built `0049_*.sql` and local idx 49 into `drizzle/migrations`. Instead:
1. Commit the 0049 SQL, unchanged, to a path outside `drizzle/migrations` (for example `drizzle/manual/0049_<name>.sql`) and let GitHub sync bring it into Lovable. Commit it with LF line endings; a CRLF checkout changes the bytes and therefore the hash.
2. The agent verifies its size and SHA-256 against the value you supply.
3. The agent calls the managed tool with `source_path` pointing at that file. The tool creates the journal entry, the file under `drizzle/migrations` and the snapshot.
4. The local repository then discards its hand-made 0049 file and idx 49 and pulls the Lovable-generated ones. The generated tag keeps the next index (0049) but its `when` timestamp and name come from the tool, so the local idx 49 will not match and must not be kept.

### 7. Applying and recording 0049
The same call in step 6.3 does it. In one transaction: pending 0048 (`SELECT 1;`) is recorded, then 0049 is applied and recorded with the SHA-256 of its own bytes. If 0049 contains destructive or breaking statements, the tool pauses for your approval before running. If anything fails, nothing is recorded, including 0048.

### 8. Blocked?
No. Runner, inspector and their behaviour are evidenced above.

## Proposed sequence (each step needs your authorization)

```text
Step 0  Re-verify: HEAD, clean tree, journal tail, ledger tail (read-only)
Step 1  0030: migration-history repair "restore_applied"
        -> file returns to blob 661b92d7… (27,955 bytes, 779f8e0d…)
        -> one file changes, no SQL, no ledger write
Step 2  0048: choose A or B
Step 3  0049: source_path call as in answers 6 and 7
Step 4  Verify: ledger rows, hashes, inspector shows no pending/edited entries
```

Step 2 options for 0048:
- A. Record together with 0049. No separate action; the Step 3 call records 0048 first. Fewest operations, but 0048 and 0049 succeed or fail together.
- B. Record 0048 alone first. The platform's history-repair procedure writes a single ledger row (hash `99ac6980…`, created_at 1797633443866) under the migration lock, with a guard that the ledger still has 48 rows. No migration SQL runs. This is a ledger write, so it needs your explicit approval; it gives you an isolated 0048 gate before 0049.
- Not recommended: another no-op entry (as with 0046) just to trigger 0048; it adds a permanent empty migration.

## Assumptions
- The 0049 SQL you hold locally is final and was written against a database that already has 0048's objects.
- You accept a Lovable-generated journal entry and snapshot for 0049 in place of the local idx 49.

## Unknowns (resolved in Step 0 or stated as risk)
- 0049's content has not been seen here, so whether it triggers the destructive-change approval is unknown.
- The 0048 snapshot is missing. The 0046 run succeeded with the 0030 snapshot missing, so `drizzle-kit check` tolerated that case, but it is not proven for 0048. If the check objects, the migration-history tool has a snapshot relink repair that changes snapshot files only.
- The inspector could not classify 0048's objects (procedural SQL inside the comment), so its automatic "reconcile" is not offered for 0048. Option B covers the same outcome.

## Out of scope
No changes to schema, RLS, grants, functions, triggers, indexes, application code, the local Windows repository, publishing or deployment.
