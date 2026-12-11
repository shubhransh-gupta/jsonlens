import { del, get, list, put } from '@vercel/blob';

export const DEFAULT_TTL_HOURS = 48;
export const MAX_TTL_HOURS = 168;
export const MIN_TTL_HOURS = 1;
export const MAX_DOCUMENT_BYTES = Math.floor(4.5 * 1024 * 1024); // 4.5 MB
export const VALID_CONTRACT_ID_RE = /^[a-z0-9-]+$/i;

export type StorageBackend = 'blob' | 'none';
export type ActiveStorageBackend = 'blob' | 'memory';

export interface ContractComment {
  id: string;
  path: string;
  author: string;
  note: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface ContractReviewDocument {
  id: string;
  title: string;
  payloadText: string;
  v2PayloadText?: string;
  comments: ContractComment[];
  pinnedPaths: string[];
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  ttlHours?: number;
}

export interface SaveContractResult {
  success: true;
  id: string;
  url: string;
  expiresAt: string;
  ttlHours: number;
  storage: ActiveStorageBackend;
}

export type GetContractOutcome =
  | { status: 'found'; document: ContractReviewDocument }
  | { status: 'unchanged' }
  | { status: 'not_found' }
  | { status: 'expired'; expiresAt: string };

export interface CleanupResult {
  scanned: number;
  deleted: number;
  kept: number;
}

export class HttpError extends Error {
  readonly statusCode: number;
  readonly body: Record<string, unknown>;

  constructor(statusCode: number, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.body = { error: message, ...extra };
  }
}

const memoryStore = new Map<string, ContractReviewDocument>();

export function clearMemoryStore(): void {
  memoryStore.clear();
}

export function getStorageBackend(): StorageBackend {
  return process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : 'none';
}

export function clampTtlHours(raw?: unknown): number {
  if (raw === undefined || raw === null || raw === '') {
    return DEFAULT_TTL_HOURS;
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) {
    return DEFAULT_TTL_HOURS;
  }
  const rounded = Math.round(num);
  return Math.min(MAX_TTL_HOURS, Math.max(MIN_TTL_HOURS, rounded));
}

export function isValidContractId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && VALID_CONTRACT_ID_RE.test(id);
}

export function parseSaveContractPayload(body: unknown): {
  document: ContractReviewDocument;
  ttlHours: number;
} {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'Invalid contract review payload');
  }

  const record = body as Record<string, unknown>;
  const isWrapped = 'document' in record && record.document !== undefined;
  const rawDoc = (isWrapped ? record.document : record) as Record<string, unknown> | undefined;
  const rawTtl = isWrapped ? record.ttlHours : record.ttlHours;

  if (!rawDoc || typeof rawDoc !== 'object') {
    throw new HttpError(400, 'Invalid contract review payload');
  }

  if (!isValidContractId(rawDoc.id)) {
    throw new HttpError(400, 'Invalid contract id');
  }

  const title = typeof rawDoc.title === 'string' ? rawDoc.title.trim() : '';
  if (!title) {
    throw new HttpError(400, 'Contract title is required');
  }

  if (typeof rawDoc.payloadText !== 'string' || !rawDoc.payloadText.trim()) {
    throw new HttpError(400, 'Contract payloadText is required');
  }

  try {
    JSON.parse(rawDoc.payloadText);
  } catch {
    throw new HttpError(400, 'Contract payloadText must be valid JSON');
  }

  if (rawDoc.v2PayloadText !== undefined && rawDoc.v2PayloadText !== null) {
    if (typeof rawDoc.v2PayloadText !== 'string') {
      throw new HttpError(400, 'Invalid v2PayloadText');
    }
    if (rawDoc.v2PayloadText.trim()) {
      try {
        JSON.parse(rawDoc.v2PayloadText);
      } catch {
        throw new HttpError(400, 'Contract v2PayloadText must be valid JSON');
      }
    }
  }

  const doc: ContractReviewDocument = {
    id: rawDoc.id,
    title,
    payloadText: rawDoc.payloadText,
    ...(typeof rawDoc.v2PayloadText === 'string' ? { v2PayloadText: rawDoc.v2PayloadText } : {}),
    comments: Array.isArray(rawDoc.comments) ? (rawDoc.comments as ContractComment[]) : [],
    pinnedPaths: Array.isArray(rawDoc.pinnedPaths)
      ? rawDoc.pinnedPaths.filter((p): p is string => typeof p === 'string')
      : [],
    createdAt: typeof rawDoc.createdAt === 'string' ? rawDoc.createdAt : '',
    updatedAt: typeof rawDoc.updatedAt === 'string' ? rawDoc.updatedAt : '',
  };

  const serializedBytes = Buffer.byteLength(JSON.stringify(doc), 'utf-8');
  if (serializedBytes > MAX_DOCUMENT_BYTES) {
    throw new HttpError(413, 'Contract review exceeds maximum size of 4.5MB');
  }

  return { document: doc, ttlHours: clampTtlHours(rawTtl) };
}

function blobPathname(id: string): string {
  return `contracts/${id}.json`;
}

function buildShareUrl(id: string): string {
  const siteUrl = process.env.SITE_URL || 'https://jsonlenses.vercel.app';
  return `${siteUrl.replace(/\/$/, '')}/?review=${id}`;
}

