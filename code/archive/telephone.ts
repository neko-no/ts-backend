interface Telephone {
  readonly areaCode: string;
  readonly localCode: string;
  readonly subscriberNumber: string;
}

const equals = (a: Telephone, b: Telephone): boolean =>
  a.areaCode === b.areaCode &&
  a.localCode === b.localCode &&
  a.subscriberNumber === b.subscriberNumber;

const Telephone = {
  equals,
} as const;

export { Telephone };
