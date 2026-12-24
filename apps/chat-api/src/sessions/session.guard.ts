import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Person } from '../people/person.entity.js';
import { IS_PUBLIC } from './public.decorator.js';
import { SessionsService } from './sessions.service.js';

/** A requisição depois do guard, com a Pessoa e o id da Sessão. */
export interface AuthenticatedRequest extends Request {
  person: Person;
  sessionId: string;
}

/**
 * Exige Sessão em toda rota, salvo as marcadas com `@Public()`. Lê o token do cookie de sessão,
 * o mesmo que o BFF repassa e que o WebSocket vai receber (LLD, "Interfaces").
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { sessionId, person } = await this.sessions.authenticateCookie(request.headers.cookie);
    request.person = person;
    request.sessionId = sessionId;
    return true;
  }
}
