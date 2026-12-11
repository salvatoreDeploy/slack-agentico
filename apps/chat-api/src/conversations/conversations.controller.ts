import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiProblemResponse } from '../common/errors/problem-response.decorator.js';
import type { AuthenticatedRequest } from '../sessions/session.guard.js';
import { SESSION_COOKIE } from '../sessions/session-rules.js';
import {
  ChannelListResponse,
  ChannelResponse,
  ConversationResponse,
  CreateChannelDto,
  DirectConversationListItemResponse,
  DirectConversationListResponse,
  OpenDirectConversationDto,
  ParticipantListResponse,
  ParticipantResponse,
} from './conversations.dto.js';
import { ConversationsService } from './conversations.service.js';

@ApiTags('Conversas')
@ApiCookieAuth(SESSION_COOKIE)
@Controller('v1')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get('channels')
  @ApiOkResponse({ type: ChannelListResponse })
  @ApiProblemResponse(401, ['unauthenticated'])
  async listChannels(@Req() request: AuthenticatedRequest): Promise<ChannelListResponse> {
    const channels = await this.conversations.listChannels(request.person.id);
    return { channels: channels.map((channel) => ChannelResponse.of(channel)) };
  }

  @Post('channels')
  // Explícito, porque o `tsx` do `pnpm openapi` não emite o tipo do `@Body()`.
  @ApiBody({ type: CreateChannelDto })
  @ApiCreatedResponse({ type: ChannelResponse })
  @ApiProblemResponse(400, ['validation_failed', 'malformed_body'])
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(409, ['channel_name_taken'])
  @ApiProblemResponse(413, ['payload_too_large'])
  async createChannel(@Req() request: AuthenticatedRequest, @Body() body: CreateChannelDto): Promise<ChannelResponse> {
    // O `type` nulo, que o `@IsOptional()` deixa passar, vale como ausente: o Canal nasce público.
    const channel = await this.conversations.createChannel(
      request.person.id,
      body.name,
      body.description,
      body.type ?? 'public_channel',
    );
    return ChannelResponse.of(channel);
  }

  /**
   * As Conversas diretas da barra lateral: só as com Mensagem, a consigo mesma primeiro, depois pelo
   * nome da outra Pessoa, e as encerradas por último (spec da F04, "Rotas da API do chat").
   */
  @Get('direct-conversations')
  @ApiOkResponse({ type: DirectConversationListResponse })
  @ApiProblemResponse(401, ['unauthenticated'])
  async listDirectConversations(@Req() request: AuthenticatedRequest): Promise<DirectConversationListResponse> {
    const items = await this.conversations.listDirectConversations(request.person.id);
    return { direct_conversations: items.map((item) => DirectConversationListItemResponse.of(item)) };
  }

  /**
   * Abre a Conversa direta com a Pessoa: a que já existe ou uma nova, sempre com 200 (spec da F04,
   * "Rotas da API do chat").
   */
  @Post('direct-conversations')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: OpenDirectConversationDto })
  @ApiOkResponse({ type: ConversationResponse })
  @ApiProblemResponse(400, ['validation_failed', 'malformed_body'])
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  @ApiProblemResponse(413, ['payload_too_large'])
  async openDirectConversation(
    @Req() request: AuthenticatedRequest,
    @Body() body: OpenDirectConversationDto,
  ): Promise<ConversationResponse> {
    return ConversationResponse.of(await this.conversations.openDirectConversation(request.person.id, body.person_id));
  }

  /** Um id que não é UUID recebe o mesmo 404 da Conversa inexistente (LLD, "Segurança"). */
  @Get('conversations/:id')
  // Explícito, porque o `tsx` do `pnpm openapi` não emite o tipo do `@Param()`.
  @ApiParam({ name: 'id', type: String, description: 'O id da Conversa; um valor que não é UUID recebe 404' })
  @ApiOkResponse({ type: ConversationResponse })
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  async getConversation(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ConversationResponse> {
    return ConversationResponse.of(await this.conversations.getConversation(id, request.person.id));
  }

  /** Os Participantes, em ordem de nome; o 404 é o mesmo de `GET /v1/conversations/:id`. */
  @Get('conversations/:id/participants')
  @ApiParam({ name: 'id', type: String, description: 'O id da Conversa; um valor que não é UUID recebe 404' })
  @ApiOkResponse({ type: ParticipantListResponse })
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  async listParticipants(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ParticipantListResponse> {
    const participants = await this.conversations.listParticipants(id, request.person.id);
    return { participants: participants.map((participant) => ParticipantResponse.of(participant)) };
  }
}
