
export const CacheTTL = {
  SHORT: 1_000, // 1 second
  MEDIUM: 60_000, // 1 minute
  LONG: 300_000, // 5 minutes
  DAY: 86_400_000, // 1 day
} as const;

export type CategoryType = 'event' | 'ticket';

export const CacheKeys = {
  event: {
    byId: (id: string) => `event:id:${id}`,
    bySlug: (slug: string) => `event:slug:${slug}`,
    pattern: 'event:*',
  },
  ticket: {
    byId: (id: string) => `ticket:id:${id}`,
    byEventId: (eventId: string) => `ticket:event:${eventId}`,
    pattern: 'ticket:*',
  },
} as const;
