import { useState, useEffect, useMemo, useCallback } from 'react';

// ============================================================================
// VARNI DOSTOP DO LOCALSTORAGE
// ============================================================================
const memoryStorage = new Map();

export const safeStorage = {
  getItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryStorage.set(key, String(value));
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      memoryStorage.delete(key);
    }
  }
};

// ============================================================================
// 7 REGIONALNIH ODHODNIH LETALIŠČ (+ KOORDINATE & POT IZ LJUBLJANE)
// ============================================================================
export const ORIGIN_AIRPORTS = [
  {
    code: 'ALL',
    name: 'Vsa letališča (7)',
    shortName: 'Vsa letališča',
    cityOnly: 'Regija Alpe-Jadran',
    country: 'Regija',
    countryCode: 'EU',
    badge: 'Primerjava vseh 7',
    accent: 'indigo',
    lat: 46.05,
    lon: 14.51,
    driveKmFromLju: 0,
    driveMinsFromLju: 0,
    transferCostEur: 0
  },
  {
    code: 'LJU',
    name: 'Ljubljana – Jože Pučnik',
    shortName: 'Ljubljana (LJU)',
    cityOnly: 'Ljubljana',
    country: 'Slovenija',
    countryCode: 'SI',
    badge: 'Domače letališče',
    accent: 'teal',
    lat: 46.2237,
    lon: 14.4576,
    driveKmFromLju: 26,
    driveMinsFromLju: 25,
    transferCostEur: 12
  },
  {
    code: 'TRS',
    name: 'Trst – Ronchi dei Legionari',
    shortName: 'Trst (TRS)',
    cityOnly: 'Trst',
    country: 'Italija',
    countryCode: 'IT',
    badge: 'Tik ob meji',
    accent: 'sky',
    lat: 45.8275,
    lon: 13.4722,
    driveKmFromLju: 120,
    driveMinsFromLju: 80,
    transferCostEur: 32
  },
  {
    code: 'KLU',
    name: 'Celovec – Klagenfurt',
    shortName: 'Celovec (KLU)',
    cityOnly: 'Celovec',
    country: 'Avstrija',
    countryCode: 'AT',
    badge: 'Koroška regija',
    accent: 'violet',
    lat: 46.6425,
    lon: 14.3377,
    driveKmFromLju: 88,
    driveMinsFromLju: 70,
    transferCostEur: 28
  },
  {
    code: 'ZAG',
    name: 'Zagreb – Franjo Tuđman',
    shortName: 'Zagreb (ZAG)',
    cityOnly: 'Zagreb',
    country: 'Hrvaška',
    countryCode: 'HR',
    badge: 'Ryanair & Croatia',
    accent: 'rose',
    lat: 45.7429,
    lon: 16.0688,
    driveKmFromLju: 148,
    driveMinsFromLju: 95,
    transferCostEur: 34
  },
  {
    code: 'GRZ',
    name: 'Gradec – Graz',
    shortName: 'Gradec (GRZ)',
    cityOnly: 'Gradec',
    country: 'Avstrija',
    countryCode: 'AT',
    badge: 'Štajerska regija',
    accent: 'amber',
    lat: 46.9911,
    lon: 15.4396,
    driveKmFromLju: 188,
    driveMinsFromLju: 120,
    transferCostEur: 42
  },
  {
    code: 'TSF',
    name: 'Benetke – Treviso',
    shortName: 'Treviso (TSF)',
    cityOnly: 'Treviso',
    country: 'Italija',
    countryCode: 'IT',
    badge: 'Nizkocenovniki',
    accent: 'emerald',
    lat: 45.6484,
    lon: 12.1944,
    driveKmFromLju: 235,
    driveMinsFromLju: 145,
    transferCostEur: 48
  },
  {
    code: 'VCE',
    name: 'Benetke – Marco Polo',
    shortName: 'Benetke (VCE)',
    cityOnly: 'Benetke',
    country: 'Italija',
    countryCode: 'IT',
    badge: 'Glavno vozlišče',
    accent: 'blue',
    lat: 45.5053,
    lon: 12.3519,
    driveKmFromLju: 230,
    driveMinsFromLju: 140,
    transferCostEur: 48
  }
];

export const SINGLE_AIRPORT_CODES = ['VCE', 'TSF', 'ZAG', 'LJU', 'TRS', 'GRZ', 'KLU'];

// ============================================================================
// BOGAT KATALOG DESTINACIJ (EVROPA, OTOKI, KANARCI, MADEIRA, ISLANDIJA, MAROKO)
// ============================================================================
const PHOTO_BY_VIBE = {
  sicily: 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=1600&q=80',
  spain: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1600&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=80',
  ukNorth: 'https://images.unsplash.com/photo-1515586838455-8f8f940d6853?auto=format&fit=crop&w=1600&q=80',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80',
  island: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1600&q=80',
  canary: 'https://images.unsplash.com/photo-1586016413664-864c0dd76f53?auto=format&fit=crop&w=1600&q=80',
  madeira: 'https://images.unsplash.com/photo-1616428781461-687616660384?auto=format&fit=crop&w=1600&q=80',
  iceland: 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?auto=format&fit=crop&w=1600&q=80',
  italySouth: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1600&q=80',
  greece: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=80',
  north: 'https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=1600&q=80',
  central: 'https://images.unsplash.com/photo-1519677100203-a0e668c92439?auto=format&fit=crop&w=1600&q=80',
  balkan: 'https://images.unsplash.com/photo-1569383746724-6f1b882b8f46?auto=format&fit=crop&w=1600&q=80',
  istanbul: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1600&q=80',
  ireland: 'https://images.unsplash.com/photo-1549918864-48ac978761a4?auto=format&fit=crop&w=1600&q=80'
};

