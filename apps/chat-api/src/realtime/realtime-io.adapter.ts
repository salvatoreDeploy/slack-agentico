import { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

/**
 * O adaptador do Socket.IO com o CORS da origem da web e credenciais, para o navegador mandar o
 * cookie de sessão de outra porta (LLD, "Tempo real").
 */
export class RealtimeIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly webOrigin: string,
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const cors = { origin: this.webOrigin, credentials: true };
    return super.createIOServer(port, { ...options, cors } as ServerOptions) as Server;
  }
}
