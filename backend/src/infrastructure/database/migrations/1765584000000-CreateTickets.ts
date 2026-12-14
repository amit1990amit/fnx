import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTickets1765584000000 implements MigrationInterface {
  name = 'CreateTickets1765584000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`tickets\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`title\` VARCHAR(100) NOT NULL,
        \`description\` TEXT NULL,
        \`status\` ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
        \`created_at\` DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
        PRIMARY KEY (\`id\`),
        KEY \`idx_tickets_created_at_id\` (\`created_at\`, \`id\`),
        CONSTRAINT \`chk_tickets_title_length\` CHECK (CHAR_LENGTH(\`title\`) BETWEEN 3 AND 100)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    await queryRunner.query(`
      CREATE TABLE \`seed_markers\` (
        \`name\` VARCHAR(100) NOT NULL,
        \`applied_at\` DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
        PRIMARY KEY (\`name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `seed_markers`');
    await queryRunner.query('DROP TABLE `tickets`');
  }
}
