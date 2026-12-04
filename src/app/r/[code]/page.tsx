"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getLinkByCode,
  registerLinkClick,
  type ShortLinkItem,
} from "@/lib/links";

export default function RedirectPage() {
  const params = useParams<{ code?: string }>();
  const code = typeof params?.code === "string" ? params.code : "";

  const [targetLink, setTargetLink] = useState<ShortLinkItem | null>(null);
  const [notFound, setNotFound] = useState(false);
  const countedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!code) {
      setNotFound(true);
      return;
    }

    const found = getLinkByCode(code);
    if (!found) {
      setNotFound(true);
      return;
    }

    setTargetLink(found);
    if (countedCodeRef.current !== code) {
      registerLinkClick(code);
      countedCodeRef.current = code;
    }

    const timer = setTimeout(() => {
      window.location.href = found.originalUrl;
    }, 600);

    return () => clearTimeout(timer);
  }, [code]);

  if (notFound) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center space-y-4">
          <h1 className="text-xl font-semibold">Link não encontrado</h1>
          <p className="text-sm text-slate-400">
            O código <span className="font-mono text-emerald-400">{code}</span>{" "}
            não existe ou foi removido.
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 transition"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center space-y-3">
        <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
          Redirecionando...
        </p>
        <h1 className="text-lg font-semibold">
          {targetLink?.title || "A abrir destino"}
        </h1>
        <p className="text-xs text-slate-400 break-all">
          {targetLink?.originalUrl || "A preparar o redirecionamento"}
        </p>
      </div>
    </main>
  );
}