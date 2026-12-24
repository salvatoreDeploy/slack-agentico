import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { sessionCookie } from './auth-routes.js';

/** Envia a Mensagem pela rota, com um `client_message_id` novo, salvo o dado. */
export function sendMessage(
  app: INestApplication<App>,
  token: string,
  conversationId: string,
  body: string,
  clientMessageId: string = randomUUID(),
) {
  return request(app.getHttpServer())
    .post(`/v1/conversations/${conversationId}/messages`)
    .set('Cookie', sessionCookie(token))
    .send({ client_message_id: clientMessageId, body });
}