export function isExpired(expiresAt: string | undefined, now: number): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return false;
  return now > parsed;
}

export function isUnchangedSince(doc: ContractReviewDocument, since?: string): boolean {
  if (!since) return false;
  const sinceMs = Date.parse(since);
  const updatedMs = Date.parse(doc.updatedAt ?? '');
  if (Number.isNaN(sinceMs) || Number.isNaN(updatedMs)) return false;
  return updatedMs <= sinceMs;
}

export async function saveContractReview(
  body: unknown,
  options?: { allowMemoryFallback?: boolean; now?: number },
): Promise<SaveContractResult> {
  const { document, ttlHours } = parseSaveContractPayload(body);
  const now = options?.now ?? Date.now();
  const nowIso = new Date(now).toISOString();
  const expiresAt = new Date(now + ttlHours * 60 * 60 * 1000).toISOString();

  const storedDoc: ContractReviewDocument = {
    ...document,
    createdAt: document.createdAt || nowIso,
    updatedAt: nowIso,
    expiresAt,
    ttlHours,
  };

  const backend = getStorageBackend();

  if (backend === 'blob') {
    await put(blobPathname(storedDoc.id), JSON.stringify(storedDoc), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    });
    return {
      success: true,
      id: storedDoc.id,
      url: buildShareUrl(storedDoc.id),
      expiresAt,
      ttlHours,
      storage: 'blob',
    };
  }

  if (options?.allowMemoryFallback) {
    memoryStore.set(storedDoc.id, storedDoc);
    return {
      success: true,
      id: storedDoc.id,
      url: buildShareUrl(storedDoc.id),
      expiresAt,
      ttlHours,
      storage: 'memory',
    };
  }

  throw new HttpError(
    503,
    'Cloud storage is not configured. Set BLOB_READ_WRITE_TOKEN.',
  );
}

export async function getContractReview(
  id: string,
  options?: { since?: string; allowMemoryFallback?: boolean; now?: number },
): Promise<GetContractOutcome> {
  if (!isValidContractId(id)) {
    throw new HttpError(400, 'Invalid contract id');
  }

  const now = options?.now ?? Date.now();
  const backend = getStorageBackend();

  if (backend === 'blob') {
    const pathname = blobPathname(id);
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return { status: 'not_found' };
    }

    const raw = await new Response(result.stream).text();
    const doc = JSON.parse(raw) as ContractReviewDocument;
    const expiresAt = doc.expiresAt;

    if (isExpired(expiresAt, now) && expiresAt) {
      try {
        await del(pathname);
      } catch (err) {
        console.warn('[api/contracts] Failed to delete expired blob:', err);
      }
      return { status: 'expired', expiresAt };
    }

    if (isUnchangedSince(doc, options?.since)) {
      return { status: 'unchanged' };
    }

    return { status: 'found', document: doc };
  }

  if (options?.allowMemoryFallback) {
    const doc = memoryStore.get(id);
    if (!doc) {
      return { status: 'not_found' };
    }
    const expiresAt = doc.expiresAt;
    if (isExpired(expiresAt, now) && expiresAt) {
      memoryStore.delete(id);
      return { status: 'expired', expiresAt };
    }
    if (isUnchangedSince(doc, options?.since)) {
      return { status: 'unchanged' };
    }
    return { status: 'found', document: doc };
  }

  throw new HttpError(
    503,
    'Cloud storage is not configured. Set BLOB_READ_WRITE_TOKEN.',
  );
}

export async function cleanupExpiredContracts(options?: {
  now?: number;
}): Promise<CleanupResult> {
  if (getStorageBackend() !== 'blob') {
    return { scanned: 0, deleted: 0, kept: 0 };
  }

  const now = options?.now ?? Date.now();
  const maxAgeMs = MAX_TTL_HOURS * 60 * 60 * 1000;
  let scanned = 0;
  let deleted = 0;
  let kept = 0;
  let cursor: string | undefined;

  do {
    const page = await list({ prefix: 'contracts/', cursor });

    for (const blob of page.blobs) {
      scanned += 1;
      let shouldDelete = false;

      try {
        const result = await get(blob.pathname, { access: 'private', useCache: false });
        if (!result || result.statusCode !== 200 || !result.stream) {
          kept += 1;
          continue;
        }

        const raw = await new Response(result.stream).text();
        const doc = JSON.parse(raw) as ContractReviewDocument;
        const expiresAt = doc.expiresAt;

        if (expiresAt) {
          shouldDelete = isExpired(expiresAt, now);
        } else if (blob.uploadedAt) {
          shouldDelete = now - new Date(blob.uploadedAt).getTime() > maxAgeMs;
        }
      } catch (err) {
        console.warn('[api/cleanup] Failed to inspect blob:', blob.pathname, err);
        kept += 1;
        continue;
      }

      if (shouldDelete) {
        try {
          await del(blob.pathname);
          deleted += 1;
        } catch (err) {
          console.warn('[api/cleanup] Failed to delete expired blob:', blob.pathname, err);
          kept += 1;
        }
      } else {
        kept += 1;
      }
    }

    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return { scanned, deleted, kept };
}
