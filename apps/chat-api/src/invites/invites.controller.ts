import { Body, Controller, HttpStatus, Param, Post, Req, Res } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiProblemResponse } from '../common/errors/problem-response.decorator.js';
import { InviteNoticeResponse } from '../messages/messages.dto.js';
import type { AuthenticatedRequest } from '../sessions/session.guard.js';
import { SESSION_COOKIE } from '../sessions/session-rules.js';
import { InviteDto, InviteResponse } from './invites.dto.js';
import { InvitesService } from './invites.service.js';

@ApiTags('Conversas')
@ApiCookieAuth(SESSION_COOKIE)
@Controller('v1/conversations/:id/participants')
export class InvitesController {
  constructor(private readonly invites: InvitesService) {}

  /** Um id que não é UUID recebe o mesmo 404 da Conversa inexistente (LLD, "Segurança"). */
  @Post()
  // Explícitos, porque o `tsx` do `pnpm openapi` não emite o tipo do `@Param()` nem do `@Body()`.
  @ApiParam({ name: 'id', type: String, description: 'O id da Conversa; um valor que não é UUID recebe 404' })
  @ApiBody({ type: InviteDto })
  @ApiCreatedResponse({ type: InviteResponse, description: 'Alguém passou a participar: o Aviso no histórico' })
  @ApiOkResponse({ type: InviteResponse, description: 'Todos já participavam: `message` nulo, e nada foi gravado' })
  @ApiProblemResponse(400, ['validation_failed', 'malformed_body'])
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  @ApiProblemResponse(413, ['payload_too_large'])
  @ApiProblemResponse(422, ['conversation_not_private'])
  async invite(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: InviteDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<InviteResponse> {
    const notice = await this.invites.invite(id, request.person.id, body.person_ids);
    response.status(notice ? HttpStatus.CREATED : HttpStatus.OK);
    return { message: notice ? InviteNoticeResponse.of(notice) : null };
  }
}
