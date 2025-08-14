import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Input, Textarea, Checkbox, Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/index.jsx";
import { AlertTriangle, BookOpenText, Gauge, ListChecks, ListTodo, Map, Navigation, Pause, Play, Radio, RotateCcw, Square } from "lucide-react";
import { motion } from "framer-motion";

const STORAGE_KEY = "t182t-recency-state-v2";
const SPEEDS_KEY = "t182t-speeds-v1";
const NOTES_KEY = "t182t-notes";

const useLocalState = (key, init) => {
  const [val, setVal] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
};

const SectionHeader = ({ icon: Icon, title, subtitle }) => (
  <div className="row" style={{gap:12, alignItems:'center'}}>
    {Icon && <Icon size={18} />}
    <div>
      <h3 style={{margin:'2px 0', fontSize:16, fontWeight:600}}>{title}</h3>
      {subtitle && <div className="muted" style={{fontSize:12, marginTop: -2}}>{subtitle}</div>}
    </div>
  </div>
);

// POH-derived where available (verify against your exact serial/AFM)
const defaultSpeeds = {
  vr: "≈60 KIAS (technique)",
  vx: "64 KIAS (SL) → 68 KIAS (20,000')",
  vy: "84 KIAS (SL) → 80 KIAS (20,000')",
  bestGlide: "75 KIAS (see wt table)",
  patternDownwind: "90 KIAS (technique)",
  patternBase: "80 KIAS (technique)",
  finalFlapsFull: "60–70 KIAS (POH)",
  shortFieldFinal: "60 KIAS (POH)",
  vfe10: "140 KIAS (POH)",
  vfe20: "120 KIAS (POH)",
  vfeFull: "100 KIAS (POH)",
  vno: "140 KIAS (POH)",
  vne: "175 KIAS (POH)",
  ifrVector: "~120 KIAS",
  ifrIntercept: "100–110 KIAS",
  ifrFinal: "90→80 KIAS",
  goAround: "70→80 KIAS"
};
const fmt = (speeds, key) => speeds?.[key] || defaultSpeeds[key] || "";

