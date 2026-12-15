import type { DatabaseConfig } from './DatabaseConfig';

export interface AppConfig {
  port: number;
  database: DatabaseConfig;
  docsEnabled: boolean;
  seedDemoData: boolean;
}