export const IATA_LOCATIONS = {
  // UK & Irska
  LON: { city: 'London', country: 'Združeno kraljestvo', lat: 51.5074, lon: -0.1278, vibes: ['capitals'], tagline: 'Gledališča West Enda, tržnica Borough in mestni utrip', image: PHOTO_BY_VIBE.london },
  STN: { city: 'London Stansted', country: 'Združeno kraljestvo', lat: 51.885, lon: 0.235, vibes: ['capitals'], tagline: 'Hitri pobeg v svetovno metropolo ob Temzi', image: PHOTO_BY_VIBE.london },
  LTN: { city: 'London Luton', country: 'Združeno kraljestvo', lat: 51.8747, lon: -0.3683, vibes: ['capitals'], tagline: 'Muzeji, pubi in ikonične londonske četrti', image: PHOTO_BY_VIBE.london },
  LGW: { city: 'London Gatwick', country: 'Združeno kraljestvo', lat: 51.1537, lon: -0.1821, vibes: ['capitals'], tagline: 'Vikend raziskovanje Londona in južne Anglije', image: PHOTO_BY_VIBE.london },
  LHR: { city: 'London Heathrow', country: 'Združeno kraljestvo', lat: 51.47, lon: -0.4543, vibes: ['capitals'], tagline: 'Kraljevska klasika in svetovna kulinarika', image: PHOTO_BY_VIBE.london },
  MAN: { city: 'Manchester', country: 'Združeno kraljestvo', lat: 53.3537, lon: -2.275, vibes: ['capitals', 'hidden'], tagline: 'Umetnost v centru Lowry, industrijska dediščina, glasba in nogomet', image: PHOTO_BY_VIBE.ukNorth },
  EDI: { city: 'Edinburg', country: 'Združeno kraljestvo', lat: 55.95, lon: -3.3725, vibes: ['capitals', 'hidden'], tagline: 'Srednjeveški grad na vulkanski skali in škotsko višavje', image: PHOTO_BY_VIBE.ukNorth },
  BHX: { city: 'Birmingham', country: 'Združeno kraljestvo', lat: 52.4539, lon: -1.748, vibes: ['hidden'], tagline: 'Mesto kanalov, viktorijanske arhitekture in nakupovanja', image: PHOTO_BY_VIBE.ukNorth },
  BRS: { city: 'Bristol', country: 'Združeno kraljestvo', lat: 51.3827, lon: -2.7191, vibes: ['hidden'], tagline: 'Banksyjeva ulična umetnost, most Clifton in pot v Bath', image: PHOTO_BY_VIBE.ukNorth },
  EMA: { city: 'Nottingham / East Midlands', country: 'Združeno kraljestvo', lat: 52.8311, lon: -1.3281, vibes: ['hidden'], tagline: 'Dežela Robina Hooda in narodnega parka Peak District', image: PHOTO_BY_VIBE.ukNorth },
  DUB: { city: 'Dublin', country: 'Irska', lat: 53.4264, lon: -6.2499, vibes: ['capitals'], tagline: 'Živa glasba v Temple Baru, Trinity College in zelene pečine', image: PHOTO_BY_VIBE.ireland },
  ORK: { city: 'Cork', country: 'Irska', lat: 51.8413, lon: -8.4911, vibes: ['hidden', 'culinary'], tagline: 'Kulinarična prestolnica Irske in divja atlantska obala', image: PHOTO_BY_VIBE.ireland },
  SNN: { city: 'Shannon / Cliffs of Moher', country: 'Irska', lat: 52.702, lon: -8.9248, vibes: ['hidden'], tagline: 'Neposredno ob mogočnih Moherskih pečinah zahodne Irske', image: PHOTO_BY_VIBE.ireland },

  // Francija & Beneluks
  PAR: { city: 'Pariz', country: 'Francija', lat: 48.8566, lon: 2.3522, vibes: ['capitals', 'culinary'], tagline: 'Jutranji rogljički na Montmartru in večeri ob Seni', image: PHOTO_BY_VIBE.paris },
  BVA: { city: 'Pariz Beauvais', country: 'Francija', lat: 49.4544, lon: 2.1128, vibes: ['capitals', 'culinary'], tagline: 'Najugodnejša vstopnica v mesto luči in umetnosti', image: PHOTO_BY_VIBE.paris },
  CDG: { city: 'Pariz CDG', country: 'Francija', lat: 49.0097, lon: 2.5479, vibes: ['capitals', 'culinary'], tagline: 'Galerije, bistroji in pariška eleganca', image: PHOTO_BY_VIBE.paris },
  ORY: { city: 'Pariz Orly', country: 'Francija', lat: 48.7262, lon: 2.3652, vibes: ['capitals', 'culinary'], tagline: 'Le nekaj minut od Latinske četrti in Louvra', image: PHOTO_BY_VIBE.paris },
  MRS: { city: 'Marseille / Provansa', country: 'Francija', lat: 43.4367, lon: 5.215, vibes: ['sun', 'culinary'], tagline: 'Staro pristanišče, narodni park Calanques in provansalska sivka', image: PHOTO_BY_VIBE.italySouth },
  TLS: { city: 'Toulouse', country: 'Francija', lat: 43.6291, lon: 1.3638, vibes: ['hidden', 'culinary'], tagline: 'Rožnato mesto ob Garoni in francoska gastronomija', image: PHOTO_BY_VIBE.paris },
  BOD: { city: 'Bordeaux', country: 'Francija', lat: 44.8283, lon: -0.7156, vibes: ['culinary', 'hidden'], tagline: 'Svetovna prestolnica vina in elegantnih bulvarjev', image: PHOTO_BY_VIBE.paris },
  NCE: { city: 'Nica / Azurna obala', country: 'Francija', lat: 43.6584, lon: 7.2159, vibes: ['sun', 'culinary'], tagline: 'Promenade des Anglais, Monako in francoska riviera', image: PHOTO_BY_VIBE.italySouth },
  CRL: { city: 'Bruselj Charleroi', country: 'Belgija', lat: 50.4592, lon: 4.4538, vibes: ['capitals', 'culinary'], tagline: 'Grand Place, belgijska čokolada ter izlet v Brugge in Gent', image: PHOTO_BY_VIBE.north },
  BRU: { city: 'Bruselj', country: 'Belgija', lat: 50.9014, lon: 4.4844, vibes: ['capitals', 'culinary'], tagline: 'Art Nouveau, vaflji in evropsko središče', image: PHOTO_BY_VIBE.north },
  AMS: { city: 'Amsterdam', country: 'Nizozemska', lat: 52.3105, lon: 4.7683, vibes: ['capitals'], tagline: 'Kanali, kolesa, Van Gogh in četrt Jordaan', image: PHOTO_BY_VIBE.north },
  EIN: { city: 'Eindhoven', country: 'Nizozemska', lat: 51.4501, lon: 5.3745, vibes: ['hidden'], tagline: 'Nizozemska prestolnica oblikovanja in hitra pot do Amsterdama', image: PHOTO_BY_VIBE.north },
  LUX: { city: 'Luksemburg', country: 'Luksemburg', lat: 49.6233, lon: 6.2044, vibes: ['capitals', 'hidden'], tagline: 'Dramatične soteske starega mesta in brezplačen javni prevoz', image: PHOTO_BY_VIBE.central },

  // Španija, Portugalska, Kanarski otoki in Madeira
  BCN: { city: 'Barcelona', country: 'Španija', lat: 41.2974, lon: 2.0833, vibes: ['sun', 'capitals', 'culinary'], tagline: 'Gaudíjeve stavbe, Gotska četrt, mestna plaža in tapasi', image: PHOTO_BY_VIBE.spain },
  GRO: { city: 'Girona / Barcelona', country: 'Španija', lat: 41.901, lon: 2.7606, vibes: ['sun', 'hidden', 'culinary'], tagline: 'Srednjeveška Katalonija, Costa Brava in Barcelona', image: PHOTO_BY_VIBE.spain },
  MAD: { city: 'Madrid', country: 'Španija', lat: 40.4983, lon: -3.5676, vibes: ['capitals', 'culinary'], tagline: 'Muzej Prado, živahni trgi in pozne španske večerje', image: PHOTO_BY_VIBE.spain },
  VLC: { city: 'Valencija', country: 'Španija', lat: 39.4893, lon: -0.4816, vibes: ['sun', 'culinary'], tagline: 'Rojstni kraj paelle, futuristična arhitektura in sonce', image: PHOTO_BY_VIBE.spain },
  AGP: { city: 'Malaga', country: 'Španija', lat: 36.6749, lon: -4.4991, vibes: ['sun', 'culinary'], tagline: 'Andaluzijsko sonce, Costa del Sol in Picassovo mesto', image: PHOTO_BY_VIBE.spain },
  SVQ: { city: 'Sevilja', country: 'Španija', lat: 37.418, lon: -5.8931, vibes: ['sun', 'culinary'], tagline: 'Palača Alcázar, flamenko in dišeči pomarančevci', image: PHOTO_BY_VIBE.spain },
  ALC: { city: 'Alicante', country: 'Španija', lat: 38.2822, lon: -0.5582, vibes: ['sun'], tagline: 'Bela obala, grad Santa Bárbara in toplo morje', image: PHOTO_BY_VIBE.spain },
  PMI: { city: 'Palma de Mallorca', country: 'Španija', lat: 39.5517, lon: 2.7388, vibes: ['islands', 'sun'], tagline: 'Turkizni zalivi, Serra de Tramuntana in otoški šarm', image: PHOTO_BY_VIBE.island },
  IBZ: { city: 'Ibiza', country: 'Španija', lat: 38.8729, lon: 1.3731, vibes: ['islands', 'sun'], tagline: 'Skriti peščeni zalivi Cala Comte in belo staro mestno jedro Dalt Vila', image: PHOTO_BY_VIBE.island },
  MAH: { city: 'Menorca', country: 'Španija', lat: 39.8626, lon: 4.2186, vibes: ['islands', 'sun', 'hidden'], tagline: 'Mirni turkizni zalivi in neokrnjena sredozemska narava', image: PHOTO_BY_VIBE.island },
  ZAZ: { city: 'Zaragoza', country: 'Španija', lat: 41.6662, lon: -1.0416, vibes: ['hidden', 'culinary'], tagline: 'Bazilika Pilar ob reki Ebro in pristni aragonski tapasi', image: PHOTO_BY_VIBE.spain },
  SDR: { city: 'Santander', country: 'Španija', lat: 43.4271, lon: -3.8201, vibes: ['hidden'], tagline: 'Zelena severna Španija, peščeni zalivi in Kantabrija', image: PHOTO_BY_VIBE.spain },
  SCQ: { city: 'Santiago de Compostela', country: 'Španija', lat: 42.8963, lon: -8.4151, vibes: ['hidden', 'culinary'], tagline: 'Zgodovinski cilj Camina in vrhunska galicijska morska hrana', image: PHOTO_BY_VIBE.spain },
  BIO: { city: 'Bilbao / Baskija', country: 'Španija', lat: 43.3011, lon: -2.9106, vibes: ['culinary', 'hidden'], tagline: 'Muzej Guggenheim, pintxosi in zelena baskovska obala', image: PHOTO_BY_VIBE.spain },
  OVD: { city: 'Asturija / Oviedo', country: 'Španija', lat: 43.5636, lon: -6.0346, vibes: ['hidden', 'culinary'], tagline: 'Divja zelena obala severne Španije in gorski park Picos de Europa', image: PHOTO_BY_VIBE.spain },
  REU: { city: 'Reus / Tarragona', country: 'Španija', lat: 41.1474, lon: 1.1672, vibes: ['sun', 'hidden'], tagline: 'Zlata obala Costa Dorada in rimska dediščina Tarragone', image: PHOTO_BY_VIBE.spain },
  FUE: { city: 'Fuerteventura', country: 'Španija', lat: 28.4527, lon: -13.8638, vibes: ['islands', 'sun'], tagline: 'Kanarski otok neskončnih zlatih plaž, sipin Corralejo in deskanja', image: PHOTO_BY_VIBE.canary },
  TFS: { city: 'Tenerife', country: 'Španija', lat: 28.0445, lon: -16.5725, vibes: ['islands', 'sun'], tagline: 'Mogočni vulkan Teide, večno sonce in dramatična obala Los Gigantes', image: PHOTO_BY_VIBE.canary },
  LPA: { city: 'Gran Canaria', country: 'Španija', lat: 27.9319, lon: -15.3866, vibes: ['islands', 'sun'], tagline: 'Sipine Maspalomasa, slikovite gorske vasice in 24 °C sredi zime', image: PHOTO_BY_VIBE.canary },
  ACE: { city: 'Lanzarote', country: 'Španija', lat: 28.9455, lon: -13.6052, vibes: ['islands', 'sun', 'hidden'], tagline: 'Vulkanski narodni park Timanfaya in umetniška arhitektura Césarja Manriqueja', image: PHOTO_BY_VIBE.canary },
  LIS: { city: 'Lizbona', country: 'Portugalska', lat: 38.7756, lon: -9.1354, vibes: ['capitals', 'sun', 'culinary'], tagline: 'Rumeni tramvaji, fado v Alfami in pastéis de nata', image: PHOTO_BY_VIBE.spain },
  OPO: { city: 'Porto', country: 'Portugalska', lat: 41.2481, lon: -8.6814, vibes: ['culinary', 'hidden', 'sun'], tagline: 'Vinske kleti ob reki Douro in modro-bele azulejos ploščice', image: PHOTO_BY_VIBE.spain },
  FAO: { city: 'Faro / Algarve', country: 'Portugalska', lat: 37.0144, lon: -7.9659, vibes: ['sun', 'islands'], tagline: 'Zlati peščeni klifi Benagil in sončni jug Portugalske', image: PHOTO_BY_VIBE.canary },
  FNC: { city: 'Madeira', country: 'Portugalska', lat: 32.6979, lon: -16.7745, vibes: ['islands', 'sun', 'hidden'], tagline: 'Vulkanski otok večne pomladi, Funchal, pohodi ob levadah in vino Madeira', image: PHOTO_BY_VIBE.madeira },

  // Italija & otoki
  CTA: { city: 'Catania (Sicilija)', country: 'Italija', lat: 37.4668, lon: 15.0664, vibes: ['islands', 'culinary', 'sun'], tagline: 'Baročna mesta pod Etno, pistacije in Taormina', image: PHOTO_BY_VIBE.sicily },
  PMO: { city: 'Palermo (Sicilija)', country: 'Italija', lat: 38.176, lon: 13.091, vibes: ['islands', 'culinary', 'sun'], tagline: 'Ulična kulinarika, Cefalù in sicilijanski temperament', image: PHOTO_BY_VIBE.sicily },
  TPS: { city: 'Trapani (Sicilija)', country: 'Italija', lat: 37.9114, lon: 12.488, vibes: ['islands', 'hidden', 'sun'], tagline: 'Solne poljane, srednjeveški Erice in Egadski otoki', image: PHOTO_BY_VIBE.sicily },
  NAP: { city: 'Neapelj', country: 'Italija', lat: 40.886, lon: 14.2908, vibes: ['culinary', 'sun'], tagline: 'Prava neapeljska pica, Amalfijska obala in Capri', image: PHOTO_BY_VIBE.italySouth },
  BRI: { city: 'Bari', country: 'Italija', lat: 41.1389, lon: 16.7606, vibes: ['culinary', 'hidden', 'sun'], tagline: 'Apulija, Alberobello in bele pečine Polignano a Mare', image: PHOTO_BY_VIBE.italySouth },
  BDS: { city: 'Brindisi', country: 'Italija', lat: 40.6576, lon: 17.947, vibes: ['hidden', 'sun'], tagline: 'Baročni Lecce in kristalno morje polotoka Salento', image: PHOTO_BY_VIBE.italySouth },
  SUF: { city: 'Lamezia / Kalabrija', country: 'Italija', lat: 38.9054, lon: 16.2423, vibes: ['sun', 'hidden'], tagline: 'Pečine Tropee in turkizno Tirensko morje', image: PHOTO_BY_VIBE.italySouth },
  REG: { city: 'Reggio Calabria', country: 'Italija', lat: 38.0712, lon: 15.6516, vibes: ['sun', 'hidden'], tagline: ' Scilla, razgled na Sicilijo in najlepša obmorska promenada juga', image: PHOTO_BY_VIBE.italySouth },
  BGY: { city: 'Milano Bergamo', country: 'Italija', lat: 45.6739, lon: 9.7042, vibes: ['capitals', 'culinary'], tagline: 'Beneško obzidje Città Alta, modni Milano in jezero Como', image: PHOTO_BY_VIBE.italySouth },
  MXP: { city: 'Milano Malpensa', country: 'Italija', lat: 45.6306, lon: 8.7281, vibes: ['capitals', 'culinary'], tagline: ' prestolnica mode, Duomo in severnoitalijanska jezera', image: PHOTO_BY_VIBE.italySouth },
  PIS: { city: 'Pisa / Toskana', country: 'Italija', lat: 43.6839, lon: 10.3927, vibes: ['culinary', 'sun'], tagline: 'Poševni stolp, Firence in gričevnati toskanski vinogradi', image: PHOTO_BY_VIBE.italySouth },
  BLQ: { city: 'Bologna', country: 'Italija', lat: 44.5354, lon: 11.2887, vibes: ['culinary'], tagline: 'Kulinarična prestolnica Italije pod srednjeveškimi arkadami', image: PHOTO_BY_VIBE.italySouth },
  PSR: { city: 'Pescara / Abruci', country: 'Italija', lat: 42.4317, lon: 14.1811, vibes: ['sun', 'hidden'], tagline: 'Jadranske peščene plaže pod vršaci Apeninov', image: PHOTO_BY_VIBE.italySouth },
  CAG: { city: 'Cagliari (Sardinija)', country: 'Italija', lat: 39.2515, lon: 9.0543, vibes: ['islands', 'sun'], tagline: 'Smaragdne plaže južne Sardinije in razgledni Bastione', image: PHOTO_BY_VIBE.island },
  OLB: { city: 'Olbia (Sardinija)', country: 'Italija', lat: 40.8987, lon: 9.5176, vibes: ['islands', 'sun'], tagline: 'Costa Smeralda in arhipelag La Maddalena', image: PHOTO_BY_VIBE.island },
  AHO: { city: 'Alghero (Sardinija)', country: 'Italija', lat: 40.6321, lon: 8.2908, vibes: ['islands', 'sun', 'hidden'], tagline: 'Katalonsko obzidje ob morju in Neptunova jama', image: PHOTO_BY_VIBE.island },
  FCO: { city: 'Rim Fiumicino', country: 'Italija', lat: 41.8003, lon: 12.2389, vibes: ['capitals', 'culinary'], tagline: 'Večno mesto, Trastevere in antične mojstrovine', image: PHOTO_BY_VIBE.italySouth },
  CIA: { city: 'Rim Ciampino', country: 'Italija', lat: 41.7994, lon: 12.5949, vibes: ['capitals', 'culinary'], tagline: 'Hitri skok v središče Rima po nizkocenovni tarifi', image: PHOTO_BY_VIBE.italySouth },
  ROM: { city: 'Rim', country: 'Italija', lat: 41.9028, lon: 12.4964, vibes: ['capitals', 'culinary'], tagline: 'Večno mesto in espresso na sončnih trgih', image: PHOTO_BY_VIBE.italySouth },

  // Srednja Evropa & Poljska & Baltik
  WAW: { city: 'Varšava', country: 'Poljska', lat: 52.1657, lon: 20.9671, vibes: ['capitals'], tagline: 'Dinamična metropola, Chopin in prenovljeno staro jedro', image: PHOTO_BY_VIBE.central },
  WMI: { city: 'Varšava Modlin', country: 'Poljska', lat: 52.4511, lon: 20.6518, vibes: ['capitals'], tagline: 'Ugoden mestni oddih v srcu Poljske', image: PHOTO_BY_VIBE.central },
  KRK: { city: 'Krakov', country: 'Poljska', lat: 50.0777, lon: 19.7848, vibes: ['hidden', 'culinary'], tagline: 'Kraljevski Wawel, četrt Kazimierz in pravljični trg', image: PHOTO_BY_VIBE.central },
  GDN: { city: 'Gdansk', country: 'Poljska', lat: 54.3776, lon: 18.4662, vibes: ['hidden'], tagline: 'Hanzeatski biser ob Baltiku in jantarjeva obala', image: PHOTO_BY_VIBE.north },
  WRO: { city: 'Vroclav', country: 'Poljska', lat: 51.1027, lon: 16.8858, vibes: ['hidden'], tagline: 'Mesto sto mostov in pisanih meščanskih fasad', image: PHOTO_BY_VIBE.central },
  POZ: { city: 'Poznanj', country: 'Poljska', lat: 52.421, lon: 16.8263, vibes: ['hidden'], tagline: 'Renesančni stari trg in pisane meščanske hiše', image: PHOTO_BY_VIBE.central },
  KTW: { city: 'Katovice', country: 'Poljska', lat: 50.4743, lon: 19.08, vibes: ['hidden'], tagline: 'Sodobna kulturna četrt in hitro izhodišče za Krakov', image: PHOTO_BY_VIBE.central },
  RIX: { city: 'Riga', country: 'Latvija', lat: 56.9236, lon: 23.9711, vibes: ['capitals', 'hidden'], tagline: 'Najlepša Art Nouveau arhitektura v Evropi in baltsko obmorje', image: PHOTO_BY_VIBE.north },
  VNO: { city: 'Vilna', country: 'Litva', lat: 54.6341, lon: 25.2858, vibes: ['capitals', 'hidden'], tagline: 'Baročno staro mestno jedro in umetniška republika Užupis', image: PHOTO_BY_VIBE.north },
  KUN: { city: 'Kaunas', country: 'Litva', lat: 54.9639, lon: 24.0848, vibes: ['hidden'], tagline: 'Evropska prestolnica kulture ob sotočju dveh rek', image: PHOTO_BY_VIBE.north },
  TLL: { city: 'Talin', country: 'Estonija', lat: 59.4133, lon: 24.8328, vibes: ['capitals', 'hidden'], tagline: 'Pravljično srednjeveško obzidje in digitalna nordijska energija', image: PHOTO_BY_VIBE.north },
  BER: { city: 'Berlin', country: 'Nemčija', lat: 52.3667, lon: 13.5033, vibes: ['capitals'], tagline: 'Kreativna energija, zgodovina, galerije in klubska kultura', image: PHOTO_BY_VIBE.central },
  FRA: { city: 'Frankfurt', country: 'Nemčija', lat: 50.0379, lon: 8.5622, vibes: ['capitals'], tagline: 'Nebotičniki ob Majni in jabolčno vino v Sachsenhausnu', image: PHOTO_BY_VIBE.central },
  MUC: { city: 'München', country: 'Nemčija', lat: 48.3537, lon: 11.775, vibes: ['capitals', 'culinary'], tagline: 'Bavarski vrtovi, Englischer Garten in alpska bližina', image: PHOTO_BY_VIBE.central },
  CGN: { city: 'Köln', country: 'Nemčija', lat: 50.8659, lon: 7.1427, vibes: ['hidden'], tagline: 'Mogočna gotska katedrala in promenada ob Renu', image: PHOTO_BY_VIBE.central },
  HAM: { city: 'Hamburg', country: 'Nemčija', lat: 53.6304, lon: 9.9882, vibes: ['capitals'], tagline: 'Speicherstadt, Elbphilharmonie in pristaniški šarm', image: PHOTO_BY_VIBE.north },
  DUS: { city: 'Düsseldorf', country: 'Nemčija', lat: 51.2895, lon: 6.7668, vibes: ['capitals'], tagline: 'Sodobna arhitektura MedienHafen in renska promenada', image: PHOTO_BY_VIBE.central },
  NRN: { city: 'Düsseldorf Weeze', country: 'Nemčija', lat: 51.6024, lon: 6.1422, vibes: ['hidden'], tagline: 'Spodnje Porenje ob nizozemski meji in hitra pot v Düsseldorf', image: PHOTO_BY_VIBE.central },
  FKB: { city: 'Karlsruhe / Baden-Baden', country: 'Nemčija', lat: 48.7794, lon: 8.0805, vibes: ['hidden'], tagline: 'Termalni Baden-Baden, Schwarzwald in bližnji Strasbourg', image: PHOTO_BY_VIBE.central },
  FMM: { city: 'Memmingen / Bavarska', country: 'Nemčija', lat: 47.9888, lon: 10.2395, vibes: ['hidden'], tagline: 'Alpsko predgorje Allgäu, grad Neuschwanstein in München', image: PHOTO_BY_VIBE.central },
  HHN: { city: 'Frankfurt Hahn', country: 'Nemčija', lat: 49.9487, lon: 7.2639, vibes: ['hidden'], tagline: 'Vinska dolina reke Mozele in Porenje', image: PHOTO_BY_VIBE.central },
  STR: { city: 'Stuttgart', country: 'Nemčija', lat: 48.6899, lon: 9.222, vibes: ['capitals'], tagline: 'Muzeja Porsche in Mercedes-Benz ter vinogradi nad mestom', image: PHOTO_BY_VIBE.central },
  DTM: { city: 'Dortmund', country: 'Nemčija', lat: 51.5183, lon: 7.6122, vibes: ['hidden'], tagline: 'Nogometna strast in industrijska kultura Porurja', image: PHOTO_BY_VIBE.central },
  BRE: { city: 'Bremen', country: 'Nemčija', lat: 53.0475, lon: 8.7867, vibes: ['hidden'], tagline: 'Hanzeatski trg UNESCO in slikovita četrt Schnoor', image: PHOTO_BY_VIBE.north },
  HAJ: { city: 'Hannover', country: 'Nemčija', lat: 52.4611, lon: 9.6851, vibes: ['hidden'], tagline: 'Kraljevi baročni vrtovi Herrenhausen in spodnja Saška', image: PHOTO_BY_VIBE.central },
  NUE: { city: 'Nürnberg', country: 'Nemčija', lat: 49.4987, lon: 11.0669, vibes: ['hidden'], tagline: 'Cesarski grad in slikovito frankovsko staro mestno jedro', image: PHOTO_BY_VIBE.central },
  VIE: { city: 'Dunaj', country: 'Avstrija', lat: 48.1103, lon: 16.5697, vibes: ['capitals', 'culinary'], tagline: 'Cesarske kavarne, Belvedere in dunajska opera', image: PHOTO_BY_VIBE.central },
  ZRH: { city: 'Zürich', country: 'Švica', lat: 47.4582, lon: 8.5555, vibes: ['capitals'], tagline: 'Švicarska natančnost, jezero in pogled na Alpe', image: PHOTO_BY_VIBE.central },
  BSL: { city: 'Basel', country: 'Švica', lat: 47.5896, lon: 7.5299, vibes: ['hidden'], tagline: 'Stičišče Švice, Alzacije in Nemčije z vrhunskimi muzeji', image: PHOTO_BY_VIBE.central },
  PRG: { city: 'Praga', country: 'Češka', lat: 50.1008, lon: 14.26, vibes: ['capitals'], tagline: 'Karlov most v jutranji meglici in zlata stolpna silhueta', image: PHOTO_BY_VIBE.central },
  BUD: { city: 'Budimpešta', country: 'Madžarska', lat: 47.4369, lon: 19.2556, vibes: ['capitals', 'culinary'], tagline: 'Termalne kopeli, parlament ob Donavi in ruin bari', image: PHOTO_BY_VIBE.central },

  // Skandinavija & Islandija
  CPH: { city: 'København', country: 'Danska', lat: 55.618, lon: 12.6508, vibes: ['capitals', 'culinary'], tagline: 'Tivoli, pisani Nyhavn, kraljeve palače in Mala morska deklica', image: PHOTO_BY_VIBE.north },
  BLL: { city: 'Billund', country: 'Danska', lat: 55.7403, lon: 9.1518, vibes: ['hidden'], tagline: 'Domovina Legolanda in danskih fjordov Jutlandije', image: PHOTO_BY_VIBE.north },
  ARN: { city: 'Stockholm', country: 'Švedska', lat: 59.6498, lon: 17.9238, vibes: ['capitals'], tagline: 'Mesto na štirinajstih otokih, Gamla Stan in fika', image: PHOTO_BY_VIBE.north },
  NYO: { city: 'Stockholm Skavsta', country: 'Švedska', lat: 58.7886, lon: 16.9122, vibes: ['capitals'], tagline: 'Skandinavski arhipelag po nizkocenovni tarifi', image: PHOTO_BY_VIBE.north },
  GOT: { city: 'Göteborg', country: 'Švedska', lat: 57.6628, lon: 12.2798, vibes: ['hidden', 'culinary'], tagline: 'Zahodna švedska obala, granitni otočki in kavarne Haga', image: PHOTO_BY_VIBE.north },
  MMX: { city: 'Malmö', country: 'Švedska', lat: 55.5363, lon: 13.3762, vibes: ['hidden'], tagline: 'Sodobna Švedska le 25 minut čez most Öresund iz Københavna', image: PHOTO_BY_VIBE.north },
  OSL: { city: 'Oslo', country: 'Norveška', lat: 60.1976, lon: 11.1004, vibes: ['capitals'], tagline: 'Fjord, operna streha in Munchov muzej', image: PHOTO_BY_VIBE.north },
  TRF: { city: 'Oslo Torp', country: 'Norveška', lat: 59.1867, lon: 10.2586, vibes: ['hidden'], tagline: 'Vstopna točka do norveških fjordov in severa', image: PHOTO_BY_VIBE.north },
  HEL: { city: 'Helsinki', country: 'Finska', lat: 60.3172, lon: 24.9633, vibes: ['capitals'], tagline: 'Nordijska arhitektura, savne ob morju in trdnjava Suomenlinna', image: PHOTO_BY_VIBE.north },
  KEF: { city: 'Rejkjavik', country: 'Islandija', lat: 63.985, lon: -22.6056, vibes: ['islands', 'hidden'], tagline: 'Vikinška zgodovina, gejzirji, slapovi in geotermalne terme', image: PHOTO_BY_VIBE.iceland },

  // Grčija, Malta, Ciper, Balkan, Bližnji vzhod & Maroko
  ATH: { city: 'Atene', country: 'Grčija', lat: 37.9364, lon: 23.9445, vibes: ['capitals', 'sun', 'culinary'], tagline: 'Akropola ob sončnem zahodu, Plaka in grški meze', image: PHOTO_BY_VIBE.greece },
  SKG: { city: 'Solun', country: 'Grčija', lat: 40.5197, lon: 22.9709, vibes: ['culinary', 'sun', 'hidden'], tagline: 'Kulinarična prestolnica Grčije z dolgo obmorsko promenado', image: PHOTO_BY_VIBE.greece },
  CFU: { city: 'Krf', country: 'Grčija', lat: 39.6019, lon: 19.9117, vibes: ['islands', 'sun'], tagline: 'Oljčni nasadi, beneška arhitektura in jonsko morje', image: PHOTO_BY_VIBE.greece },
  JTR: { city: 'Santorini', country: 'Grčija', lat: 36.3992, lon: 25.4793, vibes: ['islands', 'sun'], tagline: 'Bele hišice nad vulkansko kaldero in modre kupole Oie', image: PHOTO_BY_VIBE.greece },
  CHQ: { city: 'Kreta (Chania)', country: 'Grčija', lat: 35.5317, lon: 24.1497, vibes: ['islands', 'sun', 'culinary'], tagline: 'Laguna Balos, beneško pristanišče in kretska kuhinja', image: PHOTO_BY_VIBE.greece },
  HER: { city: 'Kreta (Heraklion)', country: 'Grčija', lat: 35.3397, lon: 25.1803, vibes: ['islands', 'sun'], tagline: 'Palača Knosos, peščene plaže in toplo Egejsko morje', image: PHOTO_BY_VIBE.greece },
  RHO: { city: 'Rodos', country: 'Grčija', lat: 36.4054, lon: 28.0862, vibes: ['islands', 'sun'], tagline: 'Viteško staro mesto in beli Lindos nad turkiznim zalivom', image: PHOTO_BY_VIBE.greece },
  KOS: { city: 'Kos', country: 'Grčija', lat: 36.7933, lon: 27.0917, vibes: ['islands', 'sun'], tagline: 'Kolesarski grški otok dolgih peščenih plaž', image: PHOTO_BY_VIBE.greece },
  KGS: { city: 'Kos', country: 'Grčija', lat: 36.7933, lon: 27.0917, vibes: ['islands', 'sun'], tagline: 'Hipokratov otok peščenih plaž, palm in kolesarskih poti', image: PHOTO_BY_VIBE.greece },
  JMK: { city: 'Mikonos', country: 'Grčija', lat: 37.4351, lon: 25.3481, vibes: ['islands', 'sun'], tagline: 'Beli mlini na veter, Mala Benetke in kikladsko poletje', image: PHOTO_BY_VIBE.greece },
  EFL: { city: 'Kefalonija', country: 'Grčija', lat: 38.1201, lon: 20.5005, vibes: ['islands', 'sun'], tagline: 'Svetovno znana plaža Myrtos in podzemno jezero Melissani', image: PHOTO_BY_VIBE.greece },
  PVK: { city: 'Lefkada / Preveza', country: 'Grčija', lat: 38.9255, lon: 20.7653, vibes: ['islands', 'sun'], tagline: 'Beli klifi Porto Katsiki in turkizne vode Lefkade', image: PHOTO_BY_VIBE.greece },
  JSI: { city: 'Skiatos', country: 'Grčija', lat: 39.1771, lon: 23.5037, vibes: ['islands', 'sun'], tagline: 'Zeleni Sporadi in zlata borova plaža Koukounaries', image: PHOTO_BY_VIBE.greece },
  CLJ: { city: 'Cluj-Napoca', country: 'Romunija', lat: 46.7852, lon: 23.6862, vibes: ['hidden'], tagline: ' Živahno univerzitetno središče v osrčju Transilvanije', image: PHOTO_BY_VIBE.central },
  IAS: { city: 'Iași', country: 'Romunija', lat: 47.1785, lon: 27.6206, vibes: ['hidden'], tagline: 'Kulturna prestolnica vzhodne Romunije in palača kulture', image: PHOTO_BY_VIBE.central },
  LPL: { city: 'Liverpool', country: 'Združeno kraljestvo', lat: 53.3336, lon: -2.8497, vibes: ['capitals', 'hidden'], tagline: 'Rojstno mesto Beatlov, Albert Dock in pristaniška dediščina', image: PHOTO_BY_VIBE.ukNorth },
  NCL: { city: 'Newcastle', country: 'Združeno kraljestvo', lat: 55.0375, lon: -1.6917, vibes: ['hidden'], tagline: 'Mostovi čez reko Tyne in gradovi severne Anglije', image: PHOTO_BY_VIBE.ukNorth },
  GLA: { city: 'Glasgow', country: 'Združeno kraljestvo', lat: 55.8719, lon: -4.4331, vibes: ['capitals', 'hidden'], tagline: 'Škotska kultura, glasba in vrata do jezera Loch Lomond', image: PHOTO_BY_VIBE.ukNorth },
  BFS: { city: 'Belfast', country: 'Združeno kraljestvo', lat: 54.6575, lon: -6.2158, vibes: ['hidden'], tagline: 'Muzej Titanika in bazaltni stebri Giant’s Causeway', image: PHOTO_BY_VIBE.ireland },
  NTE: { city: 'Nantes', country: 'Francija', lat: 47.1532, lon: -1.6107, vibes: ['hidden', 'culinary'], tagline: 'Mehanski slon Machines de l’Île in gradovi doline Loare', image: PHOTO_BY_VIBE.paris },
  LIL: { city: 'Lille', country: 'Francija', lat: 50.5619, lon: 3.0894, vibes: ['hidden', 'culinary'], tagline: 'Flamska arhitektura in živahne francoske braserije', image: PHOTO_BY_VIBE.paris },
  AGA: { city: 'Agadir', country: 'Maroko', lat: 30.325, lon: -9.4131, vibes: ['sun', 'islands'], tagline: 'Dolga peščena obala Atlantika in toplo maroško sonce', image: PHOTO_BY_VIBE.canary },
  PDL: { city: 'Azori (Ponta Delgada)', country: 'Portugalska', lat: 37.7412, lon: -25.6979, vibes: ['islands', 'hidden'], tagline: ' Kraterska jezera Sete Cidades in smaragdni otoki sredi Atlantika', image: PHOTO_BY_VIBE.madeira },
  ZTH: { city: 'Zakintos', country: 'Grčija', lat: 37.7509, lon: 20.8843, vibes: ['islands', 'sun'], tagline: 'Zaliv Navagio, modre jame in želvji otok v Jonskem morju', image: PHOTO_BY_VIBE.greece },
  MLA: { city: 'Malta', country: 'Malta', lat: 35.8575, lon: 14.4775, vibes: ['islands', 'sun'], tagline: 'Zlate trdnjave Vallette, Modra laguna in 300 sončnih dni', image: PHOTO_BY_VIBE.island },
  PFO: { city: 'Pafos', country: 'Ciper', lat: 34.718, lon: 32.4857, vibes: ['islands', 'sun'], tagline: 'Afroditine skale, toplo morje tudi pozimi in antični mozaiki', image: PHOTO_BY_VIBE.island },
  LCA: { city: 'Larnaka', country: 'Ciper', lat: 34.8751, lon: 33.6249, vibes: ['islands', 'sun'], tagline: 'Palmove promenade, slano jezero in sredozemsko poletje', image: PHOTO_BY_VIBE.island },
  IST: { city: 'Carigrad', country: 'Turčija', lat: 41.2753, lon: 28.7519, vibes: ['capitals', 'culinary'], tagline: 'Stičišče dveh celin ob Bosporju, bazarji in Hagija Sofija', image: PHOTO_BY_VIBE.istanbul },
  SAW: { city: 'Carigrad Sabiha', country: 'Turčija', lat: 40.8986, lon: 29.3092, vibes: ['capitals', 'culinary'], tagline: 'Azijska stran Carigrada, Kadıköy in plovba čez Bospor', image: PHOTO_BY_VIBE.istanbul },
  BEG: { city: 'Beograd', country: 'Srbija', lat: 44.8184, lon: 20.3091, vibes: ['capitals', 'culinary'], tagline: 'Kalemegdan, Skadarlija in energija ob Savi in Donavi', image: PHOTO_BY_VIBE.balkan },
  SKP: { city: 'Skopje', country: 'Severna Makedonija', lat: 41.9616, lon: 21.6214, vibes: ['hidden', 'culinary'], tagline: 'Stara čaršija, kanjon Matka in vrhunska balkanska gostoljubnost', image: PHOTO_BY_VIBE.balkan },
  TIA: { city: 'Tirana', country: 'Albanija', lat: 41.4147, lon: 19.7206, vibes: ['hidden', 'sun'], tagline: 'Pisana prestolnica, četrt Blloku in izhodišče do Jadrana', image: PHOTO_BY_VIBE.balkan },
  POD: { city: 'Podgorica', country: 'Črna gora', lat: 42.3594, lon: 19.2519, vibes: ['hidden', 'sun'], tagline: 'Skadarsko jezero, Bokokotorski zaliv in črnogorske gore', image: PHOTO_BY_VIBE.balkan },
  SOF: { city: 'Sofija', country: 'Bolgarija', lat: 42.6952, lon: 23.4114, vibes: ['hidden'], tagline: 'Zlata kupola Aleksandra Nevskega pod goro Vitošo', image: PHOTO_BY_VIBE.balkan },
  OTP: { city: 'Bukarešta', country: 'Romunija', lat: 44.5711, lon: 26.085, vibes: ['capitals'], tagline: 'Mali Pariz vzhoda, termalni kompleks Therme in Transilvanija', image: PHOTO_BY_VIBE.central },
  RAK: { city: 'Marakeš', country: 'Maroko', lat: 31.6069, lon: -8.0363, vibes: ['sun', 'culinary', 'hidden'], tagline: 'Dišeči bazarji medine, vrtovi Majorelle in riad oaze pod Atlasom', image: PHOTO_BY_VIBE.istanbul },
  FEZ: { city: 'Fes', country: 'Maroko', lat: 33.9273, lon: -4.978, vibes: ['hidden', 'culinary'], tagline: 'Najstarejša srednjeveška medina sveta in maroška obrt', image: PHOTO_BY_VIBE.istanbul },
  AMM: { city: 'Aman / Petra', country: 'Jordanija', lat: 31.7226, lon: 35.9932, vibes: ['sun', 'hidden'], tagline: 'Čudo sveta Petra, puščava Wadi Rum in Mrtvo morje', image: PHOTO_BY_VIBE.istanbul },
  DXB: { city: 'Dubaj', country: 'ZAE', lat: 25.2532, lon: 55.3657, vibes: ['sun'], tagline: 'Puščavski luksuz, zimsko sonce in futuristično obzorje', image: PHOTO_BY_VIBE.istanbul }
};

