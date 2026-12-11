export type RetentionHours = 48 | 168

export interface ContractComment {
  id: string
  path: string
  author: string
  note: string
  status: 'open' | 'resolved'
  createdAt: string
}

export interface ContractReviewDocument {
  id: string
  title: string
  payloadText: string
  v2PayloadText?: string
  comments: ContractComment[]
  pinnedPaths: string[]
  createdAt: string
  updatedAt: string
  expiresAt?: string
  ttlHours?: number
}

export interface ContractDiffItem {
  path: string
  changeType: 'breaking' | 'additive' | 'non_breaking'
  detail: string
  v1Type?: string
  v2Type?: string
}

export type ContractSaveResult =
  | {
      source: 'cloud'
      id: string
      url: string
      expiresAt?: string
      ttlHours?: number
      storage?: string
    }
  | {
      source: 'local'
      id: string
      url: string
      warning?: string
    }

export type ContractLoadResult =
  | { status: 'ok'; document: ContractReviewDocument }
  | { status: 'expired'; expiresAt?: string }
  | { status: 'not_found' }

export type ContractUpdateResult =
  | { status: 'unchanged' }
  | { status: 'updated'; document: ContractReviewDocument }
  | { status: 'expired'; expiresAt?: string }
  | { status: 'error' }
