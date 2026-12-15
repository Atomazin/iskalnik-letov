import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Compass,
  ExternalLink,
  Maximize2,
  Minimize2,
  MapPin,
  Heart,
  Plus,
  Minus,
  LocateFixed
} from 'lucide-react';
import {
  ORIGIN_AIRPORTS,
  formatShortDateSi
} from '../data/flightEngine';
import mapGeometry from '../data/mapGeometry.json';

// Hitri pogledi: 'fit' samodejno zajame VSE prikazane destinacije
const VIEW_REGIONS = [
  { id: 'fit', label: 'Vse destinacije' },
  { id: 'europe', label: 'Evropa', bounds: { minLat: 35, maxLat: 60.5, minLon: -10.5, maxLon: 30 } },
  { id: 'med', label: 'Sredozemlje & otoki', bounds: { minLat: 34.3, maxLat: 45.8, minLon: -6, maxLon: 35 } },
  { id: 'atlantic', label: 'Kanarci, Madeira & Islandija', bounds: { minLat: 27.4, maxLat: 66, minLon: -25, maxLon: -1 } },
  { id: 'alps', label: 'Regija Alpe–Jadran', bounds: { minLat: 44.6, maxLat: 47.8, minLon: 11.2, maxLon: 17.2 } }
];

const BASE_VIEW = { x: 0, y: 0, w: 1800, h: 1200 };
const MIN_VIEW_W = 110;
const MAX_VIEW_W = 4600;

// Izračun viewBoxa, ki zajame vse točke in se prilagodi razmerju platna
function fitViewToPoints(points, aspect, pad, labelRoom) {
  if (!points.length) return { ...BASE_VIEW };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  points.forEach((p) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  });
  minX -= pad;
  minY -= pad + 14;
  maxX += pad + labelRoom;
  maxY += pad;
  let w = Math.max(maxX - minX, 220);
  let h = Math.max(maxY - minY, 140);
  const safeAspect = Number.isFinite(aspect) && aspect > 0.3 ? aspect : 1.8;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  if (w / h > safeAspect) h = w / safeAspect;
  else w = h * safeAspect;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