export const CITY_NAME_TO_SI = {
  London: 'London',
  Manchester: 'Manchester',
  Edinburgh: 'Edinburg',
  Birmingham: 'Birmingham',
  Bristol: 'Bristol',
  Paris: 'Pariz',
  Marseille: 'Marseille',
  Bordeaux: 'Bordeaux',
  Toulouse: 'Toulouse',
  Nice: 'Nica',
  Barcelona: 'Barcelona',
  Madrid: 'Madrid',
  Valencia: 'Valencija',
  Malaga: 'Malaga',
  Seville: 'Sevilja',
  Alicante: 'Alicante',
  'Palma de Mallorca': 'Palma de Mallorca',
  Majorca: 'Palma de Mallorca',
  Fuerteventura: 'Fuerteventura',
  Tenerife: 'Tenerife',
  'Gran Canaria': 'Gran Canaria',
  Lanzarote: 'Lanzarote',
  Madeira: 'Madeira',
  Funchal: 'Madeira',
  Reykjavik: 'Rejkjavik',
  Catania: 'Catania (Sicilija)',
  Palermo: 'Palermo (Sicilija)',
  Trapani: 'Trapani (Sicilija)',
  Naples: 'Neapelj',
  Bari: 'Bari',
  Brindisi: 'Brindisi',
  Cagliari: 'Cagliari (Sardinija)',
  Olbia: 'Olbia (Sardinija)',
  Alghero: 'Alghero (Sardinija)',
  Rome: 'Rim',
  Warsaw: 'Varšava',
  Krakow: 'Krakov',
  Gdansk: 'Gdansk',
  Wroclaw: 'Vroclav',
  Poznan: 'Poznanj',
  Katowice: 'Katovice',
  Riga: 'Riga',
  Vilnius: 'Vilna',
  Kaunas: 'Kaunas',
  Tallinn: 'Talin',
  Brussels: 'Bruselj',
  Luxembourg: 'Luksemburg',
  Amsterdam: 'Amsterdam',
  Eindhoven: 'Eindhoven',
  Berlin: 'Berlin',
  Frankfurt: 'Frankfurt',
  Munich: 'München',
  Cologne: 'Köln',
  Hamburg: 'Hamburg',
  Vienna: 'Dunaj',
  Zurich: 'Zürich',
  Basel: 'Basel',
  Dublin: 'Dublin',
  Cork: 'Cork',
  Shannon: 'Shannon',
  Lisbon: 'Lizbona',
  Porto: 'Porto',
  Faro: 'Faro / Algarve',
  Athens: 'Atene',
  Thessaloniki: 'Solun',
  Corfu: 'Krf',
  Santorini: 'Santorini',
  Chania: 'Kreta (Chania)',
  Heraklion: 'Kreta (Heraklion)',
  Rhodes: 'Rodos',
  Malta: 'Malta',
  Paphos: 'Pafos',
  Larnaca: 'Larnaka',
  Istanbul: 'Carigrad',
  Belgrade: 'Beograd',
  Skopje: 'Skopje',
  Tirana: 'Tirana',
  Prague: 'Praga',
  Budapest: 'Budimpešta',
  Copenhagen: 'København',
  Stockholm: 'Stockholm',
  Gothenburg: 'Göteborg',
  Malmo: 'Malmö',
  Oslo: 'Oslo',
  Helsinki: 'Helsinki',
  Sofia: 'Sofija',
  Bucharest: 'Bukarešta',
  Marrakesh: 'Marakeš',
  Marrakech: 'Marakeš',
  Fez: 'Fes',
  Amman: 'Aman',
  Dubai: 'Dubaj'
};

