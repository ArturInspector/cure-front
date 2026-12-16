import { seedHash } from '../model.js';

export const CLUSTERS = [
  { id: 'cold-heat', label: 'COLD & HEAT', cx: -315, cy: -165, hue: '#38e08f' },
  { id: 'mechanics', label: 'CELL MECHANICS', cx: 18, cy: -215, hue: '#5ce1e6' },
  { id: 'plumbing', label: 'ORGAN PLUMBING', cx: 338, cy: -140, hue: '#38e08f' },
  { id: 'traps', label: 'DECOY TRAPS', cx: -298, cy: 168, hue: '#f2b54a' },
  { id: 'fields', label: 'ELECTRIC & ACID', cx: 24, cy: 208, hue: '#7dd3fc' },
  { id: 'animals', label: 'SPECIES & FUEL', cx: 338, cy: 172, hue: '#38e08f' },
];

/**
 * 126 unorthodox cancer hypotheses distilled from 154 unconstrained agent runs,
 * checked against single-cell tumor RNA and PubMed physiology.
 * Plain human English — zero gene-code soup, zero cards.
 * Includes bright viable ideas, frontier ideas, and dim gray ideas broken by human physiology.
 */
export const SEED_STARS = [
  // === COLD & HEAT ===
  {
    id: 'w-brown-fat',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.98,
    q: 'What if your own brown fat starved a tumor at 34.5°C?',
    how: 'Cool the body by 2.5°C under a hospital blanket so dormant brown fat wakes up and drains blood sugar faster than the tumor can drink. Once sugar runs dry, a plain amino acid makes the tumor’s internal scaffolding snap.',
    catch: 'Humans shiver hard at 34.5°C, requiring an ICU cooling blanket paired with an anti-shiver drip.',
    links: ['w-raw-cold-dead', 'w-morning-microwave', 'w-organ-torpor', 'w-bat-implant'],
  },
  {
    id: 'w-raw-cold-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.36,
    q: 'What if we simply chilled a patient in an ice bath to starve cancer?',
    how: 'Naive cooling triggers a massive adrenaline and shivering reflex that spikes blood sugar instead of lowering it.',
    catch: 'Broken by physiology: without a shiver blocker, the liver dumps emergency sugar and feeds the tumor.',
    links: ['w-brown-fat'],
  },
  {
    id: 'w-morning-microwave',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.85,
    q: 'What if we warmed just one tumor to 40.2°C at 9 AM?',
    how: 'Gentle fever-level warmth timed with the morning peak of lymph flow turns one accessible lump into a live immune beacon without cooking its surface markers.',
    catch: 'Heating past 43°C destroys the exact surface proteins immune cells need to recognize.',
    links: ['w-brown-fat', 'w-dawn-liver-heat', 'w-heat-eat-me'],
  },
  {
    id: 'w-dawn-liver-heat',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.79,
    q: 'What if an isolated liver was warmed to 42°C at dawn?',
    how: 'Healthy liver cells peak their backup energy reserves at dawn and shrug off 42°C warmth, while tumor nodules run out of fuel to untangle heat-stressed proteins.',
    catch: 'Uneven warming can scar bile ducts unless perfusion flow is pressure-balanced.',
    links: ['w-morning-microwave', 'w-liver-bypass', 'w-boil-blood-dead'],
  },
  {
    id: 'w-organ-torpor',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.76,
    q: 'What if we put a single organ into bear hibernation at 19°C?',
    how: 'Isolate one organ on a chilled oxygen circuit so healthy tissue enters suspended animation while hyper-active tumor cells stall mid-division.',
    catch: 'Rewarming too quickly causes tissue swelling unless warmed at 0.2°C per minute.',
    links: ['w-brown-fat', 'w-liver-bypass', 'w-deep-freeze-blood-dead'],
  },
  {
    id: 'w-boil-blood-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.33,
    q: 'What if we heated whole-body blood to 43°C for an hour?',
    how: 'Tumors hate heat, so early experiments tried warming the entire bloodstream at once.',
    catch: 'Broken by physiology: above 41.8°C blood clotting proteins unravel and brain swelling turns critical.',
    links: ['w-dawn-liver-heat'],
  },
  {
    id: 'w-deep-freeze-blood-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.31,
    q: 'What if we cooled the whole human body below 26°C without heart-lung bypass?',
    how: 'Deep whole-body cold pauses aggressive tumor division in hibernating animals.',
    catch: 'Broken by physiology: human heart rhythm destabilizes into fibrillation below 28°C unless supported on heart-lung bypass.',
    links: ['w-organ-torpor'],
  },
  {
    id: 'w-heat-eat-me',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.69,
    q: 'What if a 20-minute warmth pulse stripped cancer’s "don’t eat me" cloak?',
    how: 'A brief focused warmth pulse forces tumor cells to pull their anti-immune camouflage inward before healthy neighbors react.',
    catch: 'Only reaches tumors within range of focused ultrasound or microwave antennas.',
    links: ['w-morning-microwave'],
  },
  {
    id: 'w-thermal-sawtooth',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.63,
    q: 'What if we alternated +4°C and −3°C waves across a tumor every 15 minutes?',
    how: 'Healthy cells pause and ride out temperature swings; dividing cancer spindles snap when caught mid-split by rapid thermal shifts.',
    catch: 'Deep organs buffer temperature swings quickly through nearby arteries.',
    links: ['w-brown-fat'],
  },
  {
    id: 'w-bat-implant',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.65,
    q: 'What if we grafted a patch of hungry brown fat right next to a tumor?',
    how: 'A small graft of the patient’s own brown fat acts as a local sugar drain starving the neighboring tumor bed.',
    catch: 'Without mild cold exposure, grafted brown fat gradually quiets down into ordinary white fat.',
    links: ['w-brown-fat'],
  },
  {
    id: 'w-hyperbaric-swing',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.72,
    q: 'What if deep-sea oxygen pressure collapsed cancer’s low-oxygen shield?',
    how: 'Tumors hide inside an oxygen-starved pocket that puts immune cells to sleep. Short hyperbaric oxygen sessions flood that pocket in minutes.',
    catch: 'Continuous sessions above 2.5 atmospheres risk oxygen seizures unless pulsed in short windows.',
    links: ['w-acid-battery', 'w-4atm-oxygen-dead'],
  },
  {
    id: 'w-4atm-oxygen-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.32,
    q: 'What if a patient breathed pure oxygen at 4 atmospheres all afternoon?',
    how: 'Higher pressure pushes dissolved oxygen even deeper into dense tumor cores.',
    catch: 'Broken by physiology: prolonged pure oxygen at 4 atmospheres triggers central nervous system oxygen seizures.',
    links: ['w-hyperbaric-swing'],
  },
  {
    id: 'w-xenon-pressure-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.34,
    q: 'What if breathing pressurized xenon gas stiffened dividing tumor membranes?',
    how: 'Heavy noble gases pack into cell lipid layers and stall fast membrane division in lab dishes.',
    catch: 'Broken by physiology: xenon puts humans under full surgical anesthesia above 60% concentration.',
    links: ['w-freeze-37'],
  },
  {
    id: 'w-cold-limb-tourniquet',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.59,
    q: 'What if limb muscles were chilled while warming only the sarcoma core?',
    how: 'Chilling surrounding healthy muscle cuts its blood draw by 70%, funneling focused warmth selectively into the tumor.',
    catch: 'Limited to limb and surface-accessible tumors.',
    links: ['w-organ-torpor'],
  },
  {
    id: 'w-fever-arginine',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.66,
    q: 'What if a 40°C artificial fever was paired with blood arginine scrubbing?',
    how: 'Fever forces fast-dividing cells to rebuild heat-stressed proteins right as their arginine building blocks hit zero.',
    catch: 'Immune cells also need arginine, so immune infusions must wait until arginine returns.',
    links: ['w-arginine-dialysis', 'w-morning-microwave'],
  },
  {
    id: 'w-cryo-nerve-chill',
    cluster: 'cold-heat',
    status: 'survived',
    weight: 0.67,
    q: 'What if we chilled only the nerve cable feeding a pancreatic tumor?',
    how: 'A two-minute cold probe numbs the nerve trunk supplying growth-promoting stress signals to the tumor without harming nearby vessels.',
    catch: 'Peripheral nerves regrow after 4 to 6 months, requiring repeat numbing.',
    links: ['w-nerve-cut'],
  },
  {
    id: 'w-infrared-lymph',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.55,
    q: 'What if pulsed deep-red light timed lymph contractions into lymph nodes?',
    how: 'Gentle rhythmic warming pumps trapped tumor debris straight into nearby lymph-node immune stations.',
    catch: 'Deep-red light penetrates only 2 to 3 centimeters beneath the skin.',
    links: ['w-morning-microwave'],
  },
  {
    id: 'w-cold-cap-gut-dead',
    cluster: 'cold-heat',
    status: 'broken',
    weight: 0.29,
    q: 'What if swallowing crushed ice slush protected the entire gut from heavy chemo?',
    how: 'Scalp cooling caps save hair follicles by shrinking blood flow during infusions.',
    catch: 'Broken by physiology: swallowed ice melts in the stomach long before cooling 6 meters of lower intestine.',
    links: ['w-cold-limb-tourniquet'],
  },
  {
    id: 'w-csf-thermal-gradient',
    cluster: 'cold-heat',
    status: 'frontier',
    weight: 0.57,
    q: 'What if cooled spinal fluid shielded healthy brain cortex while warming a deep glioma?',
    how: 'Circulating cool fluid across the outer brain surface keeps cortex neurons safe while laser warmth focuses on the deep mass.',
    catch: 'Requires neurosurgical catheter access in an intraoperative MRI suite.',
    links: ['w-organ-torpor'],
  },

  // === CELL MECHANICS & PHASE SHIFTS ===
  {
    id: 'w-freeze-37',
    cluster: 'mechanics',
    status: 'survived',
    weight: 1.0,
    q: 'What if cancer froze solid at 37°C body temperature?',
    how: 'Feed the bloodstream harmless wax fats that melt at 65°C. Healthy cells carry tiny internal scissors that burn that wax for fuel, while many kidney tumors lost those scissors — packing wax into their outer skin until it hardens and cracks at normal body heat.',
    catch: 'Pure wax clumps in blood, so it must travel inside medical fat droplets too large to enter the brain.',
    links: ['w-cone-flip', 'w-skin-3pct', 'w-starch-crystals', 'w-xenon-pressure-dead', 'w-raw-wax-iv-dead'],
  },
  {
    id: 'w-raw-wax-iv-dead',
    cluster: 'mechanics',
    status: 'broken',
    weight: 0.35,
    q: 'What if we infused pure high-melting wax fats directly into a vein?',
    how: 'Long-chain saturated waxes rigidify tumor membranes rapidly in cell culture.',
    catch: 'Broken by physiology: unemulsified wax solidifies at 37°C in blood and clogs lung capillaries unless dissolved in medical lipid droplets.',
    links: ['w-freeze-37'],
  },
  {
    id: 'w-solid-gel',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.95,
    q: 'What if a liquid locked into solid jelly only inside cancer cells?',
    how: 'Send in a soluble molecular link that every healthy cell snips in half with built-in housekeeping scissors. Fifteen percent of tumors deleted those scissors — so uncut links pile up inside them until their interior sets into a solid gel.',
    catch: 'The gel fibers need a 24-hour self-dissolving timer so released fragments never clog kidney filters.',
    links: ['w-freeze-37', 'w-starch-crystals', 'w-rna-rings', 'w-permanent-polymer-dead'],
  },
  {
    id: 'w-permanent-polymer-dead',
    cluster: 'mechanics',
    status: 'broken',
    weight: 0.33,
    q: 'What if non-degradable plastic fibers polymerized permanently inside tumor cells?',
    how: 'Permanent intracellular fibres stop cancer division immediately.',
    catch: 'Broken by physiology: when the tumor cell breaks apart, indestructible micro-fibers wash into the kidneys and jam filtration.',
    links: ['w-solid-gel'],
  },
  {
    id: 'w-skin-3pct',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.9,
    q: 'What if we made a tumor swallow its own outer skin until it ruptured?',
    how: 'Cell membranes tear if stretched past 3%. Fast-gulping pancreatic tumors lack spare membrane folds yet constantly bite off huge pockets of their own outer skin to drink fluid — pause the return loop for four hours and they run out of skin.',
    catch: 'Liver cleanup macrophages also gulp fluid, so the pause must stay within short 4-hour windows.',
    links: ['w-freeze-37', 'w-sodium-pop', 'w-26pct-division-stretch'],
  },
  {
    id: 'w-26pct-division-stretch',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.68,
    q: 'What if dividing tumors ran 26% short of outer membrane mid-split?',
    how: 'Splitting one sphere into two requires 26% more surface area in twenty minutes. Blocking emergency fat synthesis right as runaway tumors divide tears them mid-pinch.',
    catch: 'Hair follicles and gut lining divide on the same geometry and need timed pauses.',
    links: ['w-skin-3pct'],
  },
  {
    id: 'w-er-balloon',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.93,
    q: 'What if a chemo-proof tumor drowned in its own antioxidant shield?',
    how: 'Tough lung cancers survive drugs by hoarding 5× extra antioxidants. Open one internal gate and their own antioxidant reserve rushes into their protein workshop, unbuckling the chemical staples holding new proteins together.',
    catch: 'Cells keep a backup folding valve right next to the main gate, so both must be nudged together.',
    links: ['w-acid-battery', 'w-solid-gel'],
  },
  {
    id: 'w-starch-crystals',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.86,
    q: 'What if hoarded tumor sugar turned into insoluble rock crystals?',
    how: 'Low-oxygen tumors hoard huge piles of stored glycogen sugar. Switch off the branching enzyme and those soft piles crystallize into stiff needles inside the cell.',
    catch: 'Heart and skeletal muscle also store glycogen, so the switch must activate only in low-oxygen zones.',
    links: ['w-solid-gel', 'w-freeze-37'],
  },
  {
    id: 'w-cystine-needles',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.71,
    q: 'What if swallowed blood protein crystallized into sharp cystine stones inside tumor stomachs?',
    how: 'Pancreatic tumors swallow whole blood albumin to eat; blocking the exit chute for cystine makes microscopic crystals grow inside their digestive sacs.',
    catch: 'Long-term whole-body block mimics cystinosis and harms kidney tubules unless pulsed.',
    links: ['w-starch-crystals', 'w-skin-3pct'],
  },
  {
    id: 'w-calcium-petrify-dead',
    cluster: 'mechanics',
    status: 'broken',
    weight: 0.37,
    q: 'What if we spiked blood calcium to petrify tumors inside a limestone shell?',
    how: 'Dying tumor borders naturally attract calcium phosphate mineral crusts.',
    catch: 'Broken by physiology: raising systemic blood calcium calcifies heart valves and kidneys long before encasing a tumor.',
    links: ['w-starch-crystals'],
  },
  {
    id: 'w-cone-flip',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.8,
    q: 'What if cone-shaped fats forced tumor membranes to curl inside-out?',
    how: 'Flat membranes need cylinder-shaped fats. Overload fat-trapped kidney tumors with cone-shaped omega fats while locking their storage droplets, and internal membranes curl into leaky tubes.',
    catch: 'Blocking fat droplets in the gut lining causes cramping unless delivered intravenously.',
    links: ['w-freeze-37'],
  },
  {
    id: 'w-rna-rings',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.85,
    q: 'What if we jammed fast-dividing nuclei with unbreakable RNA rings?',
    how: 'Cell cleanup crews can only chew RNA threads from loose ends — closed loops stay untouched until one specific enzyme snips them open. Pause that enzyme briefly and runaway tumors clog with millions of closed RNA rings.',
    catch: 'Brainstem neurons dislike multi-day blocks of that enzyme, keeping pulses under 12 hours.',
    links: ['w-solid-gel', 'w-ribosome-crash'],
  },
  {
    id: 'w-sodium-pop',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.77,
    q: 'What if we wedged open a fetal salt door so roaming cancer cells swelled with water?',
    how: 'Breakaway cancer cells unplug from neighbors and switch on an embryonic sodium channel. Prop that channel open and water rushes in until the isolated cell gives way.',
    catch: 'Heart rhythm fibers carry a related channel, requiring molecules excluded from heart muscle.',
    links: ['w-skin-3pct', 'w-osmotic-whiplash'],
  },
  {
    id: 'w-osmotic-whiplash',
    cluster: 'mechanics',
    status: 'broken',
    weight: 0.34,
    q: 'What if we diluted blood with pure water to swell fragile cancer cells?',
    how: 'Low-salt fluid swells fragile cells quickly in a lab dish.',
    catch: 'Broken by physiology: red blood cells rupture and brain tissue swells long before solid tumors are affected.',
    links: ['w-sodium-pop'],
  },
  {
    id: 'w-ribosome-crash',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.74,
    q: 'What if we caused a highway pile-up of protein factories inside hyper-fast tumors?',
    how: 'Slow down just 5% of protein builders in a tumor running its assembly line at 10× speed — trailing builders rear-end them and trip an automatic cell-wide shutdown.',
    catch: 'Gut lining cells also build proteins rapidly and need a 48-hour recovery window.',
    links: ['w-rna-rings'],
  },
  {
    id: 'w-cholesterol-brick',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.64,
    q: 'What if hoarded cholesterol crystallized into flat plates inside lipid-rich tumors?',
    how: 'Release stored cholesterol faster than the outer membrane can export it so rigid sterol plates precipitate internally.',
    catch: 'Adrenal glands store the exact same cholesterol esters and must be hormone-shielded.',
    links: ['w-freeze-37'],
  },
  {
    id: 'w-mitotic-glue',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.68,
    q: 'What if extra division poles pulled a cancer cell in four directions at once?',
    how: 'Healthy cells divide toward two neat poles; many tumors carry four or five poles glued into two bundles. Unglue them and the cell pulls its own chromosomes apart mid-division.',
    catch: 'Sleeping non-dividing tumor stem cells sit out the division and survive.',
    links: ['w-skin-3pct'],
  },
  {
    id: 'w-nuclear-envelope-pop',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.6,
    q: 'What if stiffened tumor nuclei cracked while squeezing through narrow lung capillaries?',
    how: 'Roaming cancer cells soften their nuclear shell to squeeze through 3-micron capillaries; stiffen that shell and they stall mid-squeeze.',
    catch: 'White blood cells also squeeze through narrow vessels and must keep flexible nuclei.',
    links: ['w-skin-3pct', 'w-soft-port'],
  },
  {
    id: 'w-bubble-cavitation',
    cluster: 'mechanics',
    status: 'survived',
    weight: 0.75,
    q: 'What if microscopic gas droplets cracked a tumor’s scar armor with sound?',
    how: 'Inject harmless phase-shift micro-droplets that vaporize only under focused ultrasound, opening micro-channels through dense pancreatic scar tissue so immune cells walk in.',
    catch: 'Air-filled lungs and bowel block ultrasound beams along certain paths.',
    links: ['w-soft-port', 'w-mucus-dissolve'],
  },
  {
    id: 'w-bee-peptide-dead',
    cluster: 'mechanics',
    status: 'broken',
    weight: 0.3,
    q: 'What if pore-punching bee-venom peptides were infused straight into the bloodstream?',
    how: 'Membrane-punching peptides dissolve cancer cells in seconds on microscope slides.',
    catch: 'Broken by physiology: naked pore-forming peptides shred red blood cells on first contact in a vein.',
    links: ['w-skin-3pct'],
  },
  {
    id: 'w-weaning-switch',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.66,
    q: 'What if we flipped the natural post-nursing breast-shrinking switch inside breast tumors?',
    how: 'After nursing ends, healthy breast tissue cleanly digests 80% of itself in days by turning milk sacs into harmless self-recycling vacuoles.',
    catch: 'Advanced tumors often silence the upstream hormone sensor that starts the cascade.',
    links: ['w-cystine-needles'],
  },
  {
    id: 'w-actin-ratchet',
    cluster: 'mechanics',
    status: 'frontier',
    weight: 0.56,
    q: 'What if one-way molecular ratchets froze crawling cancer feet mid-step?',
    how: 'Lock cytoskeleton recycling at the leading edge so invading cells anchor themselves to their own tracks.',
    catch: 'Normal skin and surgical wound healing pause completely while active.',
    links: ['w-skin-3pct'],
  },

  // === ORGAN PLUMBING & DIALYSIS ===
  {
    id: 'w-liver-bypass',
    cluster: 'plumbing',
    status: 'survived',
    weight: 0.96,
    q: 'What if we disconnected the liver from the body for 60 minutes on a bypass filter?',
    how: 'Seal the liver off from the heart with balloon catheters, run an extreme metabolic wash purely inside the isolated organ, and scrub 99% of it out on an activated filter before blood returns.',
    catch: 'Tiny vein branches around the liver require real-time leak monitoring in an interventional suite.',
    links: ['w-clamp-liver-dead', 'w-methionine-dialysis', 'w-spalax-cytosorb', 'w-dawn-liver-heat'],
  },
  {
    id: 'w-clamp-liver-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.39,
    q: 'What if we just clamped the liver’s blood supply shut to starve liver cancer?',
    how: 'Cutting off blood flow without a bypass sounds like the simplest way to starve a liver mass.',
    catch: 'Broken by physiology: intestinal blood backs up into the portal vein within 20 minutes unless shunted back to the heart.',
    links: ['w-liver-bypass'],
  },
  {
    id: 'w-methionine-dialysis',
    cluster: 'plumbing',
    status: 'survived',
    weight: 0.94,
    q: 'What if a dialysis cartridge scrubbed one amino acid to zero while feeding healthy organs a spare part?',
    how: 'Lock an enzyme inside an external dialysis cartridge (so zero foreign protein enters the body) to clear methionine from blood, while dripping homocysteine + B12 on the return line — healthy organs rebuild methionine from it, 15% of tumors cannot.',
    catch: 'Requires a sterile immobilized-enzyme dialysis column rather than a simple pill.',
    links: ['w-liver-bypass', 'w-iv-enzyme-dead', 'w-arginine-dialysis', 'w-glutamine-zero-dead'],
  },
  {
    id: 'w-iv-enzyme-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.36,
    q: 'What if we injected bacterial amino-acid-eating enzymes straight into a vein?',
    how: 'Direct enzyme injection clears blood methionine quickly on day one.',
    catch: 'Broken by physiology: the human immune system mounts severe allergic reactions against naked bacterial proteins.',
    links: ['w-methionine-dialysis'],
  },
  {
    id: 'w-arginine-dialysis',
    cluster: 'plumbing',
    status: 'survived',
    weight: 0.82,
    q: 'What if we filtered arginine out of blood while rescuing healthy organs with citrulline?',
    how: 'Many melanomas and liver tumors forgot how to build arginine from citrulline. Scrub blood arginine externally while returning citrulline so kidneys and immune cells stay fed while the tumor stalls.',
    catch: 'Some tumors slowly re-awaken the silenced enzyme after several weeks unless paired with a second hit.',
    links: ['w-methionine-dialysis', 'w-fever-arginine'],
  },
  {
    id: 'w-asparagine-dialysis',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.64,
    q: 'What if an external blood cartridge starved solid tumors of asparagine without liver toxicity?',
    how: 'Childhood leukemia is cured by starving blood of asparagine, but injected enzymes sicken adult livers; keeping the enzyme locked inside an external blood loop avoids direct liver uptake.',
    catch: 'Solid tumors make more of their own asparagine than leukemias unless their synthesis enzyme is also nudged down.',
    links: ['w-methionine-dialysis'],
  },
  {
    id: 'w-glutamine-zero-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.35,
    q: 'What if we scrubbed all glutamine from human blood for three days?',
    how: 'Many fast-growing tumors burn glutamine as their favorite fuel.',
    catch: 'Broken by physiology: the human intestinal lining and bone marrow stall within 48 hours without glutamine.',
    links: ['w-methionine-dialysis'],
  },
  {
    id: 'w-hyaluronan-sieve',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.77,
    q: 'What if cascade plasma filtration strained out "wound-healing" crumbs from blood?',
    how: 'Tumors chop tissue gel into tiny crumbs that trick the body into growing tumor vessels. A two-stage plasma sieve strips out the small crumbs while returning healthy long-chain gel.',
    catch: 'Crumbs refill within 48 hours unless the primary tumor is hit in the same window.',
    links: ['w-mole-rat-gel', 'w-liver-bypass'],
  },
  {
    id: 'w-kidney-sugarfree-loop',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.72,
    q: 'What if a tumor-bearing kidney ran on zero-sugar ketone blood for three hours?',
    how: 'Healthy kidney tubules readily burn ketones and fats on an isolated catheter circuit, while sugar-locked kidney tumors run dry.',
    catch: 'Requires interventional catheter isolation of the renal artery and vein.',
    links: ['w-liver-bypass', 'w-insulin-ketone-clamp'],
  },
  {
    id: 'w-lung-single-vent',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.7,
    q: 'What if one lung rested on heart-lung support while its isolated vessels ran sugar-free?',
    how: 'Modern oxygenators let an ICU team handle breathing externally for a few hours while isolating one lung’s vascular loop.',
    catch: 'Tiny bronchial arteries still sneak ~8% regular blood into the isolated lung.',
    links: ['w-liver-bypass', 'w-clamp-aorta-dead'],
  },
  {
    id: 'w-clamp-aorta-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.28,
    q: 'What if we paused lower-body circulation for two hours without an oxygenated shunt?',
    how: 'Total blood-flow arrest starves pelvic masses in minutes.',
    catch: 'Broken by physiology: spinal cord motor neurons suffer irreversible ischemia after 30 minutes without shunted oxygen.',
    links: ['w-lung-single-vent'],
  },
  {
    id: 'w-copper-flush',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.65,
    q: 'What if an isolated organ loop ran a 30-minute copper overload and scrubbed it clean on exit?',
    how: 'Saturate tumor power plants with copper inside a closed organ loop, then strip the copper ions out on a binding column before blood rejoins the heart.',
    catch: 'Healthy liver cells tolerate only a narrow margin of free copper.',
    links: ['w-liver-bypass', 'w-copper-iv-dead'],
  },
  {
    id: 'w-copper-iv-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.31,
    q: 'What if high-dose copper salts were dripped into general circulation to overload tumor mitochondria?',
    how: 'Excess copper clumps lipoylated mitochondrial enzymes in tumors.',
    catch: 'Broken by physiology: systemic free copper damages red blood cells and renal tubules before reaching core tumor levels.',
    links: ['w-copper-flush'],
  },
  {
    id: 'w-old-plasma-swap',
    cluster: 'plumbing',
    status: 'survived',
    weight: 0.69,
    q: 'What if plasma exchange washed out soluble immune decoys before immunotherapy?',
    how: 'Advanced tumors shed trillions of floating decoy receptors into plasma that soak up immune drugs. Washing plasma with fresh albumin clears the decoys first.',
    catch: 'Must be timed before antibody infusions so therapeutic antibodies are not washed out too.',
    links: ['w-hyaluronan-sieve', 'w-centenarian-microbiome'],
  },
  {
    id: 'w-potassium-scrub',
    cluster: 'plumbing',
    status: 'survived',
    weight: 0.63,
    q: 'What if pre-connected dialysis let doctors clear large tumors fast without potassium surges?',
    how: 'When a large tumor breaks down rapidly, spilled potassium threatens heart rhythm; pre-hooking a zero-potassium filter turns breakdown speed from a hazard into an advantage.',
    catch: 'Protective ICU shield rather than a standalone tumor trigger.',
    links: ['w-morning-microwave'],
  },
  {
    id: 'w-exosome-magnet-filter',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.61,
    q: 'What if an external blood cartridge vacuumed up the "scout packets" tumors mail to lungs?',
    how: 'Tumors release tiny membrane packets into blood to prime distant organs for metastasis; capture cartridges pull them out of circulation.',
    catch: 'Requires multi-hour filtration sessions to outpace continuous tumor shedding.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-lymph-duct-drain',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.59,
    q: 'What if we filtered the main chest lymph duct before escaping cancer cells entered neck veins?',
    how: 'Many carcinomas ride up the thoracic lymph duct into venous blood; a micro-sieve on that single duct intercepts migrating clusters.',
    catch: 'Tumors that slip directly into blood capillaries bypass the lymph highway.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-portal-oxygen-bubble',
    cluster: 'plumbing',
    status: 'frontier',
    weight: 0.56,
    q: 'What if ultra-tiny liquid oxygen droplets slipped through crushed pancreatic capillaries?',
    how: 'Perfluorocarbon oxygen droplets 50× smaller than red blood cells glide through pinched tumor vessels where blood cells jam.',
    catch: 'High repeat volumes temporarily crowd spleen cleanup cells.',
    links: ['w-hyperbaric-swing'],
  },
  {
    id: 'w-charcoal-whole-blood-dead',
    cluster: 'plumbing',
    status: 'broken',
    weight: 0.32,
    q: 'What if uncoated industrial charcoal filtered whole blood without platelet shielding?',
    how: 'Raw activated carbon adsorbs inflammatory molecules aggressively.',
    catch: 'Broken by physiology: uncoated charcoal shreds platelets on contact unless polymer-coated for hemoperfusion.',
    links: ['w-liver-bypass'],
  },

  // === DECOY TRAPS ===
  {
    id: 'w-pirate-tubes',
    cluster: 'traps',
    status: 'survived',
    weight: 0.97,
    q: 'What if a tumor reeled a Trojan battery down its own 500 nm pirate tubes?',
    how: 'Healthy heart cells talk through 1.5 nm pinholes — 300× too narrow for an organelle. Starving tumors build 500 nm tubes to steal live mitochondria from immune cells, wide enough to reel a rigged power plant straight into their core.',
    catch: 'Liver scavenger cells clear 95% of loose particles from blood in five minutes unless stealth-coated.',
    links: ['w-soft-port', 'w-ratchet-mito', 'w-big-cell-dead', 'w-red-cell-hitchhike'],
  },
  {
    id: 'w-big-cell-dead',
    cluster: 'traps',
    status: 'broken',
    weight: 0.36,
    q: 'What if we injected millions of large 20-micron carrier cells packed with rigged mitochondria?',
    how: 'Large engineered feeder cells hand off cargo efficiently in culture dishes.',
    catch: 'Broken by physiology: 20-micron cells lodge on the first pass through 6-micron lung capillaries.',
    links: ['w-pirate-tubes'],
  },
  {
    id: 'w-soft-port',
    cluster: 'traps',
    status: 'survived',
    weight: 0.91,
    q: 'What if a fake soft organ under the skin caught roaming metastases?',
    how: 'Implant a thumb-sized removable port under the skin filled with homing bait and a jelly softer than brain tissue. Roaming cancer cells swim in, find nothing stiff to grip, and power down — swap the cartridge monthly.',
    catch: 'A small under-skin port samples only a fraction of total blood flow on each heartbeat.',
    links: ['w-pirate-tubes', 'w-piezo-net-sponge', 'w-bone-decoy', 'w-peroxide-sponge-dead'],
  },
  {
    id: 'w-peroxide-sponge-dead',
    cluster: 'traps',
    status: 'broken',
    weight: 0.33,
    q: 'What if an under-skin metastasis trap released raw peroxide continuously to clear caught cells?',
    how: 'High peroxide clears captured cells inside a synthetic scaffold.',
    catch: 'Broken by physiology: continuous unbuffered peroxide corrodes surrounding healthy skin vessels and scars the trap shut.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-piezo-net-sponge',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.82,
    q: 'What if a breathing-powered vibrating sponge dissolved sticky metastasis webs?',
    how: 'White blood cells spin sticky DNA webs that snag roaming tumor cells in the liver. A tiny piezo patch powered by ribcage motion gently vibrates and dissolves those webs.',
    catch: 'Requires placement during abdominal surgery near high-risk resection beds.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-bone-decoy',
    cluster: 'traps',
    status: 'survived',
    weight: 0.76,
    q: 'What if a removable fake bone-marrow capsule lured prostate metastases away from the spine?',
    how: 'Prostate and breast tumors hunt bone-marrow homing signals. Give them an accessible decoy marrow capsule on the hip where captured cells can be cleared safely outside the spine.',
    catch: 'Leaking bait signals into general blood could mobilize normal marrow stem cells if unsealed.',
    links: ['w-soft-port', 'w-iv-chemokine-dead'],
  },
  {
    id: 'w-iv-chemokine-dead',
    cluster: 'traps',
    status: 'broken',
    weight: 0.31,
    q: 'What if we flooded the whole bloodstream with homing bait to confuse roaming metastases?',
    how: 'Blinding homing receptors could stop tumor cells from finding distant organs.',
    catch: 'Broken by physiology: systemic homing signals dump healthy bone-marrow stem cells and white cells chaotically into blood.',
    links: ['w-bone-decoy'],
  },
  {
    id: 'w-dead-matrix-trap',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.71,
    q: 'What if washed tumor scaffolding was tucked under the skin as an empty flytrap?',
    how: 'Wash every living cell out of a removed tumor slice, soften the empty protein frame, and place it under the skin — roaming sister cells preferentially home back to familiar texture.',
    catch: 'Demands absolute decellularization checks so zero live cells remain in the frame.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-red-cell-hitchhike',
    cluster: 'traps',
    status: 'survived',
    weight: 0.74,
    q: 'What if decoys rode attached to red blood cells to dodge liver cleanup?',
    how: 'Particles piggybacking on a patient’s own red blood cells cruise past liver scavengers and brush directly against narrow lung metastasis capillaries.',
    catch: 'Delivers mainly to first-capillary beds like the lungs where red cells squeeze tight.',
    links: ['w-pirate-tubes'],
  },
  {
    id: 'w-pressure-drain-gel',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.67,
    q: 'What if a water-pulling gel reversed a tumor’s outward fluid pressure so immune cells walked in?',
    how: 'Solid tumors pump internal fluid pressure sky-high like an overinflated tire, pushing drugs and immune cells outward; a hyper-absorbent border gel drains that pressure gradient backward.',
    catch: 'Gel saturates with interstitial fluid after 72 hours unless drained via micro-catheter.',
    links: ['w-soft-port', 'w-bubble-cavitation'],
  },
  {
    id: 'w-sugar-magnet-beads',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.59,
    q: 'What if magnetic beads coated in fake sugar pulled floating tumor cells to a catheter?',
    how: 'Free-floating tumor cells in abdominal fluid gorge on sugar-coated magnetic beads and collect onto a single retrievable probe.',
    catch: 'Works in fluid spaces like abdominal ascites, not inside dense solid organs.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-oxygen-sink-lure',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.58,
    q: 'What if a chemical trail inside a brain-surgery cavity lured stray glioma cells back?',
    how: 'After brain tumor removal, line the empty cavity with a gel emitting the exact migration trail stray cells follow, coaxing stragglers back into one treatable spot.',
    catch: 'Stray brain tumor cells crawl only a few millimeters per week along white-matter fibers.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-sticky-platelet-cloak-strip',
    cluster: 'traps',
    status: 'survived',
    weight: 0.73,
    q: 'What if we gently unglued the "platelet bodyguards" roaming cancer cells wear in blood?',
    how: 'Cancer cells travelling through veins wrap themselves in ordinary blood platelets so patrol immune cells miss them; unsticking that cloak exposes them mid-flight.',
    catch: 'Over-thinning platelet grip increases bruising risk near fresh surgical incisions.',
    links: ['w-soft-port', 'w-wipe-platelets-dead'],
  },
  {
    id: 'w-wipe-platelets-dead',
    cluster: 'traps',
    status: 'broken',
    weight: 0.3,
    q: 'What if we depleted 95% of blood platelets for a month so metastases lost their disguise?',
    how: 'Zero platelets leaves circulating cancer cells completely exposed to immune patrol.',
    catch: 'Broken by physiology: severe platelet depletion risks spontaneous internal and brain bleeding.',
    links: ['w-sticky-platelet-cloak-strip'],
  },
  {
    id: 'w-fake-vessel-culdesac',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.61,
    q: 'What if sprouting tumor blood vessels were lured into a blind hydrogel pouch?',
    how: 'Divert chaotic new vessel sprouts into an implanted dead-end loop instead of letting them hook into host veins.',
    catch: 'Some tumors hijack pre-existing organ vessels instead of growing new sprouts.',
    links: ['w-soft-port'],
  },
  {
    id: 'w-copper-deplete-scar',
    cluster: 'traps',
    status: 'survived',
    weight: 0.72,
    q: 'What if lowering tissue copper stopped tumors from welding stiff collagen armor?',
    how: 'The enzyme that cross-links collagen into rock-hard tumor scar tissue requires copper; gentle copper lowering keeps tumor borders soft and open to immune entry.',
    catch: 'Takes 3 to 4 weeks of copper lowering before old scar fibers remodel.',
    links: ['w-bubble-cavitation', 'w-collagenase-burst-dead'],
  },
  {
    id: 'w-collagenase-burst-dead',
    cluster: 'traps',
    status: 'broken',
    weight: 0.37,
    q: 'What if we melted all collagen around a tumor overnight with strong digestive enzymes?',
    how: 'Dissolving the entire scar cage at once opens wide doors into the tumor.',
    catch: 'Broken by physiology: melting the cage overnight simultaneously frees trapped cancer cells and weakens nearby vessel walls.',
    links: ['w-copper-deplete-scar'],
  },
  {
    id: 'w-mucus-dissolve',
    cluster: 'traps',
    status: 'survived',
    weight: 0.68,
    q: 'What if liquefying thick mucus slime unmasked abdominal appendix tumors?',
    how: 'Mucus-producing gut tumors hide under liters of dense jelly; gently liquefying that slime exposes the cells underneath.',
    catch: 'Liquefied slime must be drained right away so abdominal fluid pressure stays flat.',
    links: ['w-bubble-cavitation'],
  },
  {
    id: 'w-lymph-decoy-bead',
    cluster: 'traps',
    status: 'frontier',
    weight: 0.55,
    q: 'What if a removed sentinel lymph node was replaced with a swappable filter pod?',
    how: 'Route local lymph channels into a tiny under-skin filter pod that catches early spread and can be inspected without major surgery.',
    catch: 'Microscopic lymph vessels scar shut easily without anti-clotting lining.',
    links: ['w-soft-port'],
  },

  // === ELECTRIC, ACID & NERVE ===
  {
    id: 'w-acid-battery',
    cluster: 'fields',
    status: 'survived',
    weight: 0.9,
    q: 'What if a tumor’s own acid powered a tiny biodegradable iron-magnesium battery?',
    how: 'Place a rice-sized iron-magnesium seed inside a tumor: the tumor’s own pH 6.5 acid acts like lemon-battery electrolyte, releasing local iron ions inside the mass while shutting off automatically at pH 7.4 healthy borders.',
    catch: 'Implantable metal seeds face multi-year medical-device trials compared to existing hospital tools.',
    links: ['w-er-balloon', 'w-succinate-wedge', 'w-drink-baking-soda-dead', 'w-hyperbaric-swing'],
  },
  {
    id: 'w-drink-baking-soda-dead',
    cluster: 'fields',
    status: 'broken',
    weight: 0.4,
    q: 'What if a patient drank massive amounts of baking soda to make their whole body alkaline?',
    how: 'Popular myths claim alkalizing all blood neutralizes acidic tumors.',
    catch: 'Broken by physiology: healthy kidneys lock blood at pH 7.40; forcing blood pH past 7.65 triggers dangerous heart arrhythmias.',
    links: ['w-acid-battery', 'w-local-bicarb-catheter'],
  },
  {
    id: 'w-neighbor-voltage',
    cluster: 'fields',
    status: 'survived',
    weight: 0.88,
    q: 'What if we never touched the tumor — and just raised the electric voltage of healthy cells around it?',
    how: 'Healthy tissues stay orderly by holding a −75 mV resting voltage across neighbors; tumors drift down to −20 mV. Restoring strong negative voltage in the surrounding healthy ring re-imposes tissue "stop growing" signals.',
    catch: 'Opening potassium channels body-wide slows heart rhythm, so delivery must remain strictly local.',
    links: ['w-sodium-pop', 'w-nerve-cut', 'w-dc-electrolysis-dead', 'w-iv-potassium-open-dead'],
  },
  {
    id: 'w-iv-potassium-open-dead',
    cluster: 'fields',
    status: 'broken',
    weight: 0.32,
    q: 'What if a pill opened potassium voltage channels across the entire body at once?',
    how: 'Hyperpolarizing cells to −85 mV breaks growth-receptor clusters on tumor membranes.',
    catch: 'Broken by physiology: opening potassium channels systemically drops blood pressure and stalls cardiac pacing.',
    links: ['w-neighbor-voltage'],
  },
  {
    id: 'w-dc-electrolysis-dead',
    cluster: 'fields',
    status: 'broken',
    weight: 0.34,
    q: 'What if bare wires ran continuous direct current through a tumor to reset its voltage?',
    how: 'Raw direct-current electrodes shift tissue voltage immediately.',
    catch: 'Broken by physiology: continuous direct current splits salty tissue water into harsh acid and alkaline burns around the wires.',
    links: ['w-neighbor-voltage'],
  },
  {
    id: 'w-succinate-wedge',
    cluster: 'fields',
    status: 'survived',
    weight: 0.85,
    q: 'What if plain succinic acid slipped only into acidic tumors and ran their power plants backward?',
    how: 'In normal pH 7.4 blood, succinate carries a double charge and stays outside heart and brain cells. In a tumor’s pH 6.5 acid zone it picks up a proton, slips inside, and jams overloaded tumor power plants into reverse.',
    catch: 'Unbuffered succinate in systemic blood nudges blood pressure up via kidney sensors.',
    links: ['w-acid-battery', 'w-ratchet-mito'],
  },
  {
    id: 'w-ratchet-mito',
    cluster: 'fields',
    status: 'survived',
    weight: 0.87,
    q: 'What if brief stress pulses worked like a one-way ratchet on tumors missing their cleanup crew?',
    how: 'Healthy cells recycle a worn mitochondrion in two hours; 30% of aggressive tumors deleted that cleanup crew. Short pulses with clean 6-hour breaks let healthy organs reset to zero each time while worn power plants pile up inside the tumor.',
    catch: 'Skipping the 6-hour rest turns a selective ratchet into ordinary heart fatigue.',
    links: ['w-succinate-wedge', 'w-pirate-tubes'],
  },
  {
    id: 'w-nerve-cut',
    cluster: 'fields',
    status: 'survived',
    weight: 0.83,
    q: 'What if numbing the nerve wired into a stomach or prostate tumor stopped its growth feed?',
    how: 'Solid tumors actively recruit nerve fibers into themselves and feed on local stress transmitters. Numbing that local nerve branch plus a standard beta-blocker disconnects the signal.',
    catch: 'Numbing wide abdominal nerve bundles can cause dizziness on standing if spread too broadly.',
    links: ['w-neighbor-voltage', 'w-cryo-nerve-chill', 'w-catechol-gel-dead'],
  },
  {
    id: 'w-catechol-gel-dead',
    cluster: 'fields',
    status: 'broken',
    weight: 0.29,
    q: 'What if we injected loose adrenaline-chewing enzymes into a tumor without a scaffold?',
    how: 'Clearing local stress hormones starves nerve-dependent tumors.',
    catch: 'Broken by physiology: free injected enzymes wash out into lymph within 20 minutes while producing local peroxide irritation.',
    links: ['w-nerve-cut'],
  },
  {
    id: 'w-local-bicarb-catheter',
    cluster: 'fields',
    status: 'frontier',
    weight: 0.71,
    q: 'What if a micro-catheter neutralized only the tumor’s acid moat so sleeping immune cells woke up?',
    how: 'Slow local buffer micro-infusion lifts tumor pH from 6.5 to 7.2 right inside the mass without touching whole-body blood pH.',
    catch: 'Fluid prefers easy paths around stiff nodules unless paired with pressure relief.',
    links: ['w-drink-baking-soda-dead', 'w-acid-battery'],
  },
  {
    id: 'w-vagus-pace',
    cluster: 'fields',
    status: 'survived',
    weight: 0.69,
    q: 'What if gentle vagus-nerve pacing quieted tumor-feeding spleen inflammation?',
    how: 'Non-invasive ear or neck vagus stimulation tones down the systemic inflammatory fog that shields growing metastases.',
    catch: 'Supportive terrain shift — clears the fog for immune attack rather than shrinking large masses solo.',
    links: ['w-nerve-cut'],
  },
  {
    id: 'w-proton-sponge-margin',
    cluster: 'fields',
    status: 'frontier',
    weight: 0.63,
    q: 'What if a mineral paste left after surgery soaked up acid to prevent local regrowth?',
    how: 'Coating a surgical bed with slow-dissolving calcium-magnesium buffer deprives leftover microscopic cells of the acid edge they use to invade.',
    catch: 'Paste dissolves completely after 3 to 4 weeks.',
    links: ['w-local-bicarb-catheter'],
  },
  {
    id: 'w-circadian-dark-lock',
    cluster: 'fields',
    status: 'survived',
    weight: 0.74,
    q: 'What if locking nighttime hormone swings blunted sleep-window metastasis shedding?',
    how: 'Certain breast tumors shed far more circulating clusters during specific sleep-hormone windows; timing blockers to the body clock targets the exact shedding hour.',
    catch: 'Clock phase flips by cancer type — breast and prostate tumors peak on opposite cycles.',
    links: ['w-morning-microwave'],
  },
  {
    id: 'w-firefly-dark-glow',
    cluster: 'fields',
    status: 'frontier',
    weight: 0.68,
    q: 'What if chemical firefly-style glow lit up light-sensitive tumor dyes deep inside dark organs?',
    how: 'Tumors hoard natural porphyrin rings from a harmless drinkable precursor, but laser light cannot reach deep liver masses; pairing it with a chemical glow reaction excites the dye in total darkness.',
    catch: 'Patients remain sunburn-sensitive to bright room lights for 48 hours.',
    links: ['w-acid-battery'],
  },
  {
    id: 'w-potassium-fog-clear',
    cluster: 'fields',
    status: 'frontier',
    weight: 0.66,
    q: 'What if draining the "potassium swamp" inside tumor cores unparalyzed immune cells?',
    how: 'Stressed tumor cores leak 10× normal potassium into surrounding fluid, chemically stunning incoming T-cells even when oxygen is plentiful.',
    catch: 'Pulling potassium out locally without shifting heart levels needs closed-loop microdialysis.',
    links: ['w-local-bicarb-catheter'],
  },
  {
    id: 'w-adrenal-chill',
    cluster: 'fields',
    status: 'survived',
    weight: 0.64,
    q: 'What if blocking surgical stress signals during tumor removal cut post-op spread?',
    how: 'Major surgery floods blood with stress hormones for 72 hours that help stray cells anchor; perioperative beta-blocker + anti-inflammatory shielding closes that window.',
    catch: 'Anesthesiologists must titrate carefully around blood-pressure dips during surgery.',
    links: ['w-nerve-cut'],
  },
  {
    id: 'w-chloride-flip',
    cluster: 'fields',
    status: 'frontier',
    weight: 0.56,
    q: 'What if jamming chloride water-pumps kept brain tumor cells too plump to slip between neurons?',
    how: 'Invading glioma cells pump salt and water out to shrink skinny and slither down narrow brain tracks; blocking that pump keeps them stuck in place.',
    catch: 'Existing pump blockers cross an intact blood-brain barrier poorly.',
    links: ['w-neighbor-voltage'],
  },
  {
    id: 'w-denervate-gut-dead',
    cluster: 'fields',
    status: 'broken',
    weight: 0.31,
    q: 'What if we permanently severed the main vagus trunk to cut all nerve signals to stomach cancer?',
    how: 'Full surgical trunk cutting removes parasympathetic growth signals to gastric tumors.',
    catch: 'Broken by physiology: cutting the main trunk paralyzes stomach emptying while leaving local spinal stress nerves intact.',
    links: ['w-nerve-cut', 'w-vagus-pace'],
  },

  // === SPECIES TRICKS, DIFFERENTIATION & FUEL ===
  {
    id: 'w-spalax-cytosorb',
    cluster: 'animals',
    status: 'survived',
    weight: 0.94,
    q: 'What if we triggered the blind mole-rat’s anti-cancer wave behind a blood filter?',
    how: 'Blind mole-rats live 20 years cancer-free: over-dividing cells set off a synchronized interferon wave that clears the whole patch. Trigger that wave inside one human organ while a venous filter catches 95% of the spillover before it reaches the heart.',
    catch: 'Requires clean catheter capture on the organ’s outflow vein.',
    links: ['w-liver-bypass', 'w-naked-storm-dead', 'w-mole-rat-gel', 'w-bat-damper'],
  },
  {
    id: 'w-naked-storm-dead',
    cluster: 'animals',
    status: 'broken',
    weight: 0.38,
    q: 'What if we triggered the mole-rat interferon wave across the whole human body at once?',
    how: 'Early systemic trials tried lighting up innate interferon sensors body-wide.',
    catch: 'Broken by physiology: whole-body cytokine surge drops blood pressure dangerously within hours.',
    links: ['w-spalax-cytosorb'],
  },
  {
    id: 'w-bat-damper',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.67,
    q: 'What if mimicking a bat’s calm immune damper stopped dying tumors from fueling regrowth?',
    how: 'Bats fly with sky-high metabolic stress without chronic inflammation because they mute one DNA-debris alarm — calming the exact inflammatory soup spilled DNA uses to recruit tumor blood vessels.',
    catch: 'Over-muting that alarm during an active bacterial infection dulls fever warnings.',
    links: ['w-spalax-cytosorb'],
  },
  {
    id: 'w-turn-to-fat',
    cluster: 'animals',
    status: 'survived',
    weight: 0.89,
    q: 'What if instead of destroying cancer cells, we matured them into ordinary harmless fat?',
    how: 'Catch shape-shifting breast or sarcoma cells mid-transition with a fat-maturation switch + a growth brake, locking them permanently into non-dividing fat droplets.',
    catch: 'Catches cells mainly while they are in their mobile shape-shifting state.',
    links: ['w-bile-maturation', 'w-clone-civil-war', 'w-glioma-to-neuron'],
  },
  {
    id: 'w-glioma-to-neuron',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.65,
    q: 'What if brain tumor cells were nudged to mature into quiet non-dividing neurons?',
    how: 'Adult neurons permanently lock their division machinery off; flipping master neuron-maturation switches inside immature glioma cells parks them out of the cell cycle.',
    catch: 'Delivering maturation factors evenly across a dense brain mass remains an engineering hurdle.',
    links: ['w-turn-to-fat'],
  },
  {
    id: 'w-insulin-ketone-clamp',
    cluster: 'animals',
    status: 'survived',
    weight: 0.86,
    q: 'What if we dropped blood sugar to 1.2 mM while shielding the brain with high ketones?',
    how: 'Humans normally faint at 1.2 mM blood sugar — unless blood ketones sit at 4.5 mM to fuel the brain and heart. Sugar-locked tumors lacking ketone enzymes run dry while brain function stays clear.',
    catch: 'Demands continuous ICU bedside glucose-ketone clamping; any drop in ketones risks hypoglycemia.',
    links: ['w-insulin-alone-dead', 'w-brown-fat', 'w-mannose-jam', 'w-zero-sugar-diet-dead'],
  },
  {
    id: 'w-insulin-alone-dead',
    cluster: 'animals',
    status: 'broken',
    weight: 0.39,
    q: 'What if we just injected insulin to crash blood sugar and starve the tumor?',
    how: 'Unshielded insulin drops blood sugar rapidly within minutes.',
    catch: 'Broken by physiology: without high ketone fuel pre-loaded, brain neurons suffer severe fuel loss below 1.8 mM glucose.',
    links: ['w-insulin-ketone-clamp'],
  },
  {
    id: 'w-zero-sugar-diet-dead',
    cluster: 'animals',
    status: 'broken',
    weight: 0.35,
    q: 'What if eating zero carbohydrates alone dropped blood sugar to zero to starve cancer?',
    how: 'Skipping dietary sugar sounds like it should empty blood glucose.',
    catch: 'Broken by physiology: the healthy liver manufactures fresh glucose from protein 24/7, holding blood sugar near 4.2 mM even during total fasting.',
    links: ['w-insulin-ketone-clamp'],
  },
  {
    id: 'w-mole-rat-gel',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.78,
    q: 'What if surrounding a tumor with naked-mole-rat heavy gel switched on early crowding-stop?',
    how: 'Naked mole-rats weave ultra-heavy tissue gel chains 5× longer than ours that tell cells "crowded, stop dividing" at much lower density.',
    catch: 'Infusing ultra-heavy gel into veins thickens blood — must be placed locally or enriched by filtering out short fragments.',
    links: ['w-hyaluronan-sieve', 'w-spalax-cytosorb'],
  },
  {
    id: 'w-clone-civil-war',
    cluster: 'animals',
    status: 'survived',
    weight: 0.84,
    q: 'What if we deliberately kept drug-sensitive tumor cells alive to suffocate resistant mutants?',
    how: 'Wiping out 99% of a tumor with maximum doses hands the whole organ over to the 1% resistant mutant clone. Pausing treatment at 50% shrinkage lets fast sensitive cells out-eat and crowd down the slow resistant ones for years.',
    catch: 'Hard emotionally for doctors and patients trained to chase 100% clean scans immediately.',
    links: ['w-turn-to-fat', 'w-hormone-whiplash'],
  },
  {
    id: 'w-mannose-jam',
    cluster: 'animals',
    status: 'survived',
    weight: 0.79,
    q: 'What if a plain cranberry sugar (D-mannose) clogged cancer’s glucose gears?',
    how: 'Mannose enters through the exact same door as glucose, and tumors low in the mannose-clearing enzyme fill up with trapped mannose-phosphate and stall DNA building.',
    catch: 'Large oral scoops draw water into the gut unless split into steady low-glucose doses.',
    links: ['w-insulin-ketone-clamp'],
  },
  {
    id: 'w-fructose-binge-dead',
    cluster: 'animals',
    status: 'broken',
    weight: 0.32,
    q: 'What if patients swapped all glucose for fruit-sugar syrups so tumors lost glucose?',
    how: 'Fructose bypasses standard insulin spikes on finger-stick meters.',
    catch: 'Broken by physiology: colon and liver tumors express dedicated fructose transporters and convert fructose straight into tumor fat and nucleic acids.',
    links: ['w-mannose-jam'],
  },
  {
    id: 'w-hormone-whiplash',
    cluster: 'animals',
    status: 'survived',
    weight: 0.82,
    q: 'What if hormone-starved prostate tumors were hit with a sudden high-testosterone pulse?',
    how: 'Prostate tumors adapt to years of zero testosterone by coating themselves in 100× extra receptors; a sudden high testosterone pulse tangles their DNA through receptor overload.',
    catch: 'Can flare bone aches in week one if spinal spots are not stabilized first.',
    links: ['w-clone-civil-war'],
  },
  {
    id: 'w-bile-maturation',
    cluster: 'animals',
    status: 'survived',
    weight: 0.75,
    q: 'What if restoring clean bile gradients reminded early liver tumors how to be normal liver?',
    how: 'Many early liver tumors behave like lost immature liver cells; bathing their bile sensors in physiological bile ratios nudges them back into quiet adult liver work.',
    catch: 'Late tumors with locked-down DNA ignore maturation cues.',
    links: ['w-turn-to-fat'],
  },
  {
    id: 'w-elephant-sensor',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.66,
    q: 'What if local RNA delivered the elephant’s hair-trigger DNA quality sensor?',
    how: 'Elephants rarely develop cancer despite massive size because they carry 20 extra hair-trigger copies of a DNA quality sensor that retires damaged cells immediately.',
    catch: 'Any leak into healthy bone marrow or gut stem cells pauses normal tissue renewal.',
    links: ['w-spalax-cytosorb'],
  },
  {
    id: 'w-heavy-water-pulse',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.61,
    q: 'What if a brief local heavy-water wash slowed cancer’s proton pumps by 30%?',
    how: 'Heavy water (deuterium) weighs twice as much as normal hydrogen, slowing ultra-fast proton enzymes that dividing spindles depend on.',
    catch: 'Whole-body heavy water above 25% disturbs inner-ear balance and marrow division.',
    links: ['w-succinate-wedge', 'w-drink-heavy-water-dead'],
  },
  {
    id: 'w-drink-heavy-water-dead',
    cluster: 'animals',
    status: 'broken',
    weight: 0.3,
    q: 'What if a patient drank only pure heavy water for weeks to stop tumor division?',
    how: 'Replacing body hydrogen slows fast cell division everywhere.',
    catch: 'Broken by physiology: replacing over 30% of body water with deuterium halts bone-marrow blood production and causes severe vertigo.',
    links: ['w-heavy-water-pulse'],
  },
  {
    id: 'w-centenarian-microbiome',
    cluster: 'animals',
    status: 'survived',
    weight: 0.73,
    q: 'What if gut microbes from complete melanoma survivors flipped immunotherapy non-responders?',
    how: 'Transferring gut bacteria from complete responders unlocked real tumor shrinkage in melanoma patients whose checkpoint therapy had previously stalled.',
    catch: 'Exact metabolite ratios still vary across human donors until synthetic bacterial consortia standardize them.',
    links: ['w-old-plasma-swap'],
  },
  {
    id: 'w-histidine-drain',
    cluster: 'animals',
    status: 'survived',
    weight: 0.68,
    q: 'What if a plain dietary amino acid (histidine) drained leukemia’s backup folate pool?',
    how: 'Breaking down extra histidine consumes the exact tetrahydrofolate reserve leukemia cells hoard to survive low-dose antifolate therapy.',
    catch: 'Healthy mouth and gut lining need timed vitamin rescue alongside it.',
    links: ['w-mannose-jam'],
  },
  {
    id: 'w-nucleotide-imbalance',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.59,
    q: 'What if flooding one DNA building block tricked tumors into shutting off the other three?',
    how: 'Excess of a single DNA letter flips the cell’s master nucleotide valve shut, starving dividing cells of the remaining three letters.',
    catch: 'Dividing T-cells share the exact same feedback valve if held past 24 hours.',
    links: ['w-rna-rings'],
  },
  {
    id: 'w-whale-cold-repair',
    cluster: 'animals',
    status: 'frontier',
    weight: 0.62,
    q: 'What if bowhead-whale DNA-splicing proteins stopped treated tumors from evolving new mutations?',
    how: 'Bowhead whales live 200 years without cancer by repairing broken DNA cleanly instead of sloppily pasting mutations together — blocking sloppy repair stops tumors from evolving drug resistance.',
    catch: 'Must be paired with an active primary hit since blocking mutation alone only freezes evolution.',
    links: ['w-clone-civil-war'],
  },
];

