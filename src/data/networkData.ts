// src/data/networkData.ts
export type NodeRole = 'Supplier' | 'Customer' | 'Peer';

export interface SupplyLink {
  ticker: string;
  name: string;
  role: NodeRole;
  exposure: string;
  weight: number;
  detail: string;
  disruptionImpact: string;
  boomImpact: string;
}

export interface CompanyNetwork {
  ticker: string;
  name: string;
  sector: string;
  isin: string;
  summary: string;
  links: SupplyLink[];
}

export const COMPANY_NETWORKS: CompanyNetwork[] = [
  {
    ticker: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    sector: 'Energy',
    isin: 'INE002A01018',
    summary:
      'Integrated Oil-to-Chemicals (O2C) refining, petrochemicals, Reliance Retail, and green hydrogen conglomerate.',
    links: [
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'EPC & Giga-Factories',
        weight: 0.92,
        detail:
          'Primary EPC engineering contractor for Jamnagar refinery expansions and solar giga-complex buildouts.',
        disruptionImpact:
          'EPC capex slippages delay Jamnagar green-energy commissioning timelines.',
        boomImpact:
          'Accelerated clean-energy capex lifts multi-year hydrocarbon and solar order inflows.',
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Enterprise Cloud & ERP',
        weight: 0.68,
        detail:
          'Delivers enterprise ERP, retail supply-chain automation, and digital operations tooling.',
        disruptionImpact:
          'Lower discretionary tech rollout slows retail inventory modernization.',
        boomImpact:
          'Large omnichannel retail expansion drives multi-year enterprise IT contracts.',
      },
      {
        ticker: 'SUNPHARMA',
        name: 'Sun Pharmaceutical',
        role: 'Customer',
        exposure: 'Petrochemical Polymers',
        weight: 0.62,
        detail:
          'Procures specialty petrochemical solvents and pharma packaging polymers from O2C.',
        disruptionImpact:
          'Tighter polymer supply pressures packaging margins across formulation plants.',
        boomImpact:
          'Steady O2C cracker throughput stabilizes domestic raw material availability.',
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Customer',
        exposure: 'Retail Consumer Financing',
        weight: 0.78,
        detail:
          'Co-powers point-of-sale electronics and appliance EMIs across Reliance Retail stores.',
        disruptionImpact:
          'Muted retail footfall trims durable-goods loan origination volumes.',
        boomImpact:
          'Festive Reliance Digital demand boosts instant consumer EMI disbursals.',
      },
      {
        ticker: 'JPL',
        name: 'Jio Platforms Limited',
        role: 'Customer',
        exposure: 'Listed Telecom Affiliate',
        weight: 0.91,
        detail:
          'Separately listed telecom & digital subsidiary anchored by Reliance Retail distribution.',
        disruptionImpact:
          'Slowdown in Retail footprint expansion affects SIM and AirFiber onboarding velocity.',
        boomImpact:
          'Integrated retail-plus-digital cross-selling compounds enterprise & consumer ARPU.',
      },
      {
        ticker: 'ONGC',
        name: 'Oil & Natural Gas Corp.',
        role: 'Peer',
        exposure: 'Upstream Oil & Gas',
        weight: 0.88,
        detail:
          'Direct domestic peer in hydrocarbon exploration, domestic gas production, and crude supply.',
        disruptionImpact:
          'KG-basin or offshore maintenance tightens domestic gas allocation pricing.',
        boomImpact:
          'Higher domestic E&P output improves Indian energy self-sufficiency margins.',
      },
      {
        ticker: 'BPCL',
        name: 'Bharat Petroleum Corp.',
        role: 'Peer',
        exposure: 'Refining & Fuel Retail',
        weight: 0.84,
        detail:
          'Direct domestic refining and auto-fuel marketing peer competing across O2C spreads.',
        disruptionImpact:
          'Volatile Singapore GRMs compress refining cracks across domestic refiners.',
        boomImpact:
          'Expanding diesel and aviation fuel cracks lift sector-wide O2C EBITDA.',
      },
    ],
  },
  {
    ticker: 'JPL',
    name: 'Jio Platforms Limited',
    sector: 'Telecom',
    isin: 'INE0BJO01010',
    summary:
      'India wireless 5G standalone network, JioFiber/AirFiber fixed broadband, and digital cloud platform.',
    links: [
      {
        ticker: 'INDUSTOWER',
        name: 'Indus Towers Ltd.',
        role: 'Supplier',
        exposure: 'Telecom Tower Tenancies',
        weight: 0.88,
        detail:
          'Provides passive tower sites and power uptime infrastructure across pan-India 4G/5G circles.',
        disruptionImpact:
          'Tower rollout bottlenecks slow rural 5G densification and AirFiber coverage.',
        boomImpact:
          'Rapid 5G capacity additions increase co-location tenancy revenue.',
      },
      {
        ticker: 'HFCL',
        name: 'HFCL Ltd.',
        role: 'Supplier',
        exposure: 'Optical Fiber & Backhaul',
        weight: 0.84,
        detail:
          'Supplies optical fiber cables, FTTH access terminals, and 5G transport gear.',
        disruptionImpact:
          'Fiber supply lag delays metro FTTH home-passes.',
        boomImpact:
          'FTTH and 5G backhaul densification sustains high equipment order visibility.',
      },
      {
        ticker: 'TEJASNET',
        name: 'Tejas Networks Ltd.',
        role: 'Supplier',
        exposure: 'Indigenous 5G RAN',
        weight: 0.78,
        detail:
          'Supplies indigenous optical networking and radio access equipment for Indian telecoms.',
        disruptionImpact:
          'Component lead times lengthen urban cell-site upgrade schedules.',
        boomImpact:
          'Domestic 5G/4G transport upgrades scale high-margin hardware deliveries.',
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Enterprise Cloud & OSS',
        weight: 0.71,
        detail:
          'Supports mission-critical OSS/BSS billing platforms and enterprise cloud integrations.',
        disruptionImpact:
          'Slower BSS release cycles postpone enterprise SLA rollouts.',
        boomImpact:
          'Enterprise private-5G deployments grow managed network IT billings.',
      },
      {
        ticker: 'BHARTIARTL',
        name: 'Bharti Airtel Ltd.',
        role: 'Peer',
        exposure: 'National 5G Duopoly',
        weight: 0.96,
        detail:
          'Primary competitor in pan-India 5G mobility, postpaid ARPU, and home broadband.',
        disruptionImpact:
          'Aggressive tariff discounting pressures blended industry mobile ARPU.',
        boomImpact:
          'Synchronized tariff repair lifts sector-wide FCF and ROCE simultaneously.',
      },
      {
        ticker: 'IDEA',
        name: 'Vodafone Idea Ltd.',
        role: 'Peer',
        exposure: 'Wireless Subscribers',
        weight: 0.74,
        detail:
          'Competes in pan-India wireless prepaid and enterprise data circles.',
        disruptionImpact:
          'Subscriber churn shifts shift spectrum load toward top two 5G networks.',
        boomImpact:
          'Industry tariff hikes strengthen cash conversion across all operators.',
      },
      {
        ticker: 'TATACOMM',
        name: 'Tata Communications Ltd.',
        role: 'Peer',
        exposure: 'Enterprise Fiber & Cloud',
        weight: 0.76,
        detail:
          'Competes in enterprise managed WAN, cloud interconnect, and IoT connectivity.',
        disruptionImpact:
          'Enterprise IT budget freezes lengthen B2B WAN deal closures.',
        boomImpact:
          'AI data-center traffic lifts domestic enterprise fiber utilization.',
      },
    ],
  },
  {
    ticker: 'BHARTIARTL',
    name: 'Bharti Airtel Ltd.',
    sector: 'Telecom',
    isin: 'INE397D01024',
    summary:
      'Integrated telecom operator serving mobile, Airtel Black home broadband, DTH, and Nxtra data centers.',
    links: [
      {
        ticker: 'INDUSTOWER',
        name: 'Indus Towers Ltd.',
        role: 'Supplier',
        exposure: 'Shared Tower Sites',
        weight: 0.89,
        detail:
          'Subsidiary & key passive infrastructure supplier enabling pan-India 4G/5G coverage.',
        disruptionImpact:
          'Diesel and power outages at tower sites raise network opex.',
        boomImpact:
          'Rural 5G densification increases tower loading margins.',
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Supplier',
        exposure: 'Nxtra Data Centers',
        weight: 0.85,
        detail:
          'Constructs hyperscale Nxtra edge data centers and long-haul optical fiber ducts.',
        disruptionImpact:
          'Data-center EPC delays push back cloud colocation capacity.',
        boomImpact:
          'Hyperscale AI demand accelerates Nxtra campus construction.',
      },
      {
        ticker: 'BEL',
        name: 'Bharat Electronics Ltd.',
        role: 'Supplier',
        exposure: 'Optical Transmission Gear',
        weight: 0.6,
        detail:
          'Supplies secure domestic optical transmission and network electronics modules.',
        disruptionImpact:
          'Electronics component bottlenecks slow encrypted B2B link rollouts.',
        boomImpact:
          'Government sovereign network mandates boost secure gear procurement.',
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Customer',
        exposure: 'Enterprise WAN & Cloud',
        weight: 0.78,
        detail:
          'Relies on Airtel Business submarine cables and enterprise MPLS connectivity.',
        disruptionImpact:
          'Subsea cable repairs temporarily reroute enterprise international traffic.',
        boomImpact:
          'Cloud workload migration expands Airtel Business recurring B2B revenue.',
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Customer',
        exposure: 'Global Network Backhaul',
        weight: 0.72,
        detail:
          'Contracts high-capacity leased fiber across Indian software development hubs.',
        disruptionImpact:
          'Hybrid campus occupancy limits incremental bandwidth upgrades.',
        boomImpact:
          'AI engineering delivery increases symmetric campus fiber demand.',
      },
      {
        ticker: 'JPL',
        name: 'Jio Platforms Limited',
        role: 'Peer',
        exposure: 'National 5G Duopoly',
        weight: 0.96,
        detail:
          'Direct pan-India 5G wireless, FTTH broadband, and digital connectivity competitor.',
        disruptionImpact:
          'Bundled fixed-wireless pricing increases competitive intensity in Tier-1 cities.',
        boomImpact:
          'Disciplined 5G tariff upgrades raise industry-wide ARPU above ₹240.',
      },
      {
        ticker: 'IDEA',
        name: 'Vodafone Idea Ltd.',
        role: 'Peer',
        exposure: 'Wireless Telecom',
        weight: 0.72,
        detail:
          'Competes across consumer prepaid/postpaid mobile circles.',
        disruptionImpact:
          'Prepaid SIM consolidation shifts market share between top operators.',
        boomImpact:
          'Broad tariff revisions stabilize three-player sector economics.',
      },
    ],
  },
  {
    ticker: 'TATAMOTORS',
    name: 'Tata Motors Ltd.',
    sector: 'Auto',
    isin: 'INE155A01022',
    summary:
      'India EV passenger leader, commercial vehicle bellwether, and global luxury automaker.',
    links: [
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Automotive Grade Steel',
        weight: 0.89,
        detail:
          'Supplies cold-rolled and high-strength body sheets for PV & CV chassis lines.',
        disruptionImpact:
          'Blast-furnace outages or HRC spikes tighten vehicle gross margins.',
        boomImpact:
          'Higher SUV/CV production run-rates expand auto-grade steel off-take.',
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Connected Car & SDV Stack',
        weight: 0.77,
        detail:
          'Co-engineers connected vehicle telematics, battery analytics, and SDV software.',
        disruptionImpact:
          'OTA software validation delays slow new EV trim launches.',
        boomImpact:
          'Connected EV penetration grows embedded automotive engineering revenues.',
      },
      {
        ticker: 'ETERNAL',
        name: 'Eternal Ltd.',
        role: 'Customer',
        exposure: 'EV Last-Mile Fleets',
        weight: 0.66,
        detail:
          'Quick-commerce and delivery fleets adopt Tata Ace EV and compact electric vans.',
        disruptionImpact:
          'Pause in dark-store expansion cools small CV fleet orders.',
        boomImpact:
          'Rapid EV delivery electrification scales Ace EV commercial fleet volumes.',
      },
      {
        ticker: 'M&M',
        name: 'Mahindra & Mahindra Ltd.',
        role: 'Peer',
        exposure: 'SUV & Electric PV Rivalry',
        weight: 0.93,
        detail:
          'Competes head-to-head across mid-size SUVs, light trucks, and born-electric SUVs.',
        disruptionImpact:
          'Aggressive EV SUV launches require sharper trim pricing.',
        boomImpact:
          'Expanding domestic EV charging adoption lifts SUV segment penetration.',
      },
      {
        ticker: 'MARUTI',
        name: 'Maruti Suzuki India Ltd.',
        role: 'Peer',
        exposure: 'Domestic Passenger Cars',
        weight: 0.88,
        detail:
          'Rivals across compact SUVs, CNG powertrains, and India passenger vehicle market share.',
        disruptionImpact:
          'Dealer inventory build-up increases consumer discount intensity.',
        boomImpact:
          'Urban and rural festive demand accelerates total PV wholesale growth.',
      },
    ],
  },
  {
    ticker: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    sector: 'Banking & Finance',
    isin: 'INE040A01034',
    summary:
      'India largest private sector bank spanning retail credit, corporate wholesale lending, and UPI rails.',
    links: [
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'Core Banking & Cloud',
        weight: 0.84,
        detail:
          'Runs core banking modernization, payments gateways, and regulatory reporting pipelines.',
        disruptionImpact:
          'Tech migration delays constrain peak festive UPI transaction scaling.',
        boomImpact:
          'Digital branch & wealth tech expansion lifts BFSI IT transformation spend.',
      },
      {
        ticker: 'INFY',
        name: 'Infosys Ltd.',
        role: 'Supplier',
        exposure: 'Digital Banking Platforms',
        weight: 0.78,
        detail:
          'Supports enterprise treasury, analytics, and retail lending workflow systems.',
        disruptionImpact:
          'Slower digital loan origination upgrades delay turnaround improvements.',
        boomImpact:
          'Co-lending and AI underwriting rollouts deepen platform spend.',
      },
      {
        ticker: 'ETERNAL',
        name: 'Eternal Ltd.',
        role: 'Customer',
        exposure: 'UPI & Co-Branded Cards',
        weight: 0.65,
        detail:
          'Partnered for co-branded credit cards, instant merchant settlements, and UPI checkouts.',
        disruptionImpact:
          'Lower card spend growth moderates retail interchange fee momentum.',
        boomImpact:
          'Rising quick-commerce basket frequency boosts credit card spends.',
      },
      {
        ticker: 'ICICIBANK',
        name: 'ICICI Bank Ltd.',
        role: 'Peer',
        exposure: 'Private Banking & CASA',
        weight: 0.94,
        detail:
          'Primary private banking peer competing for low-cost CASA deposits and SME credit.',
        disruptionImpact:
          'Deposit rate competition compresses system Net Interest Margins.',
        boomImpact:
          'Healthy corporate capex cycle expands pristine private-bank loan books.',
      },
      {
        ticker: 'BAJFINANCE',
        name: 'Bajaj Finance Ltd.',
        role: 'Peer',
        exposure: 'Retail & Consumer Credit',
        weight: 0.82,
        detail:
          'Competes across consumer durable financing, personal loans, and affluent cards.',
        disruptionImpact:
          'Tighter unsecured credit norms slow retail AUM velocity.',
        boomImpact:
          'Benign credit costs unlock strong festive retail lending ROE.',
      },
    ],
  },
  {
    ticker: 'HAL',
    name: 'Hindustan Aeronautics Ltd.',
    sector: 'Defence',
    isin: 'INE066F01020',
    summary:
      'India premier aerospace & defence manufacturer producing Tejas LCA, LCH Prachand, and aero-engines.',
    links: [
      {
        ticker: 'BEL',
        name: 'Bharat Electronics Ltd.',
        role: 'Supplier',
        exposure: 'Avionics, Radar & EW Suites',
        weight: 0.94,
        detail:
          'Supplies Uttam AESA radar, electronic warfare suites, and cockpit mission computers.',
        disruptionImpact:
          'Avionics testing bottlenecks delay aircraft squadron deliveries.',
        boomImpact:
          'Indigenization orders for Tejas Mk1A & helicopters directly lift BEL avionics.',
      },
      {
        ticker: 'TATASTEEL',
        name: 'Tata Steel Ltd.',
        role: 'Supplier',
        exposure: 'Specialty Aerospace Alloys',
        weight: 0.62,
        detail:
          'Provides specialty forging-grade steels and structural metallurgy inputs.',
        disruptionImpact:
          'Specialty alloy certification lead times slow airframe sub-assemblies.',
        boomImpact:
          'Higher domestic airframe fabrication boosts specialty material demand.',
      },
      {
        ticker: 'LT',
        name: 'Larsen & Toubro Ltd.',
        role: 'Peer',
        exposure: 'Aerospace & Defence Systems',
        weight: 0.78,
        detail:
          'Partner and peer across aerospace structures, precision airframe modules, and defence systems.',
        disruptionImpact:
          'Sub-assembly capacity constraints elongate multi-year defence delivery schedules.',
        boomImpact:
          'Make-in-India defence corridor orders accelerate multi-vendor execution.',
      },
      {
        ticker: 'TCS',
        name: 'Tata Consultancy Services',
        role: 'Supplier',
        exposure: 'PLM & Digital Twin Engineering',
        weight: 0.59,
        detail:
          'Supports engineering PLM, CAD simulation, and defence ERP systems.',
        disruptionImpact:
          'PLM workflow bottlenecks delay design revision sign-offs.',
        boomImpact:
          'Digital-twin aircraft manufacturing accelerates assembly throughput.',
      },
    ],
  },
];

