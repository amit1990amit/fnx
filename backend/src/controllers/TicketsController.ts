import type { Request as ExpressRequest } from 'express';
import {
  Body,
  Controller,
  Get,
  Patch,
  Path,
  Post,
  Queries,
  Request,
  Response,
  Route,
  SuccessResponse,
  Tags,
} from '@tsoa/runtime';
import type { ApiErrorDto } from '../dto/ApiErrorDto';
import { ERROR_MESSAGES } from '../errors/ErrorMessages';
import type { CreateTicketDto } from '../dto/CreateTicketDto';
import type { ListTicketsQueryDto } from '../dto/ListTicketsQueryDto';
import type { TicketPageDto } from '../dto/TicketPageDto';
import type { TicketResponseDto } from '../dto/TicketResponseDto';
import type { UpdateTicketStatusDto } from '../dto/UpdateTicketStatusDto';
import type { Ticket } from '../models/Ticket';
import type { TicketsService } from '../services/TicketsService';
import { validateRawListQuery } from '../validation/TicketValidation';

/** Explicit public fields only; the domain's createdAt becomes created_at. */
function toResponse(ticket: Ticket): TicketResponseDto {
  return {
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    created_at: ticket.createdAt,
  };
}

@Route('tickets')
@Tags('Tickets')
export class TicketsController extends Controller {
  constructor(private readonly ticketsService: TicketsService) {
    super();
  }

  /**
   * Lists tickets newest first, 10 per page. Search and status are combined with AND
   * and applied before paging; `total` counts all matching tickets.
   */
  @Get()
  @Response<ApiErrorDto>(400, 'Invalid query: unknown or repeated key, bad page, status or search', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { page: ERROR_MESSAGES.fields.page },
  })
  @Response<ApiErrorDto>(500, 'Unexpected failure', { code: 'INTERNAL_ERROR', message: ERROR_MESSAGES.http.internal })
  public async listTickets(
    @Request() request: ExpressRequest,
    @Queries() query: ListTicketsQueryDto,
  ): Promise<TicketPageDto> {
    // Transport-level check, kept here on purpose: only the controller sees the raw Express query,
    // where unknown and repeated keys are still visible before tsoa coerces it. Business rules stay in the service.
    validateRawListQuery(request.query as Record<string, unknown>);
    const page = await this.ticketsService.listTickets({ page: query.page, search: query.search, status: query.status });
    return { ...page, items: page.items.map(toResponse) };
  }

  /** Creates a ticket with status "open". Returns the saved ticket. */
  @Post()
  @SuccessResponse(201, 'Created')
  @Response<ApiErrorDto>(400, 'Invalid body, unknown property or malformed JSON', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { title: ERROR_MESSAGES.fields.titleLength },
  })
  @Response<ApiErrorDto>(413, 'Body larger than 16 KB', { code: 'PAYLOAD_TOO_LARGE', message: ERROR_MESSAGES.http.payloadTooLarge })
  @Response<ApiErrorDto>(415, 'Body is not application/json', { code: 'UNSUPPORTED_MEDIA_TYPE', message: ERROR_MESSAGES.http.unsupportedMediaType })
  @Response<ApiErrorDto>(500, 'Unexpected failure', { code: 'INTERNAL_ERROR', message: ERROR_MESSAGES.http.internal })
  public async createTicket(@Body() body: CreateTicketDto): Promise<TicketResponseDto> {
    const ticket = await this.ticketsService.createTicket({ title: body.title, description: body.description });
    this.setStatus(201);
    return toResponse(ticket);
  }

  /**
   * Changes only the status of a ticket. Any transition is allowed.
   * @param id Positive integer ticket id, plain decimal digits.
   * @isInt id
   * @minimum id 1
   */
  @Patch('{id}/status')
  @Response<ApiErrorDto>(400, 'Invalid id, status, extra property or malformed JSON', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { status: ERROR_MESSAGES.fields.status },
  })
  @Response<ApiErrorDto>(404, 'Ticket not found', { code: 'TICKET_NOT_FOUND', message: ERROR_MESSAGES.http.ticketNotFound })
  @Response<ApiErrorDto>(413, 'Body larger than 16 KB', { code: 'PAYLOAD_TOO_LARGE', message: ERROR_MESSAGES.http.payloadTooLarge })
  @Response<ApiErrorDto>(415, 'Body is not application/json', { code: 'UNSUPPORTED_MEDIA_TYPE', message: ERROR_MESSAGES.http.unsupportedMediaType })
  @Response<ApiErrorDto>(500, 'Unexpected failure', { code: 'INTERNAL_ERROR', message: ERROR_MESSAGES.http.internal })
  public async updateTicketStatus(
    @Request() request: ExpressRequest,
    @Path() id: number,
    @Body() body: UpdateTicketStatusDto,
  ): Promise<TicketResponseDto> {
    // The raw path text is validated by the service, so "1e2" or "01" never become valid ids.
    const ticket = await this.ticketsService.updateTicketStatus(request.params['id'] ?? id, body.status);
    return toResponse(ticket);
  }
}
