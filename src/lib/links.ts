export interface ShortLinkItem {
  id: string;
  code: string;
  originalUrl: string;
  title: string;
  clicks: number;
  createdAt: string;
  lastClickedAt: string | null;
}

const STORAGE_KEY = "encurtador_qr_links_v1";

function isShortLinkItem(value: unknown): value is ShortLinkItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ShortLinkItem>;
  return (
    typeof item.id === "string" &&
    typeof item.code === "string" &&
    typeof item.originalUrl === "string" &&
    typeof item.clicks === "number" &&
    Number.isFinite(item.clicks) &&
    typeof item.createdAt === "string"
  );
}

export function loadStoredLinks(): ShortLinkItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isShortLinkItem).map((item) => ({
      ...item,
      title: item.title || item.originalUrl,
      clicks: Math.max(0, Math.floor(item.clicks)),
      lastClickedAt: item.lastClickedAt ?? null,
    }));
  } catch {
    return [];
  }
}

export function saveStoredLinks(links: ShortLinkItem[]): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // O armazenamento pode falhar se o navegador bloquear o localStorage
    // ou se a quota disponível tiver sido excedida.
  }
}

export function normalizeUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  try {
    const url = new URL(withProtocol);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      !url.hostname ||
      !url.hostname.includes(".")
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function generateShortCode(length = 6): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";

  try {
    const values = new Uint8Array(length);
    window.crypto.getRandomValues(values);
    for (const value of values) result += alphabet[value % alphabet.length];
  } catch {
    for (let i = 0; i < length; i += 1) {
      result += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return result;
}

export function getLinkByCode(code: string): ShortLinkItem | null {
  const normalized = code.trim().toLowerCase();
  return loadStoredLinks().find(
    (item) => item.code.trim().toLowerCase() === normalized
  ) ?? null;
}

export function registerLinkClick(code: string): ShortLinkItem | null {
  const normalized = code.trim().toLowerCase();
  const links = loadStoredLinks();
  let updatedItem: ShortLinkItem | null = null;

  const updatedLinks = links.map((item) => {
    if (item.code.trim().toLowerCase() !== normalized) return item;

    updatedItem = {
      ...item,
      clicks: item.clicks + 1,
      lastClickedAt: new Date().toISOString(),
    };
    return updatedItem;
  });

  if (updatedItem) saveStoredLinks(updatedLinks);
  return updatedItem;
}

export function incrementLinkClicks(code: string): ShortLinkItem | null {
  return registerLinkClick(code);
}

export function createShortLink(
  originalUrl: string,
  customCode?: string,
  title?: string
): ShortLinkItem | null {
  const normalizedUrl = normalizeUrl(originalUrl);
  if (!normalizedUrl) return null;

  const links = loadStoredLinks();
  const code = customCode?.trim().toLowerCase() || generateShortCode();

  if (!/^[a-z0-9_-]{3,32}$/.test(code)) return null;
  if (links.some((item) => item.code.toLowerCase() === code)) return null;

  const item: ShortLinkItem = {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    code,
    originalUrl: normalizedUrl,
    title: title?.trim() || new URL(normalizedUrl).hostname.replace(/^www\./, ""),
    clicks: 0,
    createdAt: new Date().toLocaleDateString("pt-PT"),
    lastClickedAt: null,
  };

  saveStoredLinks([item, ...links]);
  return item;
}

export function deleteShortLink(id: string): void {
  saveStoredLinks(loadStoredLinks().filter((item) => item.id !== id));
}