export const COUNTRY_NAME_TO_SI = {
  'United Kingdom': 'Združeno kraljestvo',
  Ireland: 'Irska',
  France: 'Francija',
  Spain: 'Španija',
  Portugal: 'Portugalska',
  Italy: 'Italija',
  Germany: 'Nemčija',
  Austria: 'Avstrija',
  Switzerland: 'Švica',
  Belgium: 'Belgija',
  Netherlands: 'Nizozemska',
  Luxembourg: 'Luksemburg',
  Poland: 'Poljska',
  Czechia: 'Češka',
  'Czech Republic': 'Češka',
  Hungary: 'Madžarska',
  Denmark: 'Danska',
  Sweden: 'Švedska',
  Norway: 'Norveška',
  Finland: 'Finska',
  Iceland: 'Islandija',
  Latvia: 'Latvija',
  Lithuania: 'Litva',
  Estonia: 'Estonija',
  Greece: 'Grčija',
  Malta: 'Malta',
  Cyprus: 'Ciper',
  Turkey: 'Turčija',
  Serbia: 'Srbija',
  'North Macedonia': 'Severna Makedonija',
  Albania: 'Albanija',
  Montenegro: 'Črna gora',
  Bulgaria: 'Bolgarija',
  Romania: 'Romunija',
  Morocco: 'Maroko',
  Jordan: 'Jordanija',
  'United Arab Emirates': 'ZAE'
};

export const TRAVEL_VIBES = [
  { id: 'all', label: 'Vsa doživetja', short: 'Vse' },
  { id: 'sun', label: 'Mediteransko & zimsko sonce', short: 'Sonce' },
  { id: 'islands', label: 'Otoki, Kanarci & obala', short: 'Otoki' },
  { id: 'capitals', label: 'Evropske metropole', short: 'Metropole' },
  { id: 'culinary', label: 'Kulinarika & vino', short: 'Kulinarika' },
  { id: 'hidden', label: 'Skriti dragulji', short: 'Skrito' }
];

const LOW_COST_AIRLINE_CODES = new Set([
  'FR', 'W6', 'W4', 'W9', 'U2', 'EC', 'DS', 'V7', 'VY', 'EW', 'HV', 'TO', 'DY', 'D8', 'PC', 'QS', 'LS', 'BY'
]);

