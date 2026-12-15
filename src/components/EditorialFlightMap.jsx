import React, { useState, useMemo } from 'react';
import {
  Compass,
  ExternalLink,
  Maximize2,
  Minimize2,
  MapPin,
  Heart
} from 'lucide-react';
import {
  ORIGIN_AIRPORTS,
  formatShortDateSi
} from '../data/flightEngine';

// Natančni geografski poligoni Evrope v realnih [lon, lat] koordinatah,
// da vsako letališče pade natančno na pravo obalo ali otok.
const EUROPE_GEO_POLYGONS = [
  // Celinska Evropa (Iberija -> Francija -> Beneluks -> Danska -> Baltik -> Balkan -> Grčija -> Italija)
  [
    [-9.5, 37.0], [-9.3, 38.8], [-8.9, 41.9], [-9.3, 43.0], [-7.8, 43.7], [-1.8, 43.4],
    [-1.2, 44.7], [-1.2, 46.2], [-2.5, 47.5], [-4.7, 48.4], [-1.6, 48.7], [-1.9, 49.7],
    [0.2, 49.5], [1.6, 50.9], [3.4, 51.4], [4.3, 52.1], [4.8, 53.0], [7.2, 53.4],
    [8.6, 54.0], [8.2, 55.5], [8.6, 57.1], [10.6, 57.7], [10.5, 55.4], [12.1, 54.5],
    [14.2, 54.0], [16.5, 54.5], [18.7, 54.6], [20.5, 54.8], [21.1, 56.0], [21.8, 57.6],
    [24.2, 57.9], [24.7, 59.4], [28.0, 59.6], [32.0, 59.0], [35.5, 55.0], [35.5, 47.0],
    [31.0, 46.4], [29.7, 45.2], [28.6, 44.2], [27.9, 43.2], [28.0, 42.0], [29.0, 41.2],
    [26.2, 40.4], [26.0, 40.9], [24.4, 40.8], [23.0, 40.5], [22.7, 39.4], [23.9, 38.0],
    [23.2, 37.5], [22.4, 36.5], [21.3, 37.0], [21.6, 38.2], [20.5, 39.2], [19.4, 40.4],
    [19.5, 41.8], [18.1, 42.6], [16.4, 43.5], [15.2, 44.1], [14.5, 45.3], [13.6, 45.5],
    [13.8, 45.8], [13.1, 45.7], [12.3, 45.4], [12.3, 44.5], [13.5, 43.6], [14.4, 42.3],
    [16.1, 41.9], [16.9, 41.1], [18.4, 40.1], [18.0, 39.9], [17.1, 40.5], [16.5, 39.1],
    [15.6, 38.1], [15.9, 38.9], [14.8, 40.6], [14.2, 40.8], [12.9, 41.3], [12.2, 41.8],
    [11.1, 42.4], [10.3, 43.7], [8.9, 44.4], [7.5, 43.8], [6.6, 43.2], [5.4, 43.3],
    [3.5, 43.3], [3.2, 42.4], [2.1, 41.3], [0.8, 40.7], [-0.3, 39.5], [0.1, 38.8],
    [-0.6, 38.2], [-0.9, 37.6], [-2.2, 36.8], [-4.5, 36.7], [-5.6, 36.0], [-6.3, 36.5],
    [-7.4, 37.2]
  ],
  // Velika Britanija
  [
    [-5.7, 50.1], [-5.0, 50.8], [-3.1, 51.4], [-4.9, 51.7], [-4.2, 52.5], [-4.5, 53.3],
    [-3.1, 53.4], [-3.6, 54.7], [-5.0, 55.0], [-5.6, 56.5], [-6.2, 57.5], [-5.0, 58.6],
    [-3.1, 58.6], [-3.8, 57.8], [-1.8, 57.5], [-2.5, 56.2], [-3.2, 56.0], [-1.5, 55.0],
    [-0.4, 54.3], [0.1, 53.5], [1.7, 52.7], [1.4, 51.3], [0.3, 50.8], [-1.4, 50.7],
    [-3.5, 50.3]
  ],
  // Irska
  [
    [-9.9, 51.6], [-10.2, 52.2], [-9.9, 53.5], [-8.4, 55.2], [-6.2, 55.2], [-5.5, 54.4],
    [-6.1, 53.4], [-6.0, 52.9], [-6.4, 52.2], [-8.2, 51.8]
  ],
  // Skandinavija (Norveška + Švedska + Finska)
  [
    [5.1, 61.5], [5.0, 59.0], [7.2, 58.0], [10.4, 59.2], [10.8, 59.9], [11.2, 58.9],
    [12.7, 56.0], [12.9, 55.4], [14.3, 55.4], [16.4, 56.7], [18.2, 59.3], [17.5, 60.8],
    [20.2, 63.6], [23.5, 65.5], [25.0, 65.0], [21.5, 61.5], [22.3, 60.4], [24.9, 60.1],
    [28.5, 60.6], [30.0, 63.5], [16.0, 64.0]
  ],
  // Sicilija
  [
    [12.4, 37.8], [13.3, 38.2], [15.6, 38.3], [15.1, 37.5], [15.3, 37.1], [15.1, 36.7],
    [13.6, 37.2]
  ],
  // Sardinija
  [
    [8.2, 41.1], [9.5, 41.2], [9.7, 40.0], [9.5, 39.1], [8.9, 39.0], [8.4, 39.1], [8.3, 40.5]
  ],
  // Korzika
  [
    [8.6, 42.6], [9.4, 43.0], [9.5, 42.0], [9.2, 41.4], [8.7, 41.8]
  ],
  // Majorka & Baleari
  [
    [2.3, 39.6], [3.2, 39.9], [3.5, 39.7], [3.0, 39.3], [2.5, 39.5]
  ],
  // Malta
  [
    [14.3, 35.95], [14.58, 35.92], [14.55, 35.8], [14.35, 35.82]
  ],
  // Kreta
  [
    [23.5, 35.5], [24.8, 35.4], [26.3, 35.2], [25.8, 35.0], [23.6, 35.2]
  ],
  // Ciper
  [
    [32.3, 35.1], [33.4, 35.35], [34.5, 35.6], [34.0, 34.95], [33.0, 34.6], [32.4, 34.75]
  ],
  // Anatolija / Turčija & Bližnji vzhod
  [
    [26.2, 40.0], [29.0, 41.1], [32.5, 41.8], [36.0, 41.3], [36.5, 36.5], [35.5, 31.0],
    [32.5, 36.1], [30.4, 36.3], [27.4, 37.0], [26.6, 38.5]
  ],
  // Islandija
  [
    [-24.2, 63.8], [-22.6, 64.0], [-21.8, 65.5], [-18.5, 66.2], [-14.0, 65.3],
    [-14.5, 64.2], [-19.0, 63.4], [-22.8, 63.8]
  ],
  // Madeira
  [
    [-17.25, 32.82], [-16.68, 32.75], [-16.75, 32.64], [-17.2, 32.72]
  ],
  // Kanarski otoki (Tenerife, Gran Canaria, Fuerteventura, Lanzarote)
  [
    [-16.9, 28.35], [-16.15, 28.55], [-16.4, 28.0], [-16.85, 28.05]
  ],
  [
    [-15.85, 28.15], [-15.35, 28.12], [-15.4, 27.75], [-15.8, 27.82]
  ],
  [
    [-14.5, 28.05], [-13.82, 28.72], [-13.85, 28.2], [-14.35, 28.02]
  ],
  [
    [-13.88, 29.22], [-13.42, 29.18], [-13.55, 28.85], [-13.85, 28.88]
  ],
  // Maroko & severna Afrika
  [
    [-11.5, 28.5], [-9.8, 31.5], [-7.6, 33.6], [-5.8, 35.8], [-2.2, 35.1],
    [3.0, 36.8], [10.2, 36.9], [11.0, 33.5], [10.0, 27.5], [-11.5, 27.5]
  ]
];

