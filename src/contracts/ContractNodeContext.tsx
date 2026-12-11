import { createContext, useContext } from 'react'

export interface ContractNodeContextValue {
  pinnedPaths: Set<string>
  commentCounts: Map<string, number>
  onTogglePin?: (path: string) => void
  onOpenComment?: (path: string) => void
}

export const ContractNodeContext = createContext<ContractNodeContextValue>({
  pinnedPaths: new Set(),
  commentCounts: new Map(),
})

export function useContractNodeActions(): ContractNodeContextValue {
  return useContext(ContractNodeContext)
}
