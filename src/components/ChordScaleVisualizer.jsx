import React, { useEffect, useMemo, useRef, useState } from "react";

/* ---------------- Note & scale data ---------------- */
const NOTE_NAMES_SHARP = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const ENHARMONICS = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

const SCALE_FORMULAS = {
  "Major (Ionian)": [0,2,4,5,7,9,11],
  "Natural Minor (Aeolian)": [0,2,3,5,7,8,10],
  Dorian: [0,2,3,5,7,9,10],
  Mixolydian: [0,2,4,5,7,9,10],
  Lydian: [0,2,4,6,7,9,11],
  "Major Pentatonic": [0,2,4,7,9],
  "Minor Pentatonic": [0,3,5,7,10],
  "Major7 Arpeggio": [0,4,7,11],
  "Add9 Arpeggio": [0,4,7,14],
};

function nameToIndex(name){ const n = ENHARMONICS[name] ?? name; const i = NOTE_NAMES_SHARP.indexOf(n); if(i<0) throw new Error("Unknown note: "+name); return i; }
function indexToName(i){ return NOTE_NAMES_SHARP[(i+1200)%12]; }
function buildScale(tonic, formula){ const t = nameToIndex(tonic); return formula.map(s => (t+s)%12); }

/* ---------------- Tiny synth (Web Audio) ---------------- */
class MiniSynth {
  constructor(){
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.ctx.destination);
  }
  now(){ return this.ctx.currentTime; }
  static midiToHz(m){ return 440 * Math.pow(2,(m-69)/12); }
  tone(midi, duration=0.35, when){
    const t0 = when ?? this.now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = MiniSynth.midiToHz(midi);
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.exponentialRampToValueAtTime(0.55,t0+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+duration);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0+duration+0.05);
  }
}
const C4_MIDI = 60;
function pcToNearestMidi(pc, baseMidi=C4_MIDI){ const basePc = baseMidi%12; const diff=(pc-basePc+12)%12; return baseMidi+diff; }

/* ====== Progression helpers ====== */
const MAJOR_SCALE = [0,2,4,5,7,9,11];
const MINOR_SCALE = [0,2,3,5,7,8,10];
const DEG_QUAL_MAJOR = ["Major","Minor","Minor","Major","Major","Minor","Diminished"];
const DEG_QUAL_MINOR = ["Minor","Diminished","Major","Minor","Minor","Major","Major"];

function parseChord(input) {
  const raw = input.trim().replace(/\s+/g, "");
  const m = raw.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!m) return null;
  const rootName = (m[1].toUpperCase() + (m[2] || ""));
  const qualRaw = (m[3] || "").toLowerCase();
  let quality = "major";
  if (/^m(?!aj)/.test(qualRaw)) quality = "minor";
  if (/maj7/.test(qualRaw))      quality = "maj7";
  else if (/^m7|minor7/.test(qualRaw)) quality = "m7";
  else if (/^7$|dom7/.test(qualRaw))   quality = "7";
  else if (/dim|°/.test(qualRaw))      quality = "dim";
  else if (/aug|\+/.test(qualRaw))     quality = "aug";
  else if (/sus2/.test(qualRaw))       quality = "sus2";
  else if (/sus4/.test(qualRaw))       quality = "sus4";
  else if (/add9/.test(qualRaw))       quality = "add9";
  return { rootName, rootPc: nameToIndex(rootName), quality };
}

function buildDiatonicTriads(scale){ if(scale.length<7) return []; const tris=[]; for(let i=0;i<7;i++){ tris.push([scale[i], scale[(i+2)%7], scale[(i+4)%7]]);} return tris;}
function triadQuality([r,m3,p5]){ const i3=(m3-r+12)%12, i5=(p5-r+12)%12; if(i3===4&&i5===7) return "Major"; if(i3===3&&i5===7) return "Minor"; if(i3===3&&i5===6) return "Diminished"; if(i3===4&&i5===8) return "Augmented"; return "Triad"; }

function diatonicTriadsWithQual(scalePCs, isMajor) {
  const tris = buildDiatonicTriads(scalePCs);
  const quals = isMajor ? DEG_QUAL_MAJOR : DEG_QUAL_MINOR;
  return tris.map((t, i) => ({ pc: t, qual: quals[i], deg: i }));
}

function matchesDegree(parsed, degreeInfo) {
  const rootPc = degreeInfo.pc[0];
  if (parsed.rootPc !== rootPc) return false;
  const q = parsed.quality;
  if (degreeInfo.qual === "Major") return ["major","maj7","7","sus2","sus4","add9"].includes(q);
  if (degreeInfo.qual === "Minor") return ["minor","m7","sus2","sus4","add9"].includes(q);
  if (degreeInfo.qual === "Diminished") return ["dim"].includes(q);
  return false;
}

