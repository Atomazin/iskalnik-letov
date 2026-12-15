import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  Database,
  CloudDownload,
  Upload,
  KeyRound,
  History,
  Download,
  Trash2
} from 'lucide-react';
import { formatDateSi } from '../data/flightEngine';

export default function SharedModals({ engine }) {
  const {
    selectedFlightForHistory,
    setSelectedFlightForHistory,
    selectedMonthObj,
    apiModalOpen,
    setApiModalOpen,
    dataSource,
    setDataSource,
    githubJsonUrl,
    setGithubJsonUrl,
    remoteDbSyncing,
    syncRemoteJsonDatabase,
    handleUploadJsonFile,
    kiwiApiKey,
    setKiwiApiKey,
    clientId,
    setClientId,
    clientSecret,
    setClientSecret,
    amadeusEnv,
    setAmadeusEnv,
    rememberCreds,
    setRememberCreds,
    searchFlights,
    historyModalOpen,
    setHistoryModalOpen,
    priceHistoryLog,
    setPriceHistoryLog,
    exportHistoryCsv
  } = engine;

  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);

  return (
    <>
      {/* ================================================================= */}
      {/* 1. INTERAKTIVNI 12-MESEČNI HISTORIAN CEN                          */}
      {/* ================================================================= */}
      {selectedFlightForHistory && (() => {
        const flight = selectedFlightForHistory;
        const { dealStats } = flight;
        const series = dealStats.monthlySeries;
        const maxChartVal = Math.max(...series.map((s) => s.maxPrice), flight.price + 20);
        const svgW = 640;
        const svgH = 225;
        const padL = 42;
        const padR = 18;
        const padT = 22;
        const padB = 34;
        const innerW = svgW - padL - padR;
        const innerH = svgH - padT - padB;

        const getX = (idx) => padL + (idx / 11) * innerW;
        const getY = (val) => padT + innerH - (val / Math.max(1, maxChartVal)) * innerH;

        const avgPoints = series.map((s, i) => `${getX(i)},${getY(s.avgPrice)}`).join(' ');
        const minPoints = series.map((s, i) => `${getX(i)},${getY(s.minPrice)}`).join(' ');
        const targetMonthIdx =
          typeof flight.flightMonthIndex === 'number'
            ? flight.flightMonthIndex
            : selectedMonthObj.monthIndex;
        const inspectedMonth =
          hoveredMonthIdx !== null ? series[hoveredMonthIdx] : series[targetMonthIdx];

        return (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedFlightForHistory(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full rounded-[32px] overflow-hidden shadow-2xl border bg-[#FFFDF9] text-[#1F1A15] border-[#E2D9C5] font-jakarta"
            >
              <div className="px-6 py-5 flex items-center justify-between border-b bg-[#1F1A15] text-[#FFFDF9] border-[#2D261E]">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] font-bold text-[#F4C095]">
                    12-MESEČNI HISTORIAN CEN & PRIPOROČILO ZA NAKUP
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold mt-0.5 font-editorial text-white">
                    {flight.originShort} → {flight.cityName} ({flight.destination})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFlightForHistory(null)}
                  className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                <div className="p-4 rounded-2xl border bg-[#F6EFE2] border-[#DFD2B9] text-[#1F1A15]">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="font-bold text-sm">{dealStats.recommendationTitle}</span>
                    <span className="text-2xl font-extrabold text-[#1E5E4B] font-editorial">
                      {flight.isEstimate ? '~' : ''}
                      {flight.price} €
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#554A3E]">
                    {dealStats.recommendationText}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border bg-white border-[#E6DEC8]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
                    <span className="font-bold">
                      {inspectedMonth
                        ? `${inspectedMonth.monthName}: povp. ${inspectedMonth.avgPrice} € • min. ${inspectedMonth.minPrice} €${inspectedMonth.isRealData ? '' : ' (ocena)'}`
                        : 'Premakni miško čez mesece za podrobnosti'}
                    </span>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1F1A15] inline-block" /> Povprečje
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1E5E4B] inline-block" /> Minimum
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#C85A32]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#C85A32] inline-block" /> Ta ponudba ({flight.price}€)
                      </span>
                    </div>
                  </div>

                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto overflow-visible">
                    {[0, 0.5, 1].map((t, i) => {
                      const val = Math.round(maxChartVal * t);
                      const y = getY(val);
                      return (
                        <g key={i}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={svgW - padR}
                            y2={y}
                            stroke="#e5e0d5"
                            strokeDasharray="3 3"
                          />
                          <text x={4} y={y + 4} fontSize="10" fill="#7a6e5f">
                            {val}€
                          </text>
                        </g>
                      );
                    })}

                    <polyline
                      fill="none"
                      stroke="#1F1A15"
                      strokeWidth="2.4"
                      points={avgPoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#1E5E4B"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      points={minPoints}
                    />

                    {series.map((s, idx) => {
                      const isInspected = hoveredMonthIdx === idx;
                      return (
                        <g
                          key={s.monthIndex}
                          onMouseEnter={() => setHoveredMonthIdx(idx)}
                          onMouseLeave={() => setHoveredMonthIdx(null)}
                          className="cursor-pointer"
                        >
                          <rect
                            x={getX(idx) - 18}
                            y={padT}
                            width="36"
                            height={innerH + 24}
                            fill="transparent"
                          />
                          <circle
                            cx={getX(idx)}
                            cy={getY(s.avgPrice)}
                            r={isInspected ? 5.5 : 3.5}
                            fill="#1F1A15"
                          />
                          <text
                            x={getX(idx)}
                            y={svgH - 8}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight={
                              idx === targetMonthIdx || isInspected ? '700' : '400'
                            }
                            fill={isInspected ? '#C85A32' : '#3b3229'}
                          >
                            {s.shortName}
                          </text>
                        </g>
                      );
                    })}

                    <circle
                      cx={getX(targetMonthIdx)}
                      cy={getY(flight.price)}
                      r="6.5"
                      fill="#C85A32"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs space-y-1">
                    <div>
                      Najugodnejši meseci: <strong>{dealStats.cheapestMonths.join(', ')}</strong>
                    </div>
                    <div className="text-[#6E6253]">
                      Termin: {formatDateSi(flight.departureDate)} – {formatDateSi(flight.returnDate)} ({flight.stayDays} dni) • {flight.airline}
                    </div>
                  </div>

                  <a
                    href={flight.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold transition shadow-lg bg-[#C85A32] hover:bg-[#B24B25] text-white"
                  >
                    <span>
                      Preveri karto ({flight.isEstimate ? 'ocena ~' : ''}
                      {flight.price} €)
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* 2. VIRI PODATKOV & API NASTAVITVE                                 */}
      {/* ================================================================= */}
      {apiModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setApiModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-[32px] bg-[#FFFDF9] text-[#1F1A15] border border-[#E2D9C5] shadow-2xl overflow-hidden font-jakarta"
          >
            <div className="px-6 py-5 bg-[#1F1A15] text-[#FFFDF9] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-[#F4C095]" />
                <h3 className="font-editorial text-xl font-semibold">
                  Viri podatkov & živi API ključi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="p-1.5 rounded-full text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: 'hybrid', label: 'Žive cene + 7 letališč' },
                  { id: 'github_json', label: 'Samo živi JSON' },
                  { id: 'kiwi', label: 'Kiwi Tequila Live' },
                  { id: 'amadeus', label: 'Amadeus OAuth2' },
                  { id: 'demo', label: 'Referenčni katalog' }
                ].map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setDataSource(src.id)}
                    className={`py-2.5 px-3 rounded-full font-bold border transition ${
                      dataSource === src.id
                        ? 'bg-[#C85A32] text-white border-[#C85A32]'
                        : 'bg-[#F5EFE4] text-[#4A4035] border-[#E2D8C3] hover:border-[#C85A32]'
                    }`}
                  >
                    {src.label}
                  </button>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#F6EFE2] border border-[#E4DBC8] space-y-3">
                <div className="font-bold text-[#1F1A15]">
                  1. Dnevna JSON baza (GitHub Actions `data/price-history.json`)
                </div>
                <input
                  type="url"
                  value={githubJsonUrl}
                  onChange={(e) => setGithubJsonUrl(e.target.value)}
                  placeholder="https://raw.githubusercontent.com/uporabnik/repo/main/data/price-history.json"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DFD4BE] text-[#1F1A15] outline-none focus:border-[#C85A32]"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={remoteDbSyncing}
                    onClick={async () => {
                      const ok = await syncRemoteJsonDatabase();
                      if (ok) setDataSource('github_json');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1F1A15] hover:bg-[#C85A32] text-white font-bold transition"
                  >
                    <CloudDownload className="w-3.5 h-3.5" />
                    {remoteDbSyncing ? 'Prenašam...' : 'Sinhroniziraj URL'}
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#EFE8DA] border border-[#DFD4BE] text-[#1F1A15] font-semibold cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Naloži lokalni .json</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleUploadJsonFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F6EFE2] border border-[#E4DBC8] space-y-2.5">
                <div className="font-bold text-[#1E5E4B] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  2. Kiwi.com Tequila API ključ (Ryanair, Wizz Air, easyJet v živo)
                </div>
                <input
                  type="password"
                  value={kiwiApiKey}
                  onChange={(e) => setKiwiApiKey(e.target.value)}
                  placeholder="Prilepi Kiwi Tequila apikey..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DFD4BE] text-[#1F1A15] outline-none focus:border-[#1E5E4B]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#F6EFE2] border border-[#E4DBC8] space-y-2.5">
                <div className="font-bold text-[#1F1A15]">3. Amadeus Self-Service API</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Amadeus Client ID"
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DFD4BE] text-[#1F1A15] outline-none"
                  />
                  <input
                    type="password"
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    placeholder="Amadeus Client Secret"
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DFD4BE] text-[#1F1A15] outline-none"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-[#5E5346]">
                    <input
                      type="checkbox"
                      checked={rememberCreds}
                      onChange={(e) => setRememberCreds(e.target.checked)}
                    />
                    Shrani ključe v brskalniku
                  </label>
                  <select
                    value={amadeusEnv}
                    onChange={(e) => setAmadeusEnv(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#DFD4BE] text-[#1F1A15]"
                  >
                    <option value="test">Test okolje</option>
                    <option value="prod">Production</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    searchFlights();
                    setApiModalOpen(false);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#C85A32] hover:bg-[#B24B25] text-white font-bold shadow-md transition"
                >
                  Shrani & osveži iskanje
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. DNEVNIK ZABELEŽENIH MERITEV & CSV IZVOZ                        */}
      {/* ================================================================= */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHistoryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full rounded-[32px] bg-[#FFFDF9] text-[#1F1A15] border border-[#E2D9C5] shadow-2xl overflow-hidden font-jakarta"
          >
            <div className="px-6 py-5 bg-[#1F1A15] text-[#FFFDF9] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#F4C095]" />
                <h3 className="font-editorial text-xl font-semibold">
                  Zgodovina meritev cen ({priceHistoryLog.length})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportHistoryCsv}
                  disabled={priceHistoryLog.length === 0}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#1E5E4B] hover:bg-[#17493A] disabled:opacity-40 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Izvozi CSV
                </button>
                <button
                  type="button"
                  onClick={() => setPriceHistoryLog([])}
                  disabled={priceHistoryLog.length === 0}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-rose-600 disabled:opacity-40 text-white text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Počisti
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryModalOpen(false)}
                  className="p-1.5 rounded-full text-white/70 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto text-xs">
              {priceHistoryLog.length === 0 ? (
                <p className="text-center text-[#6E6253] py-10">
                  Zgodovina je še prazna. Klikni <strong>12-mesečni sken</strong> v zgornji vrstici za takojšnji zajem vseh 12 mesecev.
                </p>
              ) : (
                <div className="divide-y divide-[#EFE8DA] border border-[#E4DBC8] rounded-2xl overflow-hidden">
                  {priceHistoryLog.slice(0, 80).map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex items-center justify-between bg-[#FCF8F1] hover:bg-[#F5EFE4]"
                    >
                      <div>
                        <span className="font-bold text-[#1F1A15]">
                          {item.origin} → {item.cityName}
                        </span>{' '}
                        <span className="text-[#6E6253]">
                          ({item.monthLabel} • {item.stayDays} dni • {item.airline})
                        </span>
                      </div>
                      <span className="font-editorial font-bold text-[#1E5E4B] text-base">
                        {item.price} €
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
