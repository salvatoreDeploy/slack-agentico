import { redirect } from "next/navigation";
import { ConnectionBanner } from "../../components/connection-banner";
import { OpenDirectConversationProvider } from "../../components/open-direct-conversation-context";
import { ProfilePanel } from "../../components/profile-panel";
import { ProfilePanelProvider } from "../../components/profile-panel-context";
import { RealtimeProvider } from "../../components/realtime-provider";
import { Rail } from "../../components/rail";
import { Sidebar } from "../../components/sidebar";
import { SwrProvider } from "../../components/swr-provider";
import { Toaster } from "../../components/toaster";
import { loadEnv } from "../../../config/env";
import { getMe, listChannels, listDirectConversations } from "../../services/chat-api";
import { signInPath } from "../../utils/return-path";
import { redirectToExpiredSession, requestedPath } from "../../utils/session-redirect";
import { sessionToken } from "../../utils/session-token";

/**
 * A casca das telas com Sessão. Confere a Sessão de verdade na API do chat; um 401 passa pelo
 * Route Handler que apaga o cookie, porque um Server Component não grava cookie (LLD, "Sessão no
 * cliente"). Uma falha de rede ou um 5xx sobe para a porta "Erro de sessão". Carrega também os
 * Canais e as Conversas diretas da barra lateral, que são o dado inicial do cache do SWR, e guarda o
 * painel de perfil, ao lado da Conversa.
 */
export default async function ShellLayout({ children }: LayoutProps<"/">) {
  const token = await sessionToken();
  if (!token) {
    redirect(signInPath(await requestedPath()));
  }
  const [me, channels, directConversations] = await Promise.all([
    getMe(token),
    listChannels(token),
    listDirectConversations(token),
  ]);
  if (
    me.status === "unauthenticated" ||
    channels.status === "unauthenticated" ||
    directConversations.status === "unauthenticated"
  ) {
    return redirectToExpiredSession();
  }

  return (
    <SwrProvider>
      <RealtimeProvider url={loadEnv().CHAT_API_PUBLIC_URL}>
        <OpenDirectConversationProvider>
          <ProfilePanelProvider>
            <div className="flex h-full flex-1">
              <Rail person={me.person} />
              <Sidebar
                channels={channels.channels}
                directConversations={directConversations.directConversations}
                viewerId={me.person.id}
              />
              <main className="flex min-w-0 flex-1 flex-col bg-surface">
                <ConnectionBanner />
                {children}
              </main>
              <ProfilePanel />
              <Toaster />
            </div>
          </ProfilePanelProvider>
        </OpenDirectConversationProvider>
      </RealtimeProvider>
    </SwrProvider>
  );
}