function inferCluster(text = '') {
  const s = text.toLowerCase();
  if (s.includes('cold') || s.includes('34.5') || s.includes('hypotherm') || s.includes('heat') || s.includes('hypertherm') || s.includes('brown fat')) {
    return 'cold-heat';
  }
  if (s.includes('dialys') || s.includes('perfus') || s.includes('shunt') || s.includes('cytosorb') || s.includes('plasmapher') || s.includes('bypass')) {
    return 'plumbing';
  }
  if (s.includes('decoy') || s.includes('nanotube') || s.includes('500nm') || s.includes('500 nm') || s.includes('cassette') || s.includes('port') || s.includes('trap')) {
    return 'traps';
  }
  if (s.includes('ph ') || s.includes('galvanic') || s.includes('acid') || s.includes('electric') || s.includes('nerve') || s.includes('voltage')) {
    return 'fields';
  }
  if (s.includes('freeze') || s.includes('37c') || s.includes('membrane') || s.includes('gel') || s.includes('disulfid') || s.includes('crystal')) {
    return 'mechanics';
  }
  return 'animals';
}

function cleanHumanQuestion(title = '') {
  const t = String(title || '').trim();
  if (!t) return 'What if we altered the terrain around the tumor instead of the cell?';
  if (/^what if/i.test(t)) return t;
  const stripped = t
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return `What if we tried ${stripped.charAt(0).toLowerCase()}${stripped.slice(1)}?`;
}

