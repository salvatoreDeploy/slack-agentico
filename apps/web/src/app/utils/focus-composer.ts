import { MESSAGE_COMPOSER_ID } from "../components/message-composer";

/** Quanto se espera o campo de Mensagem da Conversa aparecer, depois de abri-la. */
const COMPOSER_WAIT_MS = 5000;

/**
 * Leva o foco ao campo de Mensagem quando ele aparece, e devolve a função que desiste da espera. O
 * endereço muda antes da Conversa carregar, com o carregamento da casca no lugar dela: o campo
 * pode ainda não existir, e o da página anterior (`previous`) pode ainda estar no DOM.
 */
export function focusComposerWhenReady(previous: HTMLElement | null): () => void {
  const focus = () => {
    const composer = document.getElementById(MESSAGE_COMPOSER_ID);
    if (!composer || composer === previous) {
      return false;
    }
    composer.focus();
    return true;
  };
  if (focus()) {
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (focus()) {
      stop();
    }
  });
  const timer = setTimeout(() => observer.disconnect(), COMPOSER_WAIT_MS);
  function stop() {
    observer.disconnect();
    clearTimeout(timer);
  }
  observer.observe(document.body, { childList: true, subtree: true });
  return stop;
}
