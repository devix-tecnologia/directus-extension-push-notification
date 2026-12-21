import { describe, expect, it } from "vitest";
import { isRelationRegistered } from "../../src/db-configuration/registered-relations.js";

const relation = { collection: "push_delivery", field: "subscription" };

describe("isRelationRegistered", () => {
  it("reconhece a relação do mesmo campo na mesma coleção", () => {
    expect(isRelationRegistered({ relations: [relation] }, relation)).toBe(
      true,
    );
  });

  it("não confunde o mesmo campo em outra coleção", () => {
    expect(
      isRelationRegistered(
        { relations: [{ collection: "push_subscription", field: "user" }] },
        { collection: "user_notification", field: "user" },
      ),
    ).toBe(false);
  });

  it("trata schema sem relações como nada registrado", () => {
    expect(isRelationRegistered({}, relation)).toBe(false);
  });
});
