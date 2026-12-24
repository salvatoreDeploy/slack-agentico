import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { safeReturnPath, signInPath } from "./return-path";
import { sessionCookieOptions } from "./session-cookie";
import { SESSION_COOKIE } from "./session-cookie-name";

/**
 * Uma leitura da API do chat por Server Action, com a Sessão do cookie. Sem cookie, ou num 401, apaga
 * o cookie e manda para Entrar com o `voltar` de quem chama, conferido como em "Sessão no cliente"
 * (LLD). Os outros resultados voltam como vieram.
 */
export async function readWithSession<T extends { status: string }>(
  returnPath: string,
  read: (token: string) => Promise<T | { status: "unauthenticated" }>,
): Promise<Exclude<T, { status: "unauthenticated" }>> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token ? await read(token) : ({ status: "unauthenticated" } as const);
  if (result.status === "unauthenticated") {
    cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    redirect(signInPath(safeReturnPath(returnPath)));
  }
  return result as Exclude<T, { status: "unauthenticated" }>;
}