// Try all 12 majors + 12 minors; pick the best fit
function inferKeyFromChord(parsed) {
  let best = null;
  for (const tonic of NOTE_NAMES_SHARP) {
    // Major
    const mScale = buildScale(tonic, MAJOR_SCALE);
    for (const d of diatonicTriadsWithQual(mScale, true)) {
      if (matchesDegree(parsed, d)) {
        const score = (parsed.quality==="major"||parsed.quality==="maj7"||parsed.quality==="7") ? 2 : 1;
        const cand = { tonic, mode:"major", degree:d.deg, score };
        if (!best || cand.score > best.score) best = cand;
      }
    }
    // Minor
    const nScale = buildScale(tonic, MINOR_SCALE);
    for (const d of diatonicTriadsWithQual(nScale, false)) {
      if (matchesDegree(parsed, d)) {
        const score = (parsed.quality==="minor"||parsed.quality==="m7") ? 2 : 1;
        const cand = { tonic, mode:"minor", degree:d.deg, score };
        if (!best || cand.score > best.score) best = cand;
      }
    }
  }
  return best;
}

const ROMAN_MAJ = ["I","ii","iii","IV","V","vi","vii°"];
const ROMAN_MIN = ["i","ii°","III","iv","v","VI","VII"];

// Feel → degree templates (0..6) per mode
const FEEL_TEMPLATES = {
  major: {
    "Happy / Bright":     [[0,4,5,3],[0,3,5,4],[0,5,3,4],[0,3,4]],
    "Dreamy / Ambient":   [[0,3,4,0],[0,5,0,4],[0,3,0,4],[0,5,1,4]],
    "Emo / Twinkly":      [[0,3,5,4],[0,5,4,3],[0,5,2,3,4]],
    "Jazzy / Lounge":     [[0,1,4,0],[0,2,5,1],[0,3,2,5]],
    "Cinematic / Lift":   [[0,3,4,0,4],[0,5,4,0],[0,6,4,0]],
    "Bluesy":             [[0,3,0,4],[0,4,0,4],[0,4,5,4]],
    "Sad / Moody":        [[5,3,4,0],[6,5,4,0]]
  },
  minor: {
    "Sad / Moody":        [[0,5,3,4],[0,3,4,0],[0,6,5,4]],
    "Dreamy / Ambient":   [[0,5,0,6],[0,2,5,4],[0,3,0,5]],
    "Emo / Twinkly":      [[0,6,5,4],[0,3,0,4],[0,5,2,4]],
    "Jazzy / Lounge":     [[0,2,5,4],[0,2,0,5]],
    "Cinematic / Lift":   [[0,6,5,4,0],[0,5,3,4,0]],
    "Bluesy":             [[0,4,0,4],[0,6,5,4]],
    "Happy / Bright":     [[2,3,4,0],[5,3,4,0]]
  }
};

// rotate template so it starts on the matched degree
function rotateToStartDegree(template, startDeg) {
  const idx = template.indexOf(startDeg);
  if (idx === -1) return [startDeg, ...template]; // force start
  return [...template.slice(idx), ...template.slice(0, idx)];
}

function degreeToChordName(key, mode, deg) {
  const scale = mode === "major" ? MAJOR_SCALE : MINOR_SCALE;
  const pcs = buildScale(key, scale);
  const tri = [pcs[deg], pcs[(deg+2)%7], pcs[(deg+4)%7]];
  const qual = triadQuality(tri);
  const rootName = indexToName(tri[0]);
  if (qual === "Major") return rootName;
  if (qual === "Minor") return rootName + "m";
  if (qual === "Diminished") return rootName + "°";
  if (qual === "Augmented") return rootName + "+";
  return rootName;
}

function degreeToMidis(key, mode, deg) {
  const scale = mode === "major" ? MAJOR_SCALE : MINOR_SCALE;
  const pcs = buildScale(key, scale);
  const tri = [pcs[deg], pcs[(deg+2)%7], pcs[(deg+4)%7]];
  return tri.map(pc => pcToNearestMidi(pc, C4_MIDI));
}

