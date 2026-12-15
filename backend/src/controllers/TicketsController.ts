import {
  Body,
  Controller,
  Patch,
  Post,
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
import { CreateTicketModel } from '../models/CreateTicketModel';
import { ListTicketsModel } from '../models/ListTicketsModel';
import type { Ticket } from '../models/Ticket';
import { UpdateTicketStatusModel } from '../models/UpdateTicketStatusModel';
import type { TicketsService } from '../services/TicketsService';

const PAYLOAD_TOO_LARGE_EXAMPLE: ApiErrorDto = { code: 'PAYLOAD_TOO_LARGE', message: ERROR_MESSAGES.http.payloadTooLarge };
const UNSUPPORTED_MEDIA_TYPE_EXAMPLE: ApiErrorDto = { code: 'UNSUPPORTED_MEDIA_TYPE', message: ERROR_MESSAGES.http.unsupportedMediaType };
const INTERNAL_ERROR_EXAMPLE: ApiErrorDto = { code: 'INTERNAL_ERROR', message: ERROR_MESSAGES.http.internal };

/**
 * Every request parameter arrives in the JSON body as a DTO. Each operation copies the accepted
 * fields into a model class from models/ and passes only that model to the service.
 */
@Route('tickets')
@Tags('Tickets')
export class TicketsController extends Controller {
  constructor(private readonly ticketsService: TicketsService) {
    super();
  }

  /**
   * Lists tickets newest first, 10 per page. Page, search and status are sent in the JSON body
   * (send {} for defaults). Search and status are combined with AND and applied before paging;
   * `total` counts all matching tickets.
   */
  @Post('search')
  @SuccessResponse(200, 'OK')
  @Response<ApiErrorDto>(400, 'Invalid body: unknown property, bad page, status or search, or malformed JSON', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { page: ERROR_MESSAGES.fields.page },
  })
  @Response<ApiErrorDto>(413, 'Body larger than 16 KB', PAYLOAD_TOO_LARGE_EXAMPLE)
  @Response<ApiErrorDto>(415, 'Body is not application/json', UNSUPPORTED_MEDIA_TYPE_EXAMPLE)
  @Response<ApiErrorDto>(500, 'Unexpected failure', INTERNAL_ERROR_EXAMPLE)
  public async listTickets(@Body() body: ListTicketsQueryDto): Promise<TicketPageDto> {
    const model = new ListTicketsModel(body.page, body.search, body.status);
    const page = await this.ticketsService.listTickets(model);
    return { ...page, items: page.items.map((ticket) => this.toResponse(ticket)) };
  }

  /** Creates a ticket with status "open". Returns the saved ticket. */
  @Post()
  @SuccessResponse(201, 'Created')
  @Response<ApiErrorDto>(400, 'Invalid body, unknown property or malformed JSON', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { title: ERROR_MESSAGES.fields.titleLength },
  })
  @Response<ApiErrorDto>(413, 'Body larger than 16 KB', PAYLOAD_TOO_LARGE_EXAMPLE)
  @Response<ApiErrorDto>(415, 'Body is not application/json', UNSUPPORTED_MEDIA_TYPE_EXAMPLE)
  @Response<ApiErrorDto>(500, 'Unexpected failure', INTERNAL_ERROR_EXAMPLE)
  public async createTicket(@Body() body: CreateTicketDto): Promise<TicketResponseDto> {
    const model = new CreateTicketModel(body.title, body.description);
    const ticket = await this.ticketsService.createTicket(model);
    this.setStatus(201);
    return this.toResponse(ticket);
  }

  /** Changes only the status of the ticket named by `id` in the body. Any transition is allowed. */
  @Patch('status')
  @Response<ApiErrorDto>(400, 'Invalid id, status, extra property or malformed JSON', {
    code: 'VALIDATION_ERROR',
    message: ERROR_MESSAGES.http.validation,
    fieldErrors: { status: ERROR_MESSAGES.fields.status },
  })
  @Response<ApiErrorDto>(404, 'Ticket not found', { code: 'TICKET_NOT_FOUND', message: ERROR_MESSAGES.http.ticketNotFound })
  @Response<ApiErrorDto>(413, 'Body larger than 16 KB', PAYLOAD_TOO_LARGE_EXAMPLE)
  @Response<ApiErrorDto>(415, 'Body is not application/json', UNSUPPORTED_MEDIA_TYPE_EXAMPLE)
  @Response<ApiErrorDto>(500, 'Unexpected failure', INTERNAL_ERROR_EXAMPLE)
  public async updateTicketStatus(@Body() body: UpdateTicketStatusDto): Promise<TicketResponseDto> {
    const model = new UpdateTicketStatusModel(body.id, body.status);
    const ticket = await this.ticketsService.updateTicketStatus(model);
    return this.toResponse(ticket);
  }

  /** Explicit public fields only; the domain's createdAt becomes created_at. */
  private toResponse(ticket: Ticket): TicketResponseDto {
    return {
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      created_at: ticket.createdAt,
    };
  }
}
