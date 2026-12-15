/** The checked runtime configuration. public/environment/env.js must load before the app bundle. */
import { parseRuntimeEnv } from '../functions/env';

export const ENV = parseRuntimeEnv(window.__ENV__);
