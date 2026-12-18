// src/data/indianStocks.ts

export function formatInr(value: number, decimals = 2): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return `₹${value.toFixed(decimals)}`;
  }
}

export interface IndianIndex {
  symbol: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  value: number;
  changePercent: number;
  sparkline: number[];
}

export interface SupplyChainNode {
  ticker: string;
  name: string;
  role: 'Supplier' | 'Customer' | 'Peer';
  exposure: string;
  relationshipDetail: string;
  price: number;
  changePercent: number;
  weight: number;
  confidence?: 'High' | 'Medium' | 'Low';
  sourceTitle?: string;
  sourceUrl?: string;
  reportedDate?: string;
  verifiedTicker?: boolean;
}

export type ChartTimeframe = '1D' | '1W' | '1M' | '1Y';

export interface IndianStock {
  ticker: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  sector: string;
  industry: string;
  price: number;
  change: number;
  changePercent: number;
  marketCap: string;
  peRatio: string;
  eps: string;
  dividendYield: string;
  high52W: number;
  low52W: number;
  avgVolume: string;
  beta: string;
  ceo: string;
  founded: string;
  employees: string;
  headquarters: string;
  isin: string;
  about: string;
  aiBrief: string;
  aiRisks: string;
  researchFocus: string;
  logoUrl?: string;
  tvSymbol?: string;
  sparkline1D: number[];
  sparkline1W: number[];
  sparkline1M: number[];
  sparkline1Y: number[];
  supplyChain: SupplyChainNode[];
}

