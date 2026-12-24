export function getEnumTextUsingMap(
  enumValue: string,
  map: Record<string, string>
) {
  return map[enumValue];
}

export default class {
  enumValue;
  nameMap: Record<string, string> = {};

  constructor(enumValue: string) {
    this.enumValue = enumValue;
  }

  get name() {
    return this.nameMap[this.enumValue];
  }

  get value() {
    return this.enumValue;
  }
}
