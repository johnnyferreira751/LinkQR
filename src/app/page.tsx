"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Link2,
  Copy,
  Check,
  QrCode,
  Download,
  ExternalLink,
  Trash2,
  CornerDownRight,
} from "lucide-react";
import {
  ShortLinkItem,
  generateShortCode,
  normalizeUrl,
  loadStoredLinks,
  saveStoredLinks,
} from "@/lib/links";

export default function ShortenerPage() {
  const [links, setLinks] = useState<ShortLinkItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [formError, setFormError] = useState("");

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeQrLink, setActiveQrLink] = useState<ShortLinkItem | null>(null);
  const [origin, setOrigin] = useState("");

  const qrCanvasRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    const loaded = loadStoredLinks();
    setLinks(loaded);
    if (loaded.length > 0) {
      setActiveQrLink(loaded[0]);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    saveStoredLinks(links);
  }, [links, isLoaded]);

  const buildShortUrl = (code: string) => `${origin}/r/${code}`;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const validUrl = normalizeUrl(originalUrl);
    if (!validUrl) {
      setFormError("Introduz um endereço válido (ex: https://exemplo.com ou exemplo.com).");
      return;
    }

    const cleanedCustom = customCode
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");

    if (customCode.trim() && cleanedCustom.length < 3) {
      setFormError("O código personalizado deve ter pelo menos 3 caracteres.");
      return;
    }

    let codeToUse = cleanedCustom || generateShortCode(6);

    if (links.some((item) => item.code.toLowerCase() === codeToUse.toLowerCase())) {
      if (cleanedCustom) {
        setFormError("Esse código curto já existe na tua lista. Escolhe outro.");
        return;
      }
      codeToUse = generateShortCode(7);
    }

    const newItem: ShortLinkItem = {
      id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      code: codeToUse,
      title: title.trim() || new URL(validUrl).hostname.replace(/^www\./, ""),
      originalUrl: validUrl,
      clicks: 0,
      createdAt: new Date().toLocaleDateString("pt-PT"),
      lastClickedAt: null,
    };

    const next = [newItem, ...links];
    setLinks(next);
    setActiveQrLink(newItem);
    setOriginalUrl("");
    setTitle("");
    setCustomCode("");
  };

  const handleCopy = async (item: ShortLinkItem) => {
    const shortUrl = buildShortUrl(item.code);
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setFormError("Não foi possível copiar o link neste navegador.");
    }
  };

  const handleDelete = (id: string) => {
    const next = links.filter((item) => item.id !== id);
    setLinks(next);
    if (activeQrLink?.id === id) {
      setActiveQrLink(next[0] ?? null);
    }
  };

  const handleDownloadQr = () => {
    if (!activeQrLink || !qrCanvasRef.current) return;
    const canvas = qrCanvasRef.current.querySelector("canvas");
    if (!canvas) return;

    const pngUrl = canvas.toDataURL("image/png");
    const anchor = document.createElement("a");
    anchor.href = pngUrl;
    anchor.download = `qr-${activeQrLink.code}.png`;
    anchor.click();
  };

  const stats = useMemo(() => {
    const totalLinks = links.length;
    const totalClicks = links.reduce((sum, item) => sum + item.clicks, 0);
    const topLink =
      links.length > 0 ? [...links].sort((a, b) => b.clicks - a.clicks)[0] : null;
    const avg = totalLinks > 0 ? (totalClicks / totalLinks).toFixed(1) : "0.0";

    return { totalLinks, totalClicks, topLink, avg };
  }, [links]);

  return (
    <div className="min-h-screen bg-[#eef1f4] text-[#0f172a]">
      {/* Faixa superior firme com métricas integradas */}
      <header className="bg-[#1e293b] text-[#f8fafc] border-b border-[#334155]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fbbf24]">
                Gestão de Atalhos & QR Code
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
                Central de Links Curtos
              </h1>
              <p className="text-sm text-[#cbd5e1] mt-1.5 max-w-xl">
                Encurta endereços, gera QR Codes prontos para impressão ou partilha e acompanha os cliques de cada rota.
              </p>
            </div>

            {/* Indicadores integrados na faixa */}
            <div className="grid grid-cols-3 divide-x divide-[#334155] bg-[#0f172a]/50 border border-[#334155] rounded-xl">
              <div className="px-4 sm:px-6 py-3">
                <span className="block text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Atalhos
                </span>
                <span className="font-serif text-2xl font-semibold text-white tabular-nums">
                  {stats.totalLinks}
                </span>
              </div>

              <div className="px-4 sm:px-6 py-3">
                <span className="block text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Cliques
                </span>
                <span className="font-serif text-2xl font-semibold text-[#34d399] tabular-nums">
                  {stats.totalClicks}
                </span>
              </div>

              <div className="px-4 sm:px-6 py-3">
                <span className="block text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Média / Link
                </span>
                <span className="font-serif text-2xl font-semibold text-[#fbbf24] tabular-nums">
                  {stats.avg}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Corpo principal: Coluna esquerda (Formulário + QR) e Coluna direita (Lista) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 space-y-6">
          {/* Formulário */}
          <form
            onSubmit={handleCreate}
            className="bg-white border border-[#cbd5e1] rounded-xl p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-3">
              <Link2 className="w-4 h-4 text-[#047857]" />
              <h2 className="font-serif text-lg font-semibold text-[#0f172a]">
                Encurtar endereço
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                URL de destino *
              </label>
              <input
                type="text"
                placeholder="https://site.com/pagina-completa"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-2 text-sm text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#047857]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Identificação (opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: Campanha Instagram"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-2 text-sm text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#047857]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Código curto (opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: promo2026"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-2 text-sm text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#047857]"
              />
            </div>

            {formError && (
              <div className="p-2.5 rounded-lg bg-[#fffbeb] border border-[#f59e0b] text-[#92400e] text-xs font-medium">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#047857] hover:bg-[#065f46] text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
            >
              Criar link curto
            </button>
          </form>

          {/* Módulo de QR Code */}
          <div className="bg-white border border-[#cbd5e1] rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#1e293b]" />
                <h2 className="font-serif text-lg font-semibold text-[#0f172a]">
                  Código QR
                </h2>
              </div>
              {activeQrLink && (
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#f1f5f9] text-[#334155]">
                  /{activeQrLink.code}
                </span>
              )}
            </div>

            {activeQrLink ? (
              <div className="flex flex-col items-center text-center space-y-3.5">
                <div
                  ref={qrCanvasRef}
                  className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg"
                >
                  <QRCodeCanvas
                    value={buildShortUrl(activeQrLink.code) || `https://exemplo.com/r/${activeQrLink.code}`}
                    size={152}
                    bgColor="#f8fafc"
                    fgColor="#0f172a"
                    level="M"
                  />
                </div>

                <div className="w-full">
                  <p className="font-semibold text-sm text-[#0f172a] truncate">
                    {activeQrLink.title}
                  </p>
                  <p className="font-mono text-[11px] text-[#047857] truncate mt-0.5">
                    {buildShortUrl(activeQrLink.code)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#1e293b] hover:bg-[#0f172a] text-white text-xs font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Transferir PNG
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#64748b] py-6 text-center">
                Sem link selecionado para gerar QR Code.
              </p>
            )}
          </div>
        </aside>

        {/* Lista principal à direita */}
        <section className="lg:col-span-8 bg-white border border-[#cbd5e1] rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e8f0] flex items-center justify-between bg-[#f8fafc]">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#0f172a]">
                Registo de links e acessos
              </h2>
              {stats.topLink && stats.topLink.clicks > 0 && (
                <p className="text-xs text-[#475569] mt-0.5">
                  Destaque atual: <strong className="text-[#0f172a]">{stats.topLink.title}</strong> ({stats.topLink.clicks} cliques)
                </p>
              )}
            </div>
            <span className="text-xs font-medium text-[#475569]">
              {links.length} {links.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {links.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#64748b]">
              Ainda não existem links registados. Usa o formulário ao lado para criar o primeiro.
            </div>
          ) : (
            <div className="divide-y divide-[#e2e8f0]">
              {links.map((item) => {
                const shortUrl = buildShortUrl(item.code);
                const isSelected = activeQrLink?.id === item.id;

                return (
                  <div
                    key={item.id}
                    className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isSelected ? "bg-[#f0fdf4]/50" : "hover:bg-[#f8fafc]"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#0f172a]">{item.title}</span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#e2e8f0] text-[#1e293b]">
                          /r/{item.code}
                        </span>
                        <span className="text-[11px] text-[#64748b]">{item.createdAt}</span>
                      </div>

                      <p className="font-mono text-xs text-[#047857] break-all">{shortUrl}</p>

                      <p className="flex items-center gap-1 text-xs text-[#64748b] truncate max-w-lg">
                        <CornerDownRight className="w-3 h-3 shrink-0 text-[#94a3b8]" />
                        <span className="truncate">{item.originalUrl}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="px-3 py-1 rounded-lg bg-[#f1f5f9] border border-[#e2e8f0] text-center min-w-[68px]">
                        <span className="block text-[10px] uppercase tracking-wider text-[#64748b]">
                          Cliques
                        </span>
                        <span className="font-serif text-base font-semibold text-[#0f172a] tabular-nums">
                          {item.clicks}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-xs font-medium text-[#0f172a] cursor-pointer"
                        title="Copiar link"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#047857]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveQrLink(item)}
                        className="p-2 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#1e293b] cursor-pointer"
                        title="Mostrar QR Code"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>

                      <a
                        href={`/r/${item.code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f0fdf4] text-[#047857]"
                        title="Abrir e contar clique"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-2 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#fef2f2] text-[#b91c1c] cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}