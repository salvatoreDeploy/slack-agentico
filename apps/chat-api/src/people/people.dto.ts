import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PersonResponse } from '../sessions/sessions.dto.js';
import type { PersonSearchResult } from './people.repository.js';
import type { Person } from './person.entity.js';

/** `tamanho da busca de Pessoas`: quantas Pessoas uma busca devolve (LLD, "Valores e configuração"). */
export const PEOPLE_SEARCH_LIMIT = 10;

/**
 * Consulta de `GET /v1/people`. O termo é cortado nas pontas antes da validação, e o vazio é
 * recusado. Um `conversation_id` que não é UUID passa daqui e recebe o 404 da Conversa.
 */
export class SearchPeopleQuery {
  @ApiProperty({ type: String, description: 'O termo; as pontas são cortadas, e o vazio é recusado' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  q: string;

  @ApiPropertyOptional({
    type: String,
    description: 'O Canal privado do Convite; um valor que não é UUID recebe 404. Sem ele, a busca vale no Workspace todo',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  conversation_id?: string;
}

/** Uma Pessoa achada pela busca, com a marca de quem já participa do Canal. */
export class PersonSearchResultResponse extends PickType(PersonResponse, ['id', 'name', 'username'] as const) {
  @ApiProperty({ type: Boolean, nullable: true, description: 'Se a Pessoa já participa do Canal; nulo na busca sem Conversa' })
  is_participant: boolean | null;

  static of(result: PersonSearchResult): PersonSearchResultResponse {
    return { id: result.id, name: result.name, username: result.username, is_participant: result.isParticipant };
  }
}

/** Saída de `GET /v1/people`. */
export class PersonSearchResponse {
  @ApiProperty({ type: [PersonSearchResultResponse] })
  people: PersonSearchResultResponse[];
}

/** O perfil de uma Pessoa: o nome e o @usuário, sem o e-mail. Cargo, telefone, Status e Presença entram com a F09. */
export class PersonSummaryResponse extends PickType(PersonResponse, ['id', 'name', 'username'] as const) {
  static of(person: Person): PersonSummaryResponse {
    return { id: person.id, name: person.name, username: person.username };
  }
}

/** Saída de `GET /v1/people/:id`. */
export class PersonProfileResponse {
  @ApiProperty({ type: PersonSummaryResponse })
  person: PersonSummaryResponse;
}
