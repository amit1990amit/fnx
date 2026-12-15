/** Settings read at runtime from public/environment/env.js, replaced per environment at deploy time. */
export interface RuntimeEnv {
  TICKETS_PATH: string;
  TICKETS_SEARCH_PATH: string;
  TICKETS_STATUS_PATH: string;
}
