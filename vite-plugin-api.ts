import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  DEFAULT_TTL_HOURS,
  HttpError,
  MAX_TTL_HOURS,
  cleanupExpiredContracts,
  getContractReview,
  getStorageBackend,
  saveContractReview,
} from './api/lib/storage.js';

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

export function jsonlensApiMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? '';

    if (url === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        storage: getStorageBackend(),
        defaultTtlHours: DEFAULT_TTL_HOURS,
        maxTtlHours: MAX_TTL_HOURS,
      });
    }

    if (url === '/api/contracts/save' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON body' });
        }

        const result = await saveContractReview(parsed, { allowMemoryFallback: true });
        return sendJson(res, 200, result);
      } catch (error) {
        if (error instanceof HttpError) {
          return sendJson(res, error.statusCode, error.body);
        }
        const message = error instanceof Error ? error.message : 'Save failed';
        console.warn('[dev/api/contracts/save]', message);
        return sendJson(res, 503, { error: message });
      }
    }

    const contractMatch = url.match(/^\/api\/contracts\/([^/?]+)/);
    if (contractMatch && req.method === 'GET') {
      try {
        const id = decodeURIComponent(contractMatch[1]);
        const parsedUrl = new URL(url, 'http://localhost');
        const since = parsedUrl.searchParams.get('since') ?? undefined;
        const outcome = await getContractReview(id, { since, allowMemoryFallback: true });

        if (outcome.status === 'not_found') {
          return sendJson(res, 404, { error: 'Contract review not found' });
        }
        if (outcome.status === 'expired') {
          return sendJson(res, 410, {
            error: 'Contract review expired',
            expired: true,
            expiresAt: outcome.expiresAt,
          });
        }
        if (outcome.status === 'unchanged') {
          res.statusCode = 204;
          res.setHeader('Cache-Control', 'no-store');
          return res.end();
        }

        return sendJson(res, 200, outcome.document);
      } catch (error) {
        if (error instanceof HttpError) {
          return sendJson(res, error.statusCode, error.body);
        }
        const message = error instanceof Error ? error.message : 'Load failed';
        console.warn('[dev/api/contracts]', message);
        return sendJson(res, 503, { error: message });
      }
    }

    if (url === '/api/cleanup' && req.method === 'GET') {
      const cronSecret = process.env.CRON_SECRET;
      if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }
      try {
        const result = await cleanupExpiredContracts();
        return sendJson(res, 200, { ok: true, ...result });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Cleanup failed';
        return sendJson(res, 500, { error: message });
      }
    }

    next();
  };
}
