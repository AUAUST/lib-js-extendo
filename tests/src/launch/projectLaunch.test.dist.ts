import { describeProjectLaunch } from "#tests/helpers/describeProjectLaunch.ts";

describeProjectLaunch((specifier) => import.meta.resolve(specifier));
