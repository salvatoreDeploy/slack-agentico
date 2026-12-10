import { SearchX } from "lucide-react";
import Link from "next/link";
import { HOME_PATH } from "../utils/return-path";
import { EmptyState } from "./empty-state";

/**
 * O estado "Conversa não encontrada", dentro da casca: a Conversa que a API não mostra, por id
 * malformado, inexistente ou sem participação. Vale para o Canal e para a Conversa direta, que
 * respondem o mesmo 404 (LLD, "Segurança").
 */
export function ConversationNotFound() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <EmptyState
        icon={<SearchX className="size-6" aria-hidden />}
        title="Conversa não encontrada"
        description="Ela não existe ou você não participa dela."
        action={
          <Link href={HOME_PATH} className="text-body text-link hover:text-link-hover hover:underline">
            Voltar ao início
          </Link>
        }
      />
    </div>
  );
}