const makeFlows = (speeds) => ({
  VFR: [
    { title: "Preflight / Cockpit", items: [
      "Docs: ARROW onboard (Airworthiness, Registration, Radio lic if needed, POH/AFM, Weight & Balance)",
      "Control lock REMOVE, keys, parking brake SET",
      "Battery ON → Annunciators test; fuel qty CHECK L/R; lights as required",
      "Fuel selector BOTH; Mixture RICH; Throttle CRACKED",
      "Flaps SET for preflight (per POH); Pitot cover REMOVE; Static port CLEAR",
      "Avionics OFF; Circuit breakers IN; Alternate static source NORMAL",
      "Preflight walkaround COMPLETE (fuel caps/vents, sumps, oil, tires, control surfaces, cowl flaps)",
      "Seats/Belts/Shoulder harnesses ADJUST/SECURE; Briefing COMPLETE (sterile cockpit, abort plan)"
    ]},
    { title: "Engine Start / Warmup", items: [
      "Beacon ON; Prime AS REQD; Prop CLEAR; Starter ENGAGE",
      "Oil pressure CHECK (within 30s) — if no rise: SHUT DOWN",
      "Mixture SET for smooth ops; Throttle ~1000 RPM; Alternator ON; Avionics MASTER ON",
      "EDM-830 ON, set fuel totalizer; AV-20S ON (timer/volt); WX-500 self-test per checklist",
      "Radios/Audio SET; COM1/2 volume/squelch SET"
    ]},
    { title: "Taxi / Run-up", items: [
      "Taxi brake check; turn coordinator/HSI/compass/ball RESPOND",
      "ATIS/ASOS COPY; Altimeter SET; HSI SET to RWY heading",
      "Run-up area: Brakes HOLD; Mixture SET; Prop cycle CHECK; Mags CHECK; Suction/Volts/Amps GREEN",
      "Flight controls FULL & FREE; Trim TAKEOFF; Flaps SET; Doors/Windows LATCHED",
      "Takeoff Brief: RWY, HDG/ALT, initial fix, abort point, engine failure plan"
    ]},
    { title: "Takeoff / Climb", items: [
      `Rotate ${fmt(speeds, 'vr')}; Climb ${fmt(speeds, 'vy')} (or ${fmt(speeds, 'vx')} for obstacle)`,
      `Positive rate → CLIMB; Flaps UP ≤ ${fmt(speeds, 'vfe10')}`,
      "After T/O checklist: Power SET, Mixture SET, Cowl flaps AS REQD, Engine instruments MONITOR"
    ]},
    { title: "Cruise / Arrival", items: [
      "Cruise power SET; Mixture LEAN (monitor CHT/TIT per EDM-830)",
      "Position check; Flight following as desired",
      "Descent planning: power/mixture/cowl flaps AS REQD; ATIS/AWOS GET; Approach briefing (pattern, winds, speeds)",
      "Before landing: Fuel BOTH, Mixture RICH (as req), Lights ON, Seats/Belts SECURE"
    ]},
    { title: "Pattern / Landing", items: [
      `Downwind ${fmt(speeds, 'patternDownwind')}; Base ${fmt(speeds, 'patternBase')}; Final ${fmt(speeds, 'finalFlapsFull')} (flaps full)`,
      `Short field final: ${fmt(speeds, 'shortFieldFinal')} (full flaps)`
    ]},
  ],
  IFR: [
    { title: "IFR Setup (Gate)", items: [
      "IFR clearance (preferred route) READY; Minimums/alternates CHECK",
      "KLN 94: Load route (Flight Plan) — verify legs & sequencing",
      "MD41: NAV/GPS annunciator — set to GPS for enroute; confirm CDI source",
      "KAP 140: ALT preselect SET; BARO SET; HDG bug SET RWY; initial mode ROL + HDG ready",
      "HSI set; CDI sensitivity CHECK (ENR vs TERM/APP when armed)",
      "ForeFlight: brief plate(s), set timers, NOTAMs, taxi diagram geo-enabled"
    ]},
    { title: "IFR Departure", items: [
      `Rotate ${fmt(speeds, 'vr')}, climb ${fmt(speeds, 'vy')} unless DP specifies otherwise`,
      "CDI SOURCE = GPS; KLN 94 first leg ACTIVATE; Bug HDG RWY",
      "After liftoff: hand-fly, then KAP 140 HDG → NAV when established; observe CDI capture",
      "Climb via ALTS/VS; cross-check altitudes and restrictions"
    ]},
    { title: "Enroute / Cruise IFR", items: [
      "Monitor COM/NAV; handoff frequencies pre-tuned on standby",
      "WX-500: monitor cells; avoid; PIREPs as appropriate",
      "Fuel/time checks; ETA updates; next fix brief; ForeFlight ETA/ETE cross-check"
    ]},
    { title: "Arrival / Approach Setup", items: [
      `Vectoring speed ${fmt(speeds, 'ifrVector')}; Intercepts ${fmt(speeds, 'ifrIntercept')}`,
      "ATIS/ASOS GET; Altimeter SET; MSA/TERRAIN review",
      "Select approach in KLN 94 (PROC) → load with IAF/Vector as appropriate",
      "CDI to GPS; Arm APR later; Set inbound course on HSI;",
      "KAP 140: ALT preselect for GS/GP intercept; VS as needed; arm APR when cleared; expect GP/GS capture",
      "Missed approach brief + DA/MDA set on AV-20S/Timers"
    ]},
    { title: "Final / Missed", items: [
      `Inside FAF: ${fmt(speeds, 'ifrFinal')} as configured; monitor CDI and glideslope; power/mixture stabilized`,
      "At DA/MDA: LAND if stable and in sight; else MISSED — power, pitch, NAV (OBS off), climb, call ATC",
      `Missed: fly ${fmt(speeds, 'goAround')} initially until clean and climbing`
    ]}
  ]
});

