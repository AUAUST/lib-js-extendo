import { describeCrashes } from "#tests/helpers/describeCrashes.ts";

describeCrashes((specifier) => import.meta.resolve(specifier));
