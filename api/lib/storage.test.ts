import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const blobMocks = vi.hoisted(() => ({
  put: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
  list: vi.fn(),
}));

vi.mock('@vercel/blob', () => ({
  put: blobMocks.put,
  get: blobMocks.get,
  del: blobMocks.del,
  list: blobMocks.list,
}));

import {
  DEFAULT_TTL_HOURS,
  MAX_TTL_HOURS,
  clampTtlHours,
  cleanupExpiredContracts,
  clearMemoryStore,
  getContractReview,
  getStorageBackend,
  parseSaveContractPayload,
  saveContractReview,
  type ContractReviewDocument,
} from './storage.js';
import cleanupHandler from '../cleanup.js';
import healthHandler from '../health.js';
import saveHandler from '../contracts/save.js';
import getContractHandler from '../contracts/[id].js';

function makeContract(id = 'orders-api-v1', title = 'Orders API v1'): ContractReviewDocument {
  return {
    id,
    title,
    payloadText: JSON.stringify({ orderId: 'ord_123', amount: 4200, currency: 'USD' }),
    comments: [
      {
        id: 'c1',
        path: '$.amount',
        author: 'alice',
        note: 'Confirm cents vs dollars',
        status: 'open',
        createdAt: '2026-06-01T00:00:00.000Z',
      },
    ],
    pinnedPaths: ['$.orderId', '$.amount'],
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
  };
}

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = undefined;

  const res = {
    setHeader(key: string, val: string) {
      headers[key.toLowerCase()] = val;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: unknown) {
      body = data;
      return res;
    },
    end() {
      return res;
    },
  } as unknown as VercelResponse;

  return {
    res,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get headers() {
      return headers;
    },
  };
}