const emergencySetsBase = (speeds) => ([
  { title: "Engine Failure After Takeoff (Low Alt)", items: [
    `Airspeed — ${fmt(speeds, 'bestGlide')} (best glide)`,
    "Mixture — IDLE CUTOFF",
    "Fuel — OFF; Ignition — OFF",
    "Flaps — AS REQD",
    "Master — OFF (prior to touchdown)",
    "Land STRAIGHT AHEAD (small deviations only)"
  ]},
  { title: "Engine Fire in Flight", items: [
    "Mixture — IDLE CUTOFF",
    "Fuel Selector — OFF",
    "Master — OFF; Cabin Heat/Air — OFF",
    "Airspeed — INCREASE to extinguish; Land ASAP"
  ]},
  { title: "Electrical Smoke/Fire", items: [
    "Master — OFF",
    "Vents/Heat — CLOSED; Fire Ext — ACTUATE if installed",
    "All non-essential — OFF; Land ASAP"
  ]},
  { title: "Vacuum/AI Failure (Partial Panel)", items: [
    "Confirm instruments; Use AV-20S if installed for backup",
    "Transition to GPS/HSI partial panel; Consider HDG+ALT modes",
    "Request no-gyro vectors if needed"
  ]},
]);

const avionicsRefs = [
  { title: "KLN 94 — Direct-To (D>)", body: [
    "Press D> → ENTER identifier → ENT",
    "Review course → ENT again to ACTIVATE",
    "MD41 NAV/GPS must be on GPS for CDI to follow",
    "OBS: Use OBS to hold a course; cancel OBS for sequencing"
  ]},
  { title: "MD41 NAV/GPS Annunciator", body: [
    "Switches CDI source between NAV (VLOC) and GPS",
    "APP mode lights when approach armed/active",
    "Always confirm CDI source before engaging NAV/APR"
  ]},
  { title: "KAP 140 — Common Modes", body: [
    "ROL: default wings-level/attitude hold on engage",
    "HDG: tracks bug; NAV: tracks selected source (confirm MD41)",
    "APR: captures LOC/GPS + GS/GP when within parameters",
    "ALT: holds current; VS: climb/descend to ALT SEL",
    "GA/Missed: set power/pitch, HDG or NAV as cleared"
  ]},
  { title: "KCS-55A HSI — Quick", body: [
    "Set course inbound/outbound; cross-check with CDI",
    "Bug heading for AP HDG mode; Synch compass/HSI on taxi",
    "During vectors: HDG bug to assigned heading"
  ]},
  { title: "WX-500 Stormscope", body: [
    "Self-test on power-up; display returns via MFD/indicator",
    "Use for tactical lightning awareness; avoid cells widely",
    "Do not penetrate areas of clustered strikes"
  ]},
  { title: "JPI EDM-830 — Leaning (Cruise)", body: [
    "Stabilize power; Lean to peak EGT then set target (ROP/LOP per engine guidance)",
    "Monitor CHT and TIT; honor POH/engine limits"
  ]},
  { title: "ForeFlight + Sentry", body: [
    "Connect Sentry; verify ADS-B/TIS; Enable geo-referenced charts",
    "Use Fly Leg to sequence route; set timers and callouts",
    "Traffic display cross-check with panel traffic"
  ]},
];

const ProgressPill = ({ done, total }) => (<span className="badge">{done}/{total} done</span>);