function shortCityName(name) {
  return String(name || '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s*\/.*$/, '')
    .trim();
}

function rectsOverlap(r, list, margin) {
  return list.some(
    (o) =>
      r.x < o.x + o.w + margin &&
      r.x + r.w + margin > o.x &&
      r.y < o.y + o.h + margin &&
      r.y + r.h + margin > o.y
  );
}

// Mercatorjeva projekcija: ohranja oblike držav in ne reže točk na robu (npr. Dubaj, Azori)
const UNITS_PER_DEG = 22;

function mercatorDeg(lat) {
  return (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
}

const TOP_MERCATOR = mercatorDeg(67);

function projectAtlas(lat, lon) {
  const x = (lon + 25) * UNITS_PER_DEG;
  const y = (TOP_MERCATOR - mercatorDeg(lat)) * UNITS_PER_DEG;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function lineToSvgPath(coords) {
  return coords
    .map(([lon, lat], idx) => {
      const pt = projectAtlas(lat, lon);
      return `${idx === 0 ? 'M' : 'L'}${pt.x} ${pt.y}`;
    })
    .join('');
}

// Obrisi kopnega in državne meje (Natural Earth 1:50m, glej scripts/build-map-geometry.mjs)
const LAND_PATH = mapGeometry.land.map((ring) => `${lineToSvgPath(ring)}Z`).join('');
const BORDERS_PATH = mapGeometry.borders.map(lineToSvgPath).join('');

// Stalen element, da ga React med premikanjem zemljevida ne primerja znova
const LANDMASS = (
  <g strokeLinejoin="round">
    <path
      d={LAND_PATH}
      fill="none"
      stroke="#6E879B"
      strokeOpacity="0.16"
      strokeWidth="5"
      vectorEffect="non-scaling-stroke"
    />
    <path
      d={LAND_PATH}
      fill="#F8F3E8"
      fillRule="evenodd"
      stroke="#B5A88F"
      strokeWidth="0.9"
      vectorEffect="non-scaling-stroke"
    />
    <path
      d={BORDERS_PATH}
      fill="none"
      stroke="#CFC3AC"
      strokeWidth="0.8"
      vectorEffect="non-scaling-stroke"
    />
  </g>
);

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
  const [regionId, setRegionId] = useState('fit');
  const [manualView, setManualView] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ w: 1000, h: 560 });
  const [isDragging, setIsDragging] = useState(false);
  const [mapActive, setMapActive] = useState(false);
  const svgRef = useRef(null);
  const vbRef = useRef(null);
  const dragRef = useRef(null);
  const mapActiveRef = useRef(false);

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
        const best = existing.bestFlight;
        // Prava cena ima prednost pred oceno, tudi če je višja
        if (
          f.isEstimate === best.isEstimate
            ? f.effectivePrice < best.effectivePrice
            : best.isEstimate
        ) {
          existing.bestFlight = f;
        }
      }
    });
    // Uredi allRoutes po ceni
    grouped.forEach((entry) => {
      entry.allRoutes.sort(
        (a, b) =>
          Number(Boolean(a.isEstimate)) - Number(Boolean(b.isEstimate)) ||
          a.effectivePrice - b.effectivePrice
      );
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

  // Spremljanje velikosti platna (oznake ostanejo enako velike ne glede na približanje)
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        setCanvasSize({ w: r.width, h: r.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const canvasAspect = canvasSize.w / canvasSize.h;

  // Samodejno prileganje vsem destinacijam + 7 odhodnim letališčem
  const autoFitView = useMemo(() => {
    const pts = destinationsGroup.map(({ bestFlight }) =>
      projectAtlas(bestFlight.destLat, bestFlight.destLon)
    );
    ORIGIN_AIRPORTS.forEach((ap) => {
      if (ap.code !== 'ALL') pts.push(projectAtlas(ap.lat, ap.lon));
    });
    return fitViewToPoints(pts, canvasAspect, 36, 110);
  }, [destinationsGroup, canvasAspect]);

  const presetView = useMemo(() => {
    const reg = VIEW_REGIONS.find((r) => r.id === regionId);
    if (!reg || !reg.bounds) return autoFitView;
    const b = reg.bounds;
    return fitViewToPoints(
      [projectAtlas(b.maxLat, b.minLon), projectAtlas(b.minLat, b.maxLon)],
      canvasAspect,
      0,
      0
    );
  }, [regionId, autoFitView, canvasAspect]);

  const vb = manualView || presetView;
  // število SVG enot na 1 zaslonski piksel
  const pxScale = Math.max(vb.w / canvasSize.w, vb.h / canvasSize.h);

  useEffect(() => {
    vbRef.current = vb;
  });

  const selectRegion = (id) => {
    setRegionId(id);
    setManualView(null);
  };

  const zoomBy = useCallback((factor) => {
    const cur = vbRef.current;
    if (!cur) return;
    const nw = Math.min(MAX_VIEW_W, Math.max(MIN_VIEW_W, cur.w * factor));
    const f = nw / cur.w;
    const cx = cur.x + cur.w / 2;
    const cy = cur.y + cur.h / 2;
    setManualView({ x: cx - (cur.w * f) / 2, y: cy - (cur.h * f) / 2, w: cur.w * f, h: cur.h * f });
  }, []);

  // Približevanje s koleščkom (ko je zemljevid aktiven ali s Ctrl/⌘)
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!mapActiveRef.current && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const cur = vbRef.current;
      if (!cur) return;
      const rect = el.getBoundingClientRect();
      const scale = Math.max(cur.w / rect.width, cur.h / rect.height);
      const offX = (rect.width - cur.w / scale) / 2;
      const offY = (rect.height - cur.h / scale) / 2;
      const px = cur.x + (e.clientX - rect.left - offX) * scale;
      const py = cur.y + (e.clientY - rect.top - offY) * scale;
      const factor = e.deltaY > 0 ? 1.18 : 1 / 1.18;
      const nw = Math.min(MAX_VIEW_W, Math.max(MIN_VIEW_W, cur.w * factor));
      const f = nw / cur.w;
      setManualView({
        x: px - (px - cur.x) * f,
        y: py - (py - cur.y) * f,
        w: cur.w * f,
        h: cur.h * f
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    mapActiveRef.current = true;
    setMapActive(true);
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      start: vbRef.current || vb,
      moved: false,
      id: e.pointerId
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(d.id);
      } catch {
        // brskalnik ne podpira zajema kazalca
      }
    }
    const rect = svgRef.current.getBoundingClientRect();
    const scale = Math.max(d.start.w / rect.width, d.start.h / rect.height);
    setManualView({ ...d.start, x: d.start.x - dx * scale, y: d.start.y - dy * scale });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  // Pametna razporeditev oznak brez prekrivanja (najcenejše in izbrana imajo prednost)
  const labelLayout = useMemo(() => {
    const k = pxScale;
    const layout = new Map();
    const obstacles = [];
    const dotR = 6 * k;
    destinationsGroup.forEach(({ bestFlight }) => {
      const p = projectAtlas(bestFlight.destLat, bestFlight.destLon);
      obstacles.push({ x: p.x - dotR, y: p.y - dotR, w: dotR * 2, h: dotR * 2 });
    });
    ORIGIN_AIRPORTS.forEach((ap) => {
      if (ap.code === 'ALL') return;
      const p = projectAtlas(ap.lat, ap.lon);
      const codeRoom = k < 0.6 ? 26 * k : 0;
      obstacles.push({ x: p.x - dotR, y: p.y - dotR, w: dotR * 2 + codeRoom, h: dotR * 2 });
    });

    const ordered = [...destinationsGroup].sort(
      (a, b) =>
        Number(Boolean(a.bestFlight.isEstimate)) - Number(Boolean(b.bestFlight.isEstimate)) ||
        a.bestFlight.effectivePrice - b.bestFlight.effectivePrice
    );

    const placed = [];
    ordered.forEach(({ bestFlight }) => {
      const code = bestFlight.destination;
      const p = projectAtlas(bestFlight.destLat, bestFlight.destLon);
      const text = `${shortCityName(bestFlight.cityName)} ${bestFlight.isEstimate ? '~' : ''}${bestFlight.effectivePrice}€`;
      const w = (text.length * 6.3 + 18) * k;
      const h = 21 * k;
      const g = 8 * k;
      const candidates = [
        [g, -h / 2],
        [-g - w, -h / 2],
        [-w / 2, -h - g],
        [-w / 2, g],
        [g, -h - g / 2],
        [g, g / 2],
        [-g - w, -h - g / 2],
        [-g - w, g / 2]
      ];
      let chosen = null;
      for (const [dx, dy] of candidates) {
        const r = { x: p.x + dx, y: p.y + dy, w, h };
        const inside =
          r.x >= vb.x && r.y >= vb.y && r.x + r.w <= vb.x + vb.w && r.y + r.h <= vb.y + vb.h;
        if (!inside) continue;
        if (rectsOverlap(r, placed, 2 * k) || rectsOverlap(r, obstacles, 0)) continue;
        chosen = r;
        break;
      }
      if (chosen) placed.push(chosen);
      // Skrita oznaka dobi rezervno mesto, ki se uporabi, ko je destinacija izbrana
      const fallbackX = p.x + g + w > vb.x + vb.w ? p.x - g - w : p.x + g;
      const rect = chosen || { x: fallbackX, y: p.y - h / 2, w, h };
      layout.set(code, { ...rect, text, visible: Boolean(chosen) });
    });
    return layout;
  }, [destinationsGroup, pxScale, vb]);

  const hiddenLabelsCount = useMemo(() => {
    let n = 0;
    destinationsGroup.forEach(({ bestFlight }) => {
      const p = projectAtlas(bestFlight.destLat, bestFlight.destLon);
      const inView =
        p.x >= vb.x && p.x <= vb.x + vb.w && p.y >= vb.y && p.y <= vb.y + vb.h;
      if (inView && !labelLayout.get(bestFlight.destination)?.visible) n += 1;
    });
    return n;
  }, [destinationsGroup, labelLayout, vb]);

  const renderPin = ({ bestFlight, allRoutes }, isFocused) => {
    const code = bestFlight.destination;
    const pt = projectAtlas(bestFlight.destLat, bestFlight.destLon);
    const label = labelLayout.get(code);
    const isBargain =
      bestFlight.dealStats.tier === 'exceptional' || bestFlight.dealStats.tier === 'good';
    const pinFill = isFocused ? '#C85A32' : isBargain ? '#1E5E4B' : '#3D342B';

    return (
      <>
        {isFocused && (
          <circle cx={pt.x} cy={pt.y} r={13 * pxScale} fill="rgba(200, 90, 50, 0.22)" />
        )}
        {/* Nevidna večja površina za lažji klik */}
        {!isFocused && <circle cx={pt.x} cy={pt.y} r={9 * pxScale} fill="transparent" />}
        <circle
          cx={pt.x}
          cy={pt.y}
          r={(isFocused ? 6 : 4.2) * pxScale}
          fill={pinFill}
          stroke="#FFFDF9"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
        {label && (label.visible || isFocused) && (
          <g>
            <rect
              x={label.x}
              y={label.y}
              rx={label.h / 2}
              width={label.w}
              height={label.h}
              fill={isFocused ? '#1F1A15' : '#FFFDF9'}
              fillOpacity="0.96"
              stroke={isFocused ? '#C85A32' : isBargain ? '#1E5E4B' : '#D5C9B3'}
              strokeWidth={isFocused ? '1.6' : '1.1'}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={label.x + label.w / 2}
              y={label.y + 14.2 * pxScale}
              textAnchor="middle"
              fontSize={10.5 * pxScale}
              fontWeight="700"
              fill={isFocused ? '#FFFDF9' : isBargain ? '#1E5E4B' : '#1F1A15'}
            >
              {label.text}
            </text>
          </g>
        )}
        <title>
          {`${bestFlight.cityName} – ${bestFlight.isEstimate ? 'ocena ~' : ''}${bestFlight.effectivePrice} € (odhodna letališča: ${allRoutes.length})`}
        </title>
      </>
    );
  };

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
              Kam vodijo leti ({destinationsGroup.length} destinacij)
            </h2>
          </div>
        </div>

        {/* Regijski približani pogledi (Zoom Presets) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {VIEW_REGIONS.map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => selectRegion(reg.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                regionId === reg.id && !manualView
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
            ref={svgRef}
            viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
            className={`w-full ${
              expanded ? 'h-[78vh]' : 'h-[58vh] sm:h-[66vh]'
            } select-none touch-pan-y ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            preserveAspectRatio="xMidYMid meet"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onMouseLeave={() => {
              mapActiveRef.current = false;
              setMapActive(false);
            }}
          >
            {/* Nežna kartografska mreža poldnevnikov in vzporednikov */}
            {[-40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60, 70].map((lon) => {
              const top = projectAtlas(76, lon);
              const bot = projectAtlas(5, lon);
              return (
                <line
                  key={`lon-${lon}`}
                  x1={top.x}
                  y1={top.y}
                  x2={bot.x}
                  y2={bot.y}
                  stroke="#B2C9D9"
                  strokeWidth="0.9"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="4 6"
                />
              );
            })}
            {[10, 20, 30, 40, 50, 60, 70].map((lat) => {
              const left = projectAtlas(lat, -60);
              const right = projectAtlas(lat, 85);
              return (
                <line
                  key={`lat-${lat}`}
                  x1={left.x}
                  y1={left.y}
                  x2={right.x}
                  y2={right.y}
                  stroke="#B2C9D9"
                  strokeWidth="0.9"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="4 6"
                />
              );
            })}

            {/* Kopno Evrope v toplem pergamentnem odtenku */}
            {LANDMASS}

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
                      strokeWidth={isFocused ? 2.6 : 1.3}
                      vectorEffect="non-scaling-stroke"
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
                      r={10 * pxScale}
                      fill="rgba(200, 90, 50, 0.18)"
                      stroke="#C85A32"
                      strokeWidth="1.2"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={(isSelectedOrigin ? 5.5 : 4.2) * pxScale}
                    fill={
                      isSelectedOrigin || origin === 'ALL'
                        ? '#1F1A15'
                        : '#9A8E7E'
                    }
                    stroke="#FFFDF9"
                    strokeWidth="1.8"
                    vectorEffect="non-scaling-stroke"
                  />
                  {pxScale < 0.6 && (
                    <text
                      x={pt.x + 8 * pxScale}
                      y={pt.y + 3.5 * pxScale}
                      fontSize={10 * pxScale}
                      fontWeight="800"
                      fill="#1F1A15"
                    >
                      {ap.code}
                    </text>
                  )}
                </g>
              );
            })}

            {/* CILJNA MESTA Z EDITORIALNIMI ZNAČKAMI CEN */}
            {destinationsGroup.map((entry) => (
              <g
                key={`dest-${entry.bestFlight.destination}`}
                data-dest={entry.bestFlight.destination}
                onMouseEnter={() => {
                  if (dragRef.current?.moved) return;
                  setHoveredDestCode(entry.bestFlight.destination);
                  if (onSelectHeroFlight) onSelectHeroFlight(entry.bestFlight);
                }}
                onClick={() => onOpenHistorian(entry.bestFlight)}
                className="cursor-pointer"
              >
                {renderPin(entry, false)}
              </g>
            ))}

            {/* Izbrana destinacija je vedno narisana na vrhu */}
            {activeDestEntry && (
              <g className="pointer-events-none">{renderPin(activeDestEntry, true)}</g>
            )}
          </svg>

          {/* Gumbi za povečavo */}
          <div className="absolute top-3.5 right-3.5 flex flex-col rounded-2xl overflow-hidden bg-[#FFFDF9]/95 border border-[#E2D8C3] shadow-sm">
            <button
              type="button"
              onClick={() => zoomBy(1 / 1.5)}
              aria-label="Približaj"
              title="Približaj"
              className="w-9 h-9 flex items-center justify-center text-[#1F1A15] hover:bg-[#F4EFE4] transition"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomBy(1.5)}
              aria-label="Oddalji"
              title="Oddalji"
              className="w-9 h-9 flex items-center justify-center text-[#1F1A15] hover:bg-[#F4EFE4] transition border-t border-[#E2D8C3]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => selectRegion('fit')}
              aria-label="Pokaži vse destinacije"
              title="Pokaži vse destinacije"
              className="w-9 h-9 flex items-center justify-center text-[#1F1A15] hover:bg-[#F4EFE4] transition border-t border-[#E2D8C3]"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          </div>

          {/* Legenda pod zemljevidom, da ne prekriva destinacij */}
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 rounded-2xl bg-[#FFFDF9]/92 backdrop-blur-md border border-[#E2D8C3] text-[11px] text-[#4A4035] shadow-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1F1A15]" />7 odhodnih letališč (klikni za filter)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E5E4B]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1E5E4B]" />
                Ugodno glede na povprečje
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#C85A32]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C85A32]" />
                Izbrana smer
              </span>
              <span className="font-semibold">~ ocena, ni prava ponudba</span>
            </div>
            <span className="text-[11px] text-[#4A4035]">
              {hiddenLabelsCount > 0 && `Skritih oznak: ${hiddenLabelsCount} – približaj za prikaz. `}
              {!mapActive && 'Klikni zemljevid za povečavo s koleščkom.'}
            </span>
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
                            {r.isEstimate ? '~' : ''}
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
                      {activeFlight.dealStats.isMeasuredAvg ? 'Povp.' : 'Ocenjeno povp.'}: <strong>{activeFlight.dealStats.seasonalAvg} €</strong>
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
                  <span>{activeFlight.isEstimate ? 'Preveri' : 'Rezerviraj'}</span>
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
