import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ApiProblemResponse } from '../common/errors/problem-response.decorator.js';
import type { AuthenticatedRequest } from '../sessions/session.guard.js';
import { SESSION_COOKIE } from '../sessions/session-rules.js';
import { PersonSearchResponse, PersonSearchResultResponse, SearchPeopleQuery } from './people.dto.js';
import { PeopleService } from './people.service.js';

@ApiTags('Pessoas')
@ApiCookieAuth(SESSION_COOKIE)
@Controller('v1/people')
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  /** A busca de Pessoas do Convite (spec da F03, "Busca de Pessoas"). */
  @Get()
  // Explícitos, porque o `tsx` do `pnpm openapi` não emite o tipo do `@Query()`. Os decorators
  // valem de baixo para cima: nesta ordem, o contrato lista `q` primeiro, como sai com os metadados.
  @ApiQuery({
    name: 'conversation_id',
    required: true,
    schema: { type: 'string' },
    description: 'O Canal privado do Convite; um valor que não é UUID recebe 404',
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
}
