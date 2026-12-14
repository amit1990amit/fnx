import type { TicketResponseDto } from './TicketResponseDto';

/** One page of tickets, newest first (created_at DESC, id DESC). */
export interface TicketPageDto {
  items: TicketResponseDto[];
  /** @isInt */
  page: number;
  /** Always 10. @isInt */
  pageSize: number;
  /** Number of tickets matching the filters, across all pages. @isInt */
  total: number;
}
