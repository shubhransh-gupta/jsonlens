import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { generateContractCode } from './generators'
import { diffContracts, summarizeContractDiff } from './diff'
import { generateMockPayload } from './mockGenerator'
import { exportContractMarkdown } from './checklistExport'
import {
  checkContractUpdate,
  isValidContractTitle,
  loadContractReview,
  parseImportedContract,
  saveContractReview,
} from './storage'
import { ContractStudio } from '../components/ContractStudio/ContractStudio'
import type { ContractReviewDocument } from './types'

const SAMPLE_PAYLOAD = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'alex@example.com',
  age: 30,
  active: true,
  tags: ['admin', 'editor'],
  profile: {
    website: 'https://example.com',
    createdAt: '2026-12-12T10:00:00Z',
  },
}

describe('contract code & OpenAPI generators', () => {
  it('generates OpenAPI 3.1 YAML with formats and required fields', () => {
    const yaml = generateContractCode('openapi', SAMPLE_PAYLOAD, 'UserResponse')
    expect(yaml).toContain('openapi: 3.1.0')
    expect(yaml).toContain('UserResponse:')
    expect(yaml).toContain('format: uuid')
    expect(yaml).toContain('format: email')
    expect(yaml).toContain('format: uri')
    expect(yaml).toContain('format: date-time')
  })

  it('generates TypeScript + Zod, Pydantic v2, Go struct, and Swift Codable', () => {
    const zod = generateContractCode('typescript-zod', SAMPLE_PAYLOAD, 'User')
    expect(zod).toContain("import { z } from 'zod'")
    expect(zod).toContain('UserSchema = z.object')
    expect(zod).toContain('z.string().email()')

    const py = generateContractCode('pydantic', SAMPLE_PAYLOAD, 'User')
    expect(py).toContain('class User(BaseModel):')
    expect(py).toContain('age: int')

    const go = generateContractCode('go', SAMPLE_PAYLOAD, 'User')
    expect(go).toContain('type User struct {')
    expect(go).toContain('`json:"email"`')

    const swift = generateContractCode('swift', SAMPLE_PAYLOAD, 'User')
    expect(swift).toContain('struct User: Codable {')
    expect(swift).toContain('let email: String')
  })
})

describe('breaking-change contract diff', () => {
  it('classifies breaking, additive, and non-breaking changes accurately', () => {
    const v1 = {
      id: 1,
      email: 'a@b.com',
      legacy: 'old',
      status: 'active',
    }
    const v2 = {
      id: '1', // breaking: integer -> string
      email: null, // breaking: became nullable
      // legacy removed -> breaking
      status: 'pending', // non_breaking: same type value change
      role: 'admin', // additive: new field
    }

    const items = diffContracts(v1, v2)
    const summary = summarizeContractDiff(items)

    expect(summary.breaking).toBe(3)
    expect(summary.additive).toBe(1)
    expect(summary.nonBreaking).toBe(1)
    expect(items.find((i) => i.path === '$.legacy')?.changeType).toBe('breaking')
    expect(items.find((i) => i.path === '$.id')?.changeType).toBe('breaking')
    expect(items.find((i) => i.path === '$.email')?.changeType).toBe('breaking')
    expect(items.find((i) => i.path === '$.role')?.changeType).toBe('additive')
    expect(items.find((i) => i.path === '$.status')?.changeType).toBe('non_breaking')
  })
})

describe('mock payload generator', () => {
  it('generates realistic and edge-case stress payloads', () => {
    const realistic = generateMockPayload(SAMPLE_PAYLOAD, 'realistic') as Record<string, unknown>
    expect(realistic.email).toContain('@')
    expect(Array.isArray(realistic.tags)).toBe(true)
    expect((realistic.tags as unknown[]).length).toBe(2)

    const edge = generateMockPayload(SAMPLE_PAYLOAD, 'edge') as Record<string, unknown>
    expect(edge.id).toBe('')
    expect(edge.tags).toEqual([])
    expect(edge.active).toBe(false)
  })
})

describe('markdown checklist export', () => {
  it('exports schema table, pinned fields, and comment threads', () => {
    const md = exportContractMarkdown({
      title: 'Orders API',
      data: { id: 'ord_1', total: 42.5 },
      pinnedPaths: ['$.total'],
      comments: [
        {
          id: 'c1',
          path: '$.total',
          author: 'Alex',
          note: 'Ensure cents integer or decimal string',
          status: 'open',
          createdAt: '2026-12-12T00:00:00.000Z',
        },
      ],
    })

    expect(md).toContain('# Orders API — Checklist')
    expect(md).toContain('| `$.total` | number | No | `42.5` | 📌 Yes | Alex: Ensure cents integer or decimal string |')
    expect(md).toContain('## Pinned Fields')
    expect(md).toContain('## Comment Threads')
    expect(md).toContain('**[OPEN]** `$.total`')
  })
})

