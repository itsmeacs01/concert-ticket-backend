export const CacheTTL = {
  SHORT: 1_000, // 1 second
  AVAILABILITY: 5_000, // 5 seconds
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
  availability: {
    byEventId: (eventId: string) => `event:availability:${eventId}`,
  },
  ticket: {
    byId: (id: string) => `ticket:id:${id}`,
    byEventId: (eventId: string) => `ticket:event:${eventId}`,
    pattern: 'ticket:*',
  },
} as const;
