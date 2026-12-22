import { describeLaunch } from "#tests/helpers/describeLaunch.ts";

describeLaunch((specifier) => import.meta.resolve(specifier));
