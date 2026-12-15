import fs from 'node:fs/promises';
import path from 'node:path';

const ALL_ORIGINS = ['VCE', 'TSF', 'ZAG', 'LJU', 'TRS', 'GRZ', 'KLU'];
// Regionalna letališča z direktnimi Ryanair povezavami (javni API brez ključa)
const RYANAIR_ORIGINS = ['TSF', 'VCE', 'TRS', 'ZAG', 'KLU'];

const TARGET_YEAR = Number(process.env.TARGET_YEAR || 2027);
const KIWI_API_KEY = process.env.KIWI_TEQUILA_API_KEY || '';
const SERPAPI_KEY = (process.env.SERPAPI_KEY || '').trim();
// Brezplačni paket ima 250 iskanj na mesec. Vikendi se iščejo vsak dan za vsa 4 letališča,
// enotedenski termini pa izmenično po dve letališči: 6 iskanj na dan (do 186 na mesec).
const SERPAPI_WEEKEND_ORIGINS = ['LJU', 'ZAG', 'TRS', 'GRZ'];
const SERPAPI_WEEK_ROTATION = [
  ['LJU', 'TRS'],
  ['ZAG', 'GRZ']
];

function getSerpApiPlan(todayIso) {
  const dayNumber = Math.floor(Date.parse(todayIso) / 86400000);
  const weekOrigins = SERPAPI_WEEK_ROTATION[dayNumber % SERPAPI_WEEK_ROTATION.length];
  return [
    ...SERPAPI_WEEKEND_ORIGINS.map((origin) => ({ origin, travelDuration: '1', label: 'vikend' })),
    ...weekOrigins.map((origin) => ({ origin, travelDuration: '2', label: 'en teden' }))
  ];
}
// Google včasih vrne kodo mesta namesto letališča
const AIRPORT_ALIASES = { QKL: 'CGN' };
const PUBLIC_OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/price-history.json');
const LEGACY_OUTPUT_PATH = path.resolve(process.cwd(), 'data/price-history.json');

const AIRLINE_NAMES = {
  FR: 'Ryanair',
  W6: 'Wizz Air',
  W4: 'Wizz Air Malta',
  W9: 'Wizz Air UK',
  U2: 'easyJet',
  EC: 'easyJet Europe',
  V7: 'Volotea',
  VY: 'Vueling',
  EW: 'Eurowings',
  HV: 'Transavia',
  TO: 'Transavia France',
  DY: 'Norwegian',
  D8: 'Norwegian',
  BT: 'airBaltic',
  LG: 'Luxair',
  FZ: 'flydubai',
  SN: 'Brussels Airlines',
  LH: 'Lufthansa',
  OS: 'Austrian Airlines',
  LX: 'SWISS',
  OU: 'Croatia Airlines',
  JU: 'Air Serbia',
  KL: 'KLM',
  AF: 'Air France',
  LO: 'LOT Polish Airlines',
  TK: 'Turkish Airlines',
  AZ: 'ITA Airways',
  BA: 'British Airways',
  IB: 'Iberia'
};

function getMonthsForYear(year) {
  return Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    const lastDay = new Date(year, idx + 1, 0).getDate();
    const startIso = `${year}-${mm}-01`;
    const endIso = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;

    // Za povratni let dovolimo povratek do 10 dni v naslednji mesec
    const inboundEndObj = new Date(`${endIso}T00:00:00Z`);
    inboundEndObj.setUTCDate(inboundEndObj.getUTCDate() + 10);
    const inboundEndIso = inboundEndObj.toISOString().slice(0, 10);

    return {
      monthKey: `${year}-${mm}`,
      startIso,
      endIso,
      inboundEndIso,
      kiwiDateFrom: `01/${mm}/${year}`,
      kiwiDateTo: `${String(lastDay).padStart(2, '0')}/${mm}/${year}`
    };
  });
}

async function loadExistingDb() {
  for (const candidate of [PUBLIC_OUTPUT_PATH, LEGACY_OUTPUT_PATH]) {
    try {
      const raw = await fs.readFile(candidate, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        meta: parsed.meta || {},
        routeStats: parsed.routeStats || {},
        snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : []
      };
    } catch {
      // poskusi naslednjo lokacijo
    }
  }
  return { meta: {}, routeStats: {}, snapshots: [] };
}

