"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPerson, type PersonProfile } from "../services/chat-api";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type GetProfileState = { status: "ok"; person: PersonProfile } | { status: "not_found" } | { status: "failed" };

/**
 * Lê o perfil de uma Pessoa para o painel de perfil, que não tem endereço (spec da F04,
 * "Chamadas"). Só lê: não revalida a página. Um 401 apaga o cookie e manda para Entrar com o
 * `voltar` da página de quem chama, conferido como em "Sessão no cliente" (LLD).
 */
export async function getProfile(personId: string, returnPath: string): Promise<GetProfileState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token ? await getPerson(token, personId) : ({ status: "unauthenticated" } as const);
  switch (result.status) {
    case "ok":
    case "not_found":
      return result;
    case "unauthenticated":
      cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
      redirect(signInPath(safeReturnPath(returnPath)));
    case "unavailable":
      return { status: "failed" };
  }
}