const VIEW_REGIONS = [
  { id: 'europe', label: 'Evropa', viewBox: '240 120 1120 620' },
  { id: 'all', label: ' Vse + Kanarci & Islandija', viewBox: '0 0 1440 820' },
  { id: 'med', label: 'Sredozemlje & otoki', viewBox: '310 420 1040 340' },
  { id: 'alps', label: 'Regija Alpe–Jadran', viewBox: '630 340 430 265' }
];

// Razširjena kartografska projekcija (-24.5°W do 37°E, 27.2°N do 66.2°N)
function projectAtlas(lat, lon) {
  const minLon = -24.5;
  const maxLon = 37.0;
  const minLat = 27.2;
  const maxLat = 66.2;

  const clampedLon = Math.max(minLon, Math.min(maxLon, lon));
  const clampedLat = Math.max(minLat, Math.min(maxLat, lat));

  const x = 45 + ((clampedLon - minLon) / (maxLon - minLon)) * 1350;
  const y = 785 - ((clampedLat - minLat) / (maxLat - minLat)) * 740;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function polygonToSvgPath(coords) {
  return (
    coords
      .map(([lon, lat], idx) => {
        const pt = projectAtlas(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
      })
      .join(' ') + ' Z'
  );
}

function buildEditorialArc(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const lift = Math.min(110, dist * 0.21);
  return `M ${x1} ${y1} Q ${mx} ${my - lift} ${x2} ${y2}`;
}

export default function EditorialFlightMap({
  flights,
  origin,
  setOrigin,
  selectedMonthObj,
  includeTransferCost,
  savedFlights,
  toggleSavedFlight,
  onOpenHistorian,
  onSelectHeroFlight,
  expanded = false,
  onToggleExpand
}) {
  const [hoveredDestCode, setHoveredDestCode] = useState(null);
  const [regionId, setRegionId] = useState('europe');

  const activeRegion = VIEW_REGIONS.find((r) => r.id === regionId) || VIEW_REGIONS[0];

  const landmassPaths = useMemo(
    () => EUROPE_GEO_POLYGONS.map((poly) => polygonToSvgPath(poly)),
    []
  );

  // Združi lete po ciljni destinaciji, da vidimo najnižjo ceno + vsa odhodna letališča, ki letijo tja
  const destinationsGroup = useMemo(() => {
    const grouped = new Map();
    flights.forEach((f) => {
      const existing = grouped.get(f.destination);
      if (!existing) {
        grouped.set(f.destination, {
          bestFlight: f,
          allRoutes: [f]
        });
      } else {
        existing.allRoutes.push(f);
        if (f.effectivePrice < existing.bestFlight.effectivePrice) {
          existing.bestFlight = f;
        }
      }
    });
    // Uredi allRoutes po ceni
    grouped.forEach((entry) => {
      entry.allRoutes.sort((a, b) => a.effectivePrice - b.effectivePrice);
    });
    return Array.from(grouped.values());
  }, [flights]);

  const activeDestEntry = useMemo(() => {
    if (hoveredDestCode) {
      const found = destinationsGroup.find((d) => d.bestFlight.destination === hoveredDestCode);
      if (found) return found;
    }
    return destinationsGroup[0] || null;
  }, [destinationsGroup, hoveredDestCode]);

  const activeFlight = activeDestEntry?.bestFlight || null;

  return (
    <div className="relative w-full rounded-[32px] overflow-hidden border border-[#DFD4BE] bg-[#DCE8F0] shadow-[0_20px_60px_rgba(31,26,21,0.08)]">
      {/* ZGORNJA KARTOGRAFSKA VRSTICA NA ZEMLJEVIDU */}
      <div className="relative z-20 px-5 sm:px-7 py-4 bg-[#FFFDF9]/92 backdrop-blur-md border-b border-[#E5DCC9] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#F4EFE4] border border-[#E2D8C3] flex items-center justify-center text-[#C85A32]">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A7B68] font-bold block">
              ATELJEJSKI ATLAS RELACIJ • {selectedMonthObj.label.toUpperCase()}
            </span>
            <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#1F1A15]">
              Kam vodijo direktni leti ({destinationsGroup.length} destinacij)
            </h2>
          </div>
        </div>

        {/* Regijski približani pogledi (Zoom Presets) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {VIEW_REGIONS.map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => setRegionId(reg.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                regionId === reg.id
                  ? 'bg-[#1F1A15] text-[#FFFDF9] shadow-xs'
                  : 'bg-[#F4EFE4] text-[#5C5042] hover:bg-[#EAE1D0]'
              }`}
            >
              {reg.label}
            </button>
          ))}

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="ml-1 p-2 rounded-full bg-[#F4EFE4] hover:bg-[#EAE1D0] text-[#1F1A15] transition"
              title={expanded ? 'Pomanjšaj zemljevid' : 'Razširi zemljevid'}
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* GLAVNO PLATNO ZEMLJEVIDA + DESNA RAZGLEDNICA IZBRANE SMERI */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12">
        {/* SVG KARTOGRAFSKI ATLAS EVROPE */}
        <div className="relative lg:col-span-8 xl:col-span-9 bg-gradient-to-br from-[#D8E7F0] via-[#CEE0EC] to-[#C3D8E6]">
          <svg
            viewBox={activeRegion.viewBox}
            className={`w-full ${
              expanded ? 'h-[74vh]' : 'h-[54vh] sm:h-[60vh]'
            } object-cover select-none transition-all duration-500`}
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <filter id="landShadow" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#6E879B" floodOpacity="0.22" />
              </filter>
            </defs>

            {/* Nežna kartografska mreža poldnevnikov in vzporednikov */}
            {[-10, 0, 10, 20, 30].map((lon) => {
              const top = projectAtlas(62, lon);
              const bot = projectAtlas(34, lon);
              return (
                <line
                  key={`lon-${lon}`}
                  x1={top.x}
                  y1={top.y}
                  x2={bot.x}
                  y2={bot.y}
                  stroke="#B2C9D9"
                  strokeWidth="0.9"
                  strokeDasharray="4 6"
                />
              );
            })}
            {[38, 45, 52, 59].map((lat) => {
              const left = projectAtlas(lat, -12);
              const right = projectAtlas(lat, 36);
              return (
                <line
                  key={`lat-${lat}`}
                  x1={left.x}
                  y1={left.y}
                  x2={right.x}
                  y2={right.y}
                  stroke="#B2C9D9"
                  strokeWidth="0.9"
                  strokeDasharray="4 6"
                />
              );
            })}

            {/* Kopno Evrope v toplem pergamentnem odtenku */}
            <g filter="url(#landShadow)">
              {landmassPaths.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="#F8F3E8"
                  stroke="#C5B9A2"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              ))}
            </g>

            {/* VSE AKTIVNE SMERI LETOV (KRIVULJE) */}
            <g>
              {destinationsGroup.map(({ bestFlight, allRoutes }) => {
                const isFocused =
                  activeFlight && activeFlight.destination === bestFlight.destination;

                // Če je izbrana posamezna destinacija in "ALL", narišemo VSE povezave iz bližnjih letališč do tega mesta!
                const routesToDraw = isFocused ? allRoutes : [bestFlight];

                return routesToDraw.map((route) => {
                  const origPt = projectAtlas(route.originLat, route.originLon);
                  const destPt = projectAtlas(route.destLat, route.destLon);
                  const arcD = buildEditorialArc(origPt.x, origPt.y, destPt.x, destPt.y);

                  const isBargain =
                    route.dealStats.tier === 'exceptional' || route.dealStats.tier === 'good';

                  const strokeColor = isFocused
                    ? '#C85A32'
                    : isBargain
                    ? '#1E5E4B'
                    : '#8D7F6D';

                  return (
                    <path
                      key={`arc-${route.id}`}
                      d={arcD}
                      fill="none"
                      stroke={strokeColor}
                      strokeOpacity={isFocused ? 0.92 : 0.34}
                      strokeWidth={isFocused ? 2.6 : 1.35}
                      className={isFocused ? 'animate-dash-flow' : ''}
                    />
                  );
                });
              })}
            </g>

            {/* 7 REGIONALNIH ODHODNIH LETALIŠČ (ZLATI/TERAKOTA Žebljički) */}
            {ORIGIN_AIRPORTS.filter((a) => a.code !== 'ALL').map((ap) => {
              const pt = projectAtlas(ap.lat, ap.lon);
              const isSelectedOrigin = origin === ap.code;
              const isActiveInFocusedDest =
                activeDestEntry?.allRoutes.some((r) => r.origin === ap.code) || false;

              return (
                <g
                  key={`orig-${ap.code}`}
                  onClick={() => setOrigin(origin === ap.code ? 'ALL' : ap.code)}
                  className="cursor-pointer"
                >
                  {(isSelectedOrigin || isActiveInFocusedDest) && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="10"
                      fill="rgba(200, 90, 50, 0.18)"
                      stroke="#C85A32"
                      strokeWidth="1.2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelectedOrigin ? 5.5 : 4.2}
                    fill={
                      isSelectedOrigin || origin === 'ALL'
                        ? '#1F1A15'
                        : '#9A8E7E'
                    }
                    stroke="#FFFDF9"
                    strokeWidth="1.8"
                  />
                  {regionId === 'alps' && (
                    <text
                      x={pt.x + 8}
                      y={pt.y + 3}
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#1F1A15"
                    >
                      {ap.code}
                    </text>
                  )}
                </g>
              );
            })}

            {/* CILJNA MESTA Z EDITORIALNIMI ZNAČKAMI CEN */}
            {destinationsGroup.map(({ bestFlight, allRoutes }) => {
              const pt = projectAtlas(bestFlight.destLat, bestFlight.destLon);
              const isFocused =
                activeFlight && activeFlight.destination === bestFlight.destination;
              const isBargain =
                bestFlight.dealStats.tier === 'exceptional' ||
                bestFlight.dealStats.tier === 'good';

              const pinFill = isFocused
                ? '#C85A32'
                : isBargain
                ? '#1E5E4B'
                : '#3D342B';

              const labelText = `${bestFlight.cityName.split(' ')[0]} ${bestFlight.effectivePrice}€`;
              const pillWidth = Math.max(66, labelText.length * 6.4 + 14);

              return (
                <g
                  key={`dest-${bestFlight.destination}`}
                  onMouseEnter={() => {
                    setHoveredDestCode(bestFlight.destination);
                    if (onSelectHeroFlight) onSelectHeroFlight(bestFlight);
                  }}
                  onClick={() => onOpenHistorian(bestFlight)}
                  className="cursor-pointer"
                >
                  {isFocused && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="14"
                      fill="rgba(200, 90, 50, 0.22)"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isFocused ? 6.5 : 4.8}
                    fill={pinFill}
                    stroke="#FFFDF9"
                    strokeWidth="2"
                  />

                  {/* Kartografska etiketa mesta in cene */}
                  <g transform={`translate(${pt.x + 8}, ${pt.y - 12})`}>
                    <rect
                      x="0"
                      y="0"
                      rx="11"
                      width={pillWidth}
                      height="22"
                      fill={isFocused ? '#1F1A15' : '#FFFDF9'}
                      fillOpacity={isFocused ? 0.96 : 0.94}
                      stroke={isFocused ? '#C85A32' : isBargain ? '#1E5E4B' : '#D5C9B3'}
                      strokeWidth={isFocused ? '1.6' : '1.1'}
                    />
                    <text
                      x={pillWidth / 2}
                      y="14.5"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={isFocused ? '#FFFDF9' : isBargain ? '#1E5E4B' : '#1F1A15'}
                    >
                      {labelText}
                    </text>
                    {allRoutes.length > 1 && isFocused && (
                      <title>{`${allRoutes.length} odhodna letališča letijo v ${bestFlight.cityName}`}</title>
                    )}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Spodnja legenda na zemljevidu */}
          <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto inline-flex flex-wrap items-center gap-3 px-4 py-2 rounded-full bg-[#FFFDF9]/92 backdrop-blur-md border border-[#E2D8C3] text-[11px] text-[#4A4035] shadow-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1F1A15]" />7 odhodnih letališč (klikni za filter)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E5E4B]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1E5E4B]" />
                Ugodno pod 12m povprečjem
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#C85A32]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C85A32]" />
                Izbrana smer
              </span>
            </div>
          </div>
        </div>

        {/* DESNA EDITORIALNA KARTICA IZBRANE SMERI NA ZEMLJEVIDU */}
        <div className="lg:col-span-4 xl:col-span-3 bg-[#FFFDF9] border-t lg:border-t-0 lg:border-l border-[#E5DCC9] p-5 sm:p-6 flex flex-col justify-between">
          {activeFlight ? (
            <>
              <div className="space-y-4">
                <div className="relative h-40 w-full rounded-2xl overflow-hidden bg-[#EFE8DA]">
                  <img
                    src={activeFlight.image}
                    alt={activeFlight.cityName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <button
                    type="button"
                    onClick={() => toggleSavedFlight(activeFlight)}
                    className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition ${
                      savedFlights.some((s) => s.id === activeFlight.id)
                        ? 'bg-[#C85A32] text-white'
                        : 'bg-white/85 text-[#1F1A15] hover:bg-white'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        savedFlights.some((s) => s.id === activeFlight.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#F4C095] font-bold">
                      {activeFlight.countryName} • {activeFlight.distanceKm} km
                    </span>
                    <h3 className="font-editorial text-2xl font-semibold leading-tight">
                      {activeFlight.cityName}
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-[#5E5346] leading-relaxed">
                  {activeFlight.tagline}
                </p>

                {/* Seznam vseh bližnjih letališč, ki v tem mesecu letijo v to mesto */}
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-[#8A7B68] font-bold">
                    Odhodna letališča za {activeFlight.cityName} ({activeDestEntry.allRoutes.length})
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {activeDestEntry.allRoutes.map((r, idx) => (
                      <div
                        key={r.id}
                        onClick={() => onOpenHistorian(r)}
                        className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition ${
                          idx === 0
                            ? 'bg-[#F6EFE2] border-[#C85A32]/50 font-semibold'
                            : 'bg-[#FCF9F3] border-[#EAE1D0] hover:border-[#C85A32]/40'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#1F1A15]">
                            iz {r.originCityOnly} ({r.origin})
                          </div>
                          <div className="text-[11px] text-[#7A6E5F]">
                            {formatShortDateSi(r.departureDate)}–{formatShortDateSi(r.returnDate)} • {r.airline}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-editorial text-base font-bold text-[#1E5E4B]">
                            {r.effectivePrice} €
                          </div>
                          {includeTransferCost && (
                            <div className="text-[10px] text-[#8A7B68]">karta {r.price}€</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Historian povzetek */}
                <div className="p-3 rounded-2xl bg-[#F4EFE4] border border-[#E4DBC8] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1E5E4B]">{activeFlight.dealStats.label}</span>
                    <span className="text-[11px] text-[#6E6253]">
                      12m povp.: <strong>{activeFlight.dealStats.seasonalAvg} €</strong>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5E5346] leading-snug">
                    {activeFlight.dealStats.recommendationTitle}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[#EFE8DA] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenHistorian(activeFlight)}
                  className="py-2.5 px-3 rounded-full bg-[#F4EFE4] hover:bg-[#E8DFCE] text-[#1F1A15] text-xs font-bold transition"
                >
                  12m graf cen
                </button>
                <a
                  href={activeFlight.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#C85A32] hover:bg-[#B24B25] text-white text-xs font-bold transition shadow-sm"
                >
                  <span>Rezerviraj</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </>
          ) : (
            <div className="my-auto text-center py-12 space-y-2">
              <MapPin className="w-8 h-8 text-[#C85A32] mx-auto opacity-70" />
              <p className="font-editorial text-lg">Ni prikazanih relacij</p>
              <p className="text-xs text-[#7A6E5F]">Razširi filtre za prikaz letov na zemljevidu.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