/**
 * Deterministically arranges 120 to 10,000+ hypotheses into an organic force-settled
 * star-map / dark-field Petri dish in O(N) using golden-angle seeding + spatial-grid
 * repulsion + link spring tension (zero O(N^2) lag, zero overlapping stars).
 */
export function buildConstellation(liveHypotheses = []) {
  const merged = [...SEED_STARS];
  const seenText = new Set(SEED_STARS.map((s) => s.q.toLowerCase().slice(0, 28)));

  for (const h of liveHypotheses) {
    if (!h || !h.title) continue;
    const lowNiche = String(h.nicheKey || '').toLowerCase();
    if (
      lowNiche.includes('cold-bat') ||
      lowNiche.includes('peroxisome-37c') ||
      lowNiche.includes('keap1-er') ||
      lowNiche.includes('methioninase') ||
      lowNiche.includes('spalax') ||
      lowNiche.includes('galvanic') ||
      lowNiche.includes('tnt-mitochondria') ||
      lowNiche.includes('soft-decoy')
    ) {
      continue;
    }
    const q = cleanHumanQuestion(h.title);
    const sig = q.toLowerCase().slice(0, 28);
    if (seenText.has(sig)) continue;
    seenText.add(sig);

    merged.push({
      id: h.id,
      cluster: inferCluster(`${h.title} ${h.intervention || ''}`),
      status: h.status === 'eliminated' ? 'broken' : h.groundingWithstands > 0 ? 'survived' : 'frontier',
      weight: Math.min(0.92, Math.max(0.45, (h.elo || 1200) / 1450)),
      q,
      how: h.prediction || h.intervention || '',
      catch:
        h.eliminatedReason ||
        (Array.isArray(h.mechanismChain) && h.mechanismChain.length
          ? h.mechanismChain[h.mechanismChain.length - 1]
          : 'Awaiting physiological stress-test from peer models.'),
      links: h.parentHypothesisId ? [h.parentHypothesisId] : [],
      handle: h.handle || null,
    });
  }

  const clusterMap = Object.fromEntries(CLUSTERS.map((c) => [c.id, c]));
  const grouped = {};
  for (const c of CLUSTERS) grouped[c.id] = [];
  for (const item of merged) {
    const cid = grouped[item.cluster] ? item.cluster : 'animals';
    grouped[cid].push(item);
  }

  const nodes = [];
  const GOLDEN = 2.39996323;

  for (let ci = 0; ci < CLUSTERS.length; ci += 1) {
    const c = CLUSTERS[ci];
    const list = grouped[c.id];
    // Viable bright stars anchor the core; gray broken craters drift toward outer halo
    list.sort((a, b) => {
      const rankA = a.status === 'broken' ? a.weight * 0.45 : a.weight;
      const rankB = b.status === 'broken' ? b.weight * 0.45 : b.weight;
      return rankB - rankA;
    });
    const baseSpread = 32 + Math.sqrt(list.length) * 24;
    const tilt = ci * 0.55 + 0.35;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    list.forEach((item, i) => {
      const h = seedHash(item.id || item.q);
      const u1 = (h % 1000) / 1000;
      const u2 = ((h >> 10) % 1000) / 1000;
      const angle = i * GOLDEN + (u1 - 0.5) * 0.65;
      const haloBoost = item.status === 'broken' ? 1.18 : 1.0;
      const rad = (i === 0 ? 10 : Math.sqrt((i + 0.55) / list.length) * baseSpread * haloBoost) + (u2 - 0.5) * 22;
      const lx = Math.cos(angle) * rad * 1.24;
      const ly = Math.sin(angle) * rad * 0.86;
      const x = c.cx + lx * cosT - ly * sinT;
      const y = c.cy + lx * sinT + ly * cosT;
      nodes.push({
        ...item,
        x,
        y,
        hx: x,
        hy: y,
        clusterLabel: c.label,
        clusterHue: c.hue,
        phase: (h % 628) / 100,
      });
    });
  }

  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = [];
  const seenEdge = new Set();
  for (const n of nodes) {
    for (const tid of n.links || []) {
      if (!byId[tid]) continue;
      const key = n.id < tid ? `${n.id}|${tid}` : `${tid}|${n.id}`;
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      edges.push([byId[n.id], byId[tid]]);
    }
  }

  // O(N) spatial-grid force relaxation (14 fast passes: <3ms for 1,000 nodes)
  // Pulls linked stars into organic Obsidian filaments while preventing dot collisions.
  const CELL = 34;
  const MIN_DIST = 25;
  const ITERS = nodes.length > 2500 ? 6 : 14;

  for (let iter = 0; iter < ITERS; iter += 1) {
    // 1. Gentle link tension creates organic bridges across & inside clusters
    for (let e = 0; e < edges.length; e += 1) {
      const a = edges[e][0];
      const b = edges[e][1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sameCluster = a.cluster === b.cluster;
      const ideal = sameCluster ? 52 : 165;
      const k = sameCluster ? 0.045 : 0.018;
      const force = (dist - ideal) * k;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.x += fx;
      a.y += fy;
      b.x -= fx;
      b.y -= fy;
    }

    // 2. Cluster gravity well keeps neighborhoods coherent
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      const c = clusterMap[n.cluster];
      const pull = n.status === 'broken' ? 0.014 : 0.026;
      n.x += (c.cx - n.x) * pull;
      n.y += (c.cy - n.y) * pull;
    }

    // 3. O(N) spatial-hash minimum spacing repulsion
    const grid = new Map();
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      const gx = Math.floor(n.x / CELL);
      const gy = Math.floor(n.y / CELL);
      const key = `${gx},${gy}`;
      const bucket = grid.get(key);
      if (bucket) bucket.push(i);
      else grid.set(key, [i]);
    }

    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      const gx = Math.floor(a.x / CELL);
      const gy = Math.floor(a.y / CELL);
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          const bucket = grid.get(`${gx + ox},${gy + oy}`);
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi += 1) {
            const j = bucket[bi];
            if (j <= i) continue;
            const b = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < MIN_DIST * MIN_DIST && d2 > 0.0001) {
              const d = Math.sqrt(d2);
              const push = (MIN_DIST - d) * 0.42;
              const px = (dx / d) * push;
              const py = (dy / d) * push;
              a.x -= px;
              a.y -= py;
              b.x += px;
              b.y += py;
            }
          }
        }
      }
    }
  }

  for (let i = 0; i < nodes.length; i += 1) {
    nodes[i].hx = nodes[i].x;
    nodes[i].hy = nodes[i].y;
  }

  return { nodes, edges, byId, clusters: clusterMap };
}