function buildRyanairBookingUrl(origin, dest, depDate, retDate) {
  const params = new URLSearchParams({
    adults: '1',
    teens: '0',
    children: '0',
    infants: '0',
    dateOut: depDate,
    dateIn: retDate,
    isConnectedFlight: 'false',
    discount: '0',
    isReturn: 'true',
    promoCode: '',
    originIata: origin,
    destinationIata: dest
  });
  return `https://www.ryanair.com/gb/en/trip/flights/select?${params.toString()}`;
}

// 1. BREZPLAČNI JAVNI RYANAIR FAREFINDER API (BREZ API KLJUČA)
async function fetchRyanairPublicMonth(origin, month, todayIso) {
  const params = new URLSearchParams({
    departureAirportIataCode: origin,
    outboundDepartureDateFrom: month.startIso,
    outboundDepartureDateTo: month.endIso,
    inboundDepartureDateFrom: month.startIso,
    inboundDepartureDateTo: month.inboundEndIso,
    durationFrom: '2',
    durationTo: '9',
    currency: 'EUR',
    market: 'en-gb'
  });

  const url = `https://www.ryanair.com/api/farfnd/v4/roundTripFares?${params.toString()}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; RegionalFlightTracker/1.0)'
    }
  });

  if (!res.ok) {
    throw new Error(`Ryanair API HTTP ${res.status}`);
  }

  const json = await res.json();
  const fares = Array.isArray(json?.fares) ? json.fares : [];
  const results = [];

  for (const item of fares) {
    const out = item?.outbound;
    const inb = item?.inbound;
    const totalVal = Number(item?.summary?.price?.value);
    const destCode = out?.arrivalAirport?.iataCode;
    if (!destCode || !Number.isFinite(totalVal) || totalVal <= 0) continue;

    const depDate = (out?.departureDate || '').slice(0, 10);
    const retDate = (inb?.departureDate || depDate).slice(0, 10);
    if (!depDate) continue;

    let durationMinutes = null;
    if (out?.departureDate && out?.arrivalDate) {
      const diffMs =
        new Date(out.arrivalDate).getTime() - new Date(out.departureDate).getTime();
      if (diffMs > 0 && diffMs < 12 * 3600 * 1000) {
        durationMinutes = Math.round(diffMs / 60000);
      }
    }

    const stayDays = Math.max(
      1,
      Number(
        item?.summary?.tripDurationDays ||
          Math.round(
            (new Date(retDate).getTime() - new Date(depDate).getTime()) / 86400000
          ) ||
          4
      )
    );

    results.push({
      date: todayIso,
      origin,
      destination: destCode,
      cityTo: out?.arrivalAirport?.city?.name || out?.arrivalAirport?.name || destCode,
      countryTo: out?.arrivalAirport?.countryName || 'Evropa',
      monthKey: month.monthKey,
      departureDate: depDate,
      returnDate: retDate,
      stayDays,
      price: Math.round(totalVal),
      stops: 0,
      durationMinutes,
      airlines: ['Ryanair'],
      deepLink: buildRyanairBookingUrl(origin, destCode, depDate, retDate),
      provider: 'RYANAIR_LIVE'
    });
  }

  return results;
}

// 2. KIWI.COM TEQUILA API (ZA VSEH 7 LETALIŠČ + TUDI LETE Z 1 POSTANKOM)
async function fetchKiwiMonth(origin, month, todayIso) {
  const params = new URLSearchParams({
    fly_from: origin,
    date_from: month.kiwiDateFrom,
    date_to: month.kiwiDateTo,
    nights_in_dst_from: '2',
    nights_in_dst_to: '9',
    flight_type: 'round',
    one_for_city: '1',
    curr: 'EUR',
    max_stopovers: '1',
    limit: '35',
    sort: 'price'
  });

  const url = `https://api.tequila.kiwi.com/v2/search?${params.toString()}`;
  const res = await fetch(url, {
    headers: { apikey: KIWI_API_KEY }
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kiwi API ${res.status} (${origin} ${month.monthKey}): ${text.slice(0, 140)}`);
  }

  const json = await res.json();
  const deals = Array.isArray(json.data) ? json.data : [];

  return deals.map((deal) => {
    const depDate = deal.local_departure ? deal.local_departure.slice(0, 10) : '';
    const retLeg = Array.isArray(deal.route) ? deal.route.find((r) => r.return === 1) : null;
    const retDate = retLeg?.local_departure ? retLeg.local_departure.slice(0, 10) : depDate;
    const outboundLegs = Array.isArray(deal.route)
      ? deal.route.filter((r) => r.return === 0).length
      : 1;

    const airlines = Array.isArray(deal.airlines)
      ? deal.airlines.map((code) => AIRLINE_NAMES[code] || code)
      : [];

    return {
      date: todayIso,
      origin,
      destination: deal.flyTo,
      cityTo: deal.cityTo || deal.flyTo,
      countryTo: deal.countryTo?.name || 'Evropa',
      monthKey: month.monthKey,
      departureDate: depDate,
      returnDate: retDate,
      stayDays: Number(deal.nightsInDest || 4),
      price: Math.round(Number(deal.price)),
      stops: Math.max(0, outboundLegs - 1),
      durationMinutes: deal?.duration?.departure
        ? Math.round(deal.duration.departure / 60)
        : null,
      airlines,
      deepLink: deal.deep_link || '',
      provider: 'KIWI_LIVE'
    };
  });
}

// Letališča, ki jih aplikacija pozna (IATA_LOCATIONS). Neznano letališče bi se
// na zemljevidu narisalo na napačnem mestu, zato ga ne shranimo.
async function loadKnownDestinations() {
  const source = await fs.readFile(new URL('../src/data/flightEngine.js', import.meta.url), 'utf8');
  const start = source.indexOf('export const IATA_LOCATIONS');
  const block = start < 0 ? '' : source.slice(start).split(/\r?\n};/)[0];
  const codes = new Set([...block.matchAll(/^\s+([A-Z]{3}): \{/gm)].map((m) => m[1]));
  if (codes.size === 0) throw new Error('Seznama IATA_LOCATIONS ni bilo mogoče prebrati.');
  return codes;
}

// 3. SERPAPI – GOOGLE TRAVEL EXPLORE
// En klic vrne najcenejši povratni termin za vsako destinacijo v naslednjih 6 mesecih.
async function fetchSerpApiExplore(origin, travelDuration, todayIso, knownDestinations) {
  const params = new URLSearchParams({
    engine: 'google_travel_explore',
    departure_id: origin,
    travel_duration: travelDuration,
    travel_mode: '1',
    stops: '2',
    currency: 'EUR',
    hl: 'en',
    gl: 'si',
    api_key: SERPAPI_KEY
  });

  const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const reason = String(json.error || 'neznana napaka').replaceAll(SERPAPI_KEY, '***');
    const err = new Error(`SerpApi HTTP ${res.status}: ${reason}`);
    // 401 = napačen ključ, 429 = porabljena iskanja: nadaljevanje nima smisla
    err.shouldStop = res.status === 401 || res.status === 429;
    throw err;
  }

  const results = [];
  for (const item of Array.isArray(json.destinations) ? json.destinations : []) {
    const rawCode = item.destination_airport?.code;
    const destination = AIRPORT_ALIASES[rawCode] || rawCode;
    const price = Math.round(Number(item.flight_price));
    const departureDate = item.start_date || '';
    const returnDate = item.end_date || '';
    const stops = Number(item.number_of_stops) || 0;
    if (!knownDestinations.has(destination) || !(price > 0) || stops > 1) continue;
    if (!departureDate.startsWith(`${TARGET_YEAR}-`) || !returnDate) continue;

    results.push({
      date: todayIso,
      origin,
      destination,
      cityTo: item.name || destination,
      countryTo: item.country || 'Evropa',
      monthKey: departureDate.slice(0, 7),
      departureDate,
      returnDate,
      stayDays: Math.max(
        1,
        Math.round((Date.parse(returnDate) - Date.parse(departureDate)) / 86400000)
      ),
      price,
      stops,
      // Pri letih s postankom Google ne vrača zanesljivega trajanja
      durationMinutes: stops === 0 ? Number(item.flight_duration) || null : null,
      airlines: item.airline ? [item.airline] : [],
      deepLink: '',
      provider: 'GOOGLE_FLIGHTS'
    });
  }
  return results;
}

function rebuildRouteStats(snapshots) {
  const grouped = new Map();

  for (const snap of snapshots) {
    const key = `${snap.origin}_${snap.destination}_${snap.monthKey}`;
    const price = Number(snap.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    if (!grouped.has(key)) {
      grouped.set(key, {
        sum: 0,
        count: 0,
        minPrice: price,
        maxPrice: price,
        bestPriceDate: snap.date || null
      });
    }

    const entry = grouped.get(key);
    entry.sum += price;
    entry.count += 1;
    if (price < entry.minPrice) {
      entry.minPrice = price;
      entry.bestPriceDate = snap.date || entry.bestPriceDate;
    }
    if (price > entry.maxPrice) {
      entry.maxPrice = price;
    }
  }

  const routeStats = {};
  for (const [key, entry] of grouped.entries()) {
    routeStats[key] = {
      avgPrice: Math.round(entry.sum / entry.count),
      minPrice: Math.round(entry.minPrice),
      maxPrice: Math.round(entry.maxPrice),
      sampleCount: entry.count,
      bestPriceDate: entry.bestPriceDate
    };
  }
  return routeStats;
}

async function main() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const db = await loadExistingDb();
  const months = getMonthsForYear(TARGET_YEAR);

  const cutoffDate = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const preservedSnapshots = db.snapshots.filter(
    (s) => s.date !== todayIso && (!s.date || s.date >= cutoffDate)
  );

  const bestTodayMap = new Map();
  const upsertToday = (snap) => {
    const key = `${snap.origin}_${snap.destination}_${snap.monthKey}_${snap.stops}`;
    const prev = bestTodayMap.get(key);
    if (!prev || snap.price < prev.price) {
      bestTodayMap.set(key, snap);
    }
  };

  // A) Javni Ryanair API zajem (vedno deluje brez API ključa!)
  console.log('Zajemam žive Ryanair cene za TSF, VCE, TRS, ZAG, KLU...');
  for (const origin of RYANAIR_ORIGINS) {
    for (const month of months) {
      try {
        const items = await fetchRyanairPublicMonth(origin, month, todayIso);
        items.forEach(upsertToday);
        await new Promise((resolve) => setTimeout(resolve, 120));
      } catch (err) {
        console.warn(`Ryanair opozorilo [${origin} ${month.monthKey}]:`, err.message);
      }
    }
  }

  // B) Kiwi.com Tequila API zajem (če je nastavljen KIWI_TEQUILA_API_KEY)
  if (KIWI_API_KEY) {
    console.log('Zajemam Kiwi.com Tequila ponudbe (vseh 7 letališč + 1 postanek)...');
    for (const origin of ALL_ORIGINS) {
      for (const month of months) {
        try {
          const items = await fetchKiwiMonth(origin, month, todayIso);
          items.forEach(upsertToday);
          await new Promise((resolve) => setTimeout(resolve, 220));
        } catch (err) {
          console.warn(`Kiwi opozorilo [${origin} ${month.monthKey}]:`, err.message);
        }
      }
    }
  } else {
    console.log(
      'Opomba: KIWI_TEQUILA_API_KEY ni nastavljen — Kiwi je preskočen.'
    );
  }

  // C) Google Flights prek SerpApi (če je nastavljen SERPAPI_KEY)
  let serpApiCount = 0;
  if (SERPAPI_KEY) {
    console.log(`Zajemam Google Flights cene za ${SERPAPI_WEEKEND_ORIGINS.join(', ')}...`);
    const knownDestinations = await loadKnownDestinations();
    for (const { origin, travelDuration, label } of getSerpApiPlan(todayIso)) {
      try {
        const items = await fetchSerpApiExplore(
          origin,
          travelDuration,
          todayIso,
          knownDestinations
        );
        items.forEach(upsertToday);
        serpApiCount += items.length;
        console.log(`  ${origin} (${label}): ${items.length} ponudb`);
      } catch (err) {
        console.warn(`SerpApi opozorilo [${origin}, ${label}]:`, err.message);
        if (err.shouldStop) break;
      }
    }
  } else {
    console.log('Opomba: SERPAPI_KEY ni nastavljen — Google Flights je preskočen.');
  }

  const newSnapshots = Array.from(bestTodayMap.values());
  const allSnapshots = [...preservedSnapshots, ...newSnapshots];
  const routeStats = rebuildRouteStats(allSnapshots);

  const serialized = JSON.stringify(
    {
      meta: {
        updatedAt: new Date().toISOString(),
        targetYear: TARGET_YEAR,
        totalSnapshots: allSnapshots.length,
        lastRunAdded: newSnapshots.length,
        sourcesUsed: [
          'RYANAIR_PUBLIC',
          ...(KIWI_API_KEY ? ['KIWI_TEQUILA'] : []),
          ...(serpApiCount > 0 ? ['GOOGLE_FLIGHTS'] : [])
        ]
      },
      routeStats,
      snapshots: allSnapshots
    },
    null,
    2
  );

  for (const outPath of [PUBLIC_OUTPUT_PATH, LEGACY_OUTPUT_PATH]) {
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, serialized, 'utf8');
  }

  console.log(
    `Uspešno shranjeno ${newSnapshots.length} današnjih relacij (skupaj ${allSnapshots.length}) v public/data/price-history.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