/* ---------------- Main Component ---------------- */
export default function ChordScaleVisualizer(){
  const [tonic, setTonic] = useState("A");
  const [scaleName, setScaleName] = useState("Major (Ionian)");
  const synthRef = useRef(null);

  // lazy-create synth on first user gesture
  useEffect(() => {
    const resume = () => { if(!synthRef.current) synthRef.current = new MiniSynth(); document.removeEventListener("click", resume); };
    document.addEventListener("click", resume);
    return () => document.removeEventListener("click", resume);
  }, []);

  const scalePCs = useMemo(() => buildScale(tonic, SCALE_FORMULAS[scaleName]), [tonic, scaleName]);
  const scaleNoteNames = useMemo(()=> scalePCs.map(indexToName), [scalePCs]);

  const playScale = () => {
    if(!synthRef.current) synthRef.current = new MiniSynth();
    const s = synthRef.current, t0 = s.now();
    scalePCs.forEach((pc,i)=> s.tone(pcToNearestMidi(pc), 0.3, t0 + i*0.22));
  };

  const KEY_OPTIONS = ["C","C#","Db","D","D#","Eb","E","F","F#","Gb","G","G#","Ab","A","A#","Bb","B"];

  return (
    <div className="w-full max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold">Chord &amp; Scale Visualizer</h1>
      <p className="text-sm opacity-80 mt-1">
        Pick a key/scale, see the notes, hear the scale plus a helper that turns a chord + “feel” into progressions.
      </p>

      {/* Songwriting helper: chord + feel → progression */}
      <div className="mt-6 border rounded-2xl p-4">
        <h2 className="font-semibold mb-2">Progression Helper</h2>
        <ProgressionHelper />
      </div>

      {/* Top controls */}
      <div className="grid md:grid-cols-3 gap-4 mt-6">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Key</label>
          <select className="border rounded-xl px-3 py-2" value={tonic} onChange={e=>setTonic(e.target.value)}>
            {KEY_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Scale</label>
          <select className="border rounded-xl px-3 py-2" value={scaleName} onChange={e=>setScaleName(e.target.value)}>
            {Object.keys(SCALE_FORMULAS).map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Hear It</label>
          <div className="flex gap-2">
            <button onClick={playScale} className="px-4 py-2 rounded-xl bg-black text-white">Play Scale</button>
          </div>
        </div>
      </div>

      {/* Scale notes */}
      <div className="mt-6 border rounded-2xl p-4">
        <h2 className="font-semibold mb-2">Scale Notes</h2>
        <div className="flex flex-wrap gap-2">
          {scaleNoteNames.map((n,i)=>(
            <span key={n+i} className="px-3 py-1 rounded-full bg-black text-white text-sm">{n}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Helper Component ---------------- */
function ProgressionHelper() {
  const [startChord, setStartChord] = useState("A");
  const [instrument, setInstrument] = useState("Guitar");
  const [feel, setFeel] = useState("Emo / Twinkly");
  const [result, setResult] = useState(null);
  const synthRef = useRef(null);

  useEffect(() => {
    const resume = () => { if(!synthRef.current) synthRef.current = new MiniSynth(); document.removeEventListener("click", resume); };
    document.addEventListener("click", resume);
    return () => document.removeEventListener("click", resume);
  }, []);

  const FEELS = ["Happy / Bright","Sad / Moody","Dreamy / Ambient","Emo / Twinkly","Bluesy","Jazzy / Lounge","Cinematic / Lift"];

  const generate = () => {
    const parsed = parseChord(startChord);
    if (!parsed) { setResult({ error: "Try chords like A, Am, Bb, F#m, Amaj7, Dsus2" }); return; }
    const key = inferKeyFromChord(parsed);
    if (!key) { setResult({ error: "Couldn’t infer a comfy key. Try a simpler quality (e.g., Am or A)." }); return; }

    const bank = FEEL_TEMPLATES[key.mode][feel] || [];
    const progs = bank.slice(0, 4).map(t => {
      const degrees = rotateToStartDegree(t, key.degree);
      const names = degrees.map(d => degreeToChordName(key.tonic, key.mode, d));
      return { degrees, names };
    });

    setResult({ key, progs });
  };

  const playProg = (p) => {
    if (!synthRef.current) synthRef.current = new MiniSynth();
    const s = synthRef.current;
    const { key } = result;
    let t = s.now();

    p.degrees.forEach((deg) => {
      const midis = degreeToMidis(key.tonic, key.mode, deg);
      if (instrument === "Guitar") {
        // light arpeggio
        midis.forEach((m, k) => s.tone(m, 0.28, t + k*0.12));
        t += 0.75;
      } else {
        // piano block chord
        midis.forEach((m) => s.tone(m, 0.6, t));
        t += 0.8;
      }
    });
  };

  return (
    <div>
      <div className="grid md:grid-cols-3 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Starting Chord</label>
          <input
            className="border rounded-xl px-3 py-2"
            value={startChord}
            onChange={e=>setStartChord(e.target.value)}
            placeholder='e.g. "A", "Am", "Amaj7", "Dsus2", "F#m"'
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Instrument</label>
          <select className="border rounded-xl px-3 py-2" value={instrument} onChange={e=>setInstrument(e.target.value)}>
            <option>Guitar</option>
            <option>Piano</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Feel</label>
          <select className="border rounded-xl px-3 py-2" value={feel} onChange={e=>setFeel(e.target.value)}>
            {FEELS.map(f => <option key={f}>{f}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <button onClick={generate} className="px-4 py-2 rounded-xl bg-black text-white">Suggest Progressions</button>
      </div>

      {result?.error && <p className="mt-3 text-sm text-red-300">{result.error}</p>}

      {result?.progs && (
        <div className="mt-4 space-y-2">
          <div className="text-sm opacity-80">
            Inferred key: <b>{result.key.tonic} {result.key.mode === "major" ? "Major" : "Minor"}</b>
          </div>
          {result.progs.map((p, i) => (
            <div key={i} className="flex items-center justify-between border rounded-xl px-3 py-2">
              <div className="text-sm">
                <span className="opacity-70 mr-2">
                  {p.degrees.map(d => (result.key.mode==="major" ? ROMAN_MAJ : ROMAN_MIN)[d]).join(" – ")}
                </span>
                <span className="font-medium">{p.names.join("  →  ")}</span>
              </div>
              <button onClick={()=>playProg(p)} className="px-3 py-1 rounded-lg text-sm bg-black text-white">Play</button>
            </div>
          ))}
          
        </div>
      )}
    </div>
  );
}