export interface PathHop {
  fromTicker: string;
  toTicker: string;
  role: NodeRole;
  exposure: string;
  detail: string;
}

export function findShortestSupplyPath(
  sourceTicker: string,
  targetTicker: string,
): PathHop[] {
  const start = sourceTicker.trim().toUpperCase();
  const goal = targetTicker.trim().toUpperCase();
  if (!start || !goal || start === goal) return [];

  const adj = new Map<string, PathHop[]>();
  for (const company of COMPANY_NETWORKS) {
    for (const link of company.links) {
      const forward: PathHop = {
        fromTicker: company.ticker,
        toTicker: link.ticker,
        role: link.role,
        exposure: link.exposure,
        detail: link.detail,
      };
      adj.set(company.ticker, [...(adj.get(company.ticker) ?? []), forward]);

      const reverseRole: NodeRole =
        link.role === 'Supplier'
          ? 'Customer'
          : link.role === 'Customer'
          ? 'Supplier'
          : 'Peer';
      const reverse: PathHop = {
        fromTicker: link.ticker,
        toTicker: company.ticker,
        role: reverseRole,
        exposure: link.exposure,
        detail: link.detail,
      };
      adj.set(link.ticker, [...(adj.get(link.ticker) ?? []), reverse]);
    }
  }

  const queue: { node: string; path: PathHop[] }[] = [{ node: start, path: [] }];
  const visited = new Set<string>([start]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.path.length >= 4) continue;
    for (const edge of adj.get(current.node) ?? []) {
      if (visited.has(edge.toTicker)) continue;
      const nextPath = [...current.path, edge];
      if (edge.toTicker === goal) return nextPath;
      visited.add(edge.toTicker);
      queue.push({ node: edge.toTicker, path: nextPath });
    }
  }

  return [];
}

