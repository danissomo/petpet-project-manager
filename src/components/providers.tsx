"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useCallback, useEffect } from "react";
import { createContext, useContext } from "react";
import { DICT, type Lang } from "@/lib/i18n";

type LangCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof (typeof DICT)["ru"]) => string;
};

const Ctx = createContext<LangCtx | null>(null);

export function useLang(): LangCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang вне LanguageProvider");
  return c;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 5000, refetchOnWindowFocus: false, retry: 1 },
        },
      })
  );
  const [lang, setLangState] = useState<Lang>("ru");

  useEffect(() => {
    const saved = window.localStorage.getItem("lang");
    if (saved === "en" || saved === "ru") setLangState(saved);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("lang", l);
  }, []);

  const t = useCallback(
    (key: keyof (typeof DICT)["ru"]) => DICT[lang][key] ?? String(key),
    [lang]
  );

  return (
    <QueryClientProvider client={client}>
      <Ctx.Provider value={{ lang, setLang, t }}>
        {children}
      </Ctx.Provider>
    </QueryClientProvider>
  );
}