import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../api/client'
import type { CounterQueue } from '../api/types'
import { toast } from '../stores/toast'
import { orgKeys, platformKeys } from './keys'

const errorMessage = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong')

// ---------------------------------------------------------------------------
// Queries

export const useOrg = (slug: string) =>
  useQuery({ queryKey: orgKeys.detail(slug), queryFn: () => api.getOrg(slug), staleTime: 5 * 60_000 })

export const useServiceSummaries = (slug: string) =>
  useQuery({ queryKey: orgKeys.serviceSummaries(slug), queryFn: () => api.listServiceSummaries(slug) })

export const useServices = (slug: string) =>
  useQuery({ queryKey: orgKeys.services(slug), queryFn: () => api.listServices(slug), staleTime: 5 * 60_000 })

export const useCounters = (slug: string) =>
  useQuery({ queryKey: orgKeys.counters(slug), queryFn: () => api.listCounters(slug) })

export const useMyToken = (slug: string, tokenId: string) =>
  useQuery({
    queryKey: orgKeys.token(slug, tokenId),
    queryFn: () => api.getMyToken(slug, tokenId),
    retry: (count, e) => !(e instanceof ApiError && e.status === 404) && count < 2,
  })

export const useCounterQueue = (slug: string, counterId: string | null) =>
  useQuery({
    queryKey: orgKeys.counterQueue(slug, counterId ?? 'none'),
    queryFn: () => api.getCounterQueue(slug, counterId!),
    enabled: !!counterId,
  })

export const useDisplayBoard = (slug: string) =>
  useQuery({ queryKey: orgKeys.display(slug), queryFn: () => api.getDisplayBoard(slug) })

export const useOrgOverview = (slug: string) =>
  useQuery({ queryKey: orgKeys.overview(slug), queryFn: () => api.getOrgOverview(slug) })

/** Signed-in visitors: their active tokens here, from any device */
export const useMyServerTokens = (slug: string, enabled: boolean) =>
  useQuery({ queryKey: orgKeys.myTokens(slug), queryFn: () => api.getMyTokens(slug), enabled })

export const usePlatformOverview = () =>
  useQuery({ queryKey: platformKeys.overview(), queryFn: api.getPlatformOverview, refetchInterval: 5000 })

// ---------------------------------------------------------------------------
// Visitor mutations

export function useJoinQueue(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { serviceId: string; name?: string; phone?: string }) => api.joinQueue(slug, input),
    onError: (e) => toast(errorMessage(e), 'error'),
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.serviceSummaries(slug) }),
  })
}

export function useCancelToken(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (tokenId: string) => api.cancelToken(slug, tokenId),
    onError: (e) => toast(errorMessage(e), 'error'),
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.all(slug) }),
  })
}

// ---------------------------------------------------------------------------
// Staff mutations

export function useClaimCounter(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (counterId: string) => api.claimCounter(slug, counterId),
    onError: (e) => toast(errorMessage(e), 'error'),
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.all(slug) }),
  })
}

export function useReleaseCounter(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (counterId: string) => api.releaseCounter(slug, counterId),
    onError: (e) => toast(errorMessage(e), 'error'),
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.all(slug) }),
  })
}

/**
 * STF-02: optimistic "call next". The UI moves the head of the queue to the
 * counter at once, and rolls back with a toast if the server says 409
 * (queue empty, or another counter took that token first).
 */
export function useCallNext(slug: string, counterId: string) {
  const qc = useQueryClient()
  const key = orgKeys.counterQueue(slug, counterId)
  return useMutation({
    mutationFn: () => api.callNext(slug, counterId),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<CounterQueue>(key)
      const head = previous?.waiting.find((t) => t.state === 'WAITING')
      if (previous && head) {
        qc.setQueryData<CounterQueue>(key, {
          ...previous,
          current: [...previous.current, { ...head, state: 'CALLED', counterId, calledAt: new Date().toISOString() }],
          waiting: previous.waiting.filter((t) => t.id !== head.id),
        })
      }
      return { previous }
    },
    onError: (e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous)
      toast(errorMessage(e), 'error')
    },
    onSuccess: (token) => toast(`Called ${token.number}`, 'success'),
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.all(slug) }),
  })
}

/** Arrived / complete / recall on a token at the counter, updated optimistically. */
export function useTokenAction(slug: string, counterId: string) {
  const qc = useQueryClient()
  const key = orgKeys.counterQueue(slug, counterId)
  return useMutation({
    mutationFn: ({ action, tokenId }: { action: 'arrived' | 'complete' | 'recall'; tokenId: string }) =>
      action === 'arrived'
        ? api.markArrived(slug, tokenId)
        : action === 'complete'
          ? api.completeToken(slug, tokenId)
          : api.recallToken(slug, tokenId),
    onMutate: async ({ action, tokenId }) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<CounterQueue>(key)
      if (previous && action !== 'recall') {
        qc.setQueryData<CounterQueue>(key, {
          ...previous,
          current:
            action === 'complete'
              ? previous.current.filter((t) => t.id !== tokenId)
              : previous.current.map((t) =>
                  t.id === tokenId ? { ...t, state: 'SERVING', serviceStartedAt: new Date().toISOString() } : t,
                ),
        })
      }
      return { previous }
    },
    onError: (e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous)
      toast(errorMessage(e), 'error')
    },
    onSuccess: (token, { action }) => {
      if (action === 'recall') toast(`Recalled ${token.number}`)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: orgKeys.all(slug) }),
  })
}
