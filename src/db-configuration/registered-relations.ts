export interface RelationKey {
  collection: string;
  field: string;
}

export interface SchemaWithRelations {
  relations?: RelationKey[];
}

export function isRelationRegistered(
  schema: SchemaWithRelations,
  relation: RelationKey,
): boolean {
  return (schema.relations ?? []).some(
    (registered) =>
      registered.collection === relation.collection &&
      registered.field === relation.field,
  );
}