export const SECTOR_COVERAGE = [
  {
    sector: 'Energy',
    count: '85+ stocks',
    description: 'Oil-to-Chemicals, upstream E&P, city gas distribution, and clean energy.',
    leaders: ['RELIANCE', 'ONGC', 'BPCL', 'IOC', 'GAIL', 'NTPC'],
  },
  {
    sector: 'Telecom',
    count: '28+ stocks',
    description: '5G wireless operators, passive tower infra, fiber optics, and indigenous RAN.',
    leaders: ['JPL', 'BHARTIARTL', 'INDUSTOWER', 'HFCL', 'TEJASNET', 'TATACOMM'],
  },
  {
    sector: 'Banking & Finance',
    count: '240+ stocks',
    description: 'Private & PSU banks, NBFCs, fintech lenders, exchanges, and AMCs.',
    leaders: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'BAJFINANCE', 'JIOFIN', 'KOTAKBANK'],
  },
  {
    sector: 'IT',
    count: '165+ stocks',
    description: 'Enterprise cloud services, ER&D engineering, and vertical SaaS exporters.',
    leaders: ['TCS', 'INFY', 'HCLTECH', 'WIPRO', 'TECHM', 'LTIM'],
  },
  {
    sector: 'Auto',
    count: '130+ stocks',
    description: 'EV passenger vehicles, two-wheelers, commercial fleets, and Tier-1 ancillaries.',
    leaders: ['TATAMOTORS', 'M&M', 'MARUTI', 'BAJAJ-AUTO', 'EICHERMOT', 'MOTHERSON'],
  },
  {
    sector: 'Defence',
    count: '42+ stocks',
    description: 'Aerospace platforms, naval shipbuilders, radar avionics, and precision engineering.',
    leaders: ['HAL', 'BEL', 'MAZDOCK', 'COCHINSHIP', 'BDL', 'SOLARINDS'],
  },
  {
    sector: 'Pharma',
    count: '145+ stocks',
    description: 'Specialty generics, API chemistry, CDMO contract manufacturing, and hospitals.',
    leaders: ['SUNPHARMA', 'CIPLA', 'DRREDDY', 'DIVISLAB', 'APOLLOHOSP', 'LUPIN'],
  },
  {
    sector: 'Consumer',
    count: '380+ stocks',
    description: 'Quick-commerce platforms, staples FMCG, paints, jewellery, and organised retail.',
    leaders: ['ETERNAL', 'ITC', 'HINDUNILVR', 'TITAN', 'TRENT', 'ASIANPAINT'],
  },
];

