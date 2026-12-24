"use client";

import { usePathname } from "next/navigation";
import { listChannelsForSidebar } from "../actions/list-sidebar";
import { useServerSeededSWR } from "../hooks/use-server-seeded-swr";
import type { Channel } from "../services/chat-api";
import { channelPath } from "../utils/conversation-path";
import { CHANNELS_KEY } from "../utils/swr-keys";
import { ChannelIcon } from "./channel-icon";
import { CreateChannelDialog } from "./create-channel-dialog";
import { SidebarRow } from "./sidebar-row";
import { SidebarSection } from "./sidebar-section";

interface ChannelsSectionProps {
  /** Os Canais lidos pelo layout, em ordem de nome: o dado inicial do cache. */
  channels: Channel[];
}

/**
 * A seção Canais da barra lateral (F02), com "Adicionar canal" no fim. Lê do cache do SWR, com os
 * Canais do layout como dado inicial (spec da F05, "BFF e telas").
 */
export function ChannelsSection({ channels: serverChannels }: ChannelsSectionProps) {
  const pathname = usePathname();
  const { data: channels = serverChannels } = useServerSeededSWR(CHANNELS_KEY, serverChannels, () =>
    listChannelsForSidebar(pathname),
  );
  return (
    <SidebarSection title="Canais">
      {channels.map((channel) => (
        <li key={channel.id}>
          <SidebarRow href={channelPath(channel.id)} icon={<ChannelIcon type={channel.type} />}>
            {channel.name}
          </SidebarRow>
        </li>
      ))}
      <li>
        <CreateChannelDialog />
      </li>
    </SidebarSection>
  );
}
