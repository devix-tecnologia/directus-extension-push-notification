# 🧩 Task 019 — relations that already exist are logged as failures on every start and the languages migration needs two starts

- Status: done
- Type: fix
- Assignee: Sidarta Veloso

## Description

Measured on 2026-12-21 with 1.0.1 over a Postgres 13 database created by 0.4.6: every start logs FAILED to create relation for relations already registered and throws inside init routes.custom.after, because the check only matches 'already exists' while Directus answers 'already has an associated relationship'. The languages migration deletes and recreates user_notification_translations.languages_code with the same schema snapshot, so the create is refused and the legacy collection is only dropped on the second start.

## Tasks

<!-- [x] feito · [ ] em aberto · [ ] ... — adiado: <razão> para o que se decidiu não fazer -->

- [x] Prova, em commit só de teste: `tests/unit/db-configuration-relation-already-registered.test.ts` roda o hook com a relação já registrada e o Directus respondendo `already has an associated relationship` — antes da correção o passo lançava e registrava quatro erros
- [x] Prova, em commit só de teste: `tests/unit/migrate-languages-fresh-schema.test.ts` com serviços que guardam o schema do construtor, como os do Directus — antes da correção a migração devolvia `partial`
- [x] `src/db-configuration/registered-relations.ts`: `isRelationRegistered` consulta o schema lido antes do passo; a relação já registrada é pulada com um `debug` e não chega ao `createOne`
- [x] `migrate-languages`: o contexto ganhou `getSchema`; a relação é recriada e a coleção `languages` é derrubada com o schema lido depois de cada alteração
- [x] Validação sobre um banco Postgres 13 criado pela 0.4.6: primeira subida migra tudo sem erro, segunda subida não registra nada além de `Starting database configuration`
- [x] Publicar (merge na `main` → semantic-release): 1.0.2 no npm em 2026-12-21

## Notes

- Achado em 2026-12-21 ao ensaiar a troca da 0.4.6 pela 1.0.1 sobre uma cópia anonimizada de um banco de produção.
- O `RelationsService` e o `CollectionsService` do Directus decidem pelo schema recebido no construtor. Recriar a relação com o schema de antes do `deleteOne` é recusado; derrubar `languages` com o schema de antes de repontar faz o Directus apagar também o campo `user_notification_translations.languages_code`. A segunda consequência apareceu no ensaio da primeira versão da correção e ganhou prova própria.
- Na 1.0.1 a migração terminava na segunda subida sem perda: a primeira deixava `languages` de pé e a segunda a derrubava já com o schema certo.
- Retrato do banco depois da correção (coleções, campos, relações, tipos de coluna e chaves estrangeiras) igual ao da 1.0.1 depois de duas subidas.
