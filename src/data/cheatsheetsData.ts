export type CheatSheetCategory =
  | 'Maths Formulas'
  | 'Reasoning Tricks'
  | 'History Years'
  | 'Polity & Articles'
  | 'Computer Shortcuts'
  | 'West Bengal GK';

export interface CheatSheetItem {
  id: string;
  category: CheatSheetCategory;
  title: string;
  formulaOrFact: string;
  exampleOrNote: string;
  examTags: string;
}

export const CHEATSHEET_CATEGORIES: CheatSheetCategory[] = [
  'Maths Formulas',
  'Reasoning Tricks',
  'History Years',
  'Polity & Articles',
  'Computer Shortcuts',
  'West Bengal GK',
];

export const CHEATSHEET_ITEMS: CheatSheetItem[] = [
  {
    id: 'math_pct',
    category: 'Maths Formulas',
    title: 'Successive Percentage Change',
    formulaOrFact: 'Net % Change = a + b + (a × b) / 100',
    exampleOrNote: 'If price rises 20% then falls 10%: 20 - 10 - (200/100) = +8% net increase.',
    examTags: 'SSC · RRB · WBP',
  },
  {
    id: 'math_profit',
    category: 'Maths Formulas',
    title: 'Dishonest Shopkeeper Profit %',
    formulaOrFact: 'Gain % = [Error / (True Value - Error)] × 100',
    exampleOrNote: 'Uses 900g instead of 1000g: (100 / 900) × 100 = 11.11% profit.',
    examTags: 'SSC CGL · CHSL · WBCS',
  },
  {
    id: 'math_sici',
    category: 'Maths Formulas',
    title: 'CI − SI Difference (2 Years & 3 Years)',
    formulaOrFact: '2 Yrs: P × (R / 100)²  |  3 Yrs: P × (R / 100)² × (3 + R / 100)',
    exampleOrNote: 'Fastest shortcut for difference between Compound & Simple Interest.',
    examTags: 'SSC · Banking · RRB',
  },
  {
    id: 'math_time_speed',
    category: 'Maths Formulas',
    title: 'Average Speed (Equal Distance)',
    formulaOrFact: 'Avg Speed = (2 × x × y) / (x + y)  |  km/h × 5/18 = m/s',
    exampleOrNote: 'Going at 40 km/h and returning at 60 km/h gives (2×40×60)/100 = 48 km/h.',
    examTags: 'RRB NTPC · WBP · SSC',
  },
  {
    id: 'math_work',
    category: 'Maths Formulas',
    title: 'Chain Rule (Men · Days · Hours · Work)',
    formulaOrFact: '(M₁ × D₁ × H₁) / W₁ = (M₂ × D₂ × H₂) / W₂',
    exampleOrNote: 'If 12 men build a wall in 10 days working 6h/day, plug directly into left side.',
    examTags: 'All Govt Exams',
  },
  {
    id: 'math_mensuration',
    category: 'Maths Formulas',
    title: 'Cylinder, Cone & Sphere Volumes',
    formulaOrFact: 'Cylinder: πr²h  |  Cone: (1/3)πr²h  |  Sphere: (4/3)πr³',
    exampleOrNote: 'Remember: Cone volume is always 1/3 of a cylinder with same radius & height.',
    examTags: 'SSC · RRB Group D',
  },
  {
    id: 'reas_clock',
    category: 'Reasoning Tricks',
    title: 'Angle Between Clock Hands',
    formulaOrFact: 'Angle θ = |30H − (11/2)M|',
    exampleOrNote: 'At 3:30 → |30×3 − 5.5×30| = |90 − 165| = 75°.',
    examTags: 'RRB · WBP · WBPSC',
  },
  {
    id: 'reas_mirror',
    category: 'Reasoning Tricks',
    title: 'Clock Mirror & Water Image Time',
    formulaOrFact: 'Mirror Image: Subtract from 11:60  |  Water Image: Subtract from 18:30',
    exampleOrNote: 'Mirror image of 4:25 = 11:60 − 4:25 = 7:35.',
    examTags: 'SSC · Police · Railway',
  },
  {
    id: 'reas_alpha',
    category: 'Reasoning Tricks',
    title: 'Alphabet Position & Opposite Pair',
    formulaOrFact: 'EJOTY = 5, 10, 15, 20, 25  |  Opposite Sum = 27 (A↔Z, B↔Y, M↔N)',
    exampleOrNote: 'To find opposite letter of H(8): 27 − 8 = 19 (S).',
    examTags: 'SSC · Banking · WBP',
  },
  {
    id: 'reas_dice',
    category: 'Reasoning Tricks',
    title: 'Standard vs One-Common Dice Rule',
    formulaOrFact: 'Standard Dice: Opposite faces sum to 7  |  One Common Face: Rotate clockwise',
    exampleOrNote: 'Align both dice positions starting clockwise from the common face.',
    examTags: 'SSC · RRB · WBPSC',
  },
  {
    id: 'hist_bengal',
    category: 'History Years',
    title: 'Key Bengal & Early British Battles',
    formulaOrFact: '1757: Plassey  |  1764: Buxar  |  1765: Diwani Rights  |  1793: Permanent Settlement',
    exampleOrNote: 'Lord Cornwallis introduced Permanent Settlement in Bengal in 1793.',
    examTags: 'WBCS · WBP · SSC',
  },
  {
    id: 'hist_1857',
    category: 'History Years',
    title: '1857 Revolt & Social Reforms',
    formulaOrFact: '1828: Brahmo Samaj  |  1829: Sati Abolition  |  1857: Sepoy Mutiny  |  1885: INC Founded',
    exampleOrNote: 'INC first session held at Bombay (1885) under W.C. Bonnerjee.',
    examTags: 'WBCS · UPSC · SSC',
  },
  {
    id: 'hist_gandhi',
    category: 'History Years',
    title: 'Gandhian Era & Freedom Milestones',
    formulaOrFact: '1917: Champaran  |  1919: Jallianwala  |  1920: Non-Cooperation  |  1930: Dandi  |  1942: Quit India',
    exampleOrNote: '1905: Partition of Bengal & Swadeshi Movement; 1939: Forward Bloc by Netaji.',
    examTags: 'WBCS · RRB · SSC · WBP',
  },
  {
    id: 'pol_fr',
    category: 'Polity & Articles',
    title: 'Fundamental Rights (Part III · Art 12–35)',
    formulaOrFact: '14: Equality | 17: Untouchability | 19: Freedoms | 21: Life | 21A: Education | 32: Writs',
    exampleOrNote: 'Dr. B.R. Ambedkar called Article 32 the "Heart and Soul" of the Constitution.',
    examTags: 'WBCS · SSC · UPSC',
  },
  {
    id: 'pol_amend',
    category: 'Polity & Articles',
    title: 'Most Asked Constitutional Amendments',
    formulaOrFact: '42nd (1976): Mini Constitution | 44th (1978): Property Legal Right | 61st: Voting Age 18 | 73rd: Panchayati Raj',
    exampleOrNote: '86th Amendment (2002) added Free & Compulsory Education (Art 21A); 101st: GST.',
    examTags: 'WBCS · SSC · RRB · WBP',
  },
  {
    id: 'pol_emerg',
    category: 'Polity & Articles',
    title: 'Emergency Provisions & Money Bill',
    formulaOrFact: '352: National | 356: President Rule | 360: Financial | 110: Money Bill | 280: Finance Commission',
    exampleOrNote: 'Money Bill can ONLY be introduced in Lok Sabha with prior President consent.',
    examTags: 'WBCS · SSC · Banking',
  },
  {
    id: 'cs_shortcuts',
    category: 'Computer Shortcuts',
    title: 'Essential Keyboard Shortcuts (Windows & Office)',
    formulaOrFact: 'Ctrl+Shift+Esc: Task Manager | Win+L: Lock PC | Ctrl+K: Hyperlink | F7: Spell Check | F12: Save As',
    exampleOrNote: 'Ctrl+Shift+N creates a new folder in File Explorer / Incognito in Chrome.',
    examTags: 'SSC · Banking · Clerkship',
  },
  {
    id: 'cs_osi',
    category: 'Computer Shortcuts',
    title: '7 Layers of OSI Model (Bottom → Top)',
    formulaOrFact: 'Physical → Data Link → Network → Transport → Session → Presentation → Application',
    exampleOrNote: 'Memory trick: "Please Do Not Throw Sausage Pizza Away". Router works at Layer 3.',
    examTags: 'Computer CBT · Banking · SSC',
  },
  {
    id: 'cs_fullforms',
    category: 'Computer Shortcuts',
    title: 'High-Frequency Computer Full Forms',
    formulaOrFact: 'BIOS: Basic I/O System | HTTP: HyperText Transfer Protocol | DBMS | EEPROM | TCP/IP | ASCII',
    exampleOrNote: '1 Byte = 8 Bits, 1 Nibble = 4 Bits, 1 KB = 1024 Bytes.',
    examTags: 'WBP · Clerkship · SSC · RRB',
  },
  {
    id: 'wb_rivers',
    category: 'West Bengal GK',
    title: 'West Bengal Rivers & Geography Facts',
    formulaOrFact: 'Longest River Inside WB: Damodar/Bhagirathi | Sorrow of Bengal: Damodar | Highest Peak: Sandakphu (3636m)',
    exampleOrNote: 'Tropic of Cancer passes through Nadia, Purba Bardhaman, Bankura & Purulia.',
    examTags: 'WBCS · WBP · WBPSC',
  },
  {
    id: 'wb_parks',
    category: 'West Bengal GK',
    title: 'National Parks & GI Tags of West Bengal',
    formulaOrFact: 'Parks: Sundarbans, Buxa, Gorumara, Jaldapara, Neora Valley, Singalila | First GI Tag in India: Darjeeling Tea (2004)',
    exampleOrNote: 'Jaldapara (Alipurduar) & Gorumara (Jalpaiguri) are famous for One-Horned Rhino.',
    examTags: 'WBCS · WBP · Clerkship',
  },
];
