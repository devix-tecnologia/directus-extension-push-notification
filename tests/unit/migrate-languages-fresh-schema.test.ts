import { describe, expect, it, vi } from "vitest";
import {
  LANGUAGE_COLLECTION,
  LEGACY_LANGUAGE_COLLECTION,
  migrateLegacyLanguageCollection,
  type DirectusKnex,
  type DirectusServices,
  type Logger,
  type QueryBuilder,
  type ServiceContext,
} from "../../src/db-configuration/migrate-languages.js";

type Row = Record<string, unknown>;

const STALE_SCHEMA = { snapshot: "before the delete" };
const FRESH_SCHEMA = { snapshot: "after the delete" };
const ALREADY_ASSOCIATED =
  'Invalid payload. Field "languages_code" in collection "user_notification_translations" already has an associated relationship.';

function createKnex(tables: Record<string, Row[]>): DirectusKnex {
  return <TRow>(table: string): QueryBuilder<TRow> => {
    let rows = [...(tables[table] ?? [])];

    const builder: QueryBuilder<TRow> = {
      select: () => builder,
      where(column, value) {
        rows = rows.filter((row) => row[column] === value);

        return builder;
      },
      first: async () => rows[0] as TRow | undefined,
      then: (onfulfilled, onrejected) =>
        Promise.resolve(rows as TRow[]).then(onfulfilled, onrejected),
    };

    return builder;
  };
}

function createServicesLikeDirectus() {
  const dropCollection = vi.fn().mockResolvedValue(undefined);
  const schemasUsedToDrop: unknown[] = [];

  const services: DirectusServices = {
    CollectionsService: class {
      constructor(context: ServiceContext) {
        schemasUsedToDrop.push(context.schema);
      }

      deleteOne = dropCollection;
    },
    RelationsService: class {
      private readonly schema: unknown;

      constructor(context: ServiceContext) {
        this.schema = context.schema;
      }

      deleteOne = async () => undefined;

      createOne = async () => {
        if (this.schema === STALE_SCHEMA) throw new Error(ALREADY_ASSOCIATED);
      };
    },
    ItemsService: class {
      createOne = async () => undefined;
    },
  };

  return { services, dropCollection, schemasUsedToDrop };
}

function createContext(services: DirectusServices) {
  return {
    knex: createKnex({
      directus_collections: [
        { collection: LEGACY_LANGUAGE_COLLECTION },
        { collection: LANGUAGE_COLLECTION },
      ],
      directus_relations: [
        {
          many_collection: "user_notification_translations",
          many_field: "languages_code",
          one_collection: LEGACY_LANGUAGE_COLLECTION,
          one_field: null,
          junction_field: "user_notification_id",
          sort_field: null,
          one_deselect_action: "nullify",
        },
      ],
      languages: [],
      language: [],
    }),
    services,
    schema: STALE_SCHEMA,
    getSchema: async () => FRESH_SCHEMA,
    logger: createLogger(),
  };
}

const createLogger = (): Logger => ({
  info: vi.fn(),
  debug: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
});

describe("migrateLegacyLanguageCollection, com o schema que o Directus guarda no serviço", () => {
  it("termina a migração na primeira subida, recriando a relação com o schema lido depois de apagá-la", async () => {
    const logger = createLogger();
    const { services, dropCollection } = createServicesLikeDirectus();
    const context = { ...createContext(services), logger };

    await expect(migrateLegacyLanguageCollection(context)).resolves.toEqual({
      status: "migrated",
      copied: 0,
      relationsRepointed: 1,
      legacyDropped: true,
      blockedBy: [],
    });
    expect(logger.error).not.toHaveBeenCalled();
    expect(dropCollection).toHaveBeenCalledWith(LEGACY_LANGUAGE_COLLECTION);
  });

  it("derruba a coleção legada com o schema em que a relação já aponta para language, para o Directus não apagar o campo da relação", async () => {
    const { services, schemasUsedToDrop } = createServicesLikeDirectus();

    await migrateLegacyLanguageCollection(createContext(services));

    expect(schemasUsedToDrop).toEqual([FRESH_SCHEMA]);
  });
});