export interface AiShowcaseItem {
  id: string;
  ticker: string;
  name: string;
  question: string;
  summary: string;
  drivers: { label: string; detail: string; linkedTickers: string[] }[];
  risks: { label: string; detail: string; linkedTickers: string[] }[];
  citedTickers: string[];
}

export const AI_RESEARCH_SAMPLES: AiShowcaseItem[] = [
  {
    id: 'jpl',
    ticker: 'JPL',
    name: 'Jio Platforms Limited',
    question: 'What drives Jio Platforms 5G economics and who are its key network dependencies?',
    summary:
      'Jio Platforms Limited anchors its standalone 5G and AirFiber rollout on domestic tower tenancies, optical backhaul equipment, and disciplined tariff competition alongside Bharti Airtel.',
    drivers: [
      {
        label: '5G Densification & Tower Infra',
        detail:
          'Cell-site expansion and rural coverage rely on shared passive tower power and capacity from INDUSTOWER and optical fiber buildouts via HFCL.',
        linkedTickers: ['INDUSTOWER', 'HFCL'],
      },
      {
        label: 'Two-Player Tariff Equilibrium',
        detail:
          'ARPU trajectory and postpaid upgrades track directly against primary 5G peer BHARTIARTL across urban mobility and FTTH broadband.',
        linkedTickers: ['BHARTIARTL', 'IDEA'],
      },
    ],
    risks: [
      {
        label: 'Backhaul Hardware Lead Times',
        detail:
          'Supply chain bottlenecks at radio and optical hardware vendors TEJASNET and HFCL can pace high-density AirFiber additions.',
        linkedTickers: ['TEJASNET', 'HFCL'],
      },
    ],
    citedTickers: ['JPL', 'INDUSTOWER', 'HFCL', 'TEJASNET', 'BHARTIARTL', 'IDEA'],
  },
  {
    id: 'hal',
    ticker: 'HAL',
    name: 'Hindustan Aeronautics Ltd.',
    question: 'How does HAL convert India Tejas & LCH orderbook through domestic suppliers?',
    summary:
      'Hindustan Aeronautics executes multi-year aerospace platforms by integrating indigenous radar and avionics systems with domestic metallurgy and defence sub-assemblies.',
    drivers: [
      {
        label: 'Indigenous Avionics Integration',
        detail:
          'Mission computers, Uttam AESA radar modules, and electronic warfare systems are anchored by Tier-1 partner BEL.',
        linkedTickers: ['BEL'],
      },
      {
        label: 'Aerospace Supply Scaling',
        detail:
          'Airframe structures and specialty aerospace alloys link output cadence with LT and TATASTEEL.',
        linkedTickers: ['LT', 'TATASTEEL'],
      },
    ],
    risks: [
      {
        label: 'Sub-System Qualification Timing',
        detail:
          'Flight-testing clearance across radar and engine sub-assemblies dictates quarterly aircraft handover schedules.',
        linkedTickers: ['BEL', 'LT'],
      },
    ],
    citedTickers: ['HAL', 'BEL', 'LT', 'TATASTEEL'],
  },
  {
    id: 'tatamotors',
    ticker: 'TATAMOTORS',
    name: 'Tata Motors Ltd.',
    question: 'Which Indian suppliers and commercial customers move alongside Tata Motors EV cycle?',
    summary:
      'Tata Motors links automotive steel procurement and connected-vehicle engineering with emerging EV fleet adoption across urban quick-commerce operators.',
    drivers: [
      {
        label: 'Last-Mile EV Fleet Adoption',
        detail:
          'Urban dark-store and food delivery expansion at ETERNAL adds demand visibility for compact electric commercial vans.',
        linkedTickers: ['ETERNAL'],
      },
      {
        label: 'Body Steel & SDV Architecture',
        detail:
          'Sheet steel sourcing from TATASTEEL and embedded software development with TCS shape EV unit economics.',
        linkedTickers: ['TATASTEEL', 'TCS'],
      },
    ],
    risks: [
      {
        label: 'Intense Domestic EV SUV Rivalry',
        detail:
          'New electric SUV launches from M&M and MARUTI require continuous trim differentiation and battery cost discipline.',
        linkedTickers: ['M&M', 'MARUTI'],
      },
    ],
    citedTickers: ['TATAMOTORS', 'TATASTEEL', 'TCS', 'ETERNAL', 'M&M', 'MARUTI'],
  },
];
