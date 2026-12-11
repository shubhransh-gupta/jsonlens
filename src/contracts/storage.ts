import type {
  ContractLoadResult,
  ContractReviewDocument,
  ContractSaveResult,
  ContractUpdateResult,
  RetentionHours,
} from './types'

const STORAGE_PREFIX = 'jsonlens:contract:'

const ADJECTIVES = ['swift', 'calm', 'bright', 'neat', 'clear', 'bold', 'sharp', 'clean']
const NOUNS = ['contract', 'schema', 'spec', 'payload', 'route', 'model', 'endpoint', 'draft']

export function generateContractId(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)]
  const num = Math.floor(Math.random() * 99) + 1
  return `${adj}-${noun}-${num}`
}

export function isValidContractTitle(title?: string): boolean {
  if (typeof title !== 'string') return false
  const normalized = title.trim().toLowerCase()
  if (!normalized) return false
  if (
    normalized === 'untitled' ||
    normalized === 'untitled contract' ||
    normalized === 'untitled review'
  ) {
    return false
  }
  return true
}

export function getContractShareUrl(id: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://jsonlenses.vercel.app'
  return `${origin}/?review=${encodeURIComponent(id)}`
}

function saveContractLocally(doc: ContractReviewDocument): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${doc.id}`, JSON.stringify(doc))
  } catch {
    // ignore storage quota errors
  }
}

function loadContractLocally(id: string): ContractReviewDocument | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${id}`)
    return raw ? (JSON.parse(raw) as ContractReviewDocument) : null
  } catch {
    return null
  }
}

export async function saveContractReview(
  doc: ContractReviewDocument,
  ttlHours: RetentionHours = 48
): Promise<ContractSaveResult> {
  const url = getContractShareUrl(doc.id)
  saveContractLocally(doc)

  try {
    const response = await fetch('/api/contracts/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: doc.id,
        title: doc.title,
        payloadText: doc.payloadText,
        v2PayloadText: doc.v2PayloadText,
        comments: doc.comments,
        pinnedPaths: doc.pinnedPaths,
        createdAt: doc.createdAt,
        ttlHours,
      }),
    })

    if (response.ok) {
      const data = await response.json()
      const updatedDoc: ContractReviewDocument = {
        ...doc,
        updatedAt: data.updatedAt ?? doc.updatedAt,
        expiresAt: data.expiresAt ?? doc.expiresAt,
        ttlHours: data.ttlHours ?? ttlHours,
      }
      saveContractLocally(updatedDoc)
      return {
        source: 'cloud',
        id: data.id ?? doc.id,
        url: data.url ?? url,
        expiresAt: data.expiresAt,
        ttlHours: data.ttlHours ?? ttlHours,
        storage: data.storage,
      }
    }
  } catch {
    // fall back to local
  }

  return {
    source: 'local',
    id: doc.id,
    url,
    warning:
      'Saved locally only. Cloud persistence is currently unavailable — export .jsonlens-contract.json to share across devices.',
  }
}

export async function loadContractReview(id: string): Promise<ContractLoadResult> {
  try {
    const response = await fetch(`/api/contracts/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    })
    if (response.ok) {
      const doc = (await response.json()) as ContractReviewDocument
      saveContractLocally(doc)
      return { status: 'ok', document: doc }
    }
    if (response.status === 410) {
      const data = await response.json().catch(() => ({}))
      return { status: 'expired', expiresAt: data?.expiresAt }
    }
  } catch {
    // fall through to local
  }

  const local = loadContractLocally(id)
  if (local) return { status: 'ok', document: local }
  return { status: 'not_found' }
}

export async function checkContractUpdate(
  id: string,
  sinceUpdatedAt: string
): Promise<ContractUpdateResult> {
  try {
    const url = `/api/contracts/${encodeURIComponent(id)}?since=${encodeURIComponent(sinceUpdatedAt)}`
    const response = await fetch(url, { cache: 'no-store' })
    if (response.status === 204) {
      return { status: 'unchanged' }
    }
    if (response.ok) {
      const doc = (await response.json()) as ContractReviewDocument
      saveContractLocally(doc)
      return { status: 'updated', document: doc }
    }
    if (response.status === 410) {
      const data = await response.json().catch(() => ({}))
      return { status: 'expired', expiresAt: data?.expiresAt }
    }
    return { status: 'error' }
  } catch {
    return { status: 'error' }
  }
}

export function exportContractJson(doc: ContractReviewDocument): void {
  const safeName =
    doc.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || doc.id
  const blob = new Blob([JSON.stringify(doc, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeName}.jsonlens-contract.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function parseImportedContract(raw: string): ContractReviewDocument {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Invalid JSON contract file.')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid contract document.')
  }

  const record = parsed as Record<string, unknown>
  if (typeof record.payloadText !== 'string') {
    throw new Error('Contract file is missing payloadText.')
  }

  const now = new Date().toISOString()
  return {
    id: generateContractId(),
    title:
      typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : 'Imported Contract',
    payloadText: record.payloadText,
    v2PayloadText: typeof record.v2PayloadText === 'string' ? record.v2PayloadText : undefined,
    comments: Array.isArray(record.comments) ? record.comments : [],
    pinnedPaths: Array.isArray(record.pinnedPaths)
      ? record.pinnedPaths.filter((p): p is string => typeof p === 'string')
      : [],
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : now,
    updatedAt: now,
  }
}
