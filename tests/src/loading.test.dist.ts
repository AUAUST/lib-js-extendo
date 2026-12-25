import { describeLoading } from "#tests/helpers/describeLoading.ts";

describeLoading(
  (specifier) => {
    return import.meta.resolve(specifier);
  },
  [/\/@auaust\/toolkit\/dist\/inspect-/u],
);