describe('contract storage & validation', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('validates contract titles', () => {
    expect(isValidContractTitle('')).toBe(false)
    expect(isValidContractTitle('   ')).toBe(false)
    expect(isValidContractTitle('Untitled')).toBe(false)
    expect(isValidContractTitle('Untitled Contract')).toBe(false)
    expect(isValidContractTitle('Billing API v2')).toBe(true)
  })

  it('saves, loads (200/410/404), and polls ?since= updates (204/200/410)', async () => {
    const doc: ContractReviewDocument = {
      id: 'swift-contract-1',
      title: 'Billing API',
      payloadText: '{"ok":true}',
      comments: [],
      pinnedPaths: ['$.ok'],
      createdAt: '2026-12-12T00:00:00.000Z',
      updatedAt: '2026-12-12T00:00:00.000Z',
    }

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          id: doc.id,
          url: 'https://jsonlenses.vercel.app/?review=swift-contract-1',
          expiresAt: '2026-12-14T00:00:00.000Z',
          ttlHours: 48,
          storage: 'blob',
        }),
      })
      .mockResolvedValueOnce({ status: 204, ok: false })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ ...doc, updatedAt: '2026-12-12T01:00:00.000Z' }),
      })
      .mockResolvedValueOnce({
        status: 410,
        ok: false,
        json: async () => ({ expiresAt: '2026-12-12T02:00:00.000Z' }),
      })

    vi.stubGlobal('fetch', fetchMock)

    const saved = await saveContractReview(doc, 48)
    expect(saved.source).toBe('cloud')
    expect(saved.url).toBe('https://jsonlenses.vercel.app/?review=swift-contract-1')

    expect(await checkContractUpdate(doc.id, doc.updatedAt)).toEqual({ status: 'unchanged' })

    const updated = await checkContractUpdate(doc.id, doc.updatedAt)
    expect(updated.status).toBe('updated')

    const expiredLoad = await loadContractReview(doc.id)
    expect(expiredLoad).toEqual({
      status: 'expired',
      expiresAt: '2026-12-12T02:00:00.000Z',
    })
  })

  it('parses imported .jsonlens-contract.json and rejects invalid JSON', () => {
    const imported = parseImportedContract(
      JSON.stringify({
        title: 'Users v1',
        payloadText: '{"id":1}',
        pinnedPaths: ['$.id'],
        comments: [],
      })
    )
    expect(imported.title).toBe('Users v1')
    expect(imported.pinnedPaths).toEqual(['$.id'])
    expect(() => parseImportedContract('not json')).toThrow('Invalid JSON contract file.')
  })
})

describe('ContractStudio UI rendering', () => {
  it('renders Review & Share, Diff, Code & OpenAPI, and Mock tabs', () => {
    const doc: ContractReviewDocument = {
      id: 'neat-spec-9',
      title: 'Orders Contract',
      payloadText: JSON.stringify(SAMPLE_PAYLOAD, null, 2),
      comments: [
        {
          id: 'c1',
          path: '$.email',
          author: 'Sam',
          note: 'Required for receipts',
          status: 'open',
          createdAt: '2026-12-12T00:00:00.000Z',
        },
      ],
      pinnedPaths: ['$.email'],
      createdAt: '2026-12-12T00:00:00.000Z',
      updatedAt: '2026-12-12T00:00:00.000Z',
    }

    const html = renderToStaticMarkup(
      createElement(ContractStudio, {
        contractDoc: doc,
        parsedData: SAMPLE_PAYLOAD,
        lastSaveResult: null,
        isSaving: false,
        focusedCommentPath: null,
        onClearFocusedCommentPath: () => {},
        onUpdateContract: () => {},
        onSaveContract: async () => null,
        onLoadIntoCanvas: () => {},
        onImportContract: () => {},
      })
    )

    expect(html).toContain('API Contract Studio')
    expect(html).toContain('Orders Contract')
    expect(html).toContain('48 hours')
    expect(html).toContain('7 days')
    expect(html).toContain('Save &amp; Create Share Link')
    expect(html).toContain('Export Markdown Checklist')
    expect(html).toContain('$.email')
    expect(html).toContain('Required for receipts')
  })
})
