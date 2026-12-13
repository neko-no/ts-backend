interface Name {
  readonly familyName: string;
  readonly givenName: string;
}

const equals = (a: Name, b: Name): boolean =>
  a.familyName === b.familyName && a.givenName === b.givenName;

const changeFamilyName =
  (familyName: string) =>
  (name: Name): Name => ({ ...name, familyName });

const Name = {
  equals,
  changeFamilyName,
} as const;

export { Name };
