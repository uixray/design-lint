import { useEffect, useCallback } from 'preact/hooks';
import type { SandboxToUIMessage, UIToSandboxMessage } from '../../messages';

export function useMessageListener(handler: (msg: SandboxToUIMessage) => void): void {
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const msg = event.data?.pluginMessage;
      if (msg && typeof msg === 'object' && 'type' in msg) {
        handler(msg as SandboxToUIMessage);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handler]);
}

export function useSendToSandbox(): (msg: UIToSandboxMessage) => void {
  return useCallback((msg: UIToSandboxMessage) => {
    parent.postMessage({ pluginMessage: msg }, '*');
  }, []);
}
