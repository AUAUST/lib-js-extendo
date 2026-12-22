import { describeLoading } from "#tests/helpers/describeLoading.ts";

describeLoading((specifier) => import.meta.resolve(specifier));
