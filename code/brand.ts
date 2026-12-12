const BrandTypeId: unique symbol = Symbol.for('TsBackend/Brand');

export interface Brand<in out ID extends string | symbol> {
  readonly [BrandTypeId]: { readonly [K in ID]: K };
}