export interface OhlcvBar {
  date: Date;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const SECTORS = [
  'All',
  'Energy',
  'IT',
  'Banking',
  'Auto',
  'Telecom',
  'Pharma',
  'Defence',
  'Metals',
  'Tech',
] as const;

/** Checks whether NSE/BSE regular equity trading is open (Mon-Fri, 09:15-15:30 IST). */
export function isIndianMarketOpen(utcNow: Date = new Date()): boolean {
  const istMs = utcNow.getTime() + (5 * 60 + 30) * 60 * 1000;
  const ist = new Date(istMs);
  const day = ist.getUTCDay(); // 0 = Sun, 6 = Sat
  if (day === 0 || day === 6) return false;
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return minutes >= 9 * 60 + 15 && minutes <= 15 * 60 + 30;
}

export const INDIAN_INDICES: IndianIndex[] = [
  {
    symbol: 'NIFTY 50',
    name: 'NSE Benchmark 50',
    exchange: 'NSE',
    value: 24685.4,
    changePercent: 0.78,
    sparkline: [24410, 24455, 24430, 24520, 24590, 24565, 24640, 24685],
  },
  {
    symbol: 'SENSEX',
    name: 'BSE Sensitive 30',
    exchange: 'BSE',
    value: 81492.15,
    changePercent: 0.72,
    sparkline: [80850, 80940, 80910, 81110, 81240, 81205, 81380, 81492],
  },
  {
    symbol: 'BANK NIFTY',
    name: 'NSE Banking Index',
    exchange: 'NSE',
    value: 53124.8,
    changePercent: 1.05,
    sparkline: [52410, 52530, 52610, 52580, 52790, 52920, 53010, 53124],
  },
  {
    symbol: 'NIFTY IT',
    name: 'NSE Information Tech',
    exchange: 'NSE',
    value: 43812.6,
    changePercent: -0.34,
    sparkline: [44080, 44010, 43950, 43990, 43870, 43840, 43790, 43812],
  },
  {
    symbol: 'INDIA VIX',
    name: 'NSE Volatility Index',
    exchange: 'NSE',
    value: 13.42,
    changePercent: -4.18,
    sparkline: [14.3, 14.1, 14.2, 13.9, 13.8, 13.7, 13.5, 13.42],
  },
];

export const INDIAN_STOCKS: IndianStock[] = [
  {
    ticker: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    sector: 'Energy',
    industry: 'Integrated Energy, Telecom & Retail',
    price: 1294.6,
    change: 18.45,
    changePercent: 1.45,
    marketCap: '₹17.52L Cr',
    peRatio: '25.4',
    eps: '₹50.96',
    dividendYield: '0.39%',
    high52W: 1608.8,
    low52W: 1217.0,
    avgVolume: '14.8M',
    beta: '1.08',
    ceo: 'Mukesh D. Ambani',
    founded: '1966',
    employees: '347,362',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE002A01018',
    about:
      "Reliance Industries is India's largest private-sector conglomerate spanning Jamnagar O2C refining, Jio Platforms digital telecom, Reliance Retail, and Jamnagar New Energy giga-factories.",
    aiBrief:
      'Jio Platforms ARPU expansion and Reliance Retail store productivity offset soft O2C petrochemical spreads. Capex intensity is moderating as 5G rollout completes, pointing to stronger free cash flow inflection over FY26–FY27.',
    aiRisks:
      'Refining margin compression from global capacity additions and potential telecom tariff elasticity remain key monitorables.',
    researchFocus: 'Energy & Digital Mix',
    sparkline1D: [1274, 1277, 1281, 1279, 1285, 1289, 1292, 1294.6],
    sparkline1W: [1258, 1264, 1272, 1269, 1280, 1286, 1294.6],
    sparkline1M: [1238, 1245, 1262, 1255, 1274, 1281, 1288, 1294.6],
    sparkline1Y: [1190, 1240, 1360, 1480, 1540, 1380, 1270, 1294.6],
    supplyChain: [
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'EPC & Giga-Factories',
        relationshipDetail:
          'Primary EPC engineering partner for Jamnagar refinery expansions and solar giga-complex buildouts.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.92,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Enterprise Cloud & OSS',
        relationshipDetail:
          'Provides enterprise ERP, cloud modernization, and retail supply-chain software integration.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.68,
      },
      {
        ticker: 'SUNPHARMA',
        name: 'Sun Pharmaceutical',
        role: 'Customer',
        exposure: 'Petrochemical Intermediates',
        relationshipDetail:
          "Sources specialty petrochemical solvents and packaging polymers from Reliance's O2C division.",
        price: 1814.5,
        changePercent: 0.84,
        weight: 0.62,
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Customer',
        exposure: 'Reliance Retail Financing',
        relationshipDetail:
          'Co-powers point-of-sale consumer durable EMIs across Reliance Digital and Smart stores.',
        price: 6912.0,
        changePercent: 0.65,
        weight: 0.78,
      },
      {
        ticker: 'ONGC',
        name: 'Oil & Natural Gas Corp. Ltd.',
        role: 'Peer',
        exposure: 'Upstream Oil & Gas',
        relationshipDetail:
          'Competes in Indian domestic hydrocarbon exploration, crude supply, and energy value chains.',
        price: 0,
        changePercent: 0,
        weight: 0.88,
      },
      {
        ticker: 'BPCL',
        name: 'Bharat Petroleum Corp. Ltd.',
        role: 'Peer',
        exposure: 'Refining & Fuel Retail',
        relationshipDetail:
          'Direct competitor in crude oil refining, petrochemical derivatives, and pan-India fuel retail.',
        price: 0,
        changePercent: 0,
        weight: 0.84,
      },
      {
        ticker: 'JPL',
        name: 'Jio Platforms Limited',
        role: 'Customer',
        exposure: 'Listed Telecom Affiliate',
        relationshipDetail:
          'Separately listed Reliance group digital and 5G telecom arm anchored by Reliance Retail distribution.',
        price: 0,
        changePercent: 0,
        weight: 0.91,
      },
    ],
  },
  {
    ticker: 'TATAMOTORS',
    name: 'Tata Motors Ltd.',
    exchange: 'NSE',
    sector: 'Auto',
    industry: 'Automobiles & Electric Mobility',
    price: 812.35,
    change: 21.8,
    changePercent: 2.76,
    marketCap: '₹2.99L Cr',
    peRatio: '9.4',
    eps: '₹86.42',
    dividendYield: '0.74%',
    high52W: 1179.0,
    low52W: 717.7,
    avgVolume: '18.2M',
    beta: '1.31',
    ceo: 'Shailesh Chandra (PV & EV)',
    founded: '1945',
    employees: '91,496',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE155A01022',
    about:
      "Tata Motors leads India's passenger electric vehicle transition with over 65% EV market share while operating dominant domestic commercial vehicles and luxury marque Jaguar Land Rover (JLR).",
    aiBrief:
      'Upcoming demerger separating Commercial Vehicles and Passenger/EV businesses unlocks clearer valuation multiples. JLR net debt reduction ahead of schedule strengthens consolidated balance sheet quality.',
    aiRisks:
      'Slowdown in European luxury demand, domestic PV inventory normalization, and rising EV competition from domestic OEMs.',
    researchFocus: 'EV & JLR Margins',
    sparkline1D: [791, 795, 798, 801, 804, 808, 810, 812.35],
    sparkline1W: [776, 782, 788, 795, 799, 806, 812.35],
    sparkline1M: [754, 768, 782, 775, 794, 802, 812.35],
    sparkline1Y: [790, 920, 1020, 1140, 1060, 910, 780, 812.35],
    supplyChain: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Automotive Flat Steel',
        relationshipDetail:
          'Supplies high-strength galvanized automotive sheet steel for Nexon, Harrier, and commercial chassis.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.94,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Connected EV & SDV Tech',
        relationshipDetail:
          'Builds connected-car telematics, battery management firmware, and JLR software-defined vehicle stacks.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.85,
      },
      {
        ticker: 'ETERNAL',
        name: 'Eternal Ltd.',
        role: 'Customer',
        exposure: 'EV Last-Mile Fleet',
        relationshipDetail:
          'Procures Tata Ace EV and passenger electric fleets for urban food and Blinkit logistics partners.',
        price: 274.85,
        changePercent: 3.14,
        weight: 0.66,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Customer',
        exposure: 'Dealer & Retail Auto Loans',
        relationshipDetail:
          'Preferred retail auto finance partner funding passenger and commercial vehicle showroom purchases.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.72,
      },
      {
        ticker: 'M&M',
        name: 'Mahindra & Mahindra Ltd.',
        role: 'Peer',
        exposure: 'SUV & Electric SUV Rivalry',
        relationshipDetail:
          'Primary Indian rival in mid-size SUVs and mass-market electric SUVs (Nexon.ev vs XUV400 / BE 6).',
        price: 3042.8,
        changePercent: 1.88,
        weight: 0.9,
      },
      {
        ticker: 'MARUTI',
        name: 'Maruti Suzuki India Ltd.',
        role: 'Peer',
        exposure: 'Passenger Vehicles',
        relationshipDetail:
          'Competes directly across compact SUVs, hatchbacks, and CNG passenger mobility in India.',
        price: 11480.0,
        changePercent: -0.54,
        weight: 0.82,
      },
    ],
  },
  {
    ticker: 'TCS',
    name: 'Tata Consultancy Services Ltd.',
    exchange: 'NSE',
    sector: 'IT',
    industry: 'IT Services & Enterprise Consulting',
    price: 4168.9,
    change: -17.6,
    changePercent: -0.42,
    marketCap: '₹15.08L Cr',
    peRatio: '31.2',
    eps: '₹133.62',
    dividendYield: '1.38%',
    high52W: 4592.25,
    low52W: 3591.5,
    avgVolume: '2.1M',
    beta: '0.78',
    ceo: 'K. Krithivasan',
    founded: '1968',
    employees: '601,546',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE467B01029',
    about:
      "Tata Consultancy Services is India's largest IT services exporter, delivering digital transformation, cloud migration, and AI-led enterprise platforms across BFSI, retail, and telecom verticals.",
    aiBrief:
      'Total Contract Value (TCV) bookings remain resilient at $8.6B+ per quarter led by BFSI recovery and GenAI cloud modernization. Operating margins hold steady near 24.6% despite wage normalization.',
    aiRisks:
      'Discretionary tech spend delays in European manufacturing and elevated onsite visa compliance costs.',
    researchFocus: 'Global IT Deal Book',
    sparkline1D: [4190, 4186, 4182, 4175, 4178, 4171, 4165, 4168.9],
    sparkline1W: [4215, 4208, 4194, 4199, 4185, 4174, 4168.9],
    sparkline1M: [4110, 4150, 4220, 4240, 4195, 4182, 4168.9],
    sparkline1Y: [3680, 3890, 3940, 4120, 4490, 4310, 4140, 4168.9],
    supplyChain: [
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Supplier',
        exposure: 'Enterprise Fiber & Cloud',
        relationshipDetail:
          'Delivers dedicated MPLS connectivity and data center links across TCS campuses in India.',
        price: 1642.3,
        changePercent: 1.92,
        weight: 0.7,
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'IT Campus Infrastructure',
        relationshipDetail:
          'Constructs green-certified global delivery centers and engineering campuses for TCS.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.58,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Customer',
        exposure: 'Core Banking Platforms',
        relationshipDetail:
          'Long-term client running TCS BaNCS core banking and cloud payment modernization workloads.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.88,
      },
      {
        ticker: 'TATAMOTORS',
        name: 'Tata Motors Ltd.',
        role: 'Customer',
        exposure: 'Automotive Digital Twin',
        relationshipDetail:
          'Sister Tata group enterprise utilizing TCS engineering R&D for EV and JLR connected mobility.',
        price: 812.35,
        changePercent: 2.76,
        weight: 0.84,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Peer',
        exposure: 'Tier-1 Indian IT Rivalry',
        relationshipDetail:
          'Closest domestic rival competing for global Fortune 500 cloud, SAP, and GenAI transformation deals.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.95,
      },
    ],
  },
  {
    ticker: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking',
    industry: 'Private Sector Banking',
    price: 1762.4,
    change: 19.55,
    changePercent: 1.12,
    marketCap: '₹13.42L Cr',
    peRatio: '19.8',
    eps: '₹89.01',
    dividendYield: '1.11%',
    high52W: 1880.0,
    low52W: 1363.55,
    avgVolume: '16.4M',
    beta: '0.94',
    ceo: 'Sashidhar Jagdishan',
    founded: '1994',
    employees: '213,527',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE040A01034',
    about:
      "HDFC Bank is India's largest private sector lender following its merger with HDFC Ltd., operating over 8,800 branches across retail, mortgage, MSME, and wholesale banking.",
    aiBrief:
      'Deposit mobilization outpaced credit growth for three consecutive quarters, steadily bringing the Credit-Deposit ratio lower. Net Interest Margins are stabilizing around 3.46% with pristine asset quality.',
    aiRisks:
      'Term deposit competition across Indian private banks and potential RBI PSL shortfall provisioning.',
    researchFocus: 'CASA & NIM Trajectory',
    sparkline1D: [1741, 1744, 1749, 1748, 1753, 1758, 1760, 1762.4],
    sparkline1W: [1718, 1726, 1732, 1739, 1745, 1752, 1762.4],
    sparkline1M: [1685, 1702, 1715, 1709, 1734, 1748, 1762.4],
    sparkline1Y: [1420, 1460, 1540, 1650, 1690, 1740, 1710, 1762.4],
    supplyChain: [
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Core Banking & Cloud',
        relationshipDetail:
          'Powers core banking transaction modernization, API gateways, and fraud analytics systems.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.86,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Digital Banking Suite',
        relationshipDetail:
          'Supports mobile banking application engineering and enterprise data warehouse migrations.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.74,
      },
      {
        ticker: 'ETERNAL',
        name: 'Eternal Ltd.',
        role: 'Customer',
        exposure: 'Co-Branded Cards & UPI',
        relationshipDetail:
          'Partnered for co-branded credit cards, instant merchant settlements, and UPI payment rails.',
        price: 274.85,
        changePercent: 3.14,
        weight: 0.65,
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Customer',
        exposure: 'Project & Infra Credit',
        relationshipDetail:
          'Provides working capital guarantees, letters of credit, and project finance for EPC execution.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.78,
      },
      {
        ticker: 'ICICIBANK',
        name: 'ICICI Bank Ltd.',
        role: 'Peer',
        exposure: 'Private Banking Benchmark',
        relationshipDetail:
          'Primary competitor for affluent retail deposits, home loans, and corporate treasury mandates.',
        price: 1318.75,
        changePercent: 0.94,
        weight: 0.95,
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Peer',
        exposure: 'Consumer Credit Overlap',
        relationshipDetail:
          'Competes across personal loans, consumer durables EMI, and SME working capital lending.',
        price: 6912.0,
        changePercent: 0.65,
        weight: 0.8,
      },
    ],
  },
  {
    ticker: 'INFY',
    name: 'Infosys Ltd.',
    exchange: 'NSE',
    sector: 'IT',
    industry: 'IT Services & Digital Engineering',
    price: 1894.15,
    change: -5.3,
    changePercent: -0.28,
    marketCap: '₹7.86L Cr',
    peRatio: '28.9',
    eps: '₹65.54',
    dividendYield: '2.01%',
    high52W: 2006.45,
    low52W: 1358.35,
    avgVolume: '6.8M',
    beta: '0.89',
    ceo: 'Salil Parekh',
    founded: '1981',
    employees: '317,788',
    headquarters: 'Bengaluru, Karnataka',
    isin: 'INE009A01021',
    about:
      'Infosys is a global leader in next-generation digital services and consulting headquartered in Bengaluru, driving AI adoption through its Topaz platform and Cobalt cloud suite.',
    aiBrief:
      'Upward FY25 constant-currency revenue guidance revisions signal broad recovery in financial services and European discretionary transformation deals.',
    aiRisks:
      'Subcontractor cost creep during ramp-ups and heightened competition from global captives (GCCs) in Bengaluru and Hyderabad.',
    researchFocus: 'Cloud & AI Order Book',
    sparkline1D: [1901, 1898, 1903, 1896, 1892, 1895, 1891, 1894.15],
    sparkline1W: [1912, 1908, 1901, 1899, 1895, 1892, 1894.15],
    sparkline1M: [1840, 1865, 1882, 1910, 1904, 1898, 1894.15],
    sparkline1Y: [1430, 1510, 1590, 1740, 1880, 1920, 1875, 1894.15],
    supplyChain: [
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Supplier',
        exposure: 'Campus Fiber & Cloud',
        relationshipDetail:
          'Supplies high-bandwidth leased lines and hybrid cloud interconnects across Bengaluru and Pune hubs.',
        price: 1642.3,
        changePercent: 1.92,
        weight: 0.68,
      },
      {
        ticker: 'ICICIBANK',
        name: 'ICICI Bank Ltd.',
        role: 'Customer',
        exposure: 'Finacle Banking Core',
        relationshipDetail:
          'Major deployment client for Infosys Finacle core banking, treasury, and trade-finance suite.',
        price: 1318.75,
        changePercent: 0.94,
        weight: 0.9,
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Customer',
        exposure: 'Digital Lending Infra',
        relationshipDetail:
          'Uses Infosys Cobalt cloud consulting to scale real-time credit underwriting APIs.',
        price: 6912.0,
        changePercent: 0.65,
        weight: 0.72,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Peer',
        exposure: 'Enterprise IT Rivalry',
        relationshipDetail:
          'Primary peer across global BFSI, retail, and telecom managed-services RFP mandates.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.95,
      },
    ],
  },
  {
    ticker: 'BHARTIARTL',
    name: 'Bharti Airtel Ltd.',
    exchange: 'NSE',
    sector: 'Telecom',
    industry: 'Telecommunications & Digital Infrastructure',
    price: 1642.3,
    change: 30.95,
    changePercent: 1.92,
    marketCap: '₹9.36L Cr',
    peRatio: '54.2',
    eps: '₹30.30',
    dividendYield: '0.49%',
    high52W: 1779.0,
    low52W: 982.1,
    avgVolume: '7.4M',
    beta: '0.82',
    ceo: 'Gopal Vittal',
    founded: '1995',
    employees: '24,380',
    headquarters: 'New Delhi, Delhi NCR',
    isin: 'INE397D01024',
    about:
      "Bharti Airtel is India's premier integrated telecom operator serving 400M+ mobile, broadband, DTH, and enterprise B2B connectivity customers across India and 14 African markets.",
    aiBrief:
      'Industry-leading mobile ARPU crossing ₹233 following tariff repair drives rapid deleveraging and surging free cash flow. Home broadband and Nxtra data centers add high-margin structural growth.',
    aiRisks:
      'African currency devaluation headwinds and potential spectrum renewal outflows.',
    researchFocus: 'ARPU & 5G Capex Cycle',
    sparkline1D: [1612, 1618, 1624, 1621, 1630, 1635, 1639, 1642.3],
    sparkline1W: [1588, 1602, 1610, 1618, 1626, 1633, 1642.3],
    sparkline1M: [1545, 1568, 1592, 1608, 1619, 1628, 1642.3],
    sparkline1Y: [1040, 1180, 1340, 1460, 1580, 1690, 1605, 1642.3],
    supplyChain: [
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'Nxtra Data Centers',
        relationshipDetail:
          'Constructs hyperscale Nxtra edge data centers and nationwide optical fiber trunk routes.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.85,
      },
      {
        ticker: 'BEL',
        name: 'Bharat Electronics Ltd.',
        role: 'Supplier',
        exposure: 'Network & Defence Comms',
        relationshipDetail:
          'Supplies secure optical transmission hardware and domestic telecom electronics modules.',
        price: 308.4,
        changePercent: 1.85,
        weight: 0.6,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Customer',
        exposure: 'Enterprise MPLS & Cloud',
        relationshipDetail:
          'Uses Airtel Business global submarine cables and dedicated enterprise WAN connectivity.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.78,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Customer',
        exposure: 'Global Network Services',
        relationshipDetail:
          'Relies on Airtel enterprise fiber backhaul across Indian software development campuses.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.72,
      },
      {
        ticker: 'INDUSTOWER',
        name: 'Indus Towers Ltd.',
        role: 'Supplier',
        exposure: 'Telecom Tower Infrastructure',
        relationshipDetail:
          'Provides shared passive tower sites and power infrastructure for pan-India 4G/5G coverage.',
        price: 0,
        changePercent: 0,
        weight: 0.89,
      },
      {
        ticker: 'JPL',
        name: 'Jio Platforms Limited',
        role: 'Peer',
        exposure: 'National 5G Duopoly',
        relationshipDetail:
          'Direct pan-India 5G wireless, FTTH broadband, and digital connectivity competitor to Bharti Airtel.',
        price: 0,
        changePercent: 0,
        weight: 0.96,
      },
      {
        ticker: 'IDEA',
        name: 'Vodafone Idea Ltd.',
        role: 'Peer',
        exposure: 'Wireless Telecom Operator',
        relationshipDetail:
          'Competes in pan-India mobile prepaid, postpaid, and enterprise wireless services.',
        price: 0,
        changePercent: 0,
        weight: 0.72,
      },
    ],
  },
  {
    ticker: 'JPL',
    name: 'Jio Platforms Limited',
    exchange: 'NSE',
    sector: 'Telecom',
    industry: 'Wireless Telecommunications & Digital Services',
    price: 0,
    change: 0,
    changePercent: 0,
    marketCap: 'Live on TradingView',
    peRatio: 'Live on TradingView',
    eps: 'Live on TradingView',
    dividendYield: 'Live on TradingView',
    high52W: 0,
    low52W: 0,
    avgVolume: 'Live on TradingView',
    beta: 'N/A',
    ceo: 'Akash Ambani',
    founded: '2019',
    employees: 'NSE Constituent',
    headquarters: 'Navi Mumbai, Maharashtra',
    isin: 'INE0BJO01010',
    about:
      'Jio Platforms Limited (JPL) is India’s largest wireless telecom and digital ecosystem operator spanning 5G mobility, JioFiber home broadband, and JioCloud enterprise connectivity.',
    aiBrief:
      'Pan-India standalone 5G rollout, fixed wireless access (AirFiber), and rising digital ARPU anchor Jio Platforms core telecom cash flows.',
    aiRisks:
      'Ongoing spectrum auctions, 5G monetization pacing, and intense tariff competition in high-value postpaid and home broadband.',
    researchFocus: '5G ARPU & Digital Ecosystem',
    logoUrl: 'https://s3-symbol-logo.tradingview.com/jio-platforms--big.svg',
    sparkline1D: [],
    sparkline1W: [],
    sparkline1M: [],
    sparkline1Y: [],
    supplyChain: [
      {
        ticker: 'INDUSTOWER',
        name: 'Indus Towers Ltd.',
        role: 'Supplier',
        exposure: 'Telecom Tower Infrastructure',
        relationshipDetail:
          'Provides shared passive tower tenancies and power infrastructure supporting nationwide 4G/5G coverage.',
        price: 0,
        changePercent: 0,
        weight: 0.88,
      },
      {
        ticker: 'HFCL',
        name: 'HFCL Ltd.',
        role: 'Supplier',
        exposure: 'Optical Fiber & 5G Gear',
        relationshipDetail:
          'Supplies optical fiber cables, FTTH access nodes, and telecom backhaul transmission equipment.',
        price: 0,
        changePercent: 0,
        weight: 0.84,
      },
      {
        ticker: 'TEJASNET',
        name: 'Tejas Networks Ltd.',
        role: 'Supplier',
        exposure: 'Indigenous 5G RAN Hardware',
        relationshipDetail:
          'Provides indigenous optical networking and 4G/5G radio access hardware across telecom deployments.',
        price: 0,
        changePercent: 0,
        weight: 0.78,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Enterprise Cloud & OSS',
        relationshipDetail:
          'Supports large-scale telecom OSS/BSS software platforms and enterprise digital integration.',
        price: 0,
        changePercent: 0,
        weight: 0.71,
      },
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Peer',
        exposure: 'National 5G Duopoly',
        relationshipDetail:
          'Primary competitor in pan-India 5G mobility, enterprise leased lines, and FTTH broadband.',
        price: 0,
        changePercent: 0,
        weight: 0.96,
      },
      {
        ticker: 'IDEA',
        name: 'Vodafone Idea Ltd.',
        role: 'Peer',
        exposure: 'Wireless Telecom Operator',
        relationshipDetail:
          'Competes across mass-market wireless voice, 4G/5G data, and roaming circles.',
        price: 0,
        changePercent: 0,
        weight: 0.74,
      },
      {
        ticker: 'TATACOMM',
        name: 'Tata Communications Ltd.',
        role: 'Peer',
        exposure: 'Enterprise Fiber & Cloud',
        relationshipDetail:
          'Competes in domestic enterprise connectivity, cloud networking, and managed WAN services.',
        price: 0,
        changePercent: 0,
        weight: 0.76,
      },
    ],
  },
  {
    ticker: 'BAJFINANCE',
    name: 'Bajaj Finance Ltd.',
    exchange: 'NSE',
    sector: 'Banking',
    industry: 'NBFC & Consumer Lending',
    price: 6912.0,
    change: 44.65,
    changePercent: 0.65,
    marketCap: '₹4.28L Cr',
    peRatio: '27.6',
    eps: '₹250.43',
    dividendYield: '0.52%',
    high52W: 7829.0,
    low52W: 6187.8,
    avgVolume: '1.3M',
    beta: '1.14',
    ceo: 'Rajeev Jain',
    founded: '1987',
    employees: '53,782',
    headquarters: 'Pune, Maharashtra',
    isin: 'INE296A01024',
    about:
      "Bajaj Finance is India's most diversified NBFC, powering point-of-sale consumer durable financing, personal loans, SME credit, and digital wealth via its SuperApp.",
    aiBrief:
      'AUM growth continues at 26%+ YoY as omni-channel app origination lowers acquisition costs. Potential RBI repo rate cuts over upcoming quarters serve as a direct tailwind to cost of funds.',
    aiRisks:
      'Unsecured personal loan credit costs rising across lower-ticket cohorts and competitive pressure from universal banks.',
    researchFocus: 'AUM Growth & Asset Quality',
    sparkline1D: [6865, 6872, 6885, 6879, 6894, 6902, 6908, 6912],
    sparkline1W: [6790, 6820, 6845, 6838, 6868, 6890, 6912],
    sparkline1M: [6640, 6710, 6780, 6815, 6850, 6882, 6912],
    sparkline1Y: [7250, 6780, 6540, 6890, 7380, 7120, 6810, 6912],
    supplyChain: [
      {
        ticker: 'ICICIBANK',
        name: 'ICICI Bank Ltd.',
        role: 'Supplier',
        exposure: 'Wholesale Bank Funding',
        relationshipDetail:
          'Extends institutional term credit lines and co-lending facilities for retail loan pools.',
        price: 1318.75,
        changePercent: 0.94,
        weight: 0.84,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Digital Lending Infra',
        relationshipDetail:
          'Supports cloud loan-origination systems and real-time underwriting analytics.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.7,
      },
      {
        ticker: 'RELIANCE',
        name: 'Reliance Retail',
        role: 'Customer',
        exposure: 'In-Store EMI Financing',
        relationshipDetail:
          'Finances consumer electronics and appliance purchases across Reliance Digital showrooms.',
        price: 1294.6,
        changePercent: 1.45,
        weight: 0.88,
      },
      {
        ticker: 'MARUTI',
        name: 'Maruti Suzuki India Ltd.',
        role: 'Customer',
        exposure: 'Dealer & Auto Finance',
        relationshipDetail:
          'Provides two-wheeler and passenger car retail credit across Tier-2 & Tier-3 dealerships.',
        price: 11480.0,
        changePercent: -0.54,
        weight: 0.65,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Peer',
        exposure: 'Consumer Credit Market',
        relationshipDetail:
          'Competes head-to-head in point-of-sale EMI cards, personal loans, and affluent credit cards.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.9,
      },
    ],
  },
  {
    ticker: 'SUNPHARMA',
    name: 'Sun Pharmaceutical Industries',
    exchange: 'NSE',
    sector: 'Pharma',
    industry: 'Specialty & Generic Pharmaceuticals',
    price: 1814.5,
    change: 15.1,
    changePercent: 0.84,
    marketCap: '₹4.35L Cr',
    peRatio: '39.8',
    eps: '₹45.59',
    dividendYield: '0.74%',
    high52W: 1960.35,
    low52W: 1208.5,
    avgVolume: '2.4M',
    beta: '0.58',
    ceo: 'Dilip Shanghvi',
    founded: '1983',
    employees: '41,000',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE044A01036',
    about:
      "Sun Pharma is India's largest pharmaceutical company and a global leader in specialty dermatology and ophthalmology medicines, anchored by branded India formulations and US specialty assets like Ilumya.",
    aiBrief:
      'Global specialty portfolio (Ilumya, Winlevi, Cequa) now drives over 18% of revenue at structurally higher gross margins, insulating earnings from US generic price erosion.',
    aiRisks:
      'USFDA import alert resolution timelines at Halol/Mohali facilities and R&D spend step-up for Phase-3 specialty trials.',
    researchFocus: 'Specialty Pharma Pipeline',
    sparkline1D: [1798, 1802, 1805, 1803, 1808, 1811, 1813, 1814.5],
    sparkline1W: [1776, 1785, 1791, 1798, 1804, 1809, 1814.5],
    sparkline1M: [1748, 1762, 1780, 1794, 1788, 1804, 1814.5],
    sparkline1Y: [1290, 1440, 1520, 1610, 1780, 1910, 1795, 1814.5],
    supplyChain: [
      {
        ticker: 'RELIANCE',
        name: 'Reliance Industries',
        role: 'Supplier',
        exposure: 'Petrochemical Intermediates',
        relationshipDetail:
          'Supplies bulk solvents and pharmaceutical blister packaging polymers.',
        price: 1294.6,
        changePercent: 1.45,
        weight: 0.72,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Clinical Trial Analytics',
        relationshipDetail:
          'Provides regulatory pharmacovigilance platforms and global ERP validation.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.64,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Life Sciences & Compliance IT',
        relationshipDetail:
          'Supports global pharmacovigilance, manufacturing QA digitization, and SAP validation.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.62,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Supplier',
        exposure: 'Treasury & Trade Finance',
        relationshipDetail:
          'Provides working capital, FX hedging, and stockist channel financing across India.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.68,
      },
    ],
  },
  {
    ticker: 'LT',
    name: 'Larsen & Toubro Ltd.',
    exchange: 'NSE',
    sector: 'Defence',
    industry: 'EPC Infrastructure, Heavy Engineering & Defence',
    price: 3684.5,
    change: 42.9,
    changePercent: 1.18,
    marketCap: '₹5.06L Cr',
    peRatio: '36.4',
    eps: '₹101.22',
    dividendYield: '0.76%',
    high52W: 3963.5,
    low52W: 3175.0,
    avgVolume: '2.9M',
    beta: '1.04',
    ceo: 'S. N. Subrahmanyan',
    founded: '1938',
    employees: '61,000',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE018A01030',
    about:
      "Larsen & Toubro is India's premier engineering, procurement, and construction (EPC) powerhouse executing metro rail, expressways, renewable grids, hydrocarbon complexes, and indigenous defence systems.",
    aiBrief:
      'Record ₹5.0+ Lakh Crore order book provides 3+ years of revenue visibility. Working capital ratio tightened to ~14% of sales alongside strong Middle East energy transition wins.',
    aiRisks:
      'Domestic capex execution delays around state budget cycles and raw material steel/copper volatility.',
    researchFocus: 'EPC Order Book & Execution',
    sparkline1D: [3640, 3648, 3655, 3651, 3664, 3672, 3679, 3684.5],
    sparkline1W: [3580, 3602, 3618, 3630, 3650, 3668, 3684.5],
    sparkline1M: [3490, 3530, 3580, 3610, 3625, 3658, 3684.5],
    sparkline1Y: [3320, 3540, 3490, 3620, 3790, 3560, 3610, 3684.5],
    supplyChain: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Structural Steel & Rebar',
        relationshipDetail:
          'Supplies heavy structural steel plates and TMT bars for metro rail, bridges, and refineries.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.92,
      },
      {
        ticker: 'BEL',
        name: 'Bharat Electronics Ltd.',
        role: 'Supplier',
        exposure: 'Defence Electronics',
        relationshipDetail:
          'Provides radar fire-control and electronic warfare subsystems for L&T K9 Vajra and naval platforms.',
        price: 308.4,
        changePercent: 1.85,
        weight: 0.78,
      },
      {
        ticker: 'RELIANCE',
        name: 'Reliance Industries Ltd.',
        role: 'Customer',
        exposure: 'Jamnagar EPC Contracts',
        relationshipDetail:
          'Executes multi-billion rupee refinery, green hydrogen, and cracker EPC packages for Reliance.',
        price: 1294.6,
        changePercent: 1.45,
        weight: 0.9,
      },
      {
        ticker: 'HAL',
        name: 'Hindustan Aeronautics Ltd.',
        role: 'Customer',
        exposure: 'Aerostructures & Wing Boxes',
        relationshipDetail:
          'Manufactures precision composite aerostructures and fuselage assemblies for HAL aircraft programs.',
        price: 4412.75,
        changePercent: 2.34,
        weight: 0.85,
      },
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Customer',
        exposure: 'Data Center Builds',
        relationshipDetail:
          'Constructs turnkey hyperscale data centers and high-voltage substations for Nxtra.',
        price: 1642.3,
        changePercent: 1.92,
        weight: 0.74,
      },
    ],
  },
  {
    ticker: 'ETERNAL',
    name: 'Eternal Ltd.',
    exchange: 'NSE',
    sector: 'Tech',
    industry: 'Quick Commerce & Food Tech',
    price: 274.85,
    change: 8.35,
    changePercent: 3.14,
    marketCap: '₹2.43L Cr',
    peRatio: '192.0',
    eps: '₹1.43',
    dividendYield: '0.00%',
    high52W: 304.7,
    low52W: 121.65,
    avgVolume: '54.2M',
    beta: '1.46',
    ceo: 'Deepinder Goyal',
    founded: '2008',
    employees: '6,820',
    headquarters: 'Gurugram, Haryana',
    isin: 'INE758T01015',
    about:
      "Eternal Ltd. (formerly Zomato) is India's leading consumer internet platform spanning food delivery, Blinkit 10-minute quick commerce, Hyperpure B2B restaurant supply, and District live events.",
    aiBrief:
      'Blinkit GOV surged >115% YoY as dark-store expansion across Tier-1 & Tier-2 Indian cities crosses 900+ hubs while maintaining contribution-margin profitability. Food delivery EBITDA margins reached 3.5%+.',
    aiRisks:
      'Intensifying dark-store discounting from Zepto, Swiggy Instamart, and BigBasket/JioMart could pressure near-term take rates.',
    researchFocus: 'Quick-Commerce Unit Economics',
    sparkline1D: [266, 267.5, 269, 268.2, 270.4, 272.1, 273.5, 274.85],
    sparkline1W: [254, 258, 262, 260, 266, 270, 274.85],
    sparkline1M: [241, 248, 255, 263, 259, 268, 274.85],
    sparkline1Y: [132, 168, 194, 228, 262, 279, 264, 274.85],
    supplyChain: [
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Supplier',
        exposure: 'UPI & Co-Branded Cards',
        relationshipDetail:
          'Processes high-frequency UPI checkouts and co-branded food/quick-commerce card rewards.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.84,
      },
      {
        ticker: 'ICICIBANK',
        name: 'ICICI Bank Ltd.',
        role: 'Supplier',
        exposure: 'Merchant Nodal Escrow',
        relationshipDetail:
          'Manages automated T+1 escrow settlements for 250,000+ restaurant and dark-store partners.',
        price: 1318.75,
        changePercent: 0.94,
        weight: 0.78,
      },
      {
        ticker: 'TATAMOTORS',
        name: 'Tata Motors Ltd.',
        role: 'Supplier',
        exposure: 'EV Last-Mile Fleet',
        relationshipDetail:
          "Supplies electric cargo vans powering Hyperpure's cold-chain hub replenishment.",
        price: 812.35,
        changePercent: 2.76,
        weight: 0.68,
      },
      {
        ticker: 'RELIANCE',
        name: 'Reliance Retail (JioMart)',
        role: 'Peer',
        exposure: 'Quick Commerce Rivalry',
        relationshipDetail:
          'Direct competitor to Blinkit in urban 15-minute FMCG, electronics, and fresh produce delivery.',
        price: 1294.6,
        changePercent: 1.45,
        weight: 0.9,
      },
    ],
  },
  {
    ticker: 'ICICIBANK',
    name: 'ICICI Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking',
    industry: 'Private Sector Banking',
    price: 1318.75,
    change: 12.25,
    changePercent: 0.94,
    marketCap: '₹9.30L Cr',
    peRatio: '19.4',
    eps: '₹67.98',
    dividendYield: '0.76%',
    high52W: 1362.35,
    low52W: 985.5,
    avgVolume: '13.9M',
    beta: '0.96',
    ceo: 'Sandeep Bakhshi',
    founded: '1994',
    employees: '141,009',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE090A01021',
    about:
      "ICICI Bank is one of India's top private sector financial institutions offering retail, SME, corporate, and wealth banking via its iMobile Pay digital ecosystem and 6,600+ branches.",
    aiBrief:
      'Consistent Return on Assets (RoA) above 2.3% with industry-best Net NPA of 0.42% positions ICICI Bank as a structural compounder in Indian private banking.',
    aiRisks:
      'Deposit cost stickiness and moderating unsecured retail credit growth.',
    researchFocus: 'Retail Credit & RoA Profile',
    sparkline1D: [1306, 1308, 1311, 1310, 1313, 1315, 1317, 1318.75],
    sparkline1W: [1289, 1295, 1301, 1304, 1309, 1314, 1318.75],
    sparkline1M: [1258, 1272, 1288, 1294, 1302, 1311, 1318.75],
    sparkline1Y: [1010, 1080, 1140, 1210, 1270, 1320, 1295, 1318.75],
    supplyChain: [
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Finacle Banking Core',
        relationshipDetail:
          'Runs Finacle core banking, treasury settlement, and digital corporate banking workflows.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.88,
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Customer',
        exposure: 'Institutional Credit Line',
        relationshipDetail:
          'Extends wholesale credit lines and securitized retail portfolio buyouts.',
        price: 6912.0,
        changePercent: 0.65,
        weight: 0.82,
      },
      {
        ticker: 'ETERNAL',
        name: 'Eternal Ltd.',
        role: 'Customer',
        exposure: 'Digital Escrow & Payments',
        relationshipDetail:
          'Operates nodal payment accounts and digital wallet APIs for consumer transactions.',
        price: 274.85,
        changePercent: 3.14,
        weight: 0.72,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Peer',
        exposure: 'Private Banking Benchmark',
        relationshipDetail:
          'Primary private-sector banking peer across retail CASA, mortgages, and SME lending.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.96,
      },
    ],
  },
  {
    ticker: 'HAL',
    name: 'Hindustan Aeronautics Ltd.',
    exchange: 'NSE',
    sector: 'Defence',
    industry: 'Aerospace & Defence Manufacturing',
    price: 4412.75,
    change: 100.85,
    changePercent: 2.34,
    marketCap: '₹2.95L Cr',
    peRatio: '35.6',
    eps: '₹123.95',
    dividendYield: '0.79%',
    high52W: 5674.75,
    low52W: 2770.0,
    avgVolume: '3.4M',
    beta: '1.22',
    ceo: 'Dr. D. K. Sunil',
    founded: '1940',
    employees: '23,800',
    headquarters: 'Bengaluru, Karnataka',
    isin: 'INE066F01020',
    about:
      "Hindustan Aeronautics (HAL) is India's flagship Navratna aerospace and defence PSU manufacturing LCA Tejas fighters, Prachand LCH helicopters, aero-engines, and avionics for the Indian Armed Forces.",
    aiBrief:
      'Order backlog exceeds ₹1.2 Lakh Crore backed by Tejas Mk1A, LCH Prachand, and Su-30MKI engine upgrades under Atmanirbhar Bharat. High-margin Repair & Overhaul (ROH) services ensure steady cash generation.',
    aiRisks:
      'GE F404 aero-engine delivery bottlenecks affecting Tejas Mk1A annual rollout cadence.',
    researchFocus: 'Defence Manufacturing Backlog',
    sparkline1D: [4310, 4325, 4345, 4340, 4368, 4388, 4401, 4412.75],
    sparkline1W: [4180, 4215, 4255, 4290, 4330, 4375, 4412.75],
    sparkline1M: [4040, 4120, 4195, 4260, 4240, 4350, 4412.75],
    sparkline1Y: [2890, 3420, 4150, 5240, 4890, 4450, 4210, 4412.75],
    supplyChain: [
      {
        ticker: 'BEL',
        name: 'Bharat Electronics Ltd.',
        role: 'Supplier',
        exposure: 'AESA Radar & Avionics',
        relationshipDetail:
          'Supplies Uttam AESA radar, electronic warfare suites, and glass cockpit avionics for LCA Tejas.',
        price: 308.4,
        changePercent: 1.85,
        weight: 0.94,
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'Aerostructures & Fuselage',
        relationshipDetail:
          'Produces precision composite wing boxes, center fuselage modules, and titanium airframe parts.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.86,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Avionics PLM & Simulation',
        relationshipDetail:
          'Provides digital-thread aircraft PLM, flight-simulation engineering, and defence IT systems.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.66,
      },
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Aerospace Alloys & Forgings',
        relationshipDetail:
          'Supplies specialized alloy steel and precision-rolled blanks for landing gear and engine mounts.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.62,
      },
    ],
  },
  {
    ticker: 'TATASTEEL',
    name: 'Tata Steel Ltd.',
    exchange: 'NSE',
    sector: 'Metals',
    industry: 'Integrated Steel & Mining',
    price: 152.4,
    change: 2.5,
    changePercent: 1.67,
    marketCap: '₹1.90L Cr',
    peRatio: '41.2',
    eps: '₹3.70',
    dividendYield: '2.36%',
    high52W: 184.6,
    low52W: 128.2,
    avgVolume: '34.6M',
    beta: '1.38',
    ceo: 'T. V. Narendran',
    founded: '1907',
    employees: '77,000',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE081A01020',
    about:
      "Tata Steel is one of India's oldest and lowest-cost integrated steelmakers with captive iron ore mines in Odisha and Jharkhand, supplying flat, long, and automotive-grade steel.",
    aiBrief:
      'Kalinganagar Phase-2 5 MTPA expansion ramps up high-margin automotive & value-added steel mix while UK Port Talbot transition to electric arc furnaces cuts European cash burn.',
    aiRisks:
      'Chinese steel export dumping compressing domestic HRC spreads and coking coal price swings.',
    researchFocus: 'Domestic Steel Spreads',
    sparkline1D: [149.8, 150.2, 150.6, 150.4, 151.1, 151.7, 152.0, 152.4],
    sparkline1W: [147.2, 148.5, 149.1, 149.8, 150.9, 151.6, 152.4],
    sparkline1M: [144.0, 146.5, 148.2, 147.4, 149.6, 151.0, 152.4],
    sparkline1Y: [134, 148, 166, 178, 162, 154, 146, 152.4],
    supplyChain: [
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Plant Automation & AI',
        relationshipDetail:
          'Implements blast-furnace digital twins and predictive maintenance across Jamshedpur and Kalinganagar.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.65,
      },
      {
        ticker: 'TATAMOTORS',
        name: 'Tata Motors Ltd.',
        role: 'Customer',
        exposure: 'Automotive Body Steel',
        relationshipDetail:
          'Anchor domestic OEM customer consuming cold-rolled and galvanized automotive sheet steel.',
        price: 812.35,
        changePercent: 2.76,
        weight: 0.94,
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Customer',
        exposure: 'Infra & EPC Rebar',
        relationshipDetail:
          'Major institutional buyer of structural plates, beams, and high-tensile rebar for national infra.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.9,
      },
      {
        ticker: 'MARUTI',
        name: 'Maruti Suzuki India Ltd.',
        role: 'Customer',
        exposure: 'Auto Sheet Supply',
        relationshipDetail:
          'Long-term OEM supply partner providing outer body panels for domestic passenger cars.',
        price: 11480.0,
        changePercent: -0.54,
        weight: 0.84,
      },
      {
        ticker: 'M&M',
        name: 'Mahindra & Mahindra Ltd.',
        role: 'Customer',
        exposure: 'SUV & Tractor Steel',
        relationshipDetail:
          'Supplies chassis-grade steel and precision forgings for SUVs and farm tractors.',
        price: 3042.8,
        changePercent: 1.88,
        weight: 0.78,
      },
    ],
  },
  {
    ticker: 'M&M',
    name: 'Mahindra & Mahindra Ltd.',
    exchange: 'NSE',
    sector: 'Auto',
    industry: 'SUVs, Electric Vehicles & Farm Equipment',
    price: 3042.8,
    change: 56.2,
    changePercent: 1.88,
    marketCap: '₹3.78L Cr',
    peRatio: '31.4',
    eps: '₹96.90',
    dividendYield: '0.69%',
    high52W: 3270.95,
    low52W: 1626.0,
    avgVolume: '3.2M',
    beta: '1.09',
    ceo: 'Dr. Anish Shah',
    founded: '1945',
    employees: '146,000',
    headquarters: 'Mumbai, Maharashtra',
    isin: 'INE101A01026',
    about:
      "Mahindra & Mahindra is India's largest tractor manufacturer and a dominant force in utility SUVs (Thar, Scorpio-N, XUV700), rapidly scaling born-electric SUVs.",
    aiBrief:
      'Strong SUV order backlog and monsoon-driven recovery in high-margin tractor volumes propel industry-leading ROE above 18%. Born-electric BE 6 and XEV 9e launches open a new growth S-curve.',
    aiRisks:
      'EV battery capex ramp-up and rising mid-SUV discounting from competing OEMs.',
    researchFocus: 'SUV & Tractor Demand',
    sparkline1D: [2986, 2995, 3004, 3001, 3018, 3028, 3035, 3042.8],
    sparkline1W: [2940, 2962, 2980, 2975, 3002, 3024, 3042.8],
    sparkline1M: [2870, 2910, 2945, 2965, 2990, 3015, 3042.8],
    sparkline1Y: [1720, 2140, 2560, 2890, 3120, 2940, 2980, 3042.8],
    supplyChain: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Chassis & Body Steel',
        relationshipDetail:
          'Supplies ladder-frame chassis steel and stamped panels for Scorpio-N, Thar, and tractors.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.86,
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Connected SUV Software',
        relationshipDetail:
          'Co-develops Adrenox connected-car OS and cloud diagnostics for XUV & electric SUVs.',
        price: 1894.15,
        changePercent: -0.28,
        weight: 0.7,
      },
      {
        ticker: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        role: 'Customer',
        exposure: 'Tractor & SUV Financing',
        relationshipDetail:
          'Key rural tractor and urban SUV financing partner across Mahindra dealerships.',
        price: 1762.4,
        changePercent: 1.12,
        weight: 0.74,
      },
      {
        ticker: 'TATAMOTORS',
        name: 'Tata Motors Ltd.',
        role: 'Peer',
        exposure: 'SUV & EV Competition',
        relationshipDetail:
          'Primary Indian competitor across ICE SUVs and emerging mass-market electric SUVs.',
        price: 812.35,
        changePercent: 2.76,
        weight: 0.92,
      },
      {
        ticker: 'MARUTI',
        name: 'Maruti Suzuki India Ltd.',
        role: 'Peer',
        exposure: 'Passenger Utility Market',
        relationshipDetail:
          'Competes across compact and mid-size utility vehicles across India.',
        price: 11480.0,
        changePercent: -0.54,
        weight: 0.84,
      },
    ],
  },
  {
    ticker: 'MARUTI',
    name: 'Maruti Suzuki India Ltd.',
    exchange: 'NSE',
    sector: 'Auto',
    industry: 'Passenger Vehicles',
    price: 11480.0,
    change: -62.4,
    changePercent: -0.54,
    marketCap: '₹3.61L Cr',
    peRatio: '25.8',
    eps: '₹444.96',
    dividendYield: '1.09%',
    high52W: 13680.0,
    low52W: 9832.0,
    avgVolume: '0.6M',
    beta: '0.84',
    ceo: 'Hisashi Takeuchi',
    founded: '1981',
    employees: '41,200',
    headquarters: 'New Delhi, Delhi NCR',
    isin: 'INE585B01010',
    about:
      "Maruti Suzuki is India's largest passenger carmaker commanding ~41% domestic share, anchored by Baleno, Swift, Brezza, Grand Vitara, and its Kharkhoda greenfield manufacturing hub.",
    aiBrief:
      'SUV portfolio share rose above 28% alongside strong CNG penetration (1 in 3 cars sold). Export volumes to Africa and Latin America provide steady margin support.',
    aiRisks:
      'Entry-level hatchback demand softness and higher dealer inventory discounts.',
    researchFocus: 'UV Mix & CNG Penetration',
    sparkline1D: [11542, 11530, 11515, 11520, 11502, 11495, 11488, 11480],
    sparkline1W: [11620, 11590, 11560, 11540, 11510, 11495, 11480],
    sparkline1M: [11240, 11380, 11640, 11710, 11590, 11520, 11480],
    sparkline1Y: [10420, 11850, 12640, 13120, 12480, 11920, 11340, 11480],
    supplyChain: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Automotive Sheet Steel',
        relationshipDetail:
          'Supplies high-formability outer body steel coils to Manesar, Gurugram, and Gujarat plants.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.9,
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Dealer & Supply ERP',
        relationshipDetail:
          'Manages dealer-network DMS software and just-in-time vendor logistics.',
        price: 4168.9,
        changePercent: -0.42,
        weight: 0.64,
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Customer',
        exposure: 'Showroom Auto Credit',
        relationshipDetail:
          'Facilitates retail vehicle financing across Arena and Nexa showrooms.',
        price: 6912.0,
        changePercent: 0.65,
        weight: 0.7,
      },
      {
        ticker: 'TATAMOTORS',
        name: 'Tata Motors Ltd.',
        role: 'Peer',
        exposure: 'Domestic PV Leadership',
        relationshipDetail:
          'Competes closely across compact SUVs, hatchbacks, and CNG variants.',
        price: 812.35,
        changePercent: 2.76,
        weight: 0.9,
      },
      {
        ticker: 'M&M',
        name: 'Mahindra & Mahindra Ltd.',
        role: 'Peer',
        exposure: 'SUV Market Share',
        relationshipDetail:
          'Rival in utility SUVs (Grand Vitara vs XUV700 / Scorpio-N).',
        price: 3042.8,
        changePercent: 1.88,
        weight: 0.84,
      },
    ],
  },
  {
    ticker: 'BEL',
    name: 'Bharat Electronics Ltd.',
    exchange: 'NSE',
    sector: 'Defence',
    industry: 'Defence Electronics & Radars',
    price: 308.4,
    change: 5.6,
    changePercent: 1.85,
    marketCap: '₹2.25L Cr',
    peRatio: '48.6',
    eps: '₹6.35',
    dividendYield: '0.71%',
    high52W: 340.5,
    low52W: 162.85,
    avgVolume: '28.4M',
    beta: '1.19',
    ceo: 'Manoj Jain',
    founded: '1954',
    employees: '8,960',
    headquarters: 'Bengaluru, Karnataka',
    isin: 'INE263A01024',
    about:
      "Bharat Electronics (BEL) is India's premier Navratna defence electronics supplier building AESA radars, electronic warfare suites, tactical comms, and Akash missile electronics.",
    aiBrief:
      '₹75,000+ Crore order book anchored by QRSAM, Kusha radar electronics, and Tejas Mk1A avionics gives high multi-year earnings visibility with 24%+ EBITDA margins.',
    aiRisks:
      'Imported semiconductor lead times and Ministry of Defence milestone acceptance schedules.',
    researchFocus: 'Defence Electronics Order Book',
    sparkline1D: [302.5, 303.4, 304.8, 304.1, 305.9, 307.0, 307.8, 308.4],
    sparkline1W: [294, 297, 300, 299, 303, 306, 308.4],
    sparkline1M: [282, 288, 294, 298, 296, 303, 308.4],
    sparkline1Y: [174, 212, 268, 328, 302, 286, 294, 308.4],
    supplyChain: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Armour & Chassis Alloys',
        relationshipDetail:
          'Supplies specialty alloy metals for radar pedestals and ruggedized military enclosures.',
        price: 152.4,
        changePercent: 1.67,
        weight: 0.62,
      },
      {
        ticker: 'HAL',
        name: 'Hindustan Aeronautics Ltd.',
        role: 'Customer',
        exposure: 'Tejas & Helicopter Avionics',
        relationshipDetail:
          'Key customer integrating BEL mission computers, radars, and EW suites on Tejas and LCH.',
        price: 4412.75,
        changePercent: 2.34,
        weight: 0.94,
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Customer',
        exposure: 'Naval & Artillery Subsystems',
        relationshipDetail:
          'Integrates BEL fire-control radars and optronics into L&T submarines and artillery systems.',
        price: 3684.5,
        changePercent: 1.18,
        weight: 0.84,
      },
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Customer',
        exposure: 'Secure Optical Hardware',
        relationshipDetail:
          'Procures indigenous telecom routing and encrypted optical equipment.',
        price: 1642.3,
        changePercent: 1.92,
        weight: 0.6,
      },
    ],
  },
];

