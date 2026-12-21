# 🧩 Task 019 — relations that already exist are logged as failures on every start and the languages migration needs two starts

- Status: pending
- Type: fix
- Assignee: Sidarta Veloso

## Description

Measured on 2026-12-21 with 1.0.1 over a Postgres 13 database created by 0.4.6: every start logs FAILED to create relation for relations already registered and throws inside init routes.custom.after, because the check only matches 'already exists' while Directus answers 'already has an associated relationship'. The languages migration deletes and recreates user_notification_translations.languages_code with the same schema snapshot, so the create is refused and the legacy collection is only dropped on the second start.

## Tasks

<!-- [x] feito · [ ] em aberto · [ ] ... — adiado: <razão> para o que se decidiu não fazer -->

- [ ] Test that proves a relation already registered is reported as a failure (commit with the proof only)
- [ ] Test that proves the languages migration recreates the relation with the stale schema (commit with the proof only)
- [ ] db-configuration: a relation already registered is skipped, never reported as a failure
- [ ] migrate-languages: the relation is recreated with a schema read after the delete, so one start finishes the migration
- [ ] Validation on a database created by 0.4.6: first and second start without errors, legacy `languages` dropped on the first
- [ ] Release published on npm
