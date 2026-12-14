import AppDataSource from '../data-source';
import { DataSource } from 'typeorm';

import { Event, EventStatus } from '../../../modules/event/entities/event.entity';
import { TicketTier } from '../../../modules/ticket-tier/entities/ticket-tier.entity';
import {
  Ticket,
  TicketStatus,
} from '../../../modules/ticket/entities/ticket.entity';

const CURRENCY = 'USD';
const SEATS_PER_ROW = 20;
const SEAT_ROW_BASE = 'A'.charCodeAt(0);

const VIP = { code: 'VIP', name: 'VIP', priceCents: 10000, maxPerBooking: 4 };
const FRONT_ROW = {
  code: 'FRONT_ROW',
  name: 'Front Row',
  priceCents: 5000,
  maxPerBooking: 6,
};
const GA = {
  code: 'GA',
  name: 'General Admission',
  priceCents: 1000,
  maxPerBooking: 10,
};

interface TierSpec {
  code: string;
  name: string;
  description: string;
  priceCents: number;
  capacity: number;
  maxPerBooking: number;
  displayOrder: number;
  reserved: boolean;
}

/** The standard 3-tier layout (VIP + Front Row reserved-seated, GA unseated). */
function standardTiers(
  vipCap: number,
  frontCap: number,
  gaCap: number,
): TierSpec[] {
  return [
    {
      ...VIP,
      description: 'Premium seating, lounge access, and a commemorative pass.',
      capacity: vipCap,
      displayOrder: 1,
      reserved: true,
    },
    {
      ...FRONT_ROW,
      description: 'Reserved seats in the first rows closest to the stage.',
      capacity: frontCap,
      displayOrder: 2,
      reserved: true,
    },
    {
      ...GA,
      description: 'Standing-room general admission floor access.',
      capacity: gaCap,
      displayOrder: 3,
      reserved: false,
    },
  ];
}

interface EventSpec {
  name: string;
  description: string;
  venueName: string;
  venueAddress: string;
  latitude: number;
  longitude: number;
  startsAt: Date;
  endsAt: Date;
  bookingStartsAt: Date;
  bookingEndsAt: Date;
  timezone: string;
  tiers: TierSpec[];
}

function event(
  name: string,
  description: string,
  venueName: string,
  venueAddress: string,
  latitude: number,
  longitude: number,
  timezone: string,
  startsAtIso: string,
  tiers: TierSpec[],
): EventSpec {
  const startsAt = new Date(startsAtIso);
  return {
    name,
    description,
    venueName,
    venueAddress,
    latitude,
    longitude,
    timezone,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 3 * 60 * 60 * 1000),
    bookingStartsAt: new Date('2026-12-01T00:00:00Z'),
    bookingEndsAt: startsAt,
    tiers,
  };
}

const EVENT_SPECS: EventSpec[] = [
  event(
    'Aurora Nights — Live in Concert',
    'A one-night-only orchestral and electronic crossover show under the northern lights.',
    'Skyline Arena',
    '500 Harbor Blvd, San Francisco, CA 94158',
    37.7749,
    -122.4194,
    'America/Los_Angeles',
    '2027-03-15T20:00:00Z',
    standardTiers(50, 100, 500),
  ),
  event(
    'Midnight Symphony Gala',
    'A black-tie evening of film scores performed by a full symphony orchestra.',
    'Grand Metropolitan Hall',
    '10 Lincoln Center Plaza, New York, NY 10023',
    40.7725,
    -73.9835,
    'America/New_York',
    '2027-04-10T19:30:00Z',
    standardTiers(40, 80, 300),
  ),
  event(
    'Neon Pulse Festival',
    'An all-night electronic dance festival with headline DJs and a laser stage.',
    'Riverside Grounds',
    '2100 Festival Beach Rd, Austin, TX 78702',
    30.2563,
    -97.7211,
    'America/Chicago',
    '2027-05-22T21:00:00Z',
    standardTiers(30, 60, 250),
  ),
  event(
    'Echoes of the Deep Tour',
    'An immersive ambient-rock production with surround sound and projection art.',
    'Emerald Dome',
    '305 Harrison St, Seattle, WA 98109',
    47.6221,
    -122.3539,
    'America/Los_Angeles',
    '2027-06-05T20:00:00Z',
    standardTiers(60, 120, 400),
  ),
  event(
    'Crimson Harmony Live',
    'A soul and R&B revue featuring a rotating lineup of guest vocalists.',
    'Lakeside Theatre',
    '220 S Michigan Ave, Chicago, IL 60604',
    41.8796,
    -87.6237,
    'America/Chicago',
    '2027-06-19T19:00:00Z',
    standardTiers(20, 50, 200),
  ),
  event(
    'Starlight Serenade',
    'An open-air acoustic night timed with the summer meteor shower.',
    'Highland Amphitheater',
    '1800 Mesa Verde Dr, Denver, CO 80204',
    39.7392,
    -104.9903,
    'America/Denver',
    '2027-07-03T20:30:00Z',
    standardTiers(45, 90, 350),
  ),
  event(
    'Velvet Thunder World Tour',
    'A high-energy arena rock spectacle with pyrotechnics and a B-stage.',
    'Oceanfront Coliseum',
    '601 Biscayne Blvd, Miami, FL 33132',
    25.7814,
    -80.1879,
    'America/New_York',
    '2027-07-25T20:00:00Z',
    standardTiers(35, 70, 280),
  ),
  event(
    'Solstice Sound Experience',
    'A genre-blending showcase pairing classical ensembles with live producers.',
    'Harborview Pavilion',
    '290 Northern Ave, Boston, MA 02210',
    42.3522,
    -71.0402,
    'America/New_York',
    '2027-08-14T19:30:00Z',
    standardTiers(25, 55, 220),
  ),
  event(
    'Golden Hour Acoustic Night',
    'An intimate singer-songwriter evening recorded for a live album.',
    'Riverbend Music Room',
    '116 5th Ave S, Nashville, TN 37203',
    36.1577,
    -86.7764,
    'America/Chicago',
    '2027-09-02T19:00:00Z',
    standardTiers(50, 100, 300),
  ),
  event(
    'Electric Horizon Arena Show',
    'A stadium-scale synth-pop production closing the summer touring season.',
    'Sunset Super Arena',
    '1111 S Figueroa St, Los Angeles, CA 90015',
    34.043,
    -118.2673,
    'America/Los_Angeles',
    '2027-09-20T20:00:00Z',
    standardTiers(40, 80, 260),
  ),
];

function assertUniqueEventNames(specs: EventSpec[]): void {
  const names = specs.map((s) => s.name);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  if (dupes.length > 0) {
    throw new Error(`Duplicate event name(s) in seed data: ${dupes.join(', ')}`);
  }
}

async function bootstrapSchema(ds: DataSource): Promise<void> {
  await ds.query('CREATE EXTENSION IF NOT EXISTS citext');
  await ds.synchronize();
}

async function seedEvent(ds: DataSource, spec: EventSpec): Promise<Event> {
  const repo = ds.getRepository(Event);
  const existing = await repo.findOne({ where: { name: spec.name } });
  if (existing) {
    console.log(`  event: reused "${existing.name}" (${existing.id})`);
    return existing;
  }
  const created = await repo.save(
    repo.create({
      name: spec.name,
      description: spec.description,
      venueName: spec.venueName,
      venueAddress: spec.venueAddress,
      latitude: spec.latitude,
      longitude: spec.longitude,
      startsAt: spec.startsAt,
      endsAt: spec.endsAt,
      bookingStartsAt: spec.bookingStartsAt,
      bookingEndsAt: spec.bookingEndsAt,
      timezone: spec.timezone,
      status: EventStatus.PUBLISHED,
    }),
  );
  console.log(`  event: created "${created.name}" (${created.id})`);
  return created;
}

async function seedTiers(
  ds: DataSource,
  event: Event,
  tierSpecs: TierSpec[],
): Promise<TicketTier[]> {
  const repo = ds.getRepository(TicketTier);
  const tiers: TicketTier[] = [];
  for (const spec of tierSpecs) {
    const existing = await repo.findOne({
      where: { eventId: event.id, code: spec.code },
    });
    if (existing) {
      console.log(`    tier: reused ${spec.code} (${existing.id})`);
      tiers.push(existing);
      continue;
    }
    const created = await repo.save(
      repo.create({
        eventId: event.id,
        code: spec.code,
        name: spec.name,
        description: spec.description,
        priceCents: spec.priceCents,
        currency: CURRENCY,
        maxPerBooking: spec.maxPerBooking,
        displayOrder: spec.displayOrder,
        capacity: spec.capacity,
      }),
    );
    console.log(`    tier: created ${spec.code} (${created.id})`);
    tiers.push(created);
  }
  return tiers;
}

async function seedTickets(
  ds: DataSource,
  event: Event,
  tiers: TicketTier[],
  tierSpecs: TierSpec[],
): Promise<void> {
  const repo = ds.getRepository(Ticket);
  for (const tier of tiers) {
    const spec = tierSpecs.find((s) => s.code === tier.code)!;
    const capacity = tier.capacity ?? spec.capacity;

    const existingCount = await repo.count({ where: { tierId: tier.id } });
    const toCreate = capacity - existingCount;
    if (toCreate <= 0) {
      console.log(
        `    tickets ${tier.code}: already at ${existingCount}/${capacity} — no-op`,
      );
      continue;
    }

    const rows = Array.from({ length: toCreate }, (_, offset) => {
      const index = existingCount + offset;
      const seat = spec.reserved
        ? {
            seatSection: tier.code,
            seatRow: String.fromCharCode(
              SEAT_ROW_BASE + Math.floor(index / SEATS_PER_ROW),
            ),
            seatNumber: String((index % SEATS_PER_ROW) + 1),
          }
        : { seatSection: null, seatRow: null, seatNumber: null };
      return repo.create({
        eventId: event.id,
        tierId: tier.id,
        status: TicketStatus.AVAILABLE,
        priceCents: tier.priceCents,
        bookingId: null,
        heldUntil: null,
        ...seat,
      });
    });

    await repo.save(rows, { chunk: 100 });
    console.log(
      `    tickets ${tier.code}: created ${toCreate} (now ${capacity}/${capacity})`,
    );
  }
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run the dev seed with NODE_ENV=production.');
  }

  assertUniqueEventNames(EVENT_SPECS);

  await AppDataSource.initialize();
  console.log(`Seeding database "${AppDataSource.options.database}"...`);
  try {
    await bootstrapSchema(AppDataSource);
    for (const spec of EVENT_SPECS) {
      const created = await seedEvent(AppDataSource, spec);
      const tiers = await seedTiers(AppDataSource, created, spec.tiers);
      await seedTickets(AppDataSource, created, tiers, spec.tiers);
    }
    console.log(`Seed complete — ${EVENT_SPECS.length} events.`);
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
