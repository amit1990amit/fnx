/*
 * Runtime configuration, loaded by index.html before the app bundle.
 * This file is NOT bundled: deploy tooling (a Compose volume, a Kubernetes ConfigMap in a GitOps
 * repo) replaces it per environment, so one built image serves every environment.
 * Public values only: every browser can read this file. Never put secrets here.
 */
window.__ENV__ = Object.freeze({
  TICKETS_PATH: '/api/tickets',
  TICKETS_SEARCH_PATH: '/api/tickets/search',
  TICKETS_STATUS_PATH: '/api/tickets/status',
});
