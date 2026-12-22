export interface KnowledgeFaqItem {
  question: string;
  answer: string;
}

export type KnowledgePostType = 'blog' | 'guide';

export interface KnowledgeArticlePublic {
  slug: string;
  title: string;
  excerpt: string;
  postType?: KnowledgePostType;
  category: string;
  author?: string;
  tags?: string[];
  coverImage: string;
  coverAlt: string;
  readTime: string;
  updatedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  content: string;
  faqs: KnowledgeFaqItem[];
  relatedProductSlugs: string[];
}

export const FALLBACK_KNOWLEDGE_ARTICLES: KnowledgeArticlePublic[] = [
  {
    slug: 'jet-cool-core-pins-deep-hole-drilling-guide',
    title: 'Jet Cool Core Pins: Twin-Spindle Deep Hole Drilling, TIR Concentricity & Cooling Gain',
    excerpt:
      'How precision deep-hole gun-drilled internal cooling channels down to 3 mm bore and ≤ 0.015 mm TIR eliminate hot spots, reduce soldering, and shorten HPDC cycle times.',
    category: 'Core Pins & Cooling',
    coverImage: '/products/jet-cool-core-pins.png',
    coverAlt: 'Deep hole gun-drilled DIN 1.2344 H-13 Jet Cool Core Pin',
    readTime: '6 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'Jet Cool Core Pins Deep Hole Drilling & Cooling Guide | Vyankatesh Engineering',
    seoDescription:
      'Engineering guide to Jet Cool Core Pins: deep hole drilling down to 3 mm bore up to 600+ mm depth, ≤ 0.015 mm TIR concentricity, DIN 1.2344 H-13 wall thickness rules & HPDC cooling.',
    relatedProductSlugs: ['jet-cool-core-pin', 'jet-cool-profile-core-pin', 'jet-cooler'],
    content: `## Why Standard Solid Core Pins Fail in High-Thermal-Load HPDC Dies
In High-Pressure Die Casting (HPDC) of aluminum alloys such as ADC12, LM24, and AlSi9Cu3, molten metal enters the cavity at 640–690 °C and high gate velocity. Long or slender solid core pins cannot dissipate heat fast enough between shots, causing pin tip temperatures to climb above 420–480 °C.

Excessive tip temperature drives three common foundry failures:
- **Aluminum soldering**: Iron in H-13 steel diffuses with molten aluminum, welding casting skins onto the pin and causing drag marks or pin breakage during ejection.
- **Shrinkage porosity**: Thick casting bosses surrounding an overheated core pin solidify last, creating internal shrinkage cavities detected during X-ray or machining.
- **Cycle-time bottlenecks**: Foundries are forced to extend die-open spray cooling and dwell times simply to cool uncooled pins.

## Twin-Spindle Deep Hole Drilling Specifications
At Vyankatesh Engineering in India, our dedicated twin-spindle deep hole gun-drilling line machines precision concentric cooling bores directly through hardened-grade DIN 1.2344 / AISI H-13 billets prior to finish grinding:
- **Minimum Bore Diameter**: 3.0 mm (up to 6.0+ mm depending on outer diameter)
- **Drilling Depth Capacity**: Up to 600+ mm continuous straight bore
- **Bore-to-OD Concentricity**: ≤ 0.015 mm TIR verified before final cylindrical grinding
- **External OD Tolerance**: Ground to h6–h8 on Twin Fortuna cylindrical grinders

## Wall Thickness & Jet Tube Clearance Guidelines
Maintaining uniform wall thickness around the internal cooling bore is essential so the pin resists both injection hydraulic shock and cyclic thermal stress:
- Keep minimum radial wall thickness around the blind tip and cooling channel uniform by drilling before final OD finish-grinding, using the bore axis as the datum reference.
- Size the stainless/brass internal fountain (jet) tube so pressurized coolant reaches within 3–6 mm of the blind pin tip, maximizing turbulent return flow along the annular gap.
- Pair internal jet cooling with Vacuum Hardening (44–48 HRC) and Gas Nitriding (900–1200 HV surface) or PVD TiAlN coating for severe aluminum wash zones.

## Measurable Impact on Die Performance
Properly cooled Jet Cool Core Pins typically lower pin operating temperatures by 80–150 °C, stabilize part dimensions across multi-cavity dies, cut release-agent spray volume near the core, and significantly extend pin life before thermal checking or washout.`,
    faqs: [
      {
        question: 'What is the smallest internal cooling hole you can drill in a Jet Cool Core Pin?',
        answer:
          'Our twin-spindle deep hole drilling setup machines cooling bores starting from 3 mm minimum diameter up to 600+ mm depth, held to ≤ 0.015 mm TIR concentricity with the ground outside diameter.',
      },
      {
        question: 'Why does bore concentricity (TIR) matter on Jet Cool Core Pins?',
        answer:
          'If a deep cooling bore drifts off-center, one side of the pin develops a thin wall that warps during vacuum hardening or cracks under HPDC clamping and ejection stresses. Holding ≤ 0.015 mm TIR ensures even heat transfer and full mechanical strength.',
      },
      {
        question: 'Should Jet Cool Core Pins receive nitriding or PVD coating?',
        answer:
          'Yes. After vacuum hardening to 44–48 HRC and finish grinding, gas nitriding (900–1200 HV) or TiAlN/TiN PVD coating is strongly recommended on aluminum-contact surfaces to block soldering and abrasive erosion.',
      },
    ],
  },
  {
    slug: 'din-12344-h13-heat-treatment-nitriding-pvd-coating',
    title: 'DIN 1.2344 (AISI H-13) Vacuum Hardening, Gas Nitriding & PVD Coatings Compared',
    excerpt:
      'Selecting the optimal core hardness, surface case depth, and TiN / TiAlN PVD treatment to balance toughness and soldering resistance in aluminum die casting tooling.',
    category: 'Metallurgy & Heat Treatment',
    coverImage: '/gallery/critical-inserts-set.png',
    coverAlt: 'Vacuum hardened and coated DIN 1.2344 H-13 core pins and die inserts',
    readTime: '5 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'DIN 1.2344 H-13 Heat Treatment, Nitriding & PVD Coating Guide',
    seoDescription:
      'Compare Vacuum Hardening (44-48 HRC), Gas Nitriding (900-1200 HV) and PVD TiN/TiAlN coatings for DIN 1.2344 H-13 die casting core pins, inserts & dies.',
    relatedProductSlugs: ['core-pin', 'hpdc-insert', 'profile-inserts'],
    content: `## Balancing Core Toughness vs Surface Hardness in H-13 Tooling
DIN 1.2344 (AISI H-13 / JIS SKD61) chromium-molybdenum-vanadium hot-work steel is the industry benchmark for aluminum and zinc die casting. However, raw alloy chemistry only performs as well as its thermal cycle and surface engineering.

If a core pin or cavity insert is too soft (< 42 HRC), high-velocity molten aluminum erodes gate edges and bends slender pins. If it is hardened excessively (> 50 HRC across the cross-section), thermal shock triggers gross brittle cracking.

## Three-Stage Thermal & Surface Engineering Protocol
### 1. Vacuum Hardening & Triple Tempering (44–48 HRC / up to 50–52 HRC)
- Components leave soft-machining with controlled grinding allowances and pass pre-heat dimensional checks.
- Certified vacuum austenitizing followed by high-pressure nitrogen gas quenching minimizes oxidation, decarburization, and geometric distortion.
- Double or triple tempering stabilizes tempered martensite at **44–48 HRC** for HPDC/LPDC dies and inserts (or **60–62 HRC** when EN31/D2 wear pins are specified for non-thermal sliding applications).

### 2. Controlled Gas Nitriding (900–1200 HV)
- Diffuses atomic nitrogen into the outer 0.08–0.15 mm layer to form ultra-hard alloy nitrides.
- Eliminates cold-shut galling in ejector guides and drastically slows aluminum soldering on straight core pins and shot sleeves.
- Brittle white-layer thickness must remain tightly controlled on sharp core edges to avoid micro-chipping.

### 3. PVD Coating (TiN / TiAlN / CrN)
- Applied cleanly after final Fortuna cylindrical grinding and Ra ≤ 0.4 μm polishing so coated dimensions hold h6–h8 tolerance without post-grind stripping.
- **TiAlN** excels in direct molten aluminum impingement zones (high oxidation resistance up to ~800 °C).
- **TiN & CrN** offer low coefficient of friction and reliable chemical barrier performance against aluminum adhesion and zinc wash.

## Practical Selection Rule
For standard core pins and shot sleeves, Vacuum Hardening + Gas Nitriding provides unmatched value. For severe gate impingement, difficult draft angles (0.5°–1°), or sticky ADC12 cores, combine Vacuum Hardening + light nitriding duplex or PVD TiAlN.`,
    faqs: [
      {
        question: 'What core hardness do you supply on DIN 1.2344 H-13 core pins and inserts?',
        answer:
          'Standard aluminum HPDC/GDC core pins and cavity inserts are vacuum hardened and multi-tempered to 44–48 HRC (customizable up to 50–52 HRC for thin wear-critical pins, and 60–62 HRC for EN31 / D2 cold wear items).',
      },
      {
        question: 'Do you polish and grind before or after PVD coating?',
        answer:
          'Precision Fortuna cylindrical grinding and mirror/draw polishing (Ra ≤ 0.4 μm) are completed before PVD coating because PVD adds only a thin ~2–4 μm ceramic barrier film that preserves substrate roughness and tolerance.',
      },
    ],
  },
  {
    slug: 'hpdc-die-soldering-thermal-fatigue-prevention',
    title: 'Preventing Aluminum Soldering, Heat Checking & Erosion in HPDC Tooling',
    excerpt:
      'Root-cause engineering checklist for eliminating aluminum adhesion, gate washout, and thermal cracking on core pins and moving cavity inserts.',
    category: 'HPDC & Die Life',
    coverImage: '/gallery/hpdc-insert-1.png',
    coverAlt: 'High-Pressure Die Casting HPDC DIN 1.2344 cavity insert',
    readTime: '5 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'Prevent Aluminum Soldering & Heat Checking in HPDC Tooling',
    seoDescription:
      'Practical tooling fixes for aluminum soldering, gate erosion and heat checking in HPDC dies: draft finish, H-13 hardness, Jet Cool pins & TiAlN PVD.',
    relatedProductSlugs: ['hpdc-insert', 'hpdc-die', 'jet-cool-core-pin'],
    content: `## Diagnosing Premature HPDC Insert & Pin Failure
Most unplanned HPDC machine downtime stems not from bulk steel failure, but from localized surface degradation on core pins, runner/gate profiles, and high-pressure sub-inserts. Knowing which failure mode is active tells your toolroom how to fix it permanently.

### Failure Mode 1: Aluminum Soldering
- **Visual sign**: Silvery aluminum alloy welded onto pin tips or low-draft walls; casting pull/galling marks.
- **Root cause**: Pin skin temperature exceeding ~450 °C + rough circumferential grind marks facing ejection direction + bare iron contact.
- **Engineering fix**: Convert solid hot pins to **Jet Cool Core Pins** (deep hole drilled to ≤ 0.015 mm TIR), apply **axial draw-polishing**, and coat with **TiAlN PVD or controlled Gas Nitriding**.

### Failure Mode 2: Thermal Fatigue (Heat Checking)
- **Visual sign**: Network of fine crocodile-skin cracks across cavity surfaces after 20k–60k shots.
- **Root cause**: Extreme ΔT swing between molten shot (~670 °C) and external water spray quenching (~80 °C) on high-stress sharp corners.
- **Engineering fix**: Specify genuine electro-slag remelted (ESR) / certified DIN 1.2344 H-13, optimize internal cooling channels to stabilize ΔT, and eliminate sharp EDM recast white layer via post-EDM stress relief and stone-polishing.

### Failure Mode 3: Gate Impingement & Washout
- **Visual sign**: Cavitation pits and rounded edges directly opposite ingates.
- **Root cause**: High-velocity aluminum stream eroding inadequately supported steel.
- **Engineering fix**: Upgrade affected zones to replaceable **Sub Inserts** or **HPDC Profile Inserts** finished in vacuum-hardened + nitrided or TiAlN-coated H-13 so worn gate zones swap out cleanly in minutes.`,
    faqs: [
      {
        question: 'Can worn or soldered HPDC die areas be made replaceable?',
        answer:
          'Yes. Dividing high-wear zones into precision CNC/VMC + EDM machined Sub Inserts and Profile Inserts lets your maintenance team swap out an eroded gate insert without replacing the main die block.',
      },
      {
        question: 'Why does Electronica ZNC EDM finish matter for thermal fatigue?',
        answer:
          'Aggressive rough-burn EDM leaves a brittle, micro-cracked recast layer that accelerates heat checking. We combine controlled Electronica ELTECH-D 400 ZNC finish-burn steps with hand stoning/polishing to remove brittle recast.',
      },
    ],
  },
  {
    slug: 'gdc-lpdc-die-design-copper-chills-directional-solidification',
    title: 'GDC & LPDC Permanent Dies: Using CuCrZr & CuBe2 Copper Chills for Shrinkage Control',
    excerpt:
      'How localized high-conductivity copper alloy chills drive directional solidification in heavy aluminum sections and eliminate porosity in cylinder heads & manifolds.',
    category: 'GDC & LPDC Tooling',
    coverImage: '/products/copper-chills.png',
    coverAlt: 'Precision CNC machined CuCrZr and CuBe2 copper chill inserts for GDC and LPDC dies',
    readTime: '5 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'GDC & LPDC Dies with CuCrZr / CuBe2 Copper Chills | Vyankatesh Engineering',
    seoDescription:
      'Engineering guide to Gravity (GDC) and Low-Pressure (LPDC) dies using CuCrZr and CuBe2 copper chills for directional solidification and zero shrinkage porosity.',
    relatedProductSlugs: ['gdc-die', 'lpdc-die', 'copper-chills'],
    content: `## Why Directional Solidification Controls GDC & LPDC Yield
Unlike High-Pressure Die Casting—where continuous hydraulic intensification packs metal during freezing—**Gravity Die Casting (GDC)** and **Low-Pressure Die Casting (LPDC)** rely heavily on progressive directional freezing from the farthest thin ribs back toward the risers or stalk.

Whenever a heavy boss, bearing housing, or valve seat freezes *after* surrounding thinner walls isolate it from feed metal, **macro-shrinkage porosity** forms—often exposed only after expensive CNC finish boring.

## Thermal Conductivity Advantage of Copper Chills
Tool steel (DIN 1.2344 H-13) has a thermal conductivity near **25–29 W/m·K**. By contrast, precipitation-hardened copper alloys provide dramatically faster heat extraction:
- **CuCrZr (Chromium-Zirconium Copper)**: ~300–320 W/m·K (>10× faster heat removal than H-13) with good mechanical strength and softening resistance.
- **CuBe2 / C17200 (Beryllium Copper)**: High strength and hardness (up to ~36–40 HRC) alongside ~105–130 W/m·K conductivity for profile-bearing chill pockets where durability also matters.

## Engineering Rules for Reliable Chill Pockets
- **Precision Pocket Fit**: Chill inserts must seat flush against their H-13 die pockets (machined on our Haas VF-4 & STM VL850 VMCs and verified via blue-matching) so air gaps don't block heat flow into the cooling lines behind the chill.
- **Water-Backed Chills**: For high-volume LPDC and automated GDC carousel dies, connect internal water-cooling or jet-cooler circuits directly into the back of the copper chill block to prevent heat saturation over continuous shifts.
- **Complete GDC/LPDC Die Integration**: Vyankatesh Engineering builds complete GDC and LPDC permanent dies alongside pre-fitted loose-piece inserts, copper chills, and ejector assemblies—tested for smooth closing and blue matching before dispatch.`,
    faqs: [
      {
        question: 'When should I choose CuCrZr over CuBe2 for a copper chill?',
        answer:
          'Choose CuCrZr when maximum thermal conductivity (~300+ W/m·K) is the top priority to quench a deep isolated boss. Choose CuBe2 when the chill forms a precision wear-bearing profile cavity requiring both boosted heat transfer and higher surface hardness.',
      },
      {
        question: 'Do you supply complete GDC and LPDC die assemblies with chills fitted?',
        answer:
          'Yes. We manufacture complete GDC and LPDC permanent dies on our Haas VF-4, STM VL850, and Electronica EDM equipment, including copper chill pockets, loose-piece inserts, and CMM / blue-match verification.',
      },
    ],
  },
  {
    slug: 'shot-sleeve-plunger-clearance-honing-guide',
    title: 'HPDC Shot Sleeve Honing, Straightness & Plunger Clearance Engineering',
    excerpt:
      'Preventing molten aluminum bypass, sleeve "banana" distortion, and premature plunger tip seizure through proper H-13 thermal prep and bore honing.',
    category: 'Shot End & Accessories',
    coverImage: '/products/shot-sleeve.png',
    coverAlt: 'Precision bore honed DIN 1.2344 H-13 HPDC Shot Sleeve',
    readTime: '4 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'HPDC Shot Sleeve Honing & Plunger Clearance Guide | Vyankatesh Engineering',
    seoDescription:
      'Best practices for DIN 1.2344 H-13 HPDC shot sleeves: bore honing concentricity, plunger tip running clearance, thermal bending mitigation & gas nitriding.',
    relatedProductSlugs: ['shot-sleeve', 'sprue-bush-diffuser', 'side-core-holder'],
    content: `## Why the Shot Sleeve Dictates Casting Porosity & Machine Health
The HPDC shot sleeve endures severe asymmetric thermal loading: molten aluminum at ~670 °C sits along the bottom half of the bore while the top stays much cooler. Over thousands of cycles, uneven expansion causes slight upward bowing ("banana" effect), accelerating localized bottom-wall erosion directly beneath the pouring hole.

## Precision Manufacture & Bore Honing Sequence
To ensure smooth plunger travel without aluminum flash bypass:
- **Material & Hardening**: Machined from ultrasonic-tested DIN 1.2344 / H-13 forgings, vacuum hardened to **44–48 HRC** for shock resistance and minimum out-of-roundness distortion.
- **Precision Grinding & Bore Honing**: Outside mounting diameters are finish-ground on Twin Fortuna cylindrical grinders concentric to the honed internal ID (**≤ 0.015 mm** coaxiality, **Ra ≤ 0.2–0.4 μm** cross-hatch bore finish).
- **Surface Hardening**: Controlled gas nitriding (**900–1200 HV** internal bore case) resists abrasive aluminum oxide scoring and copper-beryllium plunger tip galling.

## Matching Plunger Clearance & Pouring Alignment
- Keep concentric alignment between the fixed die platen sleeve pocket, shot sleeve ID, and plunger rod to avoid side-loading the bore.
- Pair worn shot sleeves with freshly ground **Sprue Bushes & Diffusers** to maintain clean runner entry and laminar metal transition into the die parting face.`,
    faqs: [
      {
        question: 'Can you manufacture custom HPDC shot sleeves to customer machine drawings?',
        answer:
          'Yes. Every shot sleeve, water-cooled jacketed sleeve, and sprue bush is machined strictly to customer drawing—covering Bühler, Toshiba, Frech, Toyo, LK, and domestic cold-chamber HPDC machines.',
      },
      {
        question: 'What surface finish is achieved inside your honed shot sleeves?',
        answer:
          'Internal bores are fine-honed to Ra ≤ 0.2–0.4 μm and concentricity ≤ 0.015 mm relative to the platen mounting OD, with gas nitriding options up to 900–1200 HV.',
      },
    ],
  },
  {
    slug: 'die-casting-tooling-tolerance-inspection-cmm-guide',
    title: 'Tooling Tolerances (h6–h8), Surface Finish (Ra) & 100% Inspection Explained',
    excerpt:
      'Understanding ISO shaft fits (h6/g6/H7), GD&T concentricity, blue-matching, and batch traceability reports shipped with precision Indian die casting tooling.',
    category: 'Quality & Metrology',
    coverImage: '/products/core-pin-set.png',
    coverAlt: 'Precision ground core pin set undergoing 100% dimensional inspection',
    readTime: '4 min read',
    updatedAt: '2026-12-20',
    seoTitle: 'Die Casting Tooling Tolerances h6-h8 & 100% CMM Inspection Guide',
    seoDescription:
      'Complete breakdown of ISO h6-h8 tolerances, TIR concentricity, Ra <= 0.4 um surface finish, blue matching and 100% inspection certificates at Vyankatesh Engineering.',
    relatedProductSlugs: ['core-pin', 'profile-inserts', 'gdc-die'],
    content: `## Why Sampling Inspection Fails in Multi-Cavity Die Tooling
On an 8-cavity die or a 4-pin bracket mold, just one slightly oversized pin shoulder or off-center cooling bore stops assembly on the press floor—costing hours of press downtime. That is why Vyankatesh Engineering applies **100% batch inspection** rather than AQL spot-sampling.

## Key Dimensional & Surface Benchmarks
- **Cylindrical & Pin Fits (h6 / h7 / h8)**: Typically **±0.005 mm to ±0.010 mm** on precision guiding diameters, achieved via Twin Fortuna cylindrical grinders after thermal stress relief.
- **Flatness & Parallelism**: BMT precision surface grinding holds die block shutoff and sub-insert seating faces flat for burr-free metal shutoff.
- **Concentricity & Runout (TIR)**: **≤ 0.015 mm** verified on deep-hole drilled Jet Cool Core Pins, stepped pins, and honed shot sleeves using precision V-blocks and dial test indicators.
- **Surface Roughness (Ra)**: **Ra ≤ 0.4 μm** standard ground/polished finish on cavity cores and pins to minimize ejection drag.
- **Laser Part Traceability**: Permanent laser engraving marks heat-lot codes, drawing part numbers, and cavity IDs cleanly on pin collars and inserts without mechanical stamping stress.

## Pre-Dispatch Documentation Pack
Each batch dispatches with a signed Final Inspection Report (FIR), hardness verification data (HRC / HV), and chemical/heat-treatment certificates as specified on your purchase order.`,
    faqs: [
      {
        question: 'Do you inspect every core pin or only a sample per batch?',
        answer:
          'Every single component—100% of pins, inserts, sleeves, and dies—is inspected individually against drawing tolerances before packing, accompanied by full batch inspection records.',
      },
      {
        question: 'Do you offer laser engraving on core pins and inserts?',
        answer:
          'Yes. Our in-house laser engraving station marks drawing part numbers, cavity numbers, and batch traceability codes cleanly onto pin shoulders and inserts without introducing stress risers.',
      },
    ],
  },
  {
    slug: 'why-ev-structural-castings-demand-jet-cool-core-pins',
    title: 'Why EV & Automotive Die Casters Are Switching to Jet Cool Core Pins',
    excerpt:
      'High-tonnage battery trays, motor housings, and structural brackets generate extreme localized core heat. Here is how internal deep-hole gun cooling prevents pin breakage and cuts cycle time.',
    postType: 'blog',
    category: 'Industry Insights',
    author: 'Vyankatesh Tooling Engineering Desk',
    tags: ['Jet Cool Core Pins', 'HPDC', 'EV Tooling', 'Deep Hole Drilling'],
    coverImage: '/gallery/jet-cooler-with-core-pin.png',
    coverAlt: 'Jet Cooler and Deep Hole Drilled Jet Cool Core Pin assembly for automotive HPDC',
    readTime: '5 min read',
    updatedAt: '2026-12-22',
    seoTitle: 'Why EV & Automotive Die Casters Use Jet Cool Core Pins | Engineering Blog',
    seoDescription:
      'Explore why automotive and EV high-pressure die casters replace solid H-13 pins with deep-hole drilled Jet Cool Core Pins (3 mm+ bore, ≤ 0.015 mm TIR) to stop soldering.',
    relatedProductSlugs: ['jet-cool-core-pin', 'jet-cool-profile-core-pin', 'jet-cooler'],
    content: `## Deeper Castings and Tighter Thermal Budgets in Modern HPDC
Electric-vehicle motor housings, inverter enclosures, and multi-rib automotive brackets demand deep blind bosses sitting right beside thick mounting flanges. Traditional solid DIN 1.2344 H-13 pins running in these pockets sit far away from main die water lines—causing pin tips to overheat within the first few hundred shots.

When pin tip temperatures cross ~450 °C, aluminum begins soldering onto the pin shoulder. Press operators compensate by cranking up die spray time, which wastes release agent, introduces steam-related surface blistering, and slows every machine cycle by precious seconds.

## What Changes When You Add Internal Jet Cooling
Replacing a hot solid pin with a twin-spindle deep-hole gun-drilled **Jet Cool Core Pin** delivers pressurized coolant right inside the pin core—turning the pin itself into an active heat exchanger:
- **Bore sizes starting from 3.0 mm** allow internal cooling even in slender pins up to **600+ mm** length.
- **≤ 0.015 mm TIR concentricity** ensures wall thickness remains balanced around the bore so vacuum-hardened **44–48 HRC** pins don't warp or crack under ejection loads.
- **Cycle-time stability**: Press cycles stay consistent from shift start to shift end without heavy external water misting.

## Upgrading Existing Dies Without Full Rebuild
In many cases, foundries do not need to redesign the entire mold block to switch problem positions over to jet cooling. Custom-machined jet-cool replacement pins paired with compact manifold **Jet Coolers** drop straight into existing pin retainer pockets—rapidly paying for themselves through lower scrap and longer uninterrupted press runs.`,
    faqs: [
      {
        question: 'Can solid core pins on an existing HPDC die be converted to Jet Cool Core Pins?',
        answer:
          'Yes, provided the pin outer diameter allows safe wall thickness around a 3.0 mm+ internal cooling bore and coolant routing can connect at the pin head or ejector plate via a Jet Cooler fitting.',
      },
      {
        question: 'Do Jet Cool Core Pins require special maintenance on the press?',
        answer:
          'Keeping coolant water filtered and treated prevents mineral scale buildup inside narrow 3 mm cooling channels, preserving heat extraction rate over tens of thousands of shots.',
      },
    ],
  },
  {
    slug: 'hidden-cost-of-sampling-inspection-vs-100-percent-qc',
    title: 'The Hidden Cost of Sampling Inspection on Multi-Cavity Die Casting Press Floors',
    excerpt:
      'Saving minutes in supplier QC often costs hours of unplanned HPDC machine downtime. Why 100% dimensional inspection protects press uptime and die alignment.',
    postType: 'blog',
    category: 'Quality & Operations',
    author: 'Quality & Metrology Team',
    tags: ['100% Inspection', 'ISO h6-h8', 'CMM Metrology', 'Press Uptime'],
    coverImage: '/products/core-pin-set.png',
    coverAlt: '100% inspected DIN 1.2344 H-13 core pin batch ready for dispatch',
    readTime: '4 min read',
    updatedAt: '2026-12-21',
    seoTitle: 'Why 100% Tooling Inspection Beats Sampling in Die Casting | Blog',
    seoDescription:
      'Learn how 100% inspection of every core pin, insert, and shot sleeve prevents multi-cavity press stoppage and assembly mismatch on foundry floors.',
    relatedProductSlugs: ['core-pin', 'profile-inserts', 'shot-sleeve'],
    content: `## One Out-of-Tolerance Pin Stops an Entire 800-Tonne Press
Standard commercial fasteners work fine with AQL spot-sampling—a defective bolt costs almost nothing to discard. Precision die casting tooling is completely different. When an 8-cavity die block goes into the toolroom for preventive maintenance, every single core pin shoulder, locating dowel, and profile insert must slide cleanly into hardened pockets.

If a batch passed "2-out-of-20" sampling inspection yet a single uninspected pin ran +0.025 mm oversize on the collar—or had uneven TIR runout—toolmakers only discover it half-way through reassembly:
- The press sits idle while replacement parts are expedited or hand-reworked.
- Forced assembly creates galling in die plate holes that permanently damages the mother block.
- Cavity dimensional drift triggers downstream CNC fixture rejects before anyone realizes a single pin shifted.

## Why Vyankatesh Checks 100% of Every Batch
In our toolroom, **100% final dimensional inspection** is standard process—not an optional add-on:
- Ground ODs held to **ISO h6–h8** are measured on calibrated micrometers, air gauges, and CMMs across every piece in the lot.
- Deep-hole bores are verified to **≤ 0.015 mm TIR**, and heat-treated batches carry hardness checks (**44–48 HRC** vacuum hardened / **900–1200 HV** nitrided).
- Permanent laser part marking preserves drawing & heat-batch traceability right onto non-working collars.

The real metric for a tooling supplier is not unit price per pin—it is drop-in reliability the moment your toolroom opens the box.`,
    faqs: [
      {
        question: 'Does 100% inspection add long lead times on batch orders?',
        answer:
          'No. Inspection gauges and CMM fixtures run alongside Twin Fortuna cylindrical grinding batches in-house so 100% verification flows smoothly before packing without bottlenecking delivery.',
      },
    ],
  },
  {
    slug: 'extending-hpdc-insert-life-edm-polishing-coating',
    title: 'Why Finish EDM + Polishing Matters Before PVD Coating Your HPDC Cavity Inserts',
    excerpt:
      'Coating over rough EDM white layer locks in micro-cracks and cuts insert life short. How controlled Electronica ZNC EDM burn steps and polishing maximize PVD bonding.',
    postType: 'blog',
    category: 'Shop Floor Insights',
    author: 'Machining & Surface Team',
    tags: ['ZNC EDM', 'PVD Coating', 'TiAlN', 'HPDC Inserts'],
    coverImage: '/gallery/curve-insert-outside.png',
    coverAlt: 'Precision ground and EDM finished curve insert for die casting die',
    readTime: '5 min read',
    updatedAt: '2026-12-19',
    seoTitle: 'EDM Finish & Polishing Before PVD Coating HPDC Inserts | Engineering Blog',
    seoDescription:
      'Discover how controlled Electronica ZNC EDM finishing and axial polishing remove brittle recast layers so TiAlN and TiN PVD coatings bond longer on H-13 inserts.',
    relatedProductSlugs: ['hpdc-insert', 'profile-inserts', 'sub-insert'],
    content: `## Coating Is Only as Strong as the Substrate Directly Beneath It
Many foundries invest in premium PVD coatings such as **TiAlN** or **TiN** on complex HPDC profile inserts, only to watch the coating flake off around gate fillets after just 10,000–15,000 shots. Usually the coating chemistry isn't to blame—the EDM recast layer underneath it is.

## The Trap of Brittle EDM Recast ("White Layer")
When aggressive sinker or wire EDM sparks erode hardened H-13 steel, molten micro-pools rapidly quench in dielectric fluid, forming a fragile, carbon-enriched "white layer" riddled with tensile micro-cracks. If you apply a hard ceramic PVD coating directly onto unremoved recast layer, molten aluminum impact causes that brittle crust to fracture cleanly—taking the PVD film with it.

## How Proper Machining Sequence Solves Premature Flaking
At Vyankatesh Engineering, intricate cavity inserts move through a disciplined four-step surface sequence:
1. **Multi-axis VMC rough/semi-finish** on Haas VF-4 and STM VL850 centers minimizes total EDM burn stock needed.
2. **Multi-step ZNC EDM finishing** on Electronica ELTECH-D 400 machines uses ultra-low-energy orbital finish passes to shrink recast depth to a few microns.
3. **Controlled manual stoning & diamond polishing** down to **Ra ≤ 0.4 μm** strips residual recast and eliminates circumferential machining marks along draft direction.
4. **PVD coating / Gas Nitriding** bonds cleanly onto clean tempered **44–48 HRC** H-13 martensite—unlocking true thermal-barrier performance.`,
    faqs: [
      {
        question: 'Can intricate ribs inside profile inserts be polished after EDM?',
        answer:
          'Yes. After multi-step Electronica ZNC finish burning leaves ultra-fine EDM texture, skilled toolmakers stone and polish draft walls along the casting ejection axis to remove white layer before coating.',
      },
    ],
  },
  {
    slug: 'selecting-custom-die-casting-tooling-partner-india',
    title: 'Buyer Checklist: Evaluating a Custom Die Casting Tooling Manufacturer in India',
    excerpt:
      'From certified DIN 1.2344 H-13 billet sourcing to Haas VMC, deep-hole gun drilling, and CMM blue-matching—what OEM toolrooms should verify before awarding tooling contracts.',
    postType: 'blog',
    category: 'Sourcing Guide',
    author: 'Vyankatesh Engineering Desk',
    tags: ['OEM Sourcing', 'Toolroom India', 'DIN 1.2344', 'Quality Audit'],
    coverImage: '/gallery/set-inserts-front.png',
    coverAlt: 'Custom machined HPDC and GDC precision die insert sets manufactured in India',
    readTime: '4 min read',
    updatedAt: '2026-12-18',
    seoTitle: 'Checklist for Choosing a Die Casting Tooling Manufacturer in India | Blog',
    seoDescription:
      'Key supplier evaluation checklist for Indian and export OEM toolrooms buying custom core pins, jet cool pins, HPDC/GDC dies & shot sleeves.',
    relatedProductSlugs: ['gdc-die', 'lpdc-die', 'sprue-bush-diffuser'],
    content: `## Moving Beyond Price-Per-Piece Tooling Procurement
For automotive Tier-1 suppliers and high-volume foundries, cheap replacement tooling is rarely cheap once scrap castings, flash rework, and line stops hit the P&L. When auditing a precision die casting tooling supplier in India, purchasing and toolroom heads should verify five concrete shop-floor capabilities:

### 1. Authentic Steel Certification
Ask whether **DIN 1.2344 / AISI H-13** or **CuCrZr / CuBe2** stock carries traceable mill test certificates and ultrasonic soundness checks—especially for heavy shot sleeves, GDC dies, and deep-hole drilled pins.

### 2. Core Machining Processes Under One Roof
Look for verified in-house **VMC (e.g. Haas VF-4 / STM VL850)**, **ZNC & Wire EDM**, **Fortuna Cylindrical Grinding**, and dedicated **Deep Hole Gun Drilling** rather than fragmented job-shopping that loses datum alignment between steps.

### 3. Documented Thermal Control
Verify pre-heat dimensional allowances, certified **vacuum hardening (44–48 HRC)** with double/triple tempering, controlled **gas nitriding (900–1200 HV)**, and **PVD coating** repeatability.

### 4. True 100% Inspection & Traceability
Confirm every dispatched pin, sleeve, and insert is individually inspected to **h6–h8** tolerances, **≤ 0.015 mm TIR** bore concentricity, blue-matching for dies, and laser batch ID marking.

### 5. Engineering Feedback Before Cutting Steel
A capable manufacturing partner reviews tight wall thicknesses, cooling fountain clearances, and sharp corner stress risers against your CAD before machining starts—preventing avoidable field failures.`,
    faqs: [
      {
        question: 'Can Vyankatesh manufacture custom parts from CAD models or physical samples?',
        answer:
          'Yes. We manufacture custom-to-drawing from 2D engineering prints, 3D STEP/IGES CAD files, or physical sample reverse-engineering with full inspection documentation.',
      },
    ],
  },
];