export function getStockByTicker(ticker: string): IndianStock {
  const normalized = ticker.trim().toUpperCase();
  return INDIAN_STOCKS.find((s) => s.ticker === normalized) ?? INDIAN_STOCKS[0];
}

export function hasStock(ticker: string): boolean {
  const normalized = ticker.trim().toUpperCase();
  return INDIAN_STOCKS.some((s) => s.ticker === normalized);
}

export function getSparklineForTimeframe(
  stock: IndianStock,
  timeframe: ChartTimeframe
): number[] {
  switch (timeframe) {
    case '1D':
      return stock.sparkline1D;
    case '1W':
      return stock.sparkline1W;
    case '1M':
      return stock.sparkline1M;
    case '1Y':
      return stock.sparkline1Y;
  }
}

export function generateOhlcv(stock: IndianStock): OhlcvBar[] {
  const totalDays = 180;
  const bars: OhlcvBar[] = [];
  const now = new Date();
  const seed = stock.ticker
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  let cursor = stock.price * 0.86;

  for (let i = totalDays; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 86400000);
    const wave =
      Math.sin((i + seed) * 0.27) * 0.012 +
      Math.cos((i + seed) * 0.11) * 0.008;
    const drift = 0.0008;
    const open = cursor;
    const close = i === 0 ? stock.price : open * (1 + wave + drift);
    const spread = open * (0.006 + ((i + seed) % 5) * 0.002);
    const high = Math.max(open, close) + spread;
    const low = Math.min(open, close) - spread * 0.9;
    cursor = close;

    const label = date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });

    bars.push({
      date,
      label,
      open,
      high,
      low,
      close,
      volume: 1200000 + ((i * 7331 + seed * 997) % 4500000),
    });
  }
  return bars;
}

export function computeSma(closes: number[], period: number): (number | null)[] {
  return closes.map((_, idx) => {
    if (idx < period - 1) return null;
    const slice = closes.slice(idx - period + 1, idx + 1);
    return slice.reduce((a, b) => a + b, 0) / period;
  });
}

export function computeEma(closes: number[], period: number): number[] {
  if (closes.length === 0) return [];
  const k = 2 / (period + 1);
  const result: number[] = [closes[0]];
  for (let i = 1; i < closes.length; i++) {
    result.push(closes[i] * k + result[i - 1] * (1 - k));
  }
  return result;
}
