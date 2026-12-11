import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ApiProblemResponse } from '../common/errors/problem-response.decorator.js';
import type { AuthenticatedRequest } from '../sessions/session.guard.js';
import { SESSION_COOKIE } from '../sessions/session-rules.js';
import {
  PersonProfileResponse,
  PersonSearchResponse,
  PersonSearchResultResponse,
  PersonSummaryResponse,
  SearchPeopleQuery,
} from './people.dto.js';
import { PeopleService } from './people.service.js';

@ApiTags('Pessoas')
@ApiCookieAuth(SESSION_COOKIE)
@Controller('v1/people')
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  /** A busca de Pessoas: a do Convite, com a Conversa (spec da F03), ou no Workspace todo (spec da F04). */
  @Get()
  // Explícitos, porque o `tsx` do `pnpm openapi` não emite o tipo do `@Query()`. Os decorators
  // valem de baixo para cima: nesta ordem, o contrato lista `q` primeiro, como sai com os metadados.
  @ApiQuery({
    name: 'conversation_id',
    required: false,
    schema: { type: 'string' },
    description: 'O Canal privado do Convite; um valor que não é UUID recebe 404. Sem ele, a busca vale no Workspace todo',
  })
  @ApiQuery({ name: 'q', required: true, schema: { type: 'string' }, description: 'O termo; as pontas são cortadas, e o vazio é recusado' })
  @ApiOkResponse({ type: PersonSearchResponse })
  @ApiProblemResponse(400, ['validation_failed'])
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  @ApiProblemResponse(422, ['conversation_not_private'])
  async search(@Req() request: AuthenticatedRequest, @Query() query: SearchPeopleQuery): Promise<PersonSearchResponse> {
    const people = await this.people.search(query.conversation_id, request.person.id, query.q);
    return { people: people.map((person) => PersonSearchResultResponse.of(person)) };
  }

  /** O perfil de uma Pessoa, para o painel de perfil (spec da F04, "Perfil"). */
  @Get(':id')
  @ApiParam({ name: 'id', type: String, description: 'O id da Pessoa; um valor que não é UUID recebe 404' })
  @ApiOkResponse({ type: PersonProfileResponse })
  @ApiProblemResponse(401, ['unauthenticated'])
  @ApiProblemResponse(404, ['not_found'])
  async profile(@Param('id') id: string): Promise<PersonProfileResponse> {
    const person = await this.people.findProfile(id);
    return { person: PersonSummaryResponse.of(person) };
  }
}
