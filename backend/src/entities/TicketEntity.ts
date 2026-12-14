import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { TICKET_STATUSES, type TicketStatus } from '../models/TicketStatus';

/** Table mapping only. Column types are explicit so no decorator metadata emission is required. */
@Entity({ name: 'tickets' })
@Index('idx_tickets_created_at_id', ['createdAt', 'id'])
export class TicketEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: [...TICKET_STATUSES], default: 'open' })
  status!: TicketStatus;

  /** Immutable: excluded from UPDATE statements. */
  @Column({ name: 'created_at', type: 'datetime', precision: 3, update: false })
  createdAt!: Date;
}
