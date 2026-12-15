import type { LogWriter } from '../types/logging';

export interface AppOptions {
  docsEnabled: boolean;
  log?: LogWriter;
}
