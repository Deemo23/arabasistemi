"use client";

import { useSyncExternalStore } from "react";

const TEMA_SCRIPT = `(function(){try{var t=localStorage.getItem('tema');var k=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.add(k?'dark':'light');}catch(e){}})();`;

// Sunucu snapshot: true (script render edilmeli)
// İstemci snapshot: false (script render edilmemeli — zaten çalıştı)
function useIsServer() {
  return useSyncExternalStore(
    () => () => {},      // subscribe (değişmez)
    () => false,         // client snapshot
    () => true,          // server snapshot
  );
}

export function TemaProvider({ children }: { children: React.ReactNode }) {
  const isServer = useIsServer();

  return (
    <>
      {isServer && (
        // eslint-disable-next-line @next/next/no-before-interactive-script-outside-document
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      )}
      {children}
    </>
  );
}