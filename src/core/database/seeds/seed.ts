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
    'Aurora Nights returns for one night only, fusing a forty-piece live orchestra with a full electronic production rig for a show that feels like the northern lights set to sound. Expect sweeping string arrangements that drop into pounding basslines, a suspended LED canopy that reacts to every beat, and a stage design inspired by the aurora borealis itself.\n\nDoors open two hours before showtime with a curated lounge set from a supporting DJ. The main performance runs just under two hours with no intermission, building from ambient overtures into a full-volume finale. Past shows have sold out within days, so arrive early — floor access is first-come, first-served for General Admission.\n\nRecommended for ages 10+. Professional cameras and recording equipment are not permitted inside the venue.',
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
    'Step into black tie for an evening where cinema meets the concert hall. The Midnight Symphony Gala brings together a full symphony orchestra and guest vocalists to perform iconic film scores, from sweeping adventure themes to intimate love-story motifs, all synced to projected scenes on a cinema-scale screen above the stage.\n\nThe gala opens with a champagne reception in the hall\'s grand foyer, followed by a two-act performance with a twenty-minute intermission. VIP guests are invited to a post-show meet-and-greet with the conductor and principal soloists.\n\nA formal dress code is encouraged but not required. Doors open ninety minutes prior to the performance.',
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
    'Neon Pulse takes over Riverside Grounds for an all-night electronic dance festival headlined by four internationally touring DJs across two stages. The main stage runs a full laser and pyrotechnic rig synced to a 40-foot LED wall, while the second stage spotlights up-and-coming producers in a more intimate, bass-heavy setup.\n\nFood trucks, glow-art installations, and a chill-out dome with hammocks keep the grounds buzzing between sets. Gates open at sunset and the music doesn\'t stop until sunrise — pace yourself, hydration stations are free all night.\n\nThis is a rain-or-shine, standing event. Bags are subject to search at entry; outside food, drinks, and professional cameras are not permitted.',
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
    'Echoes of the Deep wraps the audience in a 360-degree surround sound system paired with floor-to-ceiling projection art inspired by deep-ocean bioluminescence. The band\'s signature ambient-rock sound builds slowly through the set, layering reverb-soaked guitars and tidal percussion into a wall of sound that peaks in the final three songs.\n\nThe Emerald Dome\'s circular architecture was chosen specifically for this tour, placing speakers around the full perimeter of the room so every seat gets a different mix of the surround field. Visuals are generated live by the touring VJ team and never repeat from night to night.\n\nEarplugs are available free of charge at the merch table for anyone sensitive to low-frequency bass.',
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
    'Crimson Harmony Live is a soul and R&B revue built around a rotating lineup of guest vocalists backed by a tight eight-piece house band and horn section. Each night\'s setlist blends classic Motown and Stax-era covers with original material, reshuffled on the fly based on crowd energy — no two shows run the same order twice.\n\nThe Lakeside Theatre\'s intimate 800-seat layout keeps every row close to the stage, and the band is known for extending songs into full call-and-response jams when the room is loud enough. Expect a guest horn solo or two, and don\'t be surprised if a vocalist steps off the stage into the aisles.\n\nA short opening set from a local soul act kicks off the evening thirty minutes after doors.',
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
    'Starlight Serenade is a stripped-down, open-air acoustic night timed to coincide with the peak of the summer meteor shower. The lineup trades amplifiers for warm, unplugged arrangements — just voice, guitar, piano, and strings under the open sky — so the music never competes with the view overhead.\n\nThe Highland Amphitheater\'s natural bowl seating faces east, away from city light pollution, giving the audience an unobstructed view of the night sky as the set builds toward a midnight finale timed to the shower\'s peak activity. Blankets and low lawn chairs are welcome on the grass terraces.\n\nTemperatures drop quickly after sunset at this elevation — a light jacket is strongly recommended even in summer.',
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
    'The Velvet Thunder World Tour lands with a full arena rock production: a 60-foot pyrotechnic rig, a hydraulic main stage, and a B-stage that rises from the center of the floor for an acoustic mid-set break. Expect the full catalog of hits alongside a deep cut or two reserved specifically for this leg of the tour.\n\nThe show runs just over two and a half hours including a support act, with no scheduled intermission on the headline set. Pyrotechnics are used throughout, including a confetti cannon finale — guests with pyrotechnic or fog sensitivities should consider seating away from the stage.\n\nGeneral Admission floor access includes standing room near the B-stage; Front Row and VIP tiers have reserved seating closer to the main stage.',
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
    'The Solstice Sound Experience pairs a classical string ensemble with live electronic producers for a genre-blending showcase that shifts between fully acoustic passages and layered, beat-driven builds — often within the same piece. Commissioned specifically for this show, the setlist reinterprets both classical standards and modern production work for the hybrid format.\n\nHarborview Pavilion\'s waterfront setting and open-air design let the sound carry out over the harbor as the sun sets during the opening set, with the second half performed under full stage lighting after dark. Seating is a mix of reserved rows and a standing terrace along the back rail.\n\nA pre-show talk with the ensemble\'s musical director runs free for ticket holders in the pavilion lobby, thirty minutes before doors.',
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
    'Golden Hour Acoustic Night is an intimate, seated singer-songwriter evening being recorded live for an upcoming album — the room\'s natural warmth and the audience\'s reaction are part of the recording itself. Expect stripped-back arrangements of familiar songs alongside a few that have never been performed live before tonight.\n\nRiverbend Music Room seats just over 200, so every ticket is close enough to catch the between-song stories that won\'t make the final album cut. The set is performed in one continuous run, roughly 75 minutes, to preserve the live-album pacing.\n\nBecause this is a live recording, talking during songs is discouraged and phone use is limited to brief photos between tracks.',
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
    'Electric Horizon closes out the summer touring season with a stadium-scale synth-pop production built around a 270-degree LED stage wrap, a full live band layered under the synths, and a choreographed light show synced beat-for-beat to every track. This is the tour\'s final arena date before the band heads into the studio.\n\nThe set runs the full discography front to back, from early breakout singles through the latest album, closing with an extended version of the title track complete with a confetti and streamer finale. A support act opens the evening forty-five minutes after doors.\n\nSunset Super Arena offers both reserved bowl seating and a general admission floor — floor access is standing-room and fills quickly after doors open.',
    'Sunset Super Arena',
    '1111 S Figueroa St, Los Angeles, CA 90015',
    34.043,
    -118.2673,
    'America/Los_Angeles',
    '2027-09-20T20:00:00Z',
    standardTiers(40, 80, 260),
  ),
];

const DIACRITIC_MARKS = /[̀-ͯ]/g;

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(DIACRITIC_MARKS, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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
  const slug = slugify(spec.name);
  const imageUrl = `/events/${slug}.jpg`;
  const existing = await repo.findOne({ where: { name: spec.name } });
  if (existing) {
    let changed = false;
    if (!existing.slug) {
      existing.slug = slug;
      changed = true;
    }
    if (!existing.imageUrl) {
      existing.imageUrl = imageUrl;
      changed = true;
    }
    if (existing.description !== spec.description) {
      existing.description = spec.description;
      changed = true;
    }
    if (changed) {
      await repo.save(existing);
      console.log(`  event: backfilled slug/image for "${existing.name}" (${existing.id})`);
    } else {
      console.log(`  event: reused "${existing.name}" (${existing.id})`);
    }
    return existing;
  }
  const created = await repo.save(
    repo.create({
      name: spec.name,
      slug,
      imageUrl,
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