const Checklist = ({ id, title, items, state, setState }) => {
  const done = useMemo(() => Object.values(state[id] || {}).filter(Boolean).length, [state, id]);
  const total = items.length;
  const toggle = (idx) => setState((s) => ({ ...s, [id]: { ...(s[id] || {}), [idx]: !(s[id]?.[idx]) } }));
  const reset = () => setState((s) => ({ ...s, [id]: {} }));
  return (
    <Card>
      <CardHeader>
        <div className="row" style={{justifyContent:'space-between', width:'100%'}}>
          <CardTitle>{title}</CardTitle>
          <div className="row" style={{gap:8}}>
            <span className="badge">{done}/{total} done</span>
            <Button title="Reset" onClick={reset}>↻</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ul style={{listStyle:'none', paddingLeft:0, margin:0}}>
          {items.map((line, idx) => (
            <li key={idx} className="checkrow">
              <Checkbox id={`${id}-${idx}`} checked={!!state[id]?.[idx]} onChange={() => toggle(idx)} />
              <label htmlFor={`${id}-${idx}`}>{line}</label>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

const FlowColumn = ({ headerIcon, title, subtitle, blocks, state, setState, prefix }) => (
  <div className="grid" style={{gap:16}}>
    <SectionHeader icon={headerIcon} title={title} subtitle={subtitle} />
    {blocks.map((b, i) => (
      <Checklist key={`${prefix}-${i}`} id={`${prefix}-${i}`} title={b.title} items={b.items} state={state} setState={setState} />
    ))}
  </div>
);

const Timer = () => {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { if (!running) return; const id = setInterval(() => setElapsed((e)=>e+1), 1000); return () => clearInterval(id); }, [running]);
  const mmss = new Date(elapsed * 1000).toISOString().substring(14,19);
  return (
    <Card>
      <CardHeader><CardTitle>Training Timer</CardTitle></CardHeader>
      <CardContent>
        <div className="row" style={{gap:8, alignItems:'center'}}>
          <div style={{fontSize:24, width:72, fontVariantNumeric:'tabular-nums'}}>{mmss}</div>
          <Button onClick={()=>setRunning(true)} title="Start">▶</Button>
          <Button onClick={()=>setRunning(false)} title="Pause">⏸</Button>
          <Button onClick={()=>{setRunning(false); setElapsed(0);}} title="Reset">⏹</Button>
        </div>
      </CardContent>
    </Card>
  );
};

const QuickRef = ({ items }) => (
  <div className="grid grid-2" style={{gap:16}}>
    {items.map((s, i) => (
      <Card key={i}>
        <CardHeader><CardTitle>{s.title}</CardTitle></CardHeader>
        <CardContent>
          <ul style={{margin:0, paddingLeft:18}}>
            {s.body?.map((l, j) => <li key={j} style={{marginBottom:4, fontSize:14}}>{l}</li>)}
          </ul>
        </CardContent>
      </Card>
    ))}
  </div>
);

const RadioLab = () => {
  const [form, setForm] = useState({
    airport: "Montrose", callsign: "N182LK", location: "GA ramp", route_or_direction: "northbound along the valley", ATIS: "Information Alpha",
    center: "Denver", altitude: "11,500", position: "10 south of DBL", destination: "Centennial",
    clearance: "Denver", runway: "35", approach: "RNAV (GPS) Z", freq: "118.7", heading: "340", fix: "CIMOR", direction: "northbound"
  });
  const update = (k,v)=>setForm(f=>({...f,[k]:v}));
  const field = (k)=> (
    <div>
      <div className="muted" style={{fontSize:12, textTransform:'uppercase'}}>{k}</div>
      <Input value={form[k]} onChange={(e)=>update(k,e.target.value)} />
    </div>
  );
  const templates = [
    { title: "Taxi Request (Towered)", ex: "{airport} Ground, Skylane {callsign}, at {location}, VFR to {route_or_direction} with {ATIS}, request taxi." },
    { title: "Departure (Towered)", ex: "{airport} Tower, Skylane {callsign}, ready for departure Runway {runway}, {direction} departure." },
    { title: "Flight Following (Enroute)", ex: "{center} Approach, Skylane {callsign}, VFR {altitude}, {position}, request flight following to {destination}." },
    { title: "IFR Clearance (Pickup at Non-Towered)", ex: "{clearance} Clearance, Skylane {callsign}, at {airport} IFR to {destination} ready to copy." },
    { title: "Approach Clearance Readback", ex: "{facility}, {callsign} is cleared {approach} Runway {runway} via {IAF/vector}, maintain {altitude} until established, contact tower {freq}." },
    { title: "Missed Approach Call", ex: "{facility}, {callsign} going missed, climbing to {altitude} heading {heading} (or direct {fix}) per missed." }
  ];
  const filled = (t) => t
    .replace("{airport}", form.airport)
    .replace("{callsign}", form.callsign)
    .replace("{location}", form.location)
    .replace("{route_or_direction}", form.route_or_direction)
    .replace("{ATIS}", form.ATIS)
    .replace("{center}", form.center)
    .replace("{altitude}", form.altitude)
    .replace("{position}", form.position)
    .replace("{destination}", form.destination)
    .replace("{clearance}", form.clearance)
    .replace("{runway}", form.runway)
    .replace("{approach}", form.approach)
    .replace("{freq}", form.freq)
    .replace("{heading}", form.heading)
    .replace("{fix}", form.fix)
    .replace("{facility}", form.center)
    .replace("{direction}", form.direction);

  return (
    <div className="grid grid-2">
      <Card>
        <CardHeader><CardTitle>Editable Fields</CardTitle></CardHeader>
        <CardContent className="grid grid-3" style={{gap:12}}>
          {Object.keys(form).map(k => <div key={k}>{field(k)}</div>)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="row" style={{gap:8, alignItems:'center'}}><Radio size={16}/>Radio Phraseology</CardTitle></CardHeader>
        <CardContent className="grid" style={{gap:8}}>
          {templates.map((t,i)=> (
            <div key={i} style={{background:'#f6f7f8', padding:12, borderRadius:12}}>
              <div style={{fontWeight:600, fontSize:14}}>{t.title}</div>
              <div style={{fontFamily:'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace', fontSize:13, marginTop:6}}>{filled(t.ex)}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

const Emergencies = ({ speeds }) => (
  <div className="grid grid-2" style={{gap:16}}>
    {[
      { title: "Engine Failure After Takeoff (Low Alt)", items: [
        `Airspeed — ${fmt(speeds, 'bestGlide')} (best glide)`,
        "Mixture — IDLE CUTOFF",
        "Fuel — OFF; Ignition — OFF",
        "Flaps — AS REQD",
        "Master — OFF (prior to touchdown)",
        "Land STRAIGHT AHEAD (small deviations only)"
      ]},
      { title: "Engine Fire in Flight", items: [
        "Mixture — IDLE CUTOFF",
        "Fuel Selector — OFF",
        "Master — OFF; Cabin Heat/Air — OFF",
        "Airspeed — INCREASE to extinguish; Land ASAP"
      ]},
      { title: "Electrical Smoke/Fire", items: [
        "Master — OFF",
        "Vents/Heat — CLOSED; Fire Ext — ACTUATE if installed",
        "All non-essential — OFF; Land ASAP"
      ]},
      { title: "Vacuum/AI Failure (Partial Panel)", items: [
        "Confirm instruments; Use AV-20S if installed for backup",
        "Transition to GPS/HSI partial panel; Consider HDG+ALT modes",
        "Request no-gyro vectors if needed"
      ]},
    ].map((e,i)=>(
      <Card key={i}>
        <CardHeader className="row" style={{gap:8, alignItems:'center'}}><AlertTriangle size={16}/><CardTitle>{e.title}</CardTitle></CardHeader>
        <CardContent>
          <ol style={{margin:0, paddingLeft:18}}>
            {e.items.map((it,j)=><li key={j} style={{marginBottom:4, fontSize:14}}>{it}</li>)}
          </ol>
          <div className="muted" style={{fontSize:12, marginTop:8}}>Reference your POH/AFM for exact numbers and limitations.</div>
        </CardContent>
      </Card>
    ))}
  </div>
);

const SpeedsFlows = ({ speeds, setSpeeds }) => {
  const update = (k, v) => setSpeeds((s)=>({ ...s, [k]: v }));
  const fields = [
    ["vr","Rotate"],["vx","Best Angle (Vx)"],["vy","Best Rate (Vy)"],["bestGlide","Best Glide"],
    ["patternDownwind","Pattern Downwind"],["patternBase","Pattern Base"],["finalFlapsFull","Final (Full Flaps)"],["shortFieldFinal","Short-Field Final"],
    ["goAround","Go-Around initial→climb"],["ifrVector","IFR Vectoring"],["ifrIntercept","IFR Intercept"],["ifrFinal","IFR Final inside FAF"],
    ["vfe10","VFE 10° (max)"],["vfe20","VFE 20° (max)"],["vfeFull","VFE Full (max)"],["vno","VNO"],["vne","VNE"],
  ];
  return (
    <div className="grid" style={{gap:16}}>
      <SectionHeader title="Speeds & Targets" subtitle="Prefilled with T182T POH values where applicable" icon={ListChecks} />
      <Card>
        <CardHeader><CardTitle>Edit Speeds</CardTitle></CardHeader>
        <CardContent className="grid grid-3" style={{gap:12}}>
          {fields.map(([k,label])=> (
            <div key={k}>
              <div className="muted" style={{fontSize:12, textTransform:'uppercase'}}>{label}</div>
              <Input value={speeds[k] ?? defaultSpeeds[k] ?? ""} onChange={(e)=>update(k, e.target.value)} placeholder={defaultSpeeds[k]} />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Reduced‑Workload Pattern (example)</CardTitle></CardHeader>
        <CardContent>
          <ul style={{margin:0, paddingLeft:18}}>
            <li><b>Upwind:</b> Vy; crosswind turn 700–1000 AGL.</li>
            <li><b>Downwind:</b> level/trim; ~18–20" MP; {fmt(speeds,'patternDownwind')}; flaps 10° abeam numbers.</li>
            <li><b>Base:</b> ~15–17" MP; {fmt(speeds,'patternBase')}; flaps 20°.</li>
            <li><b>Final:</b> ~12–14" MP; {fmt(speeds,'finalFlapsFull')}; flaps 30° as needed; stable ±5 kt / ±1 dot.</li>
            <li><b>Go‑around:</b> full power, positive rate; flaps 20°, then retract on schedule; {fmt(speeds,'goAround')}.</li>
          </ul>
          <div className="muted" style={{fontSize:12, marginTop:8}}>Adjust power as needed for your density altitude and aircraft. Verify against your POH.</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>IFR Segment Targets & Gates</CardTitle></CardHeader>
        <CardContent>
          <ul style={{margin:0, paddingLeft:18}}>
            <li><b>Vectoring:</b> {fmt(speeds,'ifrVector')}</li>
            <li><b>Intercept:</b> {fmt(speeds,'ifrIntercept')}</li>
            <li><b>Final (inside FAF):</b> {fmt(speeds,'ifrFinal')}</li>
            <li><b>Missed (initial):</b> {fmt(speeds,'goAround')} until clean and climbing</li>
            <li><b>Gates:</b> 2 NM prior FAF: configured (10–20°), on‑speed, APR armed · FAF: time noted, descent established, ±1 dot, ±5 kt · 1000’ AGL: stable or go around.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default function App(){
  const [state, setState] = useLocalState(STORAGE_KEY, {});
  const [speeds, setSpeeds] = useLocalState(SPEEDS_KEY, defaultSpeeds);
  const [notes, setNotes] = useLocalState(NOTES_KEY, "");

  const flows = useMemo(()=>makeFlows(speeds), [speeds]);
  const [tab, setTab] = useState('vfr');
  const resetAll = () => setState({});

  const TabButton = ({val, icon:Icon, label}) => (
    <TabsTrigger value={val} active={tab===val} onClick={()=>setTab(val)}>
      <span className="row" style={{gap:6, alignItems:'center'}}>{Icon && <Icon size={16} />}{label}</span>
    </TabsTrigger>
  );

  return (
    <motion.div className="container" initial={{ opacity:0, y:8 }} animate={{opacity:1, y:0}} transition={{ duration:0.4 }}>
      <div className="row" style={{justifyContent:'space-between'}}>
        <div>
          <h1 style={{fontSize:28, margin:'0 0 4px 0'}}>T182T Recurrency Trainer (Ground)</h1>
          <div className="muted" style={{fontSize:13}}>Training aid only — verify against POH/AFM.</div>
        </div>
        <Button onClick={resetAll} title="Reset all checklists">↻ Reset</Button>
      </div>

      <div className="sep"></div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="tabs">
          <TabButton val="vfr" icon={Navigation} label="VFR Flow" />
          <TabButton val="ifr" icon={Map} label="IFR Flow" />
          <TabButton val="speeds" icon={ListChecks} label="Speeds & Flows" />
          <TabButton val="avionics" icon={Gauge} label="Avionics" />
          <TabButton val="radios" icon={Radio} label="Radios" />
          <TabButton val="emerg" icon={AlertTriangle} label="Emergencies" />
          <TabButton val="scratch" icon={ListTodo} label="Scratchpad" />
        </TabsList>

        <TabsContent active={tab==='vfr'}>
          <FlowColumn headerIcon={Navigation} title="VFR Normal Flow" subtitle="Do → Verify" blocks={flows.VFR} state={state} setState={setState} prefix="vfr" />
          <div style={{marginTop:12}}><Timer/></div>
        </TabsContent>

        <TabsContent active={tab==='ifr'}>
          <FlowColumn headerIcon={Map} title="IFR Normal Flow" subtitle="Brief – Build – Verify" blocks={flows.IFR} state={state} setState={setState} prefix="ifr" />
          <div style={{marginTop:12}}><Timer/></div>
        </TabsContent>

        <TabsContent active={tab==='speeds'}>
          <SpeedsFlows speeds={speeds} setSpeeds={setSpeeds} />
        </TabsContent>

        <TabsContent active={tab==='avionics'}>
          <SectionHeader icon={Gauge} title="Avionics Quick References" subtitle="KAP 140, KLN 94, MD41, HSI, WX-500, EDM-830, ForeFlight" />
          <QuickRef items={[]} />
        </TabsContent>

        <TabsContent active={tab==='radios'}>
          <SectionHeader icon={Radio} title="Radio Labs" subtitle="Standard phraseology with your own details" />
          <RadioLab />
        </TabsContent>

        <TabsContent active={tab==='emerg'}>
          <SectionHeader icon={AlertTriangle} title="Emergency Quick Lists" subtitle="Memory items first — Confirm with POH" />
          <Emergencies speeds={speeds} />
        </TabsContent>

        <TabsContent active={tab==='scratch'}>
          <SectionHeader icon={ListChecks} title="Do‑Verify Notes / Personal Techniques" subtitle="Use this space to jot configs, speeds, callouts" />
          <Card>
            <CardHeader><CardTitle>Personal Notes</CardTitle></CardHeader>
            <CardContent>
              <Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} placeholder="e.g., Pattern: 90/80/70, MP/RPM pairs, leaning targets, stabilized approach gates, local frequencies…" rows={8} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="sep"></div>

      <Card>
        <CardHeader><CardTitle className="row" style={{gap:8, alignItems:'center'}}><BookOpenText size={16}/>Training Tips</CardTitle></CardHeader>
        <CardContent>
          <ul style={{margin:0, paddingLeft:18}}>
            <li>Use <b>Do → Verify</b>: flow first, then challenge/response with the checklist.</li>
            <li>Always confirm the <b>MD41 NAV/GPS</b> source before engaging KAP 140 <b>NAV/APR</b>.</li>
            <li>Stabilized approach: speed ±5 kt, course/GS within 1 dot, correct by small, early inputs.</li>
            <li><b>EDM-830</b>: watch CHT/TIT limits; adjust mixture method per engine guidance.</li>
            <li><b>WX-500</b> is for lightning awareness, not precipitation mapping.</li>
            <li>Everything here is a training abstraction — verify against your <b>POH/AFM</b> and avionics manuals.</li>
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  )
}