export const AIRLINES_CATALOG = {
  FR: { name: 'Ryanair', isLowCost: true, badge: 'bg-amber-100 text-amber-900 border-amber-300' },
  W6: { name: 'Wizz Air', isLowCost: true, badge: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' },
  W4: { name: 'Wizz Air Malta', isLowCost: true, badge: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' },
  W9: { name: 'Wizz Air UK', isLowCost: true, badge: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' },
  U2: { name: 'easyJet', isLowCost: true, badge: 'bg-orange-100 text-orange-900 border-orange-300' },
  EC: { name: 'easyJet Europe', isLowCost: true, badge: 'bg-orange-100 text-orange-900 border-orange-300' },
  V7: { name: 'Volotea', isLowCost: true, badge: 'bg-rose-100 text-rose-900 border-rose-300' },
  VY: { name: 'Vueling', isLowCost: true, badge: 'bg-yellow-100 text-yellow-900 border-yellow-300' },
  DY: { name: 'Norwegian', isLowCost: true, badge: 'bg-rose-100 text-rose-900 border-rose-300' },
  D8: { name: 'Norwegian', isLowCost: true, badge: 'bg-rose-100 text-rose-900 border-rose-300' },
  BT: { name: 'airBaltic', isLowCost: false, badge: 'bg-lime-100 text-lime-900 border-lime-300' },
  LG: { name: 'Luxair', isLowCost: false, badge: 'bg-sky-100 text-sky-900 border-sky-300' },
  FZ: { name: 'flydubai', isLowCost: false, badge: 'bg-cyan-100 text-cyan-900 border-cyan-300' },
  SN: { name: 'Brussels Airlines', isLowCost: false, badge: 'bg-blue-50 text-blue-900 border-blue-200' },
  EW: { name: 'Eurowings', isLowCost: true, badge: 'bg-purple-100 text-purple-900 border-purple-300' },
  HV: { name: 'Transavia', isLowCost: true, badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  TO: { name: 'Transavia France', isLowCost: true, badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  LH: { name: 'Lufthansa', isLowCost: false, badge: 'bg-slate-100 text-slate-800 border-slate-300' },
  OS: { name: 'Austrian Airlines', isLowCost: false, badge: 'bg-red-50 text-red-900 border-red-200' },
  LX: { name: 'SWISS', isLowCost: false, badge: 'bg-red-50 text-red-900 border-red-200' },
  OU: { name: 'Croatia Airlines', isLowCost: false, badge: 'bg-sky-50 text-sky-900 border-sky-200' },
  JU: { name: 'Air Serbia', isLowCost: false, badge: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
  KL: { name: 'KLM', isLowCost: false, badge: 'bg-cyan-50 text-cyan-900 border-cyan-200' },
  AF: { name: 'Air France', isLowCost: false, badge: 'bg-blue-50 text-blue-900 border-blue-200' },
  LO: { name: 'LOT Polish Airlines', isLowCost: false, badge: 'bg-blue-50 text-blue-900 border-blue-200' },
  TK: { name: 'Turkish Airlines', isLowCost: false, badge: 'bg-rose-50 text-rose-900 border-rose-200' },
  AZ: { name: 'ITA Airways', isLowCost: false, badge: 'bg-sky-50 text-sky-900 border-sky-200' },
  BA: { name: 'British Airways', isLowCost: false, badge: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
  IB: { name: 'Iberia', isLowCost: false, badge: 'bg-amber-50 text-amber-900 border-amber-200' }
};

export function resolveAirlinesInfo(codes) {
  if (!Array.isArray(codes) || codes.length === 0) {
    return {
      label: 'Preverjen prevoznik',
      isLowCost: false,
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
    };
  }
  const uniqueCodes = [...new Set(codes.map((c) => String(c).toUpperCase()))];
  const names = uniqueCodes.map((c) => AIRLINES_CATALOG[c]?.name || c);
  const anyLowCost = uniqueCodes.some((c) => LOW_COST_AIRLINE_CODES.has(c));
  const primaryMeta = AIRLINES_CATALOG[uniqueCodes[0]];

  return {
    label: names.join(' + '),
    isLowCost: anyLowCost,
    badgeClass: primaryMeta?.badge || 'bg-slate-100 text-slate-800 border-slate-300'
  };
}

// ============================================================================
// 12 MESECEV V LETU 2027 (+ POSEBNI NAČIN "ALL_MONTHS")
// ============================================================================
export const ALL_MONTHS_KEY = 'ALL_MONTHS';

export const SLOVENIAN_MONTHS = [
  'Januar', 'Februar', 'Marec', 'April', 'Maj', 'Junij',
  'Julij', 'Avgust', 'September', 'Oktober', 'November', 'December'
];

export const SEASONAL_FACTORS = [
  0.80, 0.82, 0.90, 1.02, 1.06, 1.24, 1.38, 1.42, 1.08, 0.92, 0.78, 0.98
];

export const AVAILABLE_MONTHS = SLOVENIAN_MONTHS.map((name, idx) => {
  const year = 2027;
  const mm = String(idx + 1).padStart(2, '0');
  const lastDay = new Date(year, idx + 1, 0).getDate();
  return {
    key: `${year}-${mm}`,
    monthIndex: idx,
    nameOnly: name,
    label: `${name} ${year}`,
    shortLabel: `${name.slice(0, 3)} ${String(year).slice(-2)}`,
    shortMonth: name.slice(0, 3),
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
    kiwiDateFrom: `01/${mm}/${year}`,
    kiwiDateTo: `${String(lastDay).padStart(2, '0')}/${mm}/${year}`
  };
});

// ============================================================================
// RAZŠIRJENE REALISTIČNE LINIJE ZA VSEH 7 LETALIŠČ (DIREKTNE + 1 POSTANEK)
// ============================================================================
export const AIRPORT_DEMO_ROUTES = {
  LJU: [
    // Direktne linije z Brnika (vključno z novimi prevozniki Vueling, Norwegian, easyJet, airBaltic, Iberia, Luxair, flydubai)
    { dest: 'BCN', basePrice: 88, bestMonth: 3, bestDays: 7, airlineCode: 'VY', duration: 135, stops: 0, refAvg: 190 },
    { dest: 'MAN', basePrice: 102, bestMonth: 1, bestDays: 7, airlineCode: 'U2', duration: 155, stops: 0, refAvg: 235 },
    { dest: 'CPH', basePrice: 96, bestMonth: 4, bestDays: 7, airlineCode: 'DY', duration: 110, stops: 0, refAvg: 230 },
    { dest: 'SKP', basePrice: 54, bestMonth: 2, bestDays: 4, airlineCode: 'W6', duration: 95, stops: 0 },
    { dest: 'LGW', basePrice: 78, bestMonth: 1, bestDays: 4, airlineCode: 'U2', duration: 135, stops: 0 },
    { dest: 'BEG', basePrice: 78, bestMonth: 2, bestDays: 3, airlineCode: 'JU', duration: 75, stops: 0 },
    { dest: 'RIX', basePrice: 92, bestMonth: 4, bestDays: 5, airlineCode: 'BT', duration: 145, stops: 0 },
    { dest: 'LUX', basePrice: 98, bestMonth: 3, bestDays: 4, airlineCode: 'LG', duration: 105, stops: 0 },
    { dest: 'AMS', basePrice: 109, bestMonth: 2, bestDays: 4, airlineCode: 'HV', duration: 115, stops: 0 },
    { dest: 'MAD', basePrice: 115, bestMonth: 4, bestDays: 5, airlineCode: 'IB', duration: 160, stops: 0 },
    { dest: 'ZRH', basePrice: 112, bestMonth: 1, bestDays: 3, airlineCode: 'LX', duration: 80, stops: 0 },
    { dest: 'BRU', basePrice: 116, bestMonth: 2, bestDays: 3, airlineCode: 'SN', duration: 110, stops: 0 },
    { dest: 'WAW', basePrice: 114, bestMonth: 2, bestDays: 4, airlineCode: 'LO', duration: 100, stops: 0 },
    { dest: 'MUC', basePrice: 119, bestMonth: 1, bestDays: 3, airlineCode: 'LH', duration: 65, stops: 0 },
    { dest: 'FRA', basePrice: 124, bestMonth: 1, bestDays: 3, airlineCode: 'LH', duration: 85, stops: 0 },
    { dest: 'CDG', basePrice: 126, bestMonth: 2, bestDays: 4, airlineCode: 'AF', duration: 115, stops: 0 },
    { dest: 'IST', basePrice: 144, bestMonth: 2, bestDays: 5, airlineCode: 'TK', duration: 140, stops: 0 },
    { dest: 'LPA', basePrice: 184, bestMonth: 1, bestDays: 7, airlineCode: 'BT', duration: 295, stops: 0, refAvg: 390 },
    { dest: 'DXB', basePrice: 279, bestMonth: 1, bestDays: 7, airlineCode: 'FZ', duration: 345, stops: 0, refAvg: 480 },
    // Top kupčije z 1 postankom z Brnika (kot na Google Flights Explore)
    { dest: 'FNC', basePrice: 248, bestMonth: 3, bestDays: 6, airlineCode: 'KL', duration: 475, stops: 1, refAvg: 505 },
    { dest: 'KEF', basePrice: 285, bestMonth: 0, bestDays: 8, airlineCode: 'LH', duration: 525, stops: 1, refAvg: 540 },
    { dest: 'FUE', basePrice: 282, bestMonth: 1, bestDays: 7, airlineCode: 'LH', duration: 495, stops: 1, refAvg: 615 },
    { dest: 'TFS', basePrice: 256, bestMonth: 2, bestDays: 7, airlineCode: 'LX', duration: 485, stops: 1, refAvg: 520 },
    { dest: 'LIS', basePrice: 168, bestMonth: 2, bestDays: 5, airlineCode: 'LH', duration: 315, stops: 1, refAvg: 295 },
    { dest: 'OPO', basePrice: 172, bestMonth: 3, bestDays: 5, airlineCode: 'LX', duration: 305, stops: 1, refAvg: 300 },
    { dest: 'ATH', basePrice: 142, bestMonth: 3, bestDays: 5, airlineCode: 'JU', duration: 240, stops: 1, refAvg: 255 },
    { dest: 'MLA', basePrice: 158, bestMonth: 2, bestDays: 5, airlineCode: 'LH', duration: 265, stops: 1, refAvg: 270 }
  ],
  VCE: [
    { dest: 'CTA', basePrice: 30, airlineCode: 'FR', duration: 105, stops: 0 },
    { dest: 'PMO', basePrice: 32, airlineCode: 'FR', duration: 95, stops: 0 },
    { dest: 'NAP', basePrice: 34, airlineCode: 'U2', duration: 80, stops: 0 },
    { dest: 'BCN', basePrice: 44, airlineCode: 'VY', duration: 115, stops: 0 },
    { dest: 'LGW', basePrice: 44, airlineCode: 'U2', duration: 130, stops: 0 },
    { dest: 'MAN', basePrice: 48, airlineCode: 'U2', duration: 150, stops: 0 },
    { dest: 'EDI', basePrice: 54, airlineCode: 'U2', duration: 165, stops: 0 },
    { dest: 'ORY', basePrice: 52, airlineCode: 'TO', duration: 110, stops: 0 },
    { dest: 'MAD', basePrice: 58, airlineCode: 'IB', duration: 150, stops: 0 },
    { dest: 'LIS', basePrice: 59, airlineCode: 'FR', duration: 185, stops: 0 },
    { dest: 'ATH', basePrice: 62, airlineCode: 'V7', duration: 135, stops: 0 },
    { dest: 'JTR', basePrice: 74, airlineCode: 'V7', duration: 150, stops: 0 },
    { dest: 'CPH', basePrice: 64, airlineCode: 'DY', duration: 125, stops: 0 },
    { dest: 'TFS', basePrice: 96, airlineCode: 'FR', duration: 280, stops: 0 },
    { dest: 'FUE', basePrice: 98, airlineCode: 'FR', duration: 270, stops: 0 },
    { dest: 'RAK', basePrice: 78, airlineCode: 'FR', duration: 215, stops: 0 },
    { dest: 'KEF', basePrice: 189, airlineCode: 'LH', duration: 460, stops: 1, refAvg: 390 }
  ],
  TSF: [
    { dest: 'MLA', basePrice: 24, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'TIA', basePrice: 25, airlineCode: 'W6', duration: 95, stops: 0 },
    { dest: 'SKP', basePrice: 26, airlineCode: 'W6', duration: 100, stops: 0 },
    { dest: 'CRL', basePrice: 28, airlineCode: 'FR', duration: 105, stops: 0 },
    { dest: 'STN', basePrice: 29, airlineCode: 'FR', duration: 130, stops: 0 },
    { dest: 'GDN', basePrice: 29, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'BVA', basePrice: 31, airlineCode: 'FR', duration: 110, stops: 0 },
    { dest: 'VLC', basePrice: 34, airlineCode: 'FR', duration: 125, stops: 0 },
    { dest: 'SVQ', basePrice: 39, airlineCode: 'FR', duration: 165, stops: 0 },
    { dest: 'AGP', basePrice: 38, airlineCode: 'FR', duration: 160, stops: 0 },
    { dest: 'PMI', basePrice: 35, airlineCode: 'FR', duration: 110, stops: 0 },
    { dest: 'OPO', basePrice: 44, airlineCode: 'FR', duration: 175, stops: 0 },
    { dest: 'PFO', basePrice: 42, airlineCode: 'FR', duration: 195, stops: 0 },
    { dest: 'RAK', basePrice: 58, airlineCode: 'FR', duration: 215, stops: 0 },
    { dest: 'TFS', basePrice: 88, airlineCode: 'FR', duration: 280, stops: 0 },
    { dest: 'LPA', basePrice: 94, airlineCode: 'FR', duration: 285, stops: 0 }
  ],
  ZAG: [
    { dest: 'STN', basePrice: 29, airlineCode: 'FR', duration: 140, stops: 0 },
    { dest: 'MAN', basePrice: 36, airlineCode: 'FR', duration: 155, stops: 0 },
    { dest: 'CRL', basePrice: 31, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'BVA', basePrice: 34, airlineCode: 'FR', duration: 120, stops: 0 },
    { dest: 'MLA', basePrice: 32, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'DUB', basePrice: 44, airlineCode: 'FR', duration: 170, stops: 0 },
    { dest: 'GRO', basePrice: 36, airlineCode: 'FR', duration: 120, stops: 0 },
    { dest: 'AGP', basePrice: 42, airlineCode: 'FR', duration: 175, stops: 0 },
    { dest: 'ALC', basePrice: 39, airlineCode: 'FR', duration: 155, stops: 0 },
    { dest: 'ACE', basePrice: 86, airlineCode: 'FR', duration: 275, stops: 0 },
    { dest: 'NAP', basePrice: 33, airlineCode: 'FR', duration: 85, stops: 0 },
    { dest: 'BSL', basePrice: 38, airlineCode: 'FR', duration: 95, stops: 0 },
    { dest: 'MMX', basePrice: 34, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'PFO', basePrice: 44, airlineCode: 'FR', duration: 180, stops: 0 },
    { dest: 'CPH', basePrice: 98, airlineCode: 'OU', duration: 120, stops: 0 }
  ],
  TRS: [
    { dest: 'STN', basePrice: 27, airlineCode: 'FR', duration: 130, stops: 0 },
    { dest: 'CRL', basePrice: 28, airlineCode: 'FR', duration: 105, stops: 0 },
    { dest: 'BRI', basePrice: 25, airlineCode: 'FR', duration: 85, stops: 0 },
    { dest: 'PMO', basePrice: 29, airlineCode: 'FR', duration: 100, stops: 0 },
    { dest: 'CTA', basePrice: 29, airlineCode: 'FR', duration: 105, stops: 0 },
    { dest: 'CAG', basePrice: 31, airlineCode: 'FR', duration: 95, stops: 0 },
    { dest: 'BCN', basePrice: 34, airlineCode: 'FR', duration: 115, stops: 0 },
    { dest: 'VLC', basePrice: 35, airlineCode: 'FR', duration: 125, stops: 0 },
    { dest: 'SVQ', basePrice: 41, airlineCode: 'FR', duration: 165, stops: 0 },
    { dest: 'DUB', basePrice: 46, airlineCode: 'FR', duration: 165, stops: 0 },
    { dest: 'BER', basePrice: 34, airlineCode: 'FR', duration: 95, stops: 0 },
    { dest: 'KRK', basePrice: 32, airlineCode: 'FR', duration: 90, stops: 0 },
    { dest: 'ARN', basePrice: 44, airlineCode: 'FR', duration: 155, stops: 0 }
  ],
  GRZ: [
    { dest: 'BER', basePrice: 68, airlineCode: 'EW', duration: 85, stops: 0 },
    { dest: 'HAM', basePrice: 74, airlineCode: 'EW', duration: 95, stops: 0 },
    { dest: 'DUS', basePrice: 79, airlineCode: 'EW', duration: 90, stops: 0 },
    { dest: 'PMI', basePrice: 82, airlineCode: 'EW', duration: 135, stops: 0 },
    { dest: 'HER', basePrice: 128, airlineCode: 'EW', duration: 155, stops: 0 },
    { dest: 'LPA', basePrice: 194, airlineCode: 'EW', duration: 295, stops: 0 },
    { dest: 'TFS', basePrice: 198, airlineCode: 'EW', duration: 300, stops: 0 },
    { dest: 'VIE', basePrice: 95, airlineCode: 'OS', duration: 40, stops: 0 },
    { dest: 'MUC', basePrice: 118, airlineCode: 'LH', duration: 55, stops: 0 },
    { dest: 'FRA', basePrice: 126, airlineCode: 'LH', duration: 80, stops: 0 },
    { dest: 'ZRH', basePrice: 122, airlineCode: 'LX', duration: 75, stops: 0 }
  ],
  KLU: [
    { dest: 'STN', basePrice: 29, airlineCode: 'FR', duration: 130, stops: 0 },
    { dest: 'ALC', basePrice: 36, airlineCode: 'FR', duration: 155, stops: 0 },
    { dest: 'PMI', basePrice: 38, airlineCode: 'FR', duration: 120, stops: 0 },
    { dest: 'CGN', basePrice: 64, airlineCode: 'EW', duration: 85, stops: 0 },
    { dest: 'HAM', basePrice: 69, airlineCode: 'EW', duration: 95, stops: 0 },
    { dest: 'VIE', basePrice: 92, airlineCode: 'OS', duration: 45, stops: 0 },
    { dest: 'FNC', basePrice: 239, airlineCode: 'OS', duration: 450, stops: 1, refAvg: 480 }
  ]
};

// ============================================================================
// POMOŽNE FUNKCIJE
// ============================================================================
export function formatDateSi(isoDateStr) {
  if (!isoDateStr) return '';
  const parts = isoDateStr.split('-');
  if (parts.length !== 3) return isoDateStr;
  return `${Number(parts[2])}. ${Number(parts[1])}. ${parts[0]}`;
}

export function formatShortDateSi(isoDateStr) {
  if (!isoDateStr) return '';
  const parts = isoDateStr.split('-');
  if (parts.length !== 3) return isoDateStr;
  return `${Number(parts[2])}. ${Number(parts[1])}.`;
}

export function diffDaysBetween(startIso, endIso) {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

export function formatDurationMinutes(mins) {
  if (!mins || mins <= 0) return 'Direktni let';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} h ${m} min`;
}

export function computeDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 850;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function buildGoogleFlightsUrl(origin, destination, depDate, retDate) {
  const query = `Povratni leti iz ${origin} v ${destination} ${depDate} do ${retDate}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}&curr=EUR&hl=sl-SI`;
}

export function decorateFlightMeta(flight) {
  const originMeta = ORIGIN_AIRPORTS.find((a) => a.code === flight.origin) || ORIGIN_AIRPORTS[1];
  const destMeta = IATA_LOCATIONS[flight.destination] || {
    city: flight.cityName || flight.destination,
    country: flight.countryName || 'Evropa',
    lat: 48.8,
    lon: 10.5,
    vibes: ['capitals'],
    tagline: 'Evropski pobeg z ugodno povratno letalsko povezavo',
    image: PHOTO_BY_VIBE.central
  };

  const distanceKm = computeDistanceKm(originMeta.lat, originMeta.lon, destMeta.lat, destMeta.lon);
  const transferCostEur = originMeta.transferCostEur || 0;
  const depMonthNum = Number((flight.departureDate || '2027-05-01').split('-')[1] || 5);
  const flightMonthIndex = Math.max(0, Math.min(11, depMonthNum - 1));
  const flightMonthKey = (flight.departureDate || '2027-05-01').slice(0, 7);

  return {
    ...flight,
    flightMonthIndex,
    flightMonthKey,
    flightMonthName: SLOVENIAN_MONTHS[flightMonthIndex],
    originLat: originMeta.lat,
    originLon: originMeta.lon,
    originCityOnly: originMeta.cityOnly || originMeta.shortName,
    driveKmFromLju: originMeta.driveKmFromLju || 0,
    driveMinsFromLju: originMeta.driveMinsFromLju || 0,
    transferCostEur,
    totalDoorToDoorPrice: flight.price + transferCostEur,
    destLat: destMeta.lat,
    destLon: destMeta.lon,
    vibes: destMeta.vibes || ['capitals'],
    tagline: destMeta.tagline,
    image: destMeta.image || PHOTO_BY_VIBE.central,
    distanceKm
  };
}

// Cene iz vgrajenega kataloga so izračunane, zato nikoli ne štejejo kot ugodna ponudba
function markAsEstimate(stats) {
  return {
    ...stats,
    tier: 'estimate',
    label: 'Ocena',
    diffEur: 0,
    diffPct: 0,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    barColor: 'bg-slate-400',
    recommendationTitle: 'Ocena – za to relacijo še ni prave cene',
    recommendationText:
      'Znesek je izračunan iz običajne cene in sezone, zato ni prava ponudba. Pred odločitvijo preveri ceno na Google Flights.'
  };
}

export function getHistoricalStatsForRoute(
  originCode,
  destCode,
  monthIndex,
  monthKey,
  isLowCost,
  currentPrice,
  remoteDb = null
) {
  const routes = AIRPORT_DEMO_ROUTES[originCode] || [];
  const knownRoute = routes.find((r) => r.dest === destCode);

  const exactRouteKey = `${originCode}_${destCode}_${monthKey}`;
  const exactRemoteStat = remoteDb?.routeStats?.[exactRouteKey] || null;

  let baseAnnualAvg;
  if (knownRoute?.refAvg) {
    baseAnnualAvg = knownRoute.refAvg;
  } else if (knownRoute) {
    baseAnnualAvg = Math.round(knownRoute.basePrice * 1.48);
  } else if (isLowCost) {
    baseAnnualAvg = Math.max(54, Math.round((currentPrice || 65) * 1.42));
  } else {
    baseAnnualAvg = Math.max(135, Math.round((currentPrice || 145) * 1.32));
  }

  const seasonMult = SEASONAL_FACTORS[monthIndex] ?? 1.0;
  let seasonalAvg = Math.max(28, Math.round(baseAnnualAvg * seasonMult));
  let historicalMin = Math.max(18, Math.round(seasonalAvg * (isLowCost ? 0.52 : 0.62)));
  let historicalHigh = Math.max(
    seasonalAvg + 28,
    Math.round(seasonalAvg * (isLowCost ? 1.68 : 1.52))
  );

  // Če imamo že več dni meritev v JSON bazi (vsaj 4 različni dnevi), uporabimo merjeno povprečje
  const hasRichRealSamples = Boolean(exactRemoteStat && exactRemoteStat.sampleCount >= 4);
  if (hasRichRealSamples) {
    seasonalAvg = Math.max(22, Math.round(exactRemoteStat.avgPrice));
    historicalMin = Math.max(
      15,
      Math.min(Math.round(currentPrice), Math.round(exactRemoteStat.minPrice))
    );
    historicalHigh = Math.max(
      seasonalAvg + 15,
      Math.max(Math.round(currentPrice), Math.round(exactRemoteStat.maxPrice))
    );
  }

  const diffEur = Math.round(currentPrice - seasonalAvg);
  const diffPct = Math.round(((currentPrice - seasonalAvg) / seasonalAvg) * 100);

  let tier;
  let label;
  let badgeClass;
  let barColor;
  let recommendationTitle;
  let recommendationText;

  if (diffPct <= -30 || currentPrice <= historicalMin * 1.05) {
    tier = 'exceptional';
    label = 'Izjemna cena';
    badgeClass = 'bg-emerald-100 text-emerald-900 border-emerald-300';
    barColor = 'bg-emerald-500';
    recommendationTitle = 'Kupi zdaj – cena je blizu 12-mesečnega minimuma';
    recommendationText = `Trenutna cena (${Math.round(currentPrice)} €) je ${Math.abs(
      diffPct
    )} % nižja od običajnega povprečja za ta mesec (${seasonalAvg} €). Takšne tarife hitro poidejo.`;
  } else if (diffPct <= -10) {
    tier = 'good';
    label = 'Dobra cena';
    badgeClass = 'bg-teal-50 text-teal-900 border-teal-300';
    barColor = 'bg-teal-500';
    recommendationTitle = 'Ugoden nakup – pod običajnim povprečjem';
    recommendationText = `Prihraniš približno ${Math.abs(diffEur)} € (${Math.abs(
      diffPct
    )} %) glede na povprečno ceno za to relacijo (${seasonalAvg} €).`;
  } else if (diffPct <= 10) {
    tier = 'normal';
    label = 'Običajna cena';
    badgeClass = 'bg-slate-100 text-slate-700 border-slate-300';
    barColor = 'bg-slate-500';
    recommendationTitle = 'Standardna tarifa – spremljaj ali kupi ob fiksnem terminu';
    recommendationText = `Cena je znotraj ±10 % zgodovinskega povprečja (${seasonalAvg} €). Ob prilagodljivih datumih občasno pade proti ${historicalMin} €.`;
  } else {
    tier = 'high';
    label = 'Visoka cena';
    badgeClass = 'bg-orange-100 text-orange-900 border-orange-300';
    barColor = 'bg-orange-500';
    recommendationTitle = `Počakaj – cena običajno pade pod ${Math.round(seasonalAvg * 0.88)} €`;
    recommendationText = `Trenutna ponudba je ${diffPct} % (${diffEur} €) dražja od povprečja za ta mesec (${seasonalAvg} €).`;
  }

  // Brez vsaj 4 meritev je povprečje izračunano, zato nakupa ne priporočamo z gotovostjo
  if (!hasRichRealSamples) {
    if (diffPct <= -10) {
      recommendationTitle = 'Videti je ugodno – glede na ocenjeno povprečje';
      recommendationText = `Cena (${Math.round(currentPrice)} €) je ${Math.abs(
        diffPct
      )} % pod ocenjenim povprečjem (${seasonalAvg} €). Za zanesljivo primerjavo zbiramo še prave cene.`;
    } else if (diffPct > 10) {
      recommendationTitle = 'Videti je drago – glede na ocenjeno povprečje';
    }
  }

  let gaugePercent = 50;
  if (currentPrice <= seasonalAvg) {
    const spanLow = Math.max(1, seasonalAvg - historicalMin);
    const ratio = (currentPrice - historicalMin) / spanLow;
    gaugePercent = Math.max(4, Math.min(50, Math.round(ratio * 50)));
  } else {
    const spanHigh = Math.max(1, historicalHigh - seasonalAvg);
    const ratio = (currentPrice - seasonalAvg) / spanHigh;
    gaugePercent = Math.max(50, Math.min(96, Math.round(50 + ratio * 50)));
  }

  const yearPrefix = monthKey && monthKey.includes('-') ? monthKey.split('-')[0] : '2027';
  const monthlySeries = SLOVENIAN_MONTHS.map((mName, idx) => {
    const mKey = `${yearPrefix}-${String(idx + 1).padStart(2, '0')}`;
    const remoteMonthStat = remoteDb?.routeStats?.[`${originCode}_${destCode}_${mKey}`];
    const mMult = SEASONAL_FACTORS[idx] ?? 1.0;
    const estAvg = Math.max(24, Math.round(baseAnnualAvg * mMult));

    if (remoteMonthStat && remoteMonthStat.sampleCount >= 1) {
      const minMeasured = Math.round(remoteMonthStat.minPrice);
      const avgMeasured =
        remoteMonthStat.sampleCount >= 4
          ? Math.round(remoteMonthStat.avgPrice)
          : Math.max(minMeasured + 12, estAvg);
      return {
        monthIndex: idx,
        monthName: mName,
        shortName: mName.slice(0, 3),
        avgPrice: avgMeasured,
        minPrice: minMeasured,
        maxPrice: Math.max(avgMeasured + 20, Math.round(remoteMonthStat.maxPrice)),
        isRealData: true
      };
    }

    const minVal = Math.max(16, Math.round(estAvg * (isLowCost ? 0.54 : 0.64)));
    const maxVal = Math.max(estAvg + 20, Math.round(estAvg * (isLowCost ? 1.65 : 1.5)));
    return {
      monthIndex: idx,
      monthName: mName,
      shortName: mName.slice(0, 3),
      avgPrice: estAvg,
      minPrice: minVal,
      maxPrice: maxVal,
      isRealData: false
    };
  });

  const sortedCheapestMonths = [...monthlySeries]
    .sort((a, b) => a.minPrice - b.minPrice)
    .slice(0, 3)
    .map((m) => m.monthName);

  return {
    isMeasuredAvg: hasRichRealSamples,
    baseAnnualAvg,
    seasonalAvg,
    historicalMin,
    historicalHigh,
    diffEur,
    diffPct,
    tier,
    label,
    badgeClass,
    barColor,
    gaugePercent,
    recommendationTitle,
    recommendationText,
    monthlySeries,
    cheapestMonths: sortedCheapestMonths,
    isRealHistoricalData: Boolean(exactRemoteStat),
    sampleCount: exactRemoteStat?.sampleCount || 0
  };
}

// Generiranje enega meseca iz referenčnega kataloga
export function generateDemoFlightsForSingleMonth(
  originCode,
  monthObj,
  durationBounds,
  nonStopOnly,
  lowCostOnly,
  maxPrice
) {
  const originsToGenerate = originCode === 'ALL' ? SINGLE_AIRPORT_CODES : [originCode];
  const seasonMult = SEASONAL_FACTORS[monthObj.monthIndex] ?? 1.0;
  const results = [];

  originsToGenerate.forEach((apCode, apIdx) => {
    const originMeta = ORIGIN_AIRPORTS.find((a) => a.code === apCode);
    const routes = AIRPORT_DEMO_ROUTES[apCode] || [];

    routes.forEach((route, rIdx) => {
      const stopsCount = Number(route.stops || 0);
      if (nonStopOnly && stopsCount > 0) return;

      const airlineInfo = resolveAirlinesInfo([route.airlineCode]);
      if (lowCostOnly && !airlineInfo.isLowCost) return;

      let stayDays;
      if (
        route.bestDays &&
        route.bestDays >= durationBounds.from &&
        route.bestDays <= durationBounds.to
      ) {
        stayDays = route.bestDays;
      } else {
        const staySpan = Math.max(0, durationBounds.to - durationBounds.from);
        stayDays = durationBounds.from + ((rIdx + apIdx) % (staySpan + 1));
      }

      const startDayNum = 5 + ((rIdx * 3 + apIdx * 2 + monthObj.monthIndex) % 18);
      const depDate = `${monthObj.key}-${String(startDayNum).padStart(2, '0')}`;
      const retObj = new Date(`${depDate}T00:00:00Z`);
      retObj.setUTCDate(retObj.getUTCDate() + stayDays);
      const retDate = retObj.toISOString().split('T')[0];

      // Če ima relacija svoj "bestMonth", v tistem mesecu doseže akcijsko najnižjo ceno
      let variance;
      if (route.bestMonth === monthObj.monthIndex) {
        variance = 0.80 / seasonMult * (route.bestMonth <= 1 ? 1.0 : 1.04);
      } else {
        const priceVariancePattern = [0.78, 0.85, 0.92, 1.03, 1.12, 0.82, 0.95];
        variance = priceVariancePattern[(rIdx + monthObj.monthIndex) % priceVariancePattern.length];
      }

      const price = Math.max(19, Math.round(route.basePrice * seasonMult * variance));
      if (maxPrice && maxPrice < 400 && price > maxPrice) return;

      const destMeta = IATA_LOCATIONS[route.dest] || {
        city: route.dest,
        country: 'Evropa'
      };

      results.push({
        id: `cat-${apCode}-${route.dest}-${monthObj.key}-${stayDays}`,
        origin: apCode,
        originName: originMeta?.name || apCode,
        originShort: originMeta?.shortName || apCode,
        originCountry: originMeta?.countryCode || '',
        destination: route.dest,
        cityName: destMeta.city,
        countryName: destMeta.country,
        departureDate: depDate,
        returnDate: retDate,
        stayDays,
        price,
        currency: 'EUR',
        stops: stopsCount,
        airlineCodes: [route.airlineCode],
        airline: airlineInfo.label,
        airlineBadgeClass: airlineInfo.badgeClass,
        isLowCost: airlineInfo.isLowCost,
        durationMinutes: route.duration,
        bookingUrl: buildGoogleFlightsUrl(apCode, route.dest, depDate, retDate),
        bookingLabel: 'Google Flights',
        isLivePrice: false,
        source: 'CATALOG'
      });
    });
  });

  return results;
}

// Podpora za posamezen mesec ALI "ALL_MONTHS" (najcenejši let čez vseh 12 mesecev)
export function generateDemoFlights(
  originCode,
  monthObjOrAll,
  durationBounds,
  nonStopOnly,
  lowCostOnly,
  maxPrice
) {
  if (monthObjOrAll && monthObjOrAll.key !== ALL_MONTHS_KEY) {
    return generateDemoFlightsForSingleMonth(
      originCode,
      monthObjOrAll,
      durationBounds,
      nonStopOnly,
      lowCostOnly,
      maxPrice
    );
  }

  const bestByPair = new Map();
  AVAILABLE_MONTHS.forEach((mObj) => {
    const monthDeals = generateDemoFlightsForSingleMonth(
      originCode,
      mObj,
      durationBounds,
      nonStopOnly,
      lowCostOnly,
      maxPrice
    );
    monthDeals.forEach((deal) => {
      const pairKey = `${deal.origin}::${deal.destination}`;
      const existing = bestByPair.get(pairKey);
      if (!existing || deal.price < existing.price) {
        bestByPair.set(pairKey, deal);
      }
    });
  });

  return Array.from(bestByPair.values());
}

function mapSnapshotsToFlights(
  snapshots,
  origin,
  selectedMonthKey,
  durationBounds,
  nonStopOnly,
  maxPrice
) {
  if (!Array.isArray(snapshots) || snapshots.length === 0) return [];
  const originsToMatch = origin === 'ALL' ? new Set(SINGLE_AIRPORT_CODES) : new Set([origin]);

  const matching = snapshots.filter((s) => {
    if (!originsToMatch.has(s.origin)) return false;
    if (selectedMonthKey !== ALL_MONTHS_KEY && s.monthKey !== selectedMonthKey) return false;
    if (nonStopOnly && Number(s.stops || 0) > 0) return false;
    if (maxPrice && maxPrice < 400 && Number(s.price) > maxPrice) return false;
    const stay = Number(s.stayDays || 4);
    if (stay < durationBounds.from || stay > durationBounds.to) return false;
    return true;
  });

  // Za posamezen mesec vzamemo najnovejši posnetek, za ALL_MONTHS pa najnižjo ceno čez leto
  const bestByPair = new Map();
  matching.forEach((snap) => {
    const pairKey = `${snap.origin}::${snap.destination}`;
    const existing = bestByPair.get(pairKey);
    if (!existing) {
      bestByPair.set(pairKey, snap);
    } else if (selectedMonthKey === ALL_MONTHS_KEY) {
      if (Number(snap.price) < Number(existing.price)) {
        bestByPair.set(pairKey, snap);
      }
    } else if ((snap.date || '').localeCompare(existing.date || '') >= 0 && Number(snap.price) <= Number(existing.price)) {
      bestByPair.set(pairKey, snap);
    }
  });

  return Array.from(bestByPair.values()).map((snap, idx) => {
    const originMeta = ORIGIN_AIRPORTS.find((a) => a.code === snap.origin);
    const fallbackDest = IATA_LOCATIONS[snap.destination];
    const airlineNames = Array.isArray(snap.airlines) ? snap.airlines : [];
    const isLowCost = airlineNames.some((name) =>
      ['Ryanair', 'Wizz Air', 'easyJet', 'Volotea', 'Vueling', 'Norwegian', 'Eurowings', 'Transavia'].some(
        (lc) => String(name).toLowerCase().includes(lc.toLowerCase())
      )
    );

    const citySi =
      fallbackDest?.city ||
      CITY_NAME_TO_SI[snap.cityTo] ||
      snap.cityTo ||
      snap.destination;
    const countrySi =
      fallbackDest?.country ||
      COUNTRY_NAME_TO_SI[snap.countryTo] ||
      snap.countryTo ||
      'Evropa';

    const isRyanair = snap.provider === 'RYANAIR_LIVE' ||
      (snap.provider !== 'GOOGLE_FLIGHTS' && airlineNames.includes('Ryanair'));

    return {
      id: `live-${snap.origin}-${snap.destination}-${snap.monthKey}-${idx}`,
      origin: snap.origin,
      originName: originMeta?.name || snap.origin,
      originShort: originMeta?.shortName || snap.origin,
      originCountry: originMeta?.countryCode || '',
      destination: snap.destination,
      cityName: citySi,
      countryName: countrySi,
      departureDate: snap.departureDate,
      returnDate: snap.returnDate || snap.departureDate,
      stayDays: Number(snap.stayDays || 4),
      price: Math.round(Number(snap.price)),
      currency: 'EUR',
      stops: Number(snap.stops || 0),
      airlineCodes: [],
      airline: airlineNames.join(' + ') || 'Preverjen prevoznik',
      airlineBadgeClass: isLowCost
        ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
        : 'bg-slate-100 text-slate-800 border-slate-300',
      isLowCost,
      durationMinutes: snap.durationMinutes || null,
      bookingUrl:
        snap.deepLink ||
        buildGoogleFlightsUrl(
          snap.origin,
          snap.destination,
          snap.departureDate,
          snap.returnDate || snap.departureDate
        ),
      bookingLabel: isRyanair
        ? 'Ryanair v živo'
        : snap.deepLink
        ? 'Rezerviraj (Kiwi)'
        : 'Google Flights',
      isLivePrice: true,
      source: snap.provider || 'GITHUB_JSON'
    };
  });
}

export const HISTORY_STORAGE_KEY = 'regional_flights_price_history_v1';
export const REMOTE_DB_URL_KEY = 'regional_flights_github_json_url_v1';
export const REMOTE_DB_CACHE_KEY = 'regional_flights_github_json_cache_v2';
export const SAVED_WISHLIST_KEY = 'regional_flights_wishlist_v1';

// ============================================================================
// GLAVNI HOOK ISKALNIKA LETOV
// ============================================================================
export function useFlightFinder() {
  const [dataSource, setDataSource] = useState(() => {
    if (safeStorage.getItem('kiwi_tequila_api_key')) return 'kiwi';
    if (safeStorage.getItem('amadeus_client_id')) return 'amadeus';
    return 'hybrid'; // Pametno združi žive Ryanair/GitHub JSON cene + celoten katalog 7 letališč (vključno z LJU)
  });

  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedFlightForHistory, setSelectedFlightForHistory] = useState(null);

  const [githubJsonUrl, setGithubJsonUrl] = useState(
    () => safeStorage.getItem(REMOTE_DB_URL_KEY) || ''
  );
  const [remoteHistoryDb, setRemoteHistoryDb] = useState(() => {
    try {
      const cached = safeStorage.getItem(REMOTE_DB_CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [remoteDbSyncing, setRemoteDbSyncing] = useState(false);

  const [autoScanRunning, setAutoScanRunning] = useState(false);
  const [autoScanProgress, setAutoScanProgress] = useState({ current: 0, total: 12, label: '' });

  const [priceHistoryLog, setPriceHistoryLog] = useState(() => {
    try {
      const saved = safeStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [savedFlights, setSavedFlights] = useState(() => {
    try {
      const raw = safeStorage.getItem(SAVED_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [kiwiApiKey, setKiwiApiKey] = useState(
    () => safeStorage.getItem('kiwi_tequila_api_key') || ''
  );
  const [clientId, setClientId] = useState(() => safeStorage.getItem('amadeus_client_id') || '');
  const [clientSecret, setClientSecret] = useState(
    () => safeStorage.getItem('amadeus_client_secret') || ''
  );
  const [amadeusEnv, setAmadeusEnv] = useState(() => safeStorage.getItem('amadeus_env') || 'test');
  const [rememberCreds, setRememberCreds] = useState(true);
  const [tokenCache, setTokenCache] = useState({ token: null, expiresAt: 0, env: 'test' });

  // NADGRAJENI PRIVZETI FILTRI (Vsi meseci, do 300 €, 2–9 dni, tudi 1 postanek!)
  const [origin, setOrigin] = useState('ALL');
  const [selectedMonthKey, setSelectedMonthKey] = useState(ALL_MONTHS_KEY);
  const [durationPreset, setDurationPreset] = useState('2-9');
  const [customDays, setCustomDays] = useState(5);
  const [maxPrice, setMaxPrice] = useState(300);
  const [nonStopOnly, setNonStopOnly] = useState(false);
  const [lowCostOnly, setLowCostOnly] = useState(false);
  const [dealTierFilter, setDealTierFilter] = useState('all');
  const [selectedVibe, setSelectedVibe] = useState('all');
  const [includeTransferCost, setIncludeTransferCost] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('deal'); // Privzeto prikaži največje prihranke na vrhu (kot Google Flights Explore!)

  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [infoBanner, setInfoBanner] = useState(null);

  const selectedMonthObj = useMemo(() => {
    if (selectedMonthKey === ALL_MONTHS_KEY) {
      return {
        key: ALL_MONTHS_KEY,
        monthIndex: 4,
        nameOnly: 'Vsi meseci',
        label: 'Vsi meseci (Top kupčije 2027)',
        shortLabel: 'Vsi meseci',
        shortMonth: 'Vsi',
        startDate: '2027-01-01',
        endDate: '2027-06-30',
        kiwiDateFrom: '01/01/2027',
        kiwiDateTo: '30/06/2027'
      };
    }
    return AVAILABLE_MONTHS.find((m) => m.key === selectedMonthKey) || AVAILABLE_MONTHS[0];
  }, [selectedMonthKey]);

  const selectedOriginMeta = useMemo(
    () => ORIGIN_AIRPORTS.find((a) => a.code === origin) || ORIGIN_AIRPORTS[0],
    [origin]
  );

  const durationBounds = useMemo(() => {
    switch (durationPreset) {
      case '2-9':
        return { from: 2, to: 9, label: '2–9 dni (vsa trajanja)' };
      case '2-4':
        return { from: 2, to: 4, label: 'Vikend (2–4 dni)' };
      case '5-9':
        return { from: 5, to: 9, label: 'Počitnice (5–9 dni)' };
      case '2-3':
        return { from: 2, to: 3, label: 'Kratek skok (2–3 dni)' };
      case '7':
        return { from: 6, to: 8, label: 'En teden (~7 dni)' };
      default:
        return {
          from: customDays,
          to: customDays,
          label: `${customDays} dni`
        };
    }
  }, [durationPreset, customDays]);

  useEffect(() => {
    if (!rememberCreds) {
      safeStorage.removeItem('kiwi_tequila_api_key');
      safeStorage.removeItem('amadeus_client_id');
      safeStorage.removeItem('amadeus_client_secret');
      return;
    }
    if (kiwiApiKey) safeStorage.setItem('kiwi_tequila_api_key', kiwiApiKey);
    if (clientId) safeStorage.setItem('amadeus_client_id', clientId);
    if (clientSecret) safeStorage.setItem('amadeus_client_secret', clientSecret);
    safeStorage.setItem('amadeus_env', amadeusEnv);
  }, [kiwiApiKey, clientId, clientSecret, amadeusEnv, rememberCreds]);

  useEffect(() => {
    safeStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(priceHistoryLog.slice(0, 500)));
  }, [priceHistoryLog]);

  useEffect(() => {
    safeStorage.setItem(SAVED_WISHLIST_KEY, JSON.stringify(savedFlights.slice(0, 24)));
  }, [savedFlights]);

  const toggleSavedFlight = useCallback((flight) => {
    setSavedFlights((prev) => {
      const exists = prev.some((item) => item.id === flight.id);
      if (exists) return prev.filter((item) => item.id !== flight.id);
      return [flight, ...prev].slice(0, 12);
    });
  }, []);

  const syncRemoteJsonDatabase = useCallback(
    async (overrideUrl = null, silent = false) => {
      const targetUrl = (overrideUrl !== null ? overrideUrl : githubJsonUrl).trim();
      if (!targetUrl) {
        if (!silent) setErrorMsg('Vnesi veljaven GitHub Raw URL do data/price-history.json.');
        return null;
      }
      if (!silent) setRemoteDbSyncing(true);
      try {
        const cacheBuster = targetUrl.includes('?') ? `&_t=${Date.now()}` : `?_t=${Date.now()}`;
        const res = await fetch(`${targetUrl}${cacheBuster}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status} pri prenosu JSON baze.`);
        const parsed = await res.json();
        if (parsed && (parsed.routeStats || Array.isArray(parsed.snapshots))) {
          setRemoteHistoryDb(parsed);
          safeStorage.setItem(REMOTE_DB_CACHE_KEY, JSON.stringify(parsed));
          safeStorage.setItem(REMOTE_DB_URL_KEY, targetUrl);
          if (!silent) {
            setInfoBanner(
              `Sinhronizirana živa JSON baza (${parsed?.meta?.totalSnapshots ?? parsed?.snapshots?.length ?? 0} relacij).`
            );
          }
          return parsed;
        }
      } catch (err) {
        if (!silent) setErrorMsg(err?.message || 'Ni bilo mogoče naložiti price-history.json.');
      } finally {
        if (!silent) setRemoteDbSyncing(false);
      }
      return null;
    },
    [githubJsonUrl]
  );

  const handleUploadJsonFile = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}'));
        if (!parsed.routeStats && !Array.isArray(parsed.snapshots)) {
          throw new Error('Datoteka nima veljavne strukture price-history.json.');
        }
        setRemoteHistoryDb(parsed);
        safeStorage.setItem(REMOTE_DB_CACHE_KEY, JSON.stringify(parsed));
        setDataSource('hybrid');
        setInfoBanner(`Uvožena JSON baza "${file.name}" (${parsed?.snapshots?.length ?? 0} meritev).`);
      } catch (err) {
        setErrorMsg(err?.message || 'Napaka pri branju JSON datoteke.');
      }
    };
    reader.readAsText(file);
  }, []);

  const recordPricesToHistory = useCallback(
    (items, sourceTag, showToast = false) => {
      if (!Array.isArray(items) || items.length === 0) return;
      const nowIso = new Date().toISOString();
      const newEntries = items.slice(0, 20).map((f, idx) => ({
        id: `log-${Date.now()}-${idx}-${f.origin}-${f.destination}`,
        timestamp: nowIso,
        origin: f.origin,
        originName: f.originName,
        destination: f.destination,
        cityName: f.cityName,
        monthKey: selectedMonthObj.key,
        monthLabel: selectedMonthObj.label,
        stayDays: f.stayDays,
        airline: f.airline,
        price: Math.round(f.price),
        source: sourceTag
      }));
      setPriceHistoryLog((prev) => [...newEntries, ...prev].slice(0, 500));
      if (showToast) {
        setInfoBanner(`Zabeleženih ${newEntries.length} cen v Zgodovino meritev.`);
      }
    },
    [selectedMonthObj]
  );

  // Sinhroni izračun za Hybrid (Živi JSON + katalog 7 letališč), Samo JSON ali Katalog
  const syncDerivedFlights = useMemo(() => {
    const liveFlights = mapSnapshotsToFlights(
      remoteHistoryDb?.snapshots,
      origin,
      selectedMonthKey,
      durationBounds,
      nonStopOnly,
      maxPrice
    );

    if (dataSource === 'github_json') {
      return liveFlights;
    }

    if (dataSource === 'demo') {
      return generateDemoFlights(
        origin,
        selectedMonthObj,
        durationBounds,
        nonStopOnly,
        lowCostOnly,
        maxPrice
      );
    }

    if (dataSource === 'hybrid') {
      const catalogFlights = generateDemoFlights(
        origin,
        selectedMonthObj,
        durationBounds,
        nonStopOnly,
        lowCostOnly,
        maxPrice
      );
      if (liveFlights.length === 0) return catalogFlights;

      // Žive cene (npr. Ryanair Live iz price-history.json) imajo prednost,
      // katalog pa dopolni LJU, GRZ ter lete z 1 postankom (Madeira, Kanarci, Islandija...)
      const mergedMap = new Map();
      liveFlights.forEach((lf) => {
        mergedMap.set(`${lf.origin}::${lf.destination}`, lf);
      });
      catalogFlights.forEach((cf) => {
        const key = `${cf.origin}::${cf.destination}`;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, cf);
        }
      });
      return Array.from(mergedMap.values());
    }

    return null;
  }, [
    dataSource,
    remoteHistoryDb,
    origin,
    selectedMonthKey,
    selectedMonthObj,
    durationBounds,
    nonStopOnly,
    lowCostOnly,
    maxPrice
  ]);

  const fetchKiwiTequilaFlights = useCallback(async () => {
    if (!kiwiApiKey.trim()) {
      throw new Error('Vnesi Kiwi.com Tequila API ključ v meniju Viri & API.');
    }
    const flyFromParam = origin === 'ALL' ? SINGLE_AIRPORT_CODES.join(',') : origin;
    const params = new URLSearchParams({
      fly_from: flyFromParam,
      date_from: selectedMonthObj.kiwiDateFrom,
      date_to: selectedMonthObj.kiwiDateTo,
      nights_in_dst_from: String(durationBounds.from),
      nights_in_dst_to: String(durationBounds.to),
      flight_type: 'round',
      curr: 'EUR',
      sort: 'price',
      max_stopovers: nonStopOnly ? '0' : '1',
      limit: '200'
    });
    if (maxPrice && maxPrice < 400) params.set('price_to', String(maxPrice));

    const response = await fetch(`https://api.tequila.kiwi.com/v2/search?${params.toString()}`, {
      headers: { apikey: kiwiApiKey.trim(), Accept: 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`Kiwi API napaka (HTTP ${response.status}). Preveri ključ.`);
    }

    const payload = await response.json();
    const rawItems = Array.isArray(payload?.data) ? payload.data : [];
    const cheapestByPair = new Map();

    rawItems.forEach((item, idx) => {
      const flyFrom = item.flyFrom || origin;
      const flyTo = item.flyTo || item.cityCodeTo || '';
      const cityToRaw = item.cityTo || flyTo;
      const pairKey = `${flyFrom}::${flyTo}`;
      const price = Math.round(Number(item.price || 0));
      if (!flyTo || price <= 0) return;

      const existing = cheapestByPair.get(pairKey);
      if (existing && existing.price <= price) return;

      const originMeta = ORIGIN_AIRPORTS.find((a) => a.code === flyFrom);
      const airlineInfo = resolveAirlinesInfo(item.airlines || []);
      const routes = Array.isArray(item.route) ? item.route : [];
      const outboundLegs = routes.filter((r) => r.return === 0);
      const outbound = routes[0];
      const retLeg = routes.find((r) => r.return === 1) || routes[routes.length - 1];
      const depDate = (outbound?.local_departure || item.local_departure || '').split('T')[0];
      const retDate = (retLeg?.local_departure || retLeg?.local_arrival || depDate).split('T')[0];
      const stops = outboundLegs.length > 0 ? Math.max(0, outboundLegs.length - 1) : 0;

      cheapestByPair.set(pairKey, {
        id: `kiwi-${flyFrom}-${flyTo}-${idx}`,
        origin: flyFrom,
        originName: originMeta?.name || flyFrom,
        originShort: originMeta?.shortName || flyFrom,
        originCountry: originMeta?.countryCode || '',
        destination: flyTo,
        cityName: IATA_LOCATIONS[flyTo]?.city || CITY_NAME_TO_SI[cityToRaw] || cityToRaw,
        countryName:
          IATA_LOCATIONS[flyTo]?.country ||
          COUNTRY_NAME_TO_SI[item?.countryTo?.name] ||
          item?.countryTo?.name ||
          'Evropa',
        departureDate: depDate || selectedMonthObj.startDate,
        returnDate: retDate || selectedMonthObj.startDate,
        stayDays: Number(item.nightsInDest || durationBounds.from),
        price,
        currency: 'EUR',
        stops,
        airlineCodes: item.airlines || [],
        airline: airlineInfo.label,
        airlineBadgeClass: airlineInfo.badgeClass,
        isLowCost: airlineInfo.isLowCost,
        durationMinutes: item?.duration?.departure ? Math.round(item.duration.departure / 60) : null,
        bookingUrl: item.deep_link || buildGoogleFlightsUrl(flyFrom, flyTo, depDate, retDate),
        bookingLabel: item.deep_link ? 'Rezerviraj (Kiwi)' : 'Preveri karto',
        isLivePrice: true,
        source: 'KIWI'
      });
    });

    const mapped = Array.from(cheapestByPair.values());
    setFlights(mapped);
    if (mapped.length > 0) recordPricesToHistory(mapped, 'KIWI_LIVE', false);
  }, [kiwiApiKey, origin, selectedMonthObj, durationBounds, maxPrice, nonStopOnly, recordPricesToHistory]);

  const getAmadeusToken = useCallback(async () => {
    const baseUrl =
      amadeusEnv === 'prod' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';
    if (
      tokenCache.token &&
      tokenCache.env === amadeusEnv &&
      Date.now() < tokenCache.expiresAt - 15000
    ) {
      return { token: tokenCache.token, baseUrl };
    }
    const res = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId.trim(),
        client_secret: clientSecret.trim()
      })
    });
    if (!res.ok) throw new Error(`Amadeus OAuth2 napaka (HTTP ${res.status}).`);
    const data = await res.json();
    setTokenCache({
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in || 1799) * 1000,
      env: amadeusEnv
    });
    return { token: data.access_token, baseUrl };
  }, [amadeusEnv, clientId, clientSecret, tokenCache]);

  const fetchAmadeusFlights = useCallback(async () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      throw new Error('Vnesi Amadeus Client ID in Secret v meniju Viri & API.');
    }
    const { token, baseUrl } = await getAmadeusToken();
    const targetOrigin = origin === 'ALL' ? 'VCE' : origin;
    const params = new URLSearchParams({
      origin: targetOrigin,
      departureDate: `${selectedMonthObj.startDate},${selectedMonthObj.endDate}`,
      oneWay: 'false',
      duration:
        durationBounds.from === durationBounds.to
          ? String(durationBounds.from)
          : `${durationBounds.from},${durationBounds.to}`,
      nonStop: nonStopOnly ? 'true' : 'false',
      viewBy: 'DESTINATION'
    });
    if (maxPrice && maxPrice < 400) params.set('maxPrice', String(maxPrice));

    const res = await fetch(`${baseUrl}/v1/shopping/flight-destinations?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(`Amadeus API napaka (HTTP ${res.status}).`);
    const payload = await res.json();
    const rawItems = Array.isArray(payload?.data) ? payload.data : [];
    const originMeta = ORIGIN_AIRPORTS.find((a) => a.code === targetOrigin);

    const mapped = rawItems.map((item, idx) => {
      const destCode = item.destination || '';
      const destMeta = IATA_LOCATIONS[destCode] || { city: destCode, country: 'Evropa' };
      const price = Math.round(Number(item?.price?.total || 0));
      const stayDays = diffDaysBetween(item.departureDate, item.returnDate);

      return {
        id: `amadeus-${targetOrigin}-${destCode}-${idx}`,
        origin: targetOrigin,
        originName: originMeta?.name || targetOrigin,
        originShort: originMeta?.shortName || targetOrigin,
        originCountry: originMeta?.countryCode || '',
        destination: destCode,
        cityName: destMeta.city,
        countryName: destMeta.country,
        departureDate: item.departureDate,
        returnDate: item.returnDate,
        stayDays,
        price,
        currency: 'EUR',
        stops: nonStopOnly ? 0 : 1,
        airlineCodes: [],
        airline: 'Amadeus mreža',
        airlineBadgeClass: 'bg-blue-50 text-blue-900 border-blue-200',
        isLowCost: false,
        durationMinutes: null,
        bookingUrl: buildGoogleFlightsUrl(targetOrigin, destCode, item.departureDate, item.returnDate),
        bookingLabel: 'Google Flights',
        isLivePrice: true,
        source: 'AMADEUS'
      };
    });

    setFlights(mapped);
    if (mapped.length > 0) recordPricesToHistory(mapped, 'AMADEUS_LIVE', false);
  }, [
    clientId,
    clientSecret,
    getAmadeusToken,
    origin,
    selectedMonthObj,
    durationBounds,
    nonStopOnly,
    maxPrice,
    recordPricesToHistory
  ]);

  const searchFlights = useCallback(async () => {
    setErrorMsg(null);
    if (dataSource === 'demo' || dataSource === 'hybrid') return;
    if (dataSource === 'github_json') {
      if (
        !remoteHistoryDb ||
        !Array.isArray(remoteHistoryDb.snapshots) ||
        remoteHistoryDb.snapshots.length === 0
      ) {
        setErrorMsg('Dnevna JSON baza še nima zajetih meritev.');
      }
      return;
    }
    setLoading(true);
    try {
      if (dataSource === 'kiwi') {
        await fetchKiwiTequilaFlights();
      } else if (dataSource === 'amadeus') {
        await fetchAmadeusFlights();
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Napaka pri pridobivanju letalskih ponudb.');
      setFlights([]);
    } finally {
      setLoading(false);
    }
  }, [dataSource, remoteHistoryDb, fetchKiwiTequilaFlights, fetchAmadeusFlights]);

  // Samodejno preberi lokalno / objavljeno datoteko ./data/price-history.json ob zagonu
  useEffect(() => {
    let cancelled = false;
    async function probeBundledPriceHistory() {
      try {
        const res = await fetch(`./data/price-history.json?_t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const parsed = await res.json();
        if (
          !cancelled &&
          parsed &&
          Array.isArray(parsed.snapshots) &&
          parsed.snapshots.length > 0
        ) {
          setRemoteHistoryDb(parsed);
          safeStorage.setItem(REMOTE_DB_CACHE_KEY, JSON.stringify(parsed));
        }
      } catch {
        // Če datoteka še ne obstaja, deluje hibridni katalog
      }
    }
    probeBundledPriceHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (dataSource !== 'kiwi' && dataSource !== 'amadeus') return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) searchFlights();
    });
    return () => {
      active = false;
    };
  }, [dataSource, searchFlights]);

  const activeRawFlights = syncDerivedFlights !== null ? syncDerivedFlights : flights;

  const runFullYearAutoScan = useCallback(async () => {
    if (autoScanRunning) return;
    setAutoScanRunning(true);
    try {
      for (let i = 0; i < AVAILABLE_MONTHS.length; i++) {
        const mObj = AVAILABLE_MONTHS[i];
        setAutoScanProgress({ current: i + 1, total: AVAILABLE_MONTHS.length, label: mObj.label });
        const items = generateDemoFlightsForSingleMonth(
          origin,
          mObj,
          durationBounds,
          nonStopOnly,
          lowCostOnly,
          maxPrice
        );
        const nowIso = new Date().toISOString();
        const entries = items.slice(0, 14).map((f, idx) => ({
          id: `autoscan-${Date.now()}-${i}-${idx}-${f.origin}-${f.destination}`,
          timestamp: nowIso,
          origin: f.origin,
          originName: f.originName,
          destination: f.destination,
          cityName: f.cityName,
          monthKey: mObj.key,
          monthLabel: mObj.label,
          stayDays: f.stayDays,
          airline: f.airline,
          price: Math.round(f.price),
          source: f.source === 'CATALOG' ? 'OCENA' : 'AUTO_SCAN'
        }));
        setPriceHistoryLog((prev) => [...entries, ...prev].slice(0, 500));
        await new Promise((r) => setTimeout(r, 75));
      }
      setInfoBanner('12-mesečni sken zaključen — meritve shranjene v Zgodovini cen.');
    } finally {
      setAutoScanRunning(false);
    }
  }, [autoScanRunning, origin, durationBounds, nonStopOnly, lowCostOnly, maxPrice]);

  const enrichedFlights = useMemo(() => {
    return activeRawFlights.map((raw) => {
      const decorated = decorateFlightMeta(raw);
      const isEstimate = raw.source === 'CATALOG';
      const stats = getHistoricalStatsForRoute(
        raw.origin,
        raw.destination,
        decorated.flightMonthIndex,
        decorated.flightMonthKey,
        raw.isLowCost,
        raw.price,
        remoteHistoryDb
      );
      return {
        ...decorated,
        isEstimate,
        effectivePrice: includeTransferCost ? decorated.totalDoorToDoorPrice : decorated.price,
        dealStats: isEstimate ? markAsEstimate(stats) : stats
      };
    });
  }, [activeRawFlights, remoteHistoryDb, includeTransferCost]);

  const filteredAndSortedFlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedFlights.filter((f) => {
      if (lowCostOnly && !f.isLowCost) return false;
      if (nonStopOnly && f.stops > 0) return false;
      if (selectedVibe !== 'all' && !f.vibes.includes(selectedVibe)) return false;
      if (dealTierFilter === 'exceptional' && f.dealStats.tier !== 'exceptional') return false;
      if (
        dealTierFilter === 'good_plus' &&
        f.dealStats.tier !== 'exceptional' &&
        f.dealStats.tier !== 'good'
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${f.cityName} ${f.countryName} ${f.destination} ${f.origin} ${f.originName} ${f.airline}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      // Prave cene so vedno pred ocenami
      if (a.isEstimate !== b.isEstimate) return a.isEstimate ? 1 : -1;
      if (sortBy === 'deal') {
        return a.dealStats.diffPct - b.dealStats.diffPct || a.effectivePrice - b.effectivePrice;
      }
      if (sortBy === 'date') {
        return a.departureDate.localeCompare(b.departureDate) || a.effectivePrice - b.effectivePrice;
      }
      return a.effectivePrice - b.effectivePrice;
    });

    return list;
  }, [enrichedFlights, lowCostOnly, nonStopOnly, selectedVibe, dealTierFilter, searchQuery, sortBy]);

  // 12-mesečni pregled najnižjih cen (upošteva tudi žive posnetke v remoteHistoryDb)
  const monthlyOverview = useMemo(() => {
    return AVAILABLE_MONTHS.map((mObj) => {
      const liveForMonth = mapSnapshotsToFlights(
        remoteHistoryDb?.snapshots,
        origin,
        mObj.key,
        durationBounds,
        nonStopOnly,
        400
      );
      const catForMonth = generateDemoFlightsForSingleMonth(
        origin,
        mObj,
        durationBounds,
        nonStopOnly,
        lowCostOnly,
        400
      );
      // Ocene uporabimo le za mesece, za katere ni nobene prave cene
      const isEstimate = liveForMonth.length === 0 && dataSource !== 'github_json';
      const combined = isEstimate ? catForMonth : liveForMonth;
      const minVal = combined.length > 0 ? Math.min(...combined.map((x) => x.price)) : 29;
      const avgVal =
        combined.length > 0
          ? Math.round(combined.reduce((s, x) => s + x.price, 0) / combined.length)
          : 75;
      return {
        ...mObj,
        minPrice: minVal,
        avgPrice: avgVal,
        isEstimate
      };
    });
  }, [origin, durationBounds, nonStopOnly, lowCostOnly, remoteHistoryDb, dataSource]);

  const summaryStats = useMemo(() => {
    if (filteredAndSortedFlights.length === 0) {
      return { minPrice: 0, avgPrice: 0, count: 0, goodDealsCount: 0, bestSavingPct: 0, liveCount: 0 };
    }
    const realFlights = filteredAndSortedFlights.filter((f) => !f.isEstimate);
    const isEstimate = realFlights.length === 0;
    const prices = (isEstimate ? filteredAndSortedFlights : realFlights).map((f) => f.effectivePrice);
    const minPrice = Math.min(...prices);
    const avgPrice = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
    const goodDealsCount = filteredAndSortedFlights.filter(
      (f) => f.dealStats.tier === 'exceptional' || f.dealStats.tier === 'good'
    ).length;
    const liveCount = filteredAndSortedFlights.filter((f) => f.isLivePrice).length;
    const minDiffPct = Math.min(...filteredAndSortedFlights.map((f) => f.dealStats.diffPct));
    return {
      minPrice,
      avgPrice,
      isEstimate,
      count: filteredAndSortedFlights.length,
      goodDealsCount,
      liveCount,
      bestSavingPct: minDiffPct < 0 ? Math.abs(minDiffPct) : 0
    };
  }, [filteredAndSortedFlights]);

  const activeSourceLabel = useMemo(() => {
    const liveSnapCount = remoteHistoryDb?.snapshots?.length ?? 0;
    if (dataSource === 'hybrid') {
      return liveSnapCount > 0
        ? `Žive cene + 7 letališč (${liveSnapCount})`
        : '7 letališč (Hibridni katalog)';
    }
    if (dataSource === 'github_json') {
      return liveSnapCount > 0 ? `Samo živi JSON (${liveSnapCount})` : 'GitHub JSON';
    }
    if (dataSource === 'kiwi') return 'Kiwi Tequila Live';
    if (dataSource === 'amadeus') return `Amadeus Live (${amadeusEnv})`;
    return 'Katalog 7 letališč';
  }, [dataSource, amadeusEnv, remoteHistoryDb]);

  const exportHistoryCsv = useCallback(() => {
    if (priceHistoryLog.length === 0) return;
    const headers = [
      'Cas_meritve', 'Odhod_IATA', 'Odhod_mesto', 'Cilj_IATA', 'Cilj_mesto',
      'Mesec', 'Dni_bivanja', 'Prevoznik', 'Cena_EUR', 'Vir'
    ];
    const rows = priceHistoryLog.map((row) =>
      [
        row.timestamp,
        row.origin,
        `"${row.originName}"`,
        row.destination,
        `"${row.cityName}"`,
        `"${row.monthLabel}"`,
        row.stayDays,
        `"${row.airline}"`,
        row.price,
        row.source
      ].join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `historian-cen-letov-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [priceHistoryLog]);

  return {
    dataSource,
    setDataSource,
    activeSourceLabel,
    apiModalOpen,
    setApiModalOpen,
    historyModalOpen,
    setHistoryModalOpen,
    selectedFlightForHistory,
    setSelectedFlightForHistory,
    githubJsonUrl,
    setGithubJsonUrl,
    remoteHistoryDb,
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
    origin,
    setOrigin,
    selectedOriginMeta,
    selectedMonthKey,
    setSelectedMonthKey,
    selectedMonthObj,
    monthlyOverview,
    durationPreset,
    setDurationPreset,
    customDays,
    setCustomDays,
    durationBounds,
    maxPrice,
    setMaxPrice,
    nonStopOnly,
    setNonStopOnly,
    lowCostOnly,
    setLowCostOnly,
    dealTierFilter,
    setDealTierFilter,
    selectedVibe,
    setSelectedVibe,
    includeTransferCost,
    setIncludeTransferCost,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    flights: filteredAndSortedFlights,
    summaryStats,
    loading,
    errorMsg,
    setErrorMsg,
    infoBanner,
    setInfoBanner,
    searchFlights,
    autoScanRunning,
    autoScanProgress,
    runFullYearAutoScan,
    priceHistoryLog,
    setPriceHistoryLog,
    recordPricesToHistory,
    exportHistoryCsv,
    savedFlights,
    toggleSavedFlight
  };
}
