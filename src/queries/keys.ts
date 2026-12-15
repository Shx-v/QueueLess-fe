// Query key factory: every query and invalidation uses these, so keys never drift.
// Everything for an organisation lives under ['org', slug] and can be invalidated at once.

export const orgKeys = {
  all: (slug: string) => ['org', slug] as const,
  detail: (slug: string) => ['org', slug, 'detail'] as const,
  serviceSummaries: (slug: string) => ['org', slug, 'service-summaries'] as const,
  services: (slug: string) => ['org', slug, 'services'] as const,
  counters: (slug: string) => ['org', slug, 'counters'] as const,
  counterQueue: (slug: string, counterId: string) => ['org', slug, 'counter-queue', counterId] as const,
  token: (slug: string, tokenId: string) => ['org', slug, 'token', tokenId] as const,
  display: (slug: string) => ['org', slug, 'display'] as const,
  overview: (slug: string) => ['org', slug, 'overview'] as const,
  myTokens: (slug: string) => ['org', slug, 'my-tokens'] as const,
}

export const platformKeys = {
  overview: () => ['platform', 'overview'] as const,
}
