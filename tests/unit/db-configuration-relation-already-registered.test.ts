import { describe, expect, it, vi } from "vitest";

const RELATION = {
  collection: "push_delivery",
  field: "subscription",
  related_collection: "push_subscription",
  schema: {
    table: "push_delivery",
    column: "subscription",
    foreign_key_table: "push_subscription",
    foreign_key_column: "id",
    constraint_name: null,
  },
  meta: {
    many_collection: "push_delivery",
    many_field: "subscription",
    one_collection: "push_subscription",
    one_field: "deliveries",
  },
};

const ALREADY_ASSOCIATED =
  'Invalid payload. Field "subscription" in collection "push_delivery" already has an associated relationship.';

vi.mock("../../src/utils/files.js", () => ({
  readInnerFile: () =>
    Buffer.from(
      JSON.stringify({ collections: [], fields: [], relations: [RELATION] }),
    ),
}));

const { default: registerHook } =
  await import("../../src/db-configuration/index.js");

function createDatabase() {
  const empty = {
    select: () => empty,
    from: () => empty,
    where: () => empty,
    first: async () => undefined,
    then: (resolve: (rows: unknown[]) => unknown) =>
      Promise.resolve([]).then(resolve),
  };

  return Object.assign(() => empty, {
    select: () => empty,
    raw: async () => ({ rows: [] }),
  });
}

async function startWithRelationAlreadyRegistered() {
  const logger = {
    info: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
  const createRelation = vi
    .fn()
    .mockRejectedValue(new Error(ALREADY_ASSOCIATED));
  const handlers = new Map<string, () => Promise<void>>();
  const unused = class {};

  (registerHook as unknown as (register: unknown, context: unknown) => void)(
    {
      init: (event: string, handler: () => Promise<void>) =>
        handlers.set(event, handler),
    },
    {
      services: {
        CollectionsService: unused,
        FieldsService: unused,
        ItemsService: unused,
        RelationsService: class {
          createOne = createRelation;
        },
      },
      database: createDatabase(),
      getSchema: async () => ({
        relations: [{ collection: "push_delivery", field: "subscription" }],
      }),
      logger,
    },
  );

  const outcome = await handlers.get("routes.custom.after")!().then(
    () => "started",
    (error: Error) => `threw: ${error.message.split("\n")[0]}`,
  );

  return { outcome, logger, createRelation };
}

describe("db-configuration numa instalação em que a relação já está registrada", () => {
  it("conclui a configuração sem lançar", async () => {
    const { outcome } = await startWithRelationAlreadyRegistered();

    expect(outcome).toBe("started");
  });

  it("não registra erro nem tenta recriar a relação", async () => {
    const { logger, createRelation } =
      await startWithRelationAlreadyRegistered();

    expect(logger.error).not.toHaveBeenCalled();
    expect(createRelation).not.toHaveBeenCalled();
  });
});