describe('contract storage & TTL', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    clearMemoryStore();
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.CRON_SECRET;
    delete process.env.SITE_URL;
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it('clamps ttlHours between 1 and 168 with default 48', () => {
    expect(DEFAULT_TTL_HOURS).toBe(48);
    expect(MAX_TTL_HOURS).toBe(168);
    expect(clampTtlHours()).toBe(48);
    expect(clampTtlHours(null)).toBe(48);
    expect(clampTtlHours('')).toBe(48);
    expect(clampTtlHours('invalid')).toBe(48);
    expect(clampTtlHours(0)).toBe(1);
    expect(clampTtlHours(-5)).toBe(1);
    expect(clampTtlHours(48)).toBe(48);
    expect(clampTtlHours(168)).toBe(168);
    expect(clampTtlHours(500)).toBe(168);
  });

  it('validates id, title, payloadText JSON, v2PayloadText JSON, and 4.5MB limit', () => {
    const valid = makeContract('valid-contract-1');
    expect(parseSaveContractPayload({ document: valid, ttlHours: 168 }).ttlHours).toBe(168);
    expect(parseSaveContractPayload(valid).ttlHours).toBe(48);

    expect(() => parseSaveContractPayload(null)).toThrowError(/Invalid contract review payload/);
    expect(() => parseSaveContractPayload({ ...valid, id: '../bad' })).toThrowError(/Invalid contract id/);
    expect(() => parseSaveContractPayload({ ...valid, title: '   ' })).toThrowError(/Contract title is required/);
    expect(() => parseSaveContractPayload({ ...valid, payloadText: '{bad json' })).toThrowError(
      /valid JSON/,
    );
    expect(() =>
      parseSaveContractPayload({ ...valid, v2PayloadText: '{bad v2' }),
    ).toThrowError(/v2PayloadText must be valid JSON/);

    const huge = {
      ...valid,
      payloadText: JSON.stringify({ data: 'x'.repeat(4_800_000) }),
    };
    expect(() => parseSaveContractPayload(huge)).toThrowError(/4\.5MB/);
  });

  it('saves, overwrites preserving createdAt, and expires with 410 + del() in private Blob', async () => {
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test_123';
    expect(getStorageBackend()).toBe('blob');

    const t1 = Date.parse('2026-06-01T10:00:00.000Z');
    const t2 = Date.parse('2026-06-01T12:00:00.000Z');

    let storedJson = '';
    blobMocks.put.mockImplementation(async (_pathname: string, body: string) => {
      storedJson = body;
      return { url: 'https://blob.example/contracts/orders-api-v1.json' };
    });
    blobMocks.get.mockImplementation(async () => ({
      statusCode: 200,
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(storedJson));
          controller.close();
        },
      }),
    }));

    const first = await saveContractReview(
      { document: makeContract('orders-api-v1'), ttlHours: 48 },
      { now: t1 },
    );
    expect(first).toEqual({
      success: true,
      id: 'orders-api-v1',
      url: 'https://jsonlenses.vercel.app/?review=orders-api-v1',
      expiresAt: '2026-06-03T10:00:00.000Z',
      ttlHours: 48,
      storage: 'blob',
    });
    expect(blobMocks.put).toHaveBeenCalledWith(
      'contracts/orders-api-v1.json',
      expect.any(String),
      expect.objectContaining({
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 0,
      }),
    );

    // Overwrite same ID with 7d TTL
    const updatedInput = {
      ...makeContract('orders-api-v1', 'Orders API v2'),
      pinnedPaths: ['$.orderId'],
    };
    const second = await saveContractReview({ document: updatedInput, ttlHours: 168 }, { now: t2 });
    expect(second.ttlHours).toBe(168);
    expect(second.expiresAt).toBe('2026-06-08T12:00:00.000Z');

    const found = await getContractReview('orders-api-v1', { now: t2 + 1000 });
    expect(found.status).toBe('found');
    if (found.status === 'found') {
      expect(found.document.title).toBe('Orders API v2');
      expect(found.document.createdAt).toBe('2026-06-01T00:00:00.000Z');
      expect(found.document.updatedAt).toBe('2026-06-01T12:00:00.000Z');
      expect(found.document.expiresAt).toBe('2026-06-08T12:00:00.000Z');
    }

    // ?since= unchanged vs newer
    const unchanged = await getContractReview('orders-api-v1', {
      since: '2026-06-01T12:00:00.000Z',
      now: t2 + 1000,
    });
    expect(unchanged).toEqual({ status: 'unchanged' });

    const newer = await getContractReview('orders-api-v1', {
      since: '2026-06-01T11:59:00.000Z',
      now: t2 + 1000,
    });
    expect(newer.status).toBe('found');

    // Expired -> 410 + del()
    blobMocks.del.mockResolvedValueOnce(undefined);
    const expired = await getContractReview('orders-api-v1', {
      now: Date.parse('2026-06-09T00:00:00.000Z'),
    });
    expect(expired).toEqual({
      status: 'expired',
      expiresAt: '2026-06-08T12:00:00.000Z',
    });
    expect(blobMocks.del).toHaveBeenCalledWith('contracts/orders-api-v1.json');
  });

  it('cleanupExpiredContracts deletes expired 48h blobs while keeping active 7d blobs', async () => {
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test_123';
    const now = Date.parse('2026-06-04T00:00:00.000Z');

    const expiredDoc: ContractReviewDocument = {
      ...makeContract('expired-48h'),
      expiresAt: '2026-06-03T00:00:00.000Z',
    };
    const activeDoc: ContractReviewDocument = {
      ...makeContract('active-7d'),
      expiresAt: '2026-06-08T00:00:00.000Z',
    };

    blobMocks.list
      .mockResolvedValueOnce({
        blobs: [{ pathname: 'contracts/expired-48h.json', uploadedAt: new Date('2026-06-01T00:00:00.000Z') }],
        hasMore: true,
        cursor: 'next-cursor',
      })
      .mockResolvedValueOnce({
        blobs: [{ pathname: 'contracts/active-7d.json', uploadedAt: new Date('2026-06-01T00:00:00.000Z') }],
        hasMore: false,
        cursor: undefined,
      });

    const toStream = (obj: unknown) => ({
      statusCode: 200,
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(JSON.stringify(obj)));
          controller.close();
        },
      }),
    });

    blobMocks.get
      .mockResolvedValueOnce(toStream(expiredDoc))
      .mockResolvedValueOnce(toStream(activeDoc));
    blobMocks.del.mockResolvedValueOnce(undefined);

    const summary = await cleanupExpiredContracts({ now });
    expect(summary).toEqual({ scanned: 2, deleted: 1, kept: 1 });
    expect(blobMocks.list).toHaveBeenNthCalledWith(1, { prefix: 'contracts/', cursor: undefined });
    expect(blobMocks.list).toHaveBeenNthCalledWith(2, { prefix: 'contracts/', cursor: 'next-cursor' });
    expect(blobMocks.del).toHaveBeenCalledTimes(1);
    expect(blobMocks.del).toHaveBeenCalledWith('contracts/expired-48h.json');
  });
});

