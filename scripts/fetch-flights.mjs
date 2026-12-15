import fs from 'node:fs/promises';
import path from 'node:path';

const ORIGINS = ['VCE', 'TSF', 'ZAG', 'LJU', 'TRS', 'GRZ', 'KLU'];
const TARGET_YEAR = Number(process.env.TARGET_YEAR || 2027);
const KIWI_API_KEY = process.env.KIWI_TEQUILA_API_KEY || '';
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
    return {
      monthKey: `${year}-${mm}`,
      dateFrom: `01/${mm}/${year}`,
      dateTo: `${String(lastDay).padStart(2, '0')}/${mm}/${year}`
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

async function fetchKiwiMonth(origin, month) {
  const params = new URLSearchParams({
    fly_from: origin,
    date_from: month.dateFrom,
    date_to: month.dateTo,
    nights_in_dst_from: '2',
    nights_in_dst_to: '7',
    flight_type: 'round',
    one_for_city: '1',
    curr: 'EUR',
    max_stopovers: '0',
    limit: '20',
    sort: 'price'
  });

  const url = `https://api.tequila.kiwi.com/v2/search?${params.toString()}`;
  const res = await fetch(url, {
    headers: { apikey: KIWI_API_KEY }
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kiwi API ${res.status} (${origin} ${month.monthKey}): ${text.slice(0, 200)}`);
  }

  const json = await res.json();
  return Array.isArray(json.data) ? json.data : [];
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
  if (!KIWI_API_KEY) {
    console.error('Manjka okoljska spremenljivka KIWI_TEQUILA_API_KEY.');
    process.exit(1);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const db = await loadExistingDb();
  const months = getMonthsForYear(TARGET_YEAR);

  // Ohranimo zadnjih 180 dni meritev in preprečimo podvajanje na isti dan
  const cutoffDate = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const preservedSnapshots = db.snapshots.filter(
    (s) => s.date !== todayIso && (!s.date || s.date >= cutoffDate)
  );
  const newSnapshots = [];

  for (const origin of ORIGINS) {
    for (const month of months) {
      try {
        const deals = await fetchKiwiMonth(origin, month);
        for (const deal of deals) {
          const depDate = deal.local_departure ? deal.local_departure.slice(0, 10) : '';
          const retLeg = Array.isArray(deal.route) ? deal.route.find((r) => r.return === 1) : null;
          const retDate = retLeg?.local_departure ? retLeg.local_departure.slice(0, 10) : depDate;

          const airlines = Array.isArray(deal.airlines)
            ? deal.airlines.map((code) => AIRLINE_NAMES[code] || code)
            : [];

          newSnapshots.push({
            date: todayIso,
            origin,
            destination: deal.flyTo,
            cityTo: deal.cityTo || deal.flyTo,
            countryTo: deal.countryTo?.name || 'Evropa',
            monthKey: month.monthKey,
            departureDate: depDate,
            returnDate: retDate,
            stayDays: Number(deal.nightsInDest || 3),
            price: Math.round(Number(deal.price)),
            stops: Math.max(0, (deal.route?.filter((r) => r.return === 0).length || 1) - 1),
            airlines,
            deepLink: deal.deep_link || ''
          });
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      } catch (err) {
        console.warn(`Opozorilo [${origin} ${month.monthKey}]:`, err.message);
      }
    }
  }

  const allSnapshots = [...preservedSnapshots, ...newSnapshots];
  const routeStats = rebuildRouteStats(allSnapshots);

  const serialized = JSON.stringify(
    {
      meta: {
        updatedAt: new Date().toISOString(),
        targetYear: TARGET_YEAR,
        totalSnapshots: allSnapshots.length,
        lastRunAdded: newSnapshots.length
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
    `Shranjeno ${newSnapshots.length} novih meritev (skupaj ${allSnapshots.length}) v public/data/price-history.json in data/price-history.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
