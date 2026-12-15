import React, { useState, useMemo, useRef } from 'react';
import {
  Compass,
  Sparkles,
  ExternalLink,
  Car,
  Heart,
  Calendar,
  Search,
  Database,
  History,
  Shuffle,
  Map as MapIcon,
  LayoutGrid,
  Plane,
  ArrowRight,
  Briefcase,
  Play,
  Clock,
  X
} from 'lucide-react';
import {
  ORIGIN_AIRPORTS,
  TRAVEL_VIBES,
  ALL_MONTHS_KEY,
  formatShortDateSi,
  formatDurationMinutes
} from '../data/flightEngine';
import EditorialFlightMap from '../components/EditorialFlightMap';

// Ocene imajo pred zneskom znak ~, da jih ni mogoče zamenjati s pravo ceno
const formatPrice = (flight) => `${flight.isEstimate ? '~' : ''}${flight.effectivePrice} €`;

const formatSaving = (stats) =>
  `${Math.abs(stats.diffPct)} % manj kot ${stats.isMeasuredAvg ? '' : 'ocenjeno '}povprečje`;

function PerforatedEditorialCard({
  flight,
  includeTransferCost,
  isSaved,
  onToggleSave,
  onOpenHistorian,
  onFeatureInHero
}) {
  const isBargain =
    flight.dealStats.tier === 'exceptional' || flight.dealStats.tier === 'good';

  return (
    <article
      onClick={() => onOpenHistorian(flight)}
      onMouseEnter={() => onFeatureInHero(flight)}
      className="group relative bg-[#FFFDF9] rounded-[28px] overflow-hidden border border-[#E6DEC8] hover:border-[#C85A32] shadow-[0_12px_36px_rgba(28,22,16,0.06)] hover:shadow-[0_24px_60px_rgba(180,82,48,0.15)] transition-all duration-500 cursor-pointer flex flex-col justify-between"
    >
      {/* Fotografska glava kartice */}
      <div>
        <div className="relative h-56 w-full overflow-hidden bg-[#E9E2D4]">
          <img
            src={flight.image}
            alt={flight.cityName}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18130E]/88 via-[#18130E]/22 to-transparent" />

          {/* Zgornji znački (Prihranek + V ŽIVO + Srček) */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide backdrop-blur-md ${
                  flight.dealStats.diffPct <= -15
                    ? 'bg-[#1E5E4B]/95 text-white'
                    : isBargain
                    ? 'bg-[#FFFDF9]/95 text-[#1E5E4B]'
                    : 'bg-[#18130E]/75 text-[#F7F2E8]'
                }`}
              >
                {flight.dealStats.diffPct < 0
                  ? formatSaving(flight.dealStats)
                  : flight.dealStats.label}
              </span>

              {flight.isLivePrice && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/90 text-white backdrop-blur-md">
                  V živo
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(flight);
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition shrink-0 ${
                isSaved
                  ? 'bg-[#C85A32] text-white shadow-md'
                  : 'bg-[#FFFDF9]/85 text-[#2C241D] hover:bg-white'
              }`}
              title="Shrani v Moj kovček"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Naslov mesta čez fotografijo */}
          <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#F2DEC9] font-semibold">
                {flight.countryName}
              </p>
              <h3 className="font-editorial text-2xl sm:text-[26px] font-semibold leading-tight">
                {flight.cityName}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <div className="font-editorial text-3xl font-bold text-white leading-none">
                {formatPrice(flight)}
              </div>
              <div className="text-[10px] text-[#E6DEC8] mt-1">
                {flight.isEstimate
                  ? 'ocena, ni ponudba'
                  : includeTransferCost
                  ? 'let + pot iz LJ'
                  : 'povratna karta'}
              </div>
            </div>
          </div>
        </div>

        {/* Editorial opis & meta podatki leta */}
        <div className="px-5 pt-4 pb-3 space-y-3">
          <p className="text-xs text-[#5E5346] leading-relaxed line-clamp-2">
            {flight.tagline}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#4A4035]">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5EFE4] font-semibold">
              <Calendar className="w-3 h-3 text-[#C85A32]" />
              {formatShortDateSi(flight.departureDate)}–{formatShortDateSi(flight.returnDate)} ({flight.stayDays} dni)
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${
                flight.stops === 0
                  ? 'bg-[#E9F5F0] text-[#1E5E4B]'
                  : 'bg-[#F8EFE2] text-[#8A4F26]'
              }`}
            >
              <Clock className="w-3 h-3" />
              {flight.stops === 0 ? 'Direktni let' : `${flight.stops} postanek`}
              {flight.durationMinutes ? ` • ${formatDurationMinutes(flight.durationMinutes)}` : ''}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#6E6253]">
            <span className="inline-flex items-center gap-1">
              <Car className="w-3 h-3 text-[#2E6F5E]" />
              {flight.origin === 'LJU'
                ? 'Brnik – Ljubljana (25 min)'
                : `${flight.originCityOnly} (${Math.round((flight.driveMinsFromLju / 60) * 10) / 10} h iz LJ)`}
            </span>
            <span className="font-medium text-[#8A7B68]">{flight.flightMonthName}</span>
          </div>

          {includeTransferCost && (
            <div className="px-3 py-2 rounded-xl bg-[#F6EFE2] border border-[#E5D9C3] flex items-center justify-between text-[11px] text-[#4A4035]">
              <span>
                Karta <strong>{flight.price} €</strong> + prevoz/gorivo{' '}
                <strong>~{flight.transferCostEur} €</strong>
              </span>
              <span className="font-bold text-[#1E5E4B]">= {flight.totalDoorToDoorPrice} €</span>
            </div>
          )}
        </div>
      </div>

      {/* PERFORIRANI SPODNJI ODREZEK VOZOVNICE */}
      <div className="relative pt-2">
        <div className="relative flex items-center justify-between">
          <span className="w-4 h-4 rounded-full bg-[#F6F1E7] border-r border-[#E6DEC8] -ml-2" />
          <div className="flex-1 border-t-2 border-dashed border-[#DFD5C0] mx-1" />
          <span className="w-4 h-4 rounded-full bg-[#F6F1E7] border-l border-[#E6DEC8] -mr-2" />
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-2 bg-[#FCF8F1]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold tracking-wider text-[#1F1A15]">
              {flight.origin}
            </span>
            <Plane className="w-3.5 h-3.5 text-[#C85A32] shrink-0" />
            <span className="text-xs font-extrabold tracking-wider text-[#1F1A15]">
              {flight.destination}
            </span>
            <span className="text-[11px] text-[#7A6E5F] truncate">• {flight.airline}</span>
          </div>

          <a
            href={flight.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1F1A15] hover:bg-[#C85A32] text-[#FFFDF9] text-xs font-semibold transition-colors shrink-0"
          >
            <span>Preveri</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );
}

export default function ThemeAdriaticAtelier({ engine }) {
  const {
    origin,
    setOrigin,
    selectedMonthKey,
    setSelectedMonthKey,
    selectedMonthObj,
    monthlyOverview,
    durationPreset,
    setDurationPreset,
    maxPrice,
    setMaxPrice,
    nonStopOnly,
    setNonStopOnly,
    selectedVibe,
    setSelectedVibe,
    includeTransferCost,
    setIncludeTransferCost,
    dealTierFilter,
    setDealTierFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    flights,
    summaryStats,
    activeSourceLabel,
    setApiModalOpen,
    setHistoryModalOpen,
    setSelectedFlightForHistory,
    autoScanRunning,
    autoScanProgress,
    runFullYearAutoScan,
    savedFlights,
    toggleSavedFlight,
    errorMsg,
    infoBanner,
    setInfoBanner
  } = engine;

  const [featuredFlightId, setFeaturedFlightId] = useState(null);
  const [suitcaseOpen, setSuitcaseOpen] = useState(false);
  const [layoutView, setLayoutView] = useState('both');
  const mapSectionRef = useRef(null);

  const realFlights = useMemo(() => flights.filter((f) => !f.isEstimate), [flights]);
  // Povprečja so večinoma še ocenjena, zato o vrstnem redu odloča najnižja prava cena
  const topShowcaseFlights = useMemo(
    () => [...realFlights].sort((a, b) => a.effectivePrice - b.effectivePrice).slice(0, 5),
    [realFlights]
  );

  const allYearMinPrice = useMemo(() => {
    if (!monthlyOverview || monthlyOverview.length === 0) return 24;
    const real = monthlyOverview.filter((m) => !m.isEstimate);
    return Math.min(...(real.length > 0 ? real : monthlyOverview).map((m) => m.minPrice));
  }, [monthlyOverview]);

  const heroFlight = useMemo(() => {
    if (featuredFlightId) {
      const found = flights.find((f) => f.id === featuredFlightId);
      if (found) return found;
    }
    return topShowcaseFlights[0] || flights[0] || null;
  }, [flights, featuredFlightId, topShowcaseFlights]);

  const triggerSurpriseEscape = () => {
    const candidates = realFlights.length > 0 ? realFlights : flights;
    if (candidates.length === 0) return;
    const pool = candidates.slice(0, 14);
    const randomPick = pool[Math.floor(Math.random() * pool.length)];
    if (randomPick) {
      setFeaturedFlightId(randomPick.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToMap = () => {
    if (layoutView === 'cards') {
      setLayoutView('both');
    }
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="min-h-screen w-full bg-[#F6F1E7] text-[#1F1A15] font-jakarta selection:bg-[#C85A32] selection:text-white">
      {/* =================================================================== */}
      {/* CELOZASLONSKA FOTOGRAFSKA KULISA (100VW FULL-BLEED EDITORIAL HERO)  */}
      {/* =================================================================== */}
      <section className="relative w-full min-h-[88vh] flex flex-col justify-between overflow-hidden bg-[#18130E] text-white">
        {heroFlight && (
          <img
            key={heroFlight.image + heroFlight.destination}
            src={heroFlight.image}
            alt={heroFlight.cityName}
            className="absolute inset-0 w-full h-full object-cover scale-102 transition-all duration-1000 opacity-75"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#140F0B]/70 via-[#140F0B]/35 to-[#140F0B]/92" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#140F0B]/80 via-transparent to-[#140F0B]/45" />

        {/* ZGORNJA REVIJALNA NAVIGACIJA */}
        <header className="relative z-20 w-full px-5 sm:px-10 lg:px-16 pt-6 pb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FFFDF9]/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
              <Compass className="w-5 h-5 text-[#F4C095]" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#F4C095] font-semibold block">
                REGIONALNI ISKALNIK LETOV • 7 LETALIŠČ ALPE–JADRAN
              </span>
              <span className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-white">
                Adriatic <span className="font-medium text-[#F4C095]">Atelier</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={jumpToMap}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4C095] hover:bg-[#F7CFAF] text-[#1F1A15] text-xs font-bold shadow-md transition"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Zemljevid poletov</span>
            </button>

            <button
              type="button"
              onClick={triggerSurpriseEscape}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-xs font-semibold text-white transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#F4C095]" />
              <span>Preseneti me</span>
            </button>

            <button
              type="button"
              onClick={runFullYearAutoScan}
              disabled={autoScanRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-xs font-semibold text-white transition"
            >
              <Play className="w-3.5 h-3.5 text-[#A7F3D0]" />
              <span>
                {autoScanRunning
                  ? `Skeniram ${autoScanProgress.current}/12`
                  : '12-mesečni sken'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSuitcaseOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-xs font-semibold text-white transition"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#F4C095]" />
              <span>Moj kovček ({savedFlights.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs text-white"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Zgodovina</span>
            </button>

            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C85A32] hover:bg-[#B24B25] text-white text-xs font-semibold shadow-lg transition"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{activeSourceLabel}</span>
            </button>
          </div>
        </header>

        {(errorMsg || infoBanner) && (
          <div className="relative z-30 mx-5 sm:mx-10 lg:mx-16 px-4 py-2.5 rounded-2xl bg-[#FFFDF9]/95 text-[#1F1A15] flex items-center justify-between text-xs shadow-lg">
            <span>{errorMsg || infoBanner}</span>
            <button type="button" onClick={() => setInfoBanner(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* OSREDNJA EDITORIALNA ZGODBA IZPOSTAVLJENEGA POBEGA */}
        <div className="relative z-10 w-full px-5 sm:px-10 lg:px-16 my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-5">
            {heroFlight ? (
              <>
                <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#F4C095]" />
                  <span>
                    {heroFlight.isEstimate
                      ? `Ideja za pobeg (${heroFlight.flightMonthName} 2027)`
                      : selectedMonthKey === ALL_MONTHS_KEY
                      ? `Top kupčija (${heroFlight.flightMonthName} 2027)`
                      : `Izpostavljen pobeg za ${selectedMonthObj.label}`}
                  </span>
                  <span className="opacity-50">•</span>
                  <span className="text-[#A7F3D0] font-semibold">
                    {heroFlight.dealStats.diffPct < 0
                      ? formatSaving(heroFlight.dealStats)
                      : heroFlight.dealStats.label}
                  </span>
                  {heroFlight.isLivePrice && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/80 text-[10px] font-bold uppercase">
                      Živa cena
                    </span>
                  )}
                </div>

                <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.06] tracking-tight text-white">
                  {heroFlight.cityName},{' '}
                  <span className="font-medium text-[#F4C095]">{heroFlight.countryName}</span>
                </h1>

                <p className="text-base sm:text-lg text-[#EFE7DA] max-w-2xl leading-relaxed">
                  {heroFlight.tagline}.{' '}
                  {heroFlight.stops === 0 ? 'Direktni povratni polet' : 'Povratni polet z 1 postankom'}{' '}
                  iz letališča <strong className="text-white">{heroFlight.originName}</strong> za{' '}
                  <strong className="text-white">{heroFlight.stayDays} dni</strong> z družbo{' '}
                  {heroFlight.airline}.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <a
                    href={heroFlight.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#C85A32] hover:bg-[#D9653B] text-white font-semibold text-sm shadow-xl transition"
                  >
                    <span>
                      {heroFlight.isEstimate ? 'Preveri pravo ceno, ocena' : 'Rezerviraj za'}{' '}
                      {formatPrice(heroFlight)} {includeTransferCost ? '(s prevozom)' : 'povratno'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setSelectedFlightForHistory(heroFlight)}
                    className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-semibold text-sm transition"
                  >
                    <span>Kdaj kupiti? (12-mesečni Historian)</span>
                  </button>

                  <button
                    type="button"
                    onClick={jumpToMap}
                    className="inline-flex items-center gap-2 px-5 py-4 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md border border-white/20 text-[#F4C095] font-semibold text-sm transition"
                  >
                    <MapIcon className="w-4 h-4" />
                    <span>Poglej na zemljevidu</span>
                  </button>
                </div>
              </>
            ) : (
              <h1 className="font-editorial text-4xl sm:text-6xl text-white">
                Raziskuj evropske pobege iz 7 bližnjih letališč
              </h1>
            )}
          </div>

          {/* DESNI MINI FILMSKI TRAK: TOP 5 PONUDB */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#E6DEC8] font-semibold">
              Top 5 najnižjih pravih cen — premakni miško za predogled
            </div>
            <div className="space-y-2">
              {topShowcaseFlights.length === 0 && (
                <div className="px-4 py-3 rounded-2xl bg-black/35 border border-white/15 text-sm text-white/85">
                  Za ta izbor še ni pravih cen. Spodaj so prikazane samo ocene.
                </div>
              )}
              {topShowcaseFlights.map((f, idx) => {
                const active = heroFlight?.id === f.id;
                return (
                  <div
                    key={f.id}
                    onMouseEnter={() => setFeaturedFlightId(f.id)}
                    onClick={() => setSelectedFlightForHistory(f)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl backdrop-blur-md border cursor-pointer transition-all ${
                      active
                        ? 'bg-[#FFFDF9] text-[#1F1A15] border-white shadow-xl translate-x-1'
                        : 'bg-black/35 hover:bg-black/50 text-white border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-editorial not-italic font-bold text-sm w-5 ${
                          active ? 'text-[#C85A32]' : 'text-[#F4C095]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div className="truncate">
                        <div className="font-bold text-sm truncate">{f.cityName}</div>
                        <div
                          className={`text-[11px] truncate ${
                            active ? 'text-[#6D6051]' : 'text-white/70'
                          }`}
                        >
                          iz {f.originCityOnly} • {formatShortDateSi(f.departureDate)} ({f.stayDays} dni •{' '}
                          {f.stops === 0 ? 'direktno' : '1 postanek'})
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {f.dealStats.isMeasuredAvg && f.dealStats.diffPct < 0 && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            active
                              ? 'bg-[#E3F3EC] text-[#1E5E4B]'
                              : 'bg-emerald-500/25 text-emerald-200'
                          }`}
                        >
                          {f.dealStats.diffPct} %
                        </span>
                      )}
                      <span className="font-editorial text-xl font-bold">
                        {f.effectivePrice} €
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* SPODNJI INTEGRIRANI TRAK: VZDUŠJE POTOVANJA & STIKALO PREVOZA */}
        <div className="relative z-20 w-full px-5 sm:px-10 lg:px-16 py-5 bg-black/45 backdrop-blur-xl border-t border-white/15">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {TRAVEL_VIBES.map((v) => {
                const active = selectedVibe === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVibe(v.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      active
                        ? 'bg-[#F4C095] text-[#1F1A15] shadow-md'
                        : 'bg-white/10 text-white/85 hover:bg-white/20'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIncludeTransferCost((v) => !v)}
              className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                includeTransferCost
                  ? 'bg-[#1E5E4B] border-[#389E7F] text-white shadow-lg'
                  : 'bg-white/10 border-white/25 text-white/90 hover:bg-white/20'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>Realni strošek s potjo iz Ljubljane</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  includeTransferCost ? 'bg-white text-[#1E5E4B]' : 'bg-white/15 text-white'
                }`}
              >
                {includeTransferCost ? 'VKLOPLJENO' : 'SAMO LET'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* CELOZASLONSKI TRAK: "VSI MESECI (TOP KUPČIJE)" + 12 MESECEV         */}
      {/* =================================================================== */}
      <section className="w-full bg-[#EFE8DA] border-b border-[#DFD5C0] px-5 sm:px-10 lg:px-16 py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs uppercase tracking-[0.2em] text-[#6E6253] font-bold">
            Kdaj potovati? — izberi »Vsi meseci« za top kupčije čez celo leto ali posamezen mesec
          </span>
          <div className="flex items-center gap-4 text-xs text-[#6E6253]">
            {summaryStats.liveCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[#1E5E4B] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {summaryStats.liveCount} živih cen v izboru
              </span>
            )}
            <span>
              {summaryStats.isEstimate ? 'Ocenjena povprečna cena:' : 'Povprečna prava cena v izboru:'}{' '}
              <strong className="text-[#1F1A15]">{summaryStats.avgPrice} €</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-13 gap-2">
          {/* GUMB: VSI MESECI (TOP KUPČIJE) */}
          <button
            type="button"
            onClick={() => setSelectedMonthKey(ALL_MONTHS_KEY)}
            className={`col-span-2 sm:col-span-2 lg:col-span-1 p-3 rounded-2xl text-left transition border ${
              selectedMonthKey === ALL_MONTHS_KEY
                ? 'bg-[#C85A32] text-white border-[#C85A32] shadow-md'
                : 'bg-[#FFFDF9] text-[#1F1A15] border-[#C85A32]/40 hover:border-[#C85A32]'
            }`}
          >
            <div className="text-xs font-extrabold flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Vsi meseci</span>
            </div>
            <div
              className={`font-editorial text-lg font-semibold mt-0.5 ${
                selectedMonthKey === ALL_MONTHS_KEY ? 'text-white' : 'text-[#C85A32]'
              }`}
            >
              od {allYearMinPrice} €
            </div>
          </button>

          {monthlyOverview.map((m) => {
            const active = m.key === selectedMonthKey;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonthKey(m.key)}
                className={`p-3 rounded-2xl text-left transition border ${
                  active
                    ? 'bg-[#1F1A15] text-[#FFFDF9] border-[#1F1A15] shadow-md'
                    : 'bg-[#FFFDF9] text-[#1F1A15] border-[#E2D9C5] hover:border-[#C85A32]'
                }`}
              >
                <div className="text-xs font-bold">{m.shortMonth}</div>
                <div
                  className={`font-editorial font-semibold mt-0.5 ${m.isEstimate ? 'text-sm' : 'text-lg'} ${
                    active ? 'text-[#F4C095]' : m.isEstimate ? 'text-[#7A6E5F]' : 'text-[#1E5E4B]'
                  }`}
                >
                  {m.isEstimate ? 'ocena ~' : 'od '}
                  {m.minPrice} €
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* GLAVNI DEL: FILTRI, KARTOGRAFSKI ZEMLJEVID SMERI & VOZOVNICE        */}
      {/* =================================================================== */}
      <main
        ref={mapSectionRef}
        className="w-full px-5 sm:px-10 lg:px-16 py-10 space-y-8"
      >
        <div className="p-5 rounded-[28px] bg-[#FFFDF9] border border-[#E4DBC8] shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 7 Odhodnih letališč */}
            <div className="flex flex-wrap items-center gap-2">
              {ORIGIN_AIRPORTS.map((ap) => {
                const active = origin === ap.code;
                return (
                  <button
                    key={ap.code}
                    type="button"
                    onClick={() => setOrigin(ap.code)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold transition border ${
                      active
                        ? 'bg-[#C85A32] text-white border-[#C85A32] shadow-sm'
                        : 'bg-[#F7F2E8] text-[#3B3229] border-[#E5DCC9] hover:border-[#C85A32]'
                    }`}
                  >
                    <span>{ap.code === 'ALL' ? 'Vseh 7 letališč' : ap.shortName}</span>
                    {ap.code !== 'ALL' && includeTransferCost && (
                      <span
                        className={`ml-1.5 text-[10px] ${
                          active ? 'text-white/85' : 'text-[#7A6E5F]'
                        }`}
                      >
                        (+{ap.transferCostEur}€)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Iskanje, Postanki (Direktni / 1 postanek), Trajanje (2–9 dni), Razvrščanje */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C7F6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Mesto ali država..."
                  className="pl-9 pr-4 py-2 rounded-full bg-[#F7F2E8] border border-[#E2D9C5] focus:border-[#C85A32] outline-none text-xs w-44"
                />
              </div>

              {/* PREKLOP: TUDI Z 1 POSTANKOM vs SAMO DIREKTNI */}
              <div className="inline-flex items-center p-0.5 rounded-full bg-[#F7F2E8] border border-[#E2D9C5]">
                <button
                  type="button"
                  onClick={() => setNonStopOnly(false)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    !nonStopOnly
                      ? 'bg-[#1F1A15] text-white shadow-xs'
                      : 'text-[#5C5042] hover:text-[#1F1A15]'
                  }`}
                >
                  Tudi z 1 postankom
                </button>
                <button
                  type="button"
                  onClick={() => setNonStopOnly(true)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    nonStopOnly
                      ? 'bg-[#1E5E4B] text-white shadow-xs'
                      : 'text-[#5C5042] hover:text-[#1F1A15]'
                  }`}
                >
                  Samo direktni
                </button>
              </div>

              <select
                value={durationPreset}
                onChange={(e) => setDurationPreset(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-[#F7F2E8] border border-[#E2D9C5] text-xs font-semibold outline-none"
              >
                <option value="2-9">Vsa trajanja (2–9 dni)</option>
                <option value="2-4">Vikend (2–4 dni)</option>
                <option value="5-9">Počitnice (5–9 dni)</option>
                <option value="2-3">Kratek skok (2–3 dni)</option>
                <option value="7">En teden (~7 dni)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-[#F7F2E8] border border-[#E2D9C5] text-xs font-semibold outline-none"
              >
                <option value="deal">Največji prihranek (% pod povp.)</option>
                <option value="price">
                  {includeTransferCost ? 'Najceneje skupaj s potjo' : 'Najnižja cena karte'}
                </option>
                <option value="date">Zgodnejši datum</option>
              </select>
            </div>
          </div>

          {/* Drsnik proračuna (privzeto 300 €, do 400 €+) + Preklop pogleda */}
          <div className="pt-3 border-t border-[#EFE8DA] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-[250px] max-w-md">
              <span className="text-xs font-semibold text-[#5E5346] whitespace-nowrap">
                Proračun karte:{' '}
                <strong className="text-[#1F1A15]">
                  {maxPrice >= 400 ? 'brez omejitve' : `do ${maxPrice} €`}
                </strong>
              </span>
              <input
                type="range"
                min={25}
                max={400}
                step={5}
                value={Math.min(400, maxPrice)}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#C85A32] cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setDealTierFilter((cur) => (cur === 'good_plus' ? 'all' : 'good_plus'))
                }
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                  dealTierFilter === 'good_plus'
                    ? 'bg-[#1E5E4B] text-white border-[#1E5E4B]'
                    : 'bg-[#FFFDF9] text-[#4A4035] border-[#DDD2BC]'
                }`}
              >
                Samo ugodne kupčije ({summaryStats.goodDealsCount})
              </button>

              <div className="inline-flex items-center p-1 rounded-full bg-[#F4EFE4] border border-[#E2D8C3]">
                <button
                  type="button"
                  onClick={() => setLayoutView('both')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    layoutView === 'both'
                      ? 'bg-[#1F1A15] text-[#FFFDF9] shadow-xs'
                      : 'text-[#5C5042] hover:text-[#1F1A15]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Zemljevid + vozovnice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutView('map')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    layoutView === 'map'
                      ? 'bg-[#C85A32] text-white shadow-xs'
                      : 'text-[#5C5042] hover:text-[#1F1A15]'
                  }`}
                >
                  <span>Veliki zemljevid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutView('cards')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    layoutView === 'cards'
                      ? 'bg-[#1F1A15] text-[#FFFDF9] shadow-xs'
                      : 'text-[#5C5042] hover:text-[#1F1A15]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Samo vozovnice</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* INTERAKTIVNI KARTOGRAFSKI ZEMLJEVID SMERI LETOV */}
        {(layoutView === 'both' || layoutView === 'map') && (
          <EditorialFlightMap
            flights={flights}
            origin={origin}
            setOrigin={setOrigin}
            selectedMonthObj={selectedMonthObj}
            includeTransferCost={includeTransferCost}
            savedFlights={savedFlights}
            toggleSavedFlight={toggleSavedFlight}
            onOpenHistorian={(f) => setSelectedFlightForHistory(f)}
            onSelectHeroFlight={(f) => setFeaturedFlightId(f.id)}
            expanded={layoutView === 'map'}
            onToggleExpand={() =>
              setLayoutView((cur) => (cur === 'map' ? 'both' : 'map'))
            }
          />
        )}

        {/* MREŽA PERFORIRANIH EDITORIAL VOZOVNIC */}
        {(layoutView === 'both' || layoutView === 'cards') && (
          <>
            {flights.length === 0 ? (
              <div className="rounded-[32px] bg-[#FFFDF9] border border-[#E4DBC8] p-16 text-center space-y-3">
                <Compass className="w-10 h-10 text-[#C85A32] mx-auto" />
                <h3 className="font-editorial text-2xl">
                  Ni najdenih pobegov za izbrane filtre
                </h3>
                <p className="text-xs text-[#6E6253]">
                  Poskusi vklopiti »Tudi z 1 postankom«, izbrati »Vsi meseci« ali zvišati proračun.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1F1A15]">
                    Najugodnejši povratni leti ({flights.length})
                  </h2>
                  <span className="text-xs text-[#6E6253]">
                    Klikni na katerokoli vozovnico za 12-mesečni Historian cen
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                  {flights.map((flight) => (
                    <PerforatedEditorialCard
                      key={flight.id}
                      flight={flight}
                      includeTransferCost={includeTransferCost}
                      isSaved={savedFlights.some((s) => s.id === flight.id)}
                      onToggleSave={toggleSavedFlight}
                      onOpenHistorian={(f) => setSelectedFlightForHistory(f)}
                      onFeatureInHero={(f) => setFeaturedFlightId(f.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* PLAVAJOČI GUMB ZA "MOJ KOVČEK" PRIMERJAVO */}
      {savedFlights.length > 0 && !suitcaseOpen && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => setSuitcaseOpen(true)}
            className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-[#1F1A15] hover:bg-[#C85A32] text-[#FFFDF9] text-xs font-bold shadow-2xl transition"
          >
            <Briefcase className="w-4 h-4 text-[#F4C095]" />
            <span>Primerjaj v Mojem kovčku ({savedFlights.length})</span>
          </button>
        </div>
      )}

      {/* PREDAL: MOJ KOVČEK */}
      {suitcaseOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSuitcaseOpen(false)}
        >
          <div
            className="bg-[#FFFDF9] text-[#1F1A15] rounded-[32px] border border-[#E2D9C5] max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[86vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFE8DA] pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#C85A32] font-bold">
                  PRIMERJALNIK POTOVANJ
                </span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold">
                  Moj kovček shranjenih pobegov ({savedFlights.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSuitcaseOpen(false)}
                className="p-2 rounded-full bg-[#F5EFE4] hover:bg-[#E8DFCE]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {savedFlights.length === 0 ? (
              <p className="text-sm text-[#6E6253] py-8 text-center">
                Tvoj kovček je še prazen. Klikni srček na katerikoli vozovnici ali na zemljevidu za primerjavo.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {savedFlights.slice(0, 6).map((f) => (
                  <div
                    key={f.id}
                    className="rounded-2xl border border-[#E2D9C5] bg-[#FCF8F1] p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#C85A32]">
                          {f.origin} → {f.destination}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSavedFlight(f)}
                          className="text-[11px] text-[#8C7F6E] hover:text-rose-600"
                        >
                          Odstrani
                        </button>
                      </div>
                      <h4 className="font-editorial text-xl font-semibold mt-1">{f.cityName}</h4>
                      <p className="text-xs text-[#6E6253]">
                        iz {f.originShort} • {f.stayDays} dni •{' '}
                        {f.stops === 0 ? 'direktno' : '1 postanek'}
                      </p>

                      <div className="mt-3 space-y-1.5 text-xs border-t border-[#EFE8DA] pt-2.5">
                        <div className="flex justify-between">
                          <span className="text-[#6E6253]">Letalska karta:</span>
                          <strong>{f.price} €</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6E6253]">Pot iz Ljubljane:</span>
                          <span>
                            ~{f.transferCostEur || 0} € ({f.driveMinsFromLju || 25} min)
                          </span>
                        </div>
                        <div className="flex justify-between text-[#1E5E4B] font-bold pt-1 border-t border-dashed border-[#DFD5C0]">
                          <span>Skupaj od vrat do vrat:</span>
                          <span>{(f.price || 0) + (f.transferCostEur || 0)} €</span>
                        </div>
                      </div>
                    </div>

                    <a
                      href={f.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#1F1A15] hover:bg-[#C85A32] text-white text-xs font-semibold transition"
                    >
                      <span>Preveri karto</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