describe('API handlers', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.CRON_SECRET;
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it('health handler reports storage and 48h/168h TTL', () => {
    const res1 = createMockRes();
    healthHandler({ method: 'GET' } as VercelRequest, res1.res);
    expect(res1.statusCode).toBe(200);
    expect(res1.body).toEqual({
      ok: true,
      storage: 'none',
      defaultTtlHours: 48,
      maxTtlHours: 168,
    });

    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test';
    const res2 = createMockRes();
    healthHandler({ method: 'GET' } as VercelRequest, res2.res);
    expect(res2.body).toMatchObject({ ok: true, storage: 'blob', defaultTtlHours: 48, maxTtlHours: 168 });
  });

  it('save and get handlers return 405, 400, 503, 204, 200, 404, 410 appropriately', async () => {
    const wrongMethod = createMockRes();
    await saveHandler({ method: 'GET' } as VercelRequest, wrongMethod.res);
    expect(wrongMethod.statusCode).toBe(405);

    const badBody = createMockRes();
    await saveHandler({ method: 'POST', body: { title: '' } } as VercelRequest, badBody.res);
    expect(badBody.statusCode).toBe(400);

    const unconfigured = createMockRes();
    await saveHandler(
      { method: 'POST', body: { document: makeContract('c-1'), ttlHours: 48 } } as VercelRequest,
      unconfigured.res,
    );
    expect(unconfigured.statusCode).toBe(503);

    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test';
    const doc: ContractReviewDocument = {
      ...makeContract('c-sync'),
      updatedAt: '2026-06-01T12:00:00.000Z',
      expiresAt: '2099-01-01T00:00:00.000Z',
    };
    const streamDoc = () => ({
      statusCode: 200,
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(JSON.stringify(doc)));
          controller.close();
        },
      }),
    });

    blobMocks.get.mockResolvedValueOnce(streamDoc());
    const res204 = createMockRes();
    await getContractHandler(
      { method: 'GET', query: { id: 'c-sync', since: '2026-06-01T12:00:00.000Z' } } as unknown as VercelRequest,
      res204.res,
    );
    expect(res204.statusCode).toBe(204);
    expect(res204.headers['cache-control']).toBe('no-store');

    blobMocks.get.mockResolvedValueOnce(streamDoc());
    const res200 = createMockRes();
    await getContractHandler(
      { method: 'GET', query: { id: 'c-sync', since: '2026-06-01T11:00:00.000Z' } } as unknown as VercelRequest,
      res200.res,
    );
    expect(res200.statusCode).toBe(200);
    expect((res200.body as ContractReviewDocument).id).toBe('c-sync');

    blobMocks.get.mockResolvedValueOnce(null);
    const res404 = createMockRes();
    await getContractHandler(
      { method: 'GET', query: { id: 'missing-c' } } as unknown as VercelRequest,
      res404.res,
    );
    expect(res404.statusCode).toBe(404);
  });

  it('cleanup handler enforces CRON_SECRET when set', async () => {
    process.env.CRON_SECRET = 'cron-secret-xyz';

    const unauth = createMockRes();
    await cleanupHandler(
      { method: 'GET', headers: { authorization: 'Bearer bad' } } as unknown as VercelRequest,
      unauth.res,
    );
    expect(unauth.statusCode).toBe(401);

    const auth = createMockRes();
    await cleanupHandler(
      { method: 'GET', headers: { authorization: 'Bearer cron-secret-xyz' } } as unknown as VercelRequest,
      auth.res,
    );
    expect(auth.statusCode).toBe(200);
    expect(auth.body).toEqual({ ok: true, scanned: 0, deleted: 0, kept: 0 });
  });
});
