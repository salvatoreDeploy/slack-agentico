import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from 'class-validator';
import { InviteNoticeResponse } from '../messages/messages.dto.js';

/** `tamanho do Convite`: quantas Pessoas cabem num pedido (LLD, "Valores e configuração"). */
export const INVITE_MAX_PEOPLE = 50;

/** Entrada de `POST /v1/conversations/:id/participants`. */
export class InviteDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: INVITE_MAX_PEOPLE,
    description: 'As Pessoas convidadas, na ordem do Aviso; os repetidos contam uma vez',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(INVITE_MAX_PEOPLE)
  @IsUUID('all', { each: true })
  person_ids: string[];
}

/** Saída do Convite: o Aviso, ou `null` quando todos já participavam. */
export class InviteResponse {
  @ApiProperty({ type: InviteNoticeResponse, nullable: true })
  message: InviteNoticeResponse | null;
}
