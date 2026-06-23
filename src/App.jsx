import { useState, useEffect, useRef } from "react";
import {
  Coffee, Salad, UtensilsCrossed, PersonStanding, Languages,
  BookOpen, Moon, Droplets, Dumbbell,
  Flame, Trophy, Star, Zap, Award, Sparkles, Lock, Check, RotateCcw,
  Shield, Activity, Pencil, Download, ClipboardCheck, Copy,
} from "lucide-react";

/* ---------- palette ---------- */
const C = {
  bg1: "#161A24", bg2: "#212A3B",
  surface: "#252D40", surfaceHi: "#2E3850",
  line: "#333D52",
  ink: "#ECEAE3", dim: "#9AA3B7", faint: "#6A748C",
};
const JADE = "#5FB98B", JADE_DEEP = "#3E9E6E";
const GOLD = "#E7B45A", GOLD_SOFT = "#F2C879";
const VERMILION = "#E2552E", FLAME = "#FF8246";

/* ---------- the nine ---------- */
const HABITS = [
  { id: "breakfast", label: "Healthy breakfast", Icon: Coffee },
  { id: "lunch", label: "Healthy lunch", Icon: Salad },
  { id: "dinner", label: "Healthy dinner", Icon: UtensilsCrossed },
  { id: "stretch", label: "Stretching", Icon: PersonStanding },
  { id: "japanese", label: "Japanese study", Icon: Languages },
  { id: "journal", label: "Journalling", Icon: BookOpen },
  { id: "sleep", label: "Bed by 11pm", Icon: Moon },
  { id: "water", label: "2.5L water", Icon: Droplets },
  { id: "exercise", label: "Exercise", Icon: Dumbbell, sub: "logged elsewhere" },
];

/* ---------- life domains ---------- */
const DOMAINS = [
  { id: "nourish", kanji: "食", name: "Nourish", color: "#E0A85B", ids: ["breakfast", "lunch", "dinner", "water"] },
  { id: "body", kanji: "体", name: "Body", color: JADE, ids: ["stretch", "exercise"] },
  { id: "mind", kanji: "心", name: "Mind", color: "#8FA6E8", ids: ["japanese", "journal"] },
  { id: "rest", kanji: "休", name: "Rest", color: "#B98FD1", ids: ["sleep"] },
];

/* ---------- tunables ---------- */
const DAY_START_HOUR = 4;
const WATER_UNITS = 10;
const SHOWED_UP = 6;
const FORM_WINDOW = 7, FORM_DECAY = 0.6;
const CHARM_PER = 7;

/* ---------- Shu–Ha–Ri ranks ---------- */
const ERAS = [
  { kanji: "守", name: "Shu", subtitle: "Follow the form", color: JADE, deep: JADE_DEEP, tint: "#1E392D" },
  { kanji: "破", name: "Ha", subtitle: "Break from the form", color: GOLD_SOFT, deep: "#C9933A", tint: "#352C18" },
  { kanji: "離", name: "Ri", subtitle: "Transcend the form", color: FLAME, deep: "#B83C1C", tint: "#37201A" },
];
const NUMERAL = ["一", "二", "三", "四", "五"];
const RANK_NAMES = [
  "First Form", "Steady Form", "True Form", "Sure Hand", "Form Kept",
  "First Break", "Free Hand", "Own Way", "Beyond Rote", "Form Broken",
  "First Flight", "Effortless", "Second Nature", "Path Walks Itself", "Mastery",
];
function rankFromLevel(level) {
  const eraIdx = level <= 5 ? 0 : level <= 10 ? 1 : 2;
  const era = ERAS[eraIdx];
  if (level > 15) return { era, eraIdx, name: "Mastery", glyph: "極", tail: level - 15 };
  const sub = level <= 5 ? level : level <= 10 ? level - 5 : level - 10;
  return { era, eraIdx, name: RANK_NAMES[level - 1], glyph: NUMERAL[sub - 1], tail: 0 };
}

/* ---------- date helpers ---------- */
const pad = (n) => String(n).padStart(2, "0");
const dateToKey = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const keyToDate = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const effectiveDateKey = (d = new Date()) => dateToKey(new Date(d.getTime() - DAY_START_HOUR * 3600 * 1000));

/* ---------- completion ---------- */
const habitDone = (day, id) => id === "water" ? (day.water || 0) >= WATER_UNITS : !!day[id];
const dayCount = (day) => HABITS.filter((h) => habitDone(day, h.id)).length;
const isPerfect = (history, k) => { const d = history[k]; return !!d && dayCount(d) === HABITS.length; };

/* ---------- stats ---------- */
function computeTotals(history) {
  let totalHabits = 0, perfectDays = 0, daysTracked = 0;
  const counts = {};
  for (const k in history) {
    const day = history[k]; let c = 0;
    for (const h of HABITS) if (habitDone(day, h.id)) { c++; counts[h.id] = (counts[h.id] || 0) + 1; }
    if (c > 0) daysTracked++;
    totalHabits += c;
    if (c === HABITS.length) perfectDays++;
  }
  return { totalHabits, perfectDays, daysTracked, counts, xp: totalHabits * 10 + perfectDays * 50 };
}
function levelInfo(xp) {
  let level = 1, need = 100, acc = 0;
  while (xp >= acc + need) { acc += need; level++; need = 100 + (level - 1) * 50; }
  return { level, into: xp - acc, need };
}
function computeForm(history, todayKey) {
  let num = 0, den = 0; const cur = keyToDate(todayKey);
  for (let i = 0; i < FORM_WINDOW; i++) {
    const day = history[dateToKey(cur)] || {}; const w = Math.pow(FORM_DECAY, i);
    num += (dayCount(day) / HABITS.length) * w; den += w; cur.setDate(cur.getDate() - 1);
  }
  return Math.round((num / den) * 100);
}
function formTier(f) {
  if (f >= 90) return { label: "絶好調 · Peak form", color: GOLD_SOFT };
  if (f >= 70) return { label: "好調 · Hot", color: FLAME };
  if (f >= 45) return { label: "上昇 · Rising", color: JADE };
  if (f >= 20) return { label: "低調 · Cooling", color: "#6F9BD1" };
  return { label: "休止 · Resting", color: C.faint };
}
function showedUpStreak(history, todayKey) {
  const showed = (k) => { const d = history[k]; return d && dayCount(d) >= SHOWED_UP; };
  let s = 0; const cur = keyToDate(todayKey);
  if (!showed(dateToKey(cur))) cur.setDate(cur.getDate() - 1);
  while (showed(dateToKey(cur))) { s++; cur.setDate(cur.getDate() - 1); }
  return s;
}
function perfectStreak(history, protectedSet, held, todayKey) {
  let streak = 0, charms = held; const toProtect = []; const cur = keyToDate(todayKey);
  if (!isPerfect(history, dateToKey(cur))) cur.setDate(cur.getDate() - 1);
  while (true) {
    const k = dateToKey(cur);
    if (isPerfect(history, k) || protectedSet.has(k)) { streak++; }
    else if (k < todayKey && charms > 0) {
      const prev = new Date(cur); prev.setDate(prev.getDate() - 1); const pk = dateToKey(prev);
      if (isPerfect(history, pk) || protectedSet.has(pk)) { charms--; toProtect.push(k); streak++; }
      else break;
    } else break;
    cur.setDate(cur.getDate() - 1);
  }
  return { streak, toProtect };
}
function longestPerfect(history) {
  const keys = Object.keys(history).filter((k) => isPerfect(history, k)).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) { run = prev && (keyToDate(k) - keyToDate(prev)) / 86400000 === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
  return best;
}
function weakLink(history, todayKey) {
  const cur = keyToDate(todayKey); let tracked = 0; const done = {};
  for (let i = 0; i < 30; i++) {
    const day = history[dateToKey(cur)];
    if (day && dayCount(day) > 0) { tracked++; HABITS.forEach((h) => { if (habitDone(day, h.id)) done[h.id] = (done[h.id] || 0) + 1; }); }
    cur.setDate(cur.getDate() - 1);
  }
  if (tracked < 3) return null;
  let worst = null;
  HABITS.forEach((h) => { const rate = (done[h.id] || 0) / tracked; if (!worst || rate < worst.rate) worst = { h, rate }; });
  return { ...worst, tracked };
}

const ACHIEVEMENTS = [
  { id: "first", kanji: "初", name: "First Step", desc: "Complete any habit", Icon: Sparkles, goal: 1, cur: (t) => t.totalHabits },
  { id: "perfect", kanji: "完", name: "Perfect Day", desc: "All nine in one day", Icon: Trophy, goal: 1, cur: (t) => t.perfectDays },
  { id: "s3", kanji: "道", name: "On the Path", desc: "3-day perfect streak", Icon: Flame, goal: 3, cur: (t) => t.longest },
  { id: "s7", kanji: "七", name: "Seven Days", desc: "7-day perfect streak", Icon: Flame, goal: 7, cur: (t) => t.longest },
  { id: "s14", kanji: "不動", name: "Unmoved", desc: "14-day perfect streak", Icon: Award, goal: 14, cur: (t) => t.longest },
  { id: "s30", kanji: "極", name: "Mastery", desc: "30-day perfect streak", Icon: Star, goal: 30, cur: (t) => t.longest },
  { id: "water7", kanji: "水", name: "Well-Watered", desc: "Reach 2.5L on 7 days", Icon: Droplets, goal: 7, cur: (t) => t.counts.water || 0 },
  { id: "jp7", kanji: "言", name: "Words Daily", desc: "Study Japanese on 7 days", Icon: Languages, goal: 7, cur: (t) => t.counts.japanese || 0 },
  { id: "sleep7", kanji: "早", name: "Early Rest", desc: "Bed by 11 on 7 days", Icon: Moon, goal: 7, cur: (t) => t.counts.sleep || 0 },
  { id: "c100", kanji: "百", name: "Hundred Acts", desc: "100 habits completed", Icon: Zap, goal: 100, cur: (t) => t.totalHabits },
];

const heatColor = (r) => r === 0 ? "#222A38" : r >= 1 ? "#73CD98" : r < 0.34 ? "#2D5C48" : r < 0.67 ? "#3C875F" : "#50AD7A";

const STYLE = `
  @keyframes confettiFall { 0%{transform:translateY(-30px) rotate(0);opacity:1} 100%{transform:translateY(440px) rotate(560deg);opacity:0} }
  @keyframes sealStamp { 0%{transform:scale(2.4) rotate(-20deg);opacity:0} 55%{transform:scale(.88) rotate(-9deg);opacity:1} 100%{transform:scale(1) rotate(-9deg);opacity:1} }
  @keyframes toastIn { 0%{transform:translateY(-14px);opacity:0} 100%{transform:translateY(0);opacity:1} }
  @keyframes glowPulse { 0%,100%{box-shadow:0 0 0 0 rgba(231,180,90,0)} 50%{box-shadow:0 0 0 4px rgba(231,180,90,.25)} }
  .tile { transition: transform .12s ease, background .2s ease, border-color .2s ease; }
  .tile:active { transform: scale(.94); }
  .tk button:focus-visible, .tk [tabindex]:focus-visible, .tk input:focus-visible, .tk textarea:focus-visible { outline: 2px solid ${GOLD_SOFT}; outline-offset: 2px; }
  .tk input, .tk textarea { font-family: inherit; }
  @media (prefers-reduced-motion: reduce){ .tk *{animation:none!important;transition:none!important} }
`;

export default function DailyTracker() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [storageWarn, setStorageWarn] = useState(false);
  const [todayKey, setTodayKey] = useState(effectiveDateKey());
  const [celebrate, setCelebrate] = useState(false);
  const [tab, setTab] = useState("today");
  const [toast, setToast] = useState(null);
  const [freshAch, setFreshAch] = useState({});
  const [editingWhy, setEditingWhy] = useState(false);
  const [whyDraft, setWhyDraft] = useState("");
  const [showBackup, setShowBackup] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [journalDraft, setJournalDraft] = useState("");

  const prevPerfect = useRef(false);
  const prevLevel = useRef(null);
  const prevEra = useRef(null);
  const prevRecord = useRef(null);
  const knownAch = useRef(null);
  const booted = useRef(false);
  const toastTimer = useRef(null);

  const fireToast = (t) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 3200); };

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get("tracker-state");
        setData(res && res.value ? JSON.parse(res.value) : { version: 2, history: {}, protected: [], records: {}, ikigai: "", journal: [] });
      } catch { setData({ version: 2, history: {}, protected: [], records: {}, ikigai: "", journal: [] }); }
      finally { setLoaded(true); }
    })();
  }, []);

  useEffect(() => {
    if (!loaded || !data) return;
    (async () => { try { await window.storage.set("tracker-state", JSON.stringify(data)); } catch { setStorageWarn(true); } })();
  }, [data, loaded]);

  useEffect(() => {
    const i = setInterval(() => { const k = effectiveDateKey(); setTodayKey((p) => (p === k ? p : k)); }, 60000);
    return () => clearInterval(i);
  }, []);

  const history = data?.history || {};
  const protectedArr = data?.protected || [];
  const protectedSet = new Set(protectedArr);
  const journal = data?.journal || [];
  const today = history[todayKey] || {};
  const doneToday = dayCount(today);
  const perfectToday = doneToday === HABITS.length;
  const waterUnits = today.water || 0;

  const totals = computeTotals(history);
  const longest = longestPerfect(history);
  const heldCharms = Math.max(0, Math.floor(totals.perfectDays / CHARM_PER) - protectedArr.length);
  const ps = perfectStreak(history, protectedSet, heldCharms, todayKey);
  const suStreak = showedUpStreak(history, todayKey);
  const form = computeForm(history, todayKey);
  const fTier = formTier(form);
  const { level, into, need } = levelInfo(totals.xp);
  const rank = rankFromLevel(level);
  const era = rank.era;
  const tstats = { ...totals, longest };
  const weak = weakLink(history, todayKey);

  const domainState = DOMAINS.map((d) => {
    const done = d.ids.filter((id) => habitDone(today, id)).length;
    return { d, done, total: d.ids.length, ratio: done / d.ids.length };
  });
  let nudge = null;
  if (doneToday > 0 && !perfectToday) {
    const empty = domainState.find((x) => x.ratio === 0);
    if (empty && domainState.some((x) => x.ratio > 0)) nudge = `${empty.d.kanji} ${empty.d.name} is still untouched today.`;
  }

  const protectKey = ps.toProtect.join(",");
  useEffect(() => {
    if (!loaded || !ps.toProtect.length) return;
    setData((prev) => { const set = new Set(prev.protected || []); ps.toProtect.forEach((k) => set.add(k)); return { ...prev, protected: [...set] }; });
    if (booted.current) fireToast({ kanji: "御", msg: "御守 shielded your streak", sub: "A missed day was protected", color: GOLD });
  }, [protectKey, loaded]);

  useEffect(() => {
    if (perfectToday && !prevPerfect.current) {
      setCelebrate(true); prevPerfect.current = true;
      const t = setTimeout(() => setCelebrate(false), 3000); return () => clearTimeout(t);
    }
    if (!perfectToday) prevPerfect.current = false;
  }, [perfectToday]);

  useEffect(() => {
    if (!loaded) return;
    if (!booted.current) {
      prevLevel.current = level; prevEra.current = rank.eraIdx;
      prevRecord.current = Math.max(longest, data.records?.longestStreak || 0);
      booted.current = true; return;
    }
    if (rank.eraIdx > prevEra.current) fireToast({ kanji: era.kanji, msg: `${era.kanji} ${era.name} — ${era.subtitle}`, sub: "A new era begins", color: era.color });
    else if (level > prevLevel.current) fireToast({ kanji: rank.glyph, msg: `${era.kanji} ${rank.glyph} · ${rank.name}`, sub: `Level ${level}`, color: era.color });
    if (longest > prevRecord.current) {
      fireToast({ kanji: "記", msg: "New record", sub: `${longest}-day perfect streak`, color: FLAME });
      prevRecord.current = longest;
      setData((prev) => ({ ...prev, records: { ...(prev.records || {}), longestStreak: longest } }));
    }
    prevLevel.current = level; prevEra.current = rank.eraIdx;
  }, [level, rank.eraIdx, longest, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const now = {};
    ACHIEVEMENTS.forEach((a) => { now[a.id] = a.cur(tstats) >= a.goal; });
    if (knownAch.current) {
      const fresh = {};
      Object.keys(now).forEach((id) => { if (now[id] && !knownAch.current[id]) fresh[id] = true; });
      if (Object.keys(fresh).length) {
        setFreshAch((p) => ({ ...p, ...fresh }));
        const a = ACHIEVEMENTS.find((x) => fresh[x.id]);
        if (booted.current && a) fireToast({ kanji: a.kanji, msg: `Honor earned · ${a.name}`, sub: a.desc, color: GOLD });
        setTimeout(() => setFreshAch({}), 4000);
      }
    }
    knownAch.current = now;
  }, [totals.totalHabits, totals.perfectDays, longest, loaded]);

  const setDay = (mut) => setData((prev) => {
    const h = { ...prev.history }; const day = { ...(h[todayKey] || {}) }; mut(day); h[todayKey] = day; return { ...prev, history: h };
  });
  const toggle = (id) => setDay((day) => { if (day[id]) delete day[id]; else day[id] = true; });
  const addWater = (delta) => setDay((day) => { const v = Math.max(0, Math.min(WATER_UNITS, (day.water || 0) + delta)); if (v === 0) delete day.water; else day.water = v; });
  const saveWhy = () => { setData((prev) => ({ ...prev, ikigai: whyDraft.trim() })); setEditingWhy(false); };
  const saveJournal = () => {
    const entry = journalDraft.trim();
    if (!entry) return;
    setData((prev) => {
      const j = [...(prev.journal || [])];
      j.unshift({ date: todayKey, text: entry });
      return { ...prev, journal: j };
    });
    setJournalDraft("");
  };
  const clearToday = () => {
    if (!window.confirm("Clear all of today's checks? This can't be undone.")) return;
    setData((prev) => { const h = { ...prev.history }; delete h[todayKey]; return { ...prev, history: h }; });
  };

  const exportCode = data ? safeEncode({ version: 2, history, protected: protectedArr, records: data.records || {}, ikigai: data.ikigai || "", journal: data.journal || [] }) : "";
  const copyExport = async () => { try { await navigator.clipboard.writeText(exportCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setCopied(false); } };
  const doImport = () => {
    try {
      const obj = safeDecode(importText.trim());
      if (!obj || typeof obj !== "object" || !obj.history) throw new Error("bad");
      if (!window.confirm("Replace all current data with this backup? Your present data will be overwritten.")) return;
      setData({ version: 2, history: obj.history || {}, protected: obj.protected || [], records: obj.records || {}, ikigai: obj.ikigai || "", journal: obj.journal || [] });
      setImportText(""); setImportMsg("Restored from backup."); setTimeout(() => setImportMsg(""), 2500);
    } catch { setImportMsg("That code couldn't be read."); setTimeout(() => setImportMsg(""), 2500); }
  };

  const message = doneToday === 0 ? "Tend to my body, mind and spirit, and let small things compound into a better life."
    : doneToday < 4 ? "Good start — keep the chain alive."
      : doneToday < 7 ? "Past the midpoint."
        : doneToday < 9 ? "Almost there — finish strong." : "Perfect day. 完.";
  const dateLabel = keyToDate(todayKey).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const R = 54, CIRC = 2 * Math.PI * R, pct = doneToday / HABITS.length;
  const ringColor = perfectToday ? GOLD : era.color;

  if (!loaded) {
    return <div className="tk" style={{ ...wrap, alignItems: "center", justifyContent: "center", color: C.dim }}><div style={{ fontSize: 13, letterSpacing: 2 }}>OPENING THE LEDGER…</div></div>;
  }

  return (
    <div className="tk" style={wrap}>
      <style>{STYLE}</style>
      <div style={{ width: "95%", maxWidth: "900px", margin: "0 auto", display: "flex", flexDirection: "column", gap: 10, position: "relative" }}>

        {toast && (
          <div style={{ position: "sticky", top: 8, zIndex: 30, alignSelf: "center", display: "flex", alignItems: "center", gap: 11, background: "rgba(20,25,36,.96)", border: `1px solid ${toast.color}`, borderRadius: 14, padding: "10px 16px", boxShadow: "0 10px 30px rgba(0,0,0,.5)", animation: "toastIn .35s ease" }}>
            <span style={{ fontFamily: '"Hiragino Mincho ProN","Yu Mincho",serif', fontSize: 22, color: toast.color }}>{toast.kanji}</span>
            <div><div style={{ fontSize: 13, fontWeight: 800, color: C.ink }}>{toast.msg}</div><div style={{ fontSize: 11, color: C.dim }}>{toast.sub}</div></div>
          </div>
        )}

        {/* ---------- header ---------- */}
        <header style={{ display: "flex", flexDirection: "column", gap: 8, paddingBottom: 6 }}>
          {/* Date + Charms row */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: era.color, fontWeight: 700 }}>今日 · {dateLabel.toUpperCase()}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 2, color: heldCharms > 0 ? GOLD : C.faint, fontSize: 9, fontWeight: 700 }}>
              <Shield size={11} fill={heldCharms > 0 ? "rgba(231,180,90,.25)" : "none"} />
              <span>御守 ×{heldCharms}</span>
            </div>
            </div>
          </div>

          {/* Rank + XP row */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 12, background: era.tint, border: `1px solid ${era.deep}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Hiragino Mincho ProN","Yu Mincho",serif', fontSize: 28, color: era.color }}>{era.kanji}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: C.ink }}>{era.kanji} {rank.glyph} · {rank.name}</div>
                <div style={{ fontSize: 9, color: era.color, marginTop: 1 }}>{era.name} — {era.subtitle}</div>
              </div>
            </div>
            <div style={{ textAlign: "right", minWidth: 100 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: C.ink }}>Lv {level}</div>
              <div style={{ fontSize: 9, color: C.dim, marginTop: 2 }}>{into} / {need} XP</div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div>
            <div style={{ height: 6, background: "#1C2231", borderRadius: 99, overflow: "hidden", border: `1px solid ${C.line}` }}>
              <div style={{ width: `${(into / need) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${era.deep}, ${era.color})`, borderRadius: 99, transition: "width .5s ease" }} />
            </div>
          </div>

          {/* Form + Streak Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 11, padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 9, color: C.dim, display: "flex", alignItems: "center", gap: 2 }}><Activity size={10} /> 調子</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: fTier.color }}>{fTier.label}</span>
              </div>
              <div style={{ height: 5, background: "#171C28", borderRadius: 99, overflow: "hidden", border: `1px solid ${C.line}` }}>
                <div style={{ width: `${form}%`, height: "100%", background: fTier.color, borderRadius: 99, transition: "width .5s ease" }} />
              </div>
            </div>
            <div style={{ background: "#1F2735", border: `1px solid ${ps.streak > 0 ? FLAME : C.line}`, borderRadius: 11, padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 9, color: C.dim, display: "flex", alignItems: "center", gap: 2 }}><Flame size={10} /> Streak</span>
                <span style={{ fontSize: 11, fontWeight: 800, color: ps.streak > 0 ? FLAME : C.faint }}>{ps.streak > 0 ? `${ps.streak}d` : "—"}</span>
              </div>
              <div style={{ fontSize: 9, color: C.dim }}>{ps.streak > 0 ? "perfect days" : "Begin again"}</div>
            </div>
          </div>
        </header>


        {/* ---------- tabs ---------- */}
        <div style={{ display: "flex", gap: 6 }}>
          {[["today", "Today"], ["journal", "Journal"], ["chain", "The Chain"], ["honors", "Honors"]].map(([id, lbl]) => (
            <button key={id} onClick={() => setTab(id)} style={tabBtn(tab === id)}>{lbl}</button>
          ))}
        </div>

        {/* ---------- today ---------- */}
        {tab === "today" && (
          <section style={{ ...card, padding: 12, position: "relative", overflow: "hidden" }}>
            {celebrate && <Confetti />}
            <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 4 }}>
              <div style={{ position: "relative", width: 100, height: 100, flexShrink: 0 }}>
                <svg width="100" height="100" viewBox="0 0 128 128">
                  <circle cx="64" cy="64" r={R} stroke="#1E2533" strokeWidth="10" fill="none" />
                  <circle cx="64" cy="64" r={R} stroke={ringColor} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - pct)} transform="rotate(-90 64 64)" style={{ transition: "stroke-dashoffset .55s ease, stroke .3s" }} />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{doneToday}<span style={{ color: C.faint, fontSize: 14 }}>/{HABITS.length}</span></div>
                  <div style={{ fontSize: 9, color: C.dim, letterSpacing: 0.5 }}>DONE</div>
                </div>
                {perfectToday && (
                  <div style={{ position: "absolute", top: -4, right: -4, width: 40, height: 40, borderRadius: "50%", background: VERMILION, border: "2px solid #B83C1C", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Hiragino Mincho ProN","Yu Mincho",serif', fontSize: 20, fontWeight: 700, boxShadow: "0 4px 14px rgba(226,85,46,.5)", animation: "sealStamp .5s ease both" }}>完</div>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.ink, lineHeight: 1.3 }}>{message}</div>
                <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>{perfectToday ? `+${HABITS.length * 10 + 50} XP` : "Tiles: +10 XP ea"}</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7 }}>
              {HABITS.map((h) => {
                const done = habitDone(today, h.id);
                if (h.id === "water") {
                  return (
                    <button key={h.id} className="tile" onClick={() => addWater(1)} aria-label={`Water, ${waterUnits * 250} of 2500 ml`} style={{ ...tileStyle(done), justifyContent: "flex-start", overflow: "hidden" }}>
                      <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: `${(waterUnits / WATER_UNITS) * 100}%`, background: done ? "rgba(95,185,139,.28)" : "rgba(111,155,209,.22)", transition: "height .3s ease" }} />
                      {waterUnits > 0 && <span onClick={(e) => { e.stopPropagation(); addWater(-1); }} style={{ position: "absolute", top: 4, left: 6, fontSize: 15, color: C.dim, padding: 2, lineHeight: 1, cursor: "pointer", zIndex: 2 }}>−</span>}
                      {done && <span style={badge}><Check size={12} color="#10261C" strokeWidth={3.5} /></span>}
                      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: "100%", paddingTop: 6 }}>
                        <Droplets size={24} color={done ? "#CFF3E0" : "#9DBEE6"} strokeWidth={1.9} />
                        <span style={{ fontSize: 11, fontWeight: 700, color: C.ink }}>{(waterUnits * 0.25).toFixed(2)}<span style={{ color: C.faint, fontWeight: 600 }}> / 2.5L</span></span>
                        <span style={{ fontSize: 8.5, color: C.faint }}>tap +250ml</span>
                      </div>
                    </button>
                  );
                }
                return (
                  <button key={h.id} className="tile" onClick={() => toggle(h.id)} aria-pressed={done} aria-label={`${h.label}${done ? ", done" : ""}`} style={tileStyle(done)}>
                    {done && <span style={badge}><Check size={12} color="#10261C" strokeWidth={3.5} /></span>}
                    <h.Icon size={24} color={done ? "#CFF3E0" : C.dim} strokeWidth={1.9} />
                    <span style={{ fontSize: 11, lineHeight: 1.2, textAlign: "center", color: done ? "#EAF7F0" : C.ink, fontWeight: 600 }}>{h.label}</span>
                    {h.sub && <span style={{ fontSize: 8.5, color: done ? "#9FD7BB" : C.faint }}>{h.sub}</span>}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
              <span style={{ fontSize: 10, color: C.faint }}>New day at 4:00 AM</span>
            </div>
          </section>
        )}

        {/* ---------- chain ---------- */}
        {tab === "chain" && (
          <section style={{ ...card, padding: 18 }}>
            <SectionTitle kanji="鎖" title="The Chain" sub="Last 35 days — brighter means more complete" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 7, marginTop: 14 }}>
              {Array.from({ length: 35 }).map((_, i) => {
                const dt = keyToDate(todayKey); dt.setDate(dt.getDate() - (34 - i));
                const k = dateToKey(dt); const day = history[k] || {}; const cnt = dayCount(day); const r = cnt / HABITS.length;
                const prot = protectedSet.has(k); const isToday = k === todayKey;
                return (
                  <div key={k} title={`${dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })} — ${cnt}/${HABITS.length}${prot ? " (御守)" : ""}`}
                    style={{ aspectRatio: "1", borderRadius: 7, background: prot ? "#2E3850" : heatColor(r), border: isToday ? `2px solid ${GOLD_SOFT}` : prot ? `1px solid ${GOLD}` : r >= 1 ? `1px solid ${GOLD}` : "1px solid rgba(255,255,255,.03)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {r >= 1 && <span style={{ fontSize: 10, color: "#0E2419", fontWeight: 800, fontFamily: '"Hiragino Mincho ProN",serif' }}>完</span>}
                    {prot && r < 1 && <Shield size={10} color={GOLD} />}
                  </div>
                );
              })}
            </div>
            {weak && (
              <div style={{ marginTop: 16, padding: 12, borderRadius: 11, background: "#1F2735", border: `1px solid ${C.line}` }}>
                <div style={{ fontSize: 10.5, letterSpacing: 1, color: C.dim }}>WEAK LINK · LAST {weak.tracked} TRACKED DAYS</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                  <weak.h.Icon size={18} color={FLAME} /><span style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{weak.h.label}</span>
                  <span style={{ fontSize: 13, color: FLAME, fontWeight: 700, marginLeft: "auto" }}>{Math.round(weak.rate * 100)}%</span>
                </div>
                <div style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>Your most-missed habit. One to aim at this week.</div>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginTop: 14 }}>
              <Stat label="Perfect days" value={totals.perfectDays} accent={GOLD} />
              <Stat label="Longest streak" value={`${longest}d`} accent={FLAME} />
              <Stat label="Habits completed" value={totals.totalHabits} accent={JADE} />
              <Stat label="Days tracked" value={totals.daysTracked} accent={C.dim} />
            </div>
          </section>
        )}

        {/* ---------- journal ---------- */}
        {tab === "journal" && (
          <section style={{ ...card, padding: 18 }}>
            <SectionTitle kanji="日記" title="Journal" sub="Reflect on your days" />
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 10.5, letterSpacing: 1.5, color: C.dim, marginBottom: 6 }}>TODAY'S ENTRY</div>
              <textarea value={journalDraft} onChange={(e) => setJournalDraft(e.target.value)} placeholder="Write about your day, what moved you, what you learned…" maxLength={1000} style={{ width: "100%", boxSizing: "border-box", background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 10, padding: "10px 12px", color: C.ink, fontSize: 13, outline: "none", minHeight: 100, resize: "vertical", fontFamily: "inherit" }} />
              <button onClick={saveJournal} disabled={!journalDraft.trim()} style={{ marginTop: 8, background: JADE, border: "none", borderRadius: 9, color: "#fff", fontSize: 12, fontWeight: 700, padding: "8px 16px", cursor: journalDraft.trim() ? "pointer" : "default", opacity: journalDraft.trim() ? 1 : 0.5 }}>Save entry</button>
            </div>
            {journal.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 10.5, letterSpacing: 1.5, color: C.dim, marginBottom: 12 }}>PAST ENTRIES</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {journal.slice(0, 10).map((entry, i) => (
                    <div key={i} style={{ background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 11, color: C.faint, marginBottom: 5 }}>{keyToDate(entry.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div>
                      <div style={{ fontSize: 13, color: C.ink, lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{entry.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ---------- stats ---------- */}

        {/* ---------- honors ---------- */}
        {tab === "honors" && (
          <section style={{ ...card, padding: 18 }}>
            <SectionTitle kanji="栄誉" title="Honors" sub={`${ACHIEVEMENTS.filter((a) => a.cur(tstats) >= a.goal).length} of ${ACHIEVEMENTS.length} earned`} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginTop: 14 }}>
              {ACHIEVEMENTS.map((a) => {
                const c = Math.min(a.cur(tstats), a.goal); const got = c >= a.goal; const fresh = freshAch[a.id];
                return (
                  <div key={a.id} style={{ padding: 12, borderRadius: 12, background: got ? "linear-gradient(160deg,#2E3850,#262E40)" : "#1F2735", border: `1px solid ${got ? GOLD : C.line}`, opacity: got ? 1 : 0.7, animation: fresh ? "glowPulse 1.2s ease 2" : "none" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: got ? "rgba(231,180,90,.14)" : "#171C28", border: `1px solid ${got ? "rgba(231,180,90,.4)" : C.line}`, position: "relative" }}>
                        <span style={{ fontFamily: '"Hiragino Mincho ProN","Yu Mincho",serif', fontSize: 17, color: got ? GOLD_SOFT : C.faint }}>{a.kanji}</span>
                        {!got && <Lock size={10} color={C.faint} style={{ position: "absolute", bottom: 2, right: 2 }} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 5 }}><a.Icon size={12} color={got ? GOLD_SOFT : C.faint} /><span style={{ fontSize: 12, fontWeight: 700, color: got ? C.ink : C.dim }}>{a.name}</span></div>
                        <div style={{ fontSize: 10, color: C.faint, marginTop: 1, lineHeight: 1.3 }}>{a.desc}</div>
                      </div>
                    </div>
                    {!got && (
                      <div style={{ marginTop: 9 }}>
                        <div style={{ height: 5, background: "#171C28", borderRadius: 99, overflow: "hidden" }}><div style={{ width: `${(c / a.goal) * 100}%`, height: "100%", background: GOLD, borderRadius: 99 }} /></div>
                        <div style={{ fontSize: 9.5, color: C.faint, marginTop: 3, textAlign: "right" }}>{c} / {a.goal}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ---------- backup ---------- */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button onClick={() => setShowBackup((s) => !s)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.dim, fontSize: 11.5, cursor: "pointer", padding: 6 }}>
            <Download size={13} /> Backup &amp; restore
          </button>
        </div>
        {showBackup && (
          <section style={{ ...card, padding: 16 }}>
            <SectionTitle kanji="控" title="Backup & restore" sub="Copy this code somewhere safe, or paste one to restore" />
            <div style={{ fontSize: 11, color: C.dim, margin: "12px 0 6px" }}>Your data (copy &amp; keep):</div>
            <textarea readOnly value={exportCode} onFocus={(e) => e.target.select()} rows={3} style={{ width: "100%", boxSizing: "border-box", background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 10, padding: "9px 11px", color: C.dim, fontSize: 10.5, resize: "vertical", outline: "none", wordBreak: "break-all" }} />
            <button onClick={copyExport} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, background: copied ? JADE_DEEP : C.surfaceHi, border: `1px solid ${C.line}`, borderRadius: 9, color: C.ink, fontSize: 12, fontWeight: 700, padding: "8px 14px", cursor: "pointer" }}>
              {copied ? <ClipboardCheck size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy backup code"}
            </button>
            <div style={{ height: 1, background: C.line, margin: "16px 0" }} />
            <div style={{ fontSize: 11, color: C.dim, marginBottom: 6 }}>Restore from a code:</div>
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={3} placeholder="Paste a backup code here…" style={{ width: "100%", boxSizing: "border-box", background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 10, padding: "9px 11px", color: C.ink, fontSize: 11, resize: "vertical", outline: "none", wordBreak: "break-all" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
              <button onClick={doImport} disabled={!importText.trim()} style={{ background: VERMILION, border: "none", borderRadius: 9, color: "#fff", fontSize: 12, fontWeight: 700, padding: "8px 16px", cursor: importText.trim() ? "pointer" : "default", opacity: importText.trim() ? 1 : 0.5 }}>Restore</button>
              {importMsg && <span style={{ fontSize: 11.5, color: importMsg.includes("couldn't") ? FLAME : JADE }}>{importMsg}</span>}
            </div>
          </section>
        )}

        {storageWarn && <div style={{ fontSize: 11, color: FLAME, textAlign: "center" }}>Couldn't save locally — use the backup code to keep your data safe.</div>}
        <div style={{ height: 0 }} />
      </div>
    </div>
  );
}

function safeEncode(obj) { try { return btoa(encodeURIComponent(JSON.stringify(obj))); } catch { return ""; } }
function safeDecode(code) { return JSON.parse(decodeURIComponent(atob(code))); }

function Chip({ icon, color, big, small }) {
  return (
    <div style={{ flex: 1, background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 11px", display: "flex", alignItems: "center", gap: 9 }}>
      <span style={{ color }}>{icon}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{big}</div>
        <div style={{ fontSize: 9.5, color: C.dim, marginTop: 2 }}>{small}</div>
      </div>
    </div>
  );
}
function SectionTitle({ kanji, title, sub }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ fontFamily: '"Hirabino Mincho ProN","Yu Mincho",serif', fontSize: 20, color: GOLD_SOFT }}>{kanji}</span>
      <div><div style={{ fontSize: 13, fontWeight: 800, color: C.ink, letterSpacing: 0.5 }}>{title}</div><div style={{ fontSize: 10.5, color: C.faint }}>{sub}</div></div>
    </div>
  );
}
function Stat({ label, value, accent }) {
  return (
    <div style={{ background: "#1F2735", border: `1px solid ${C.line}`, borderRadius: 11, padding: "12px 14px" }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: 10.5, color: C.dim, marginTop: 1 }}>{label}</div>
    </div>
  );
}
function Confetti() {
  const colors = [JADE, GOLD, VERMILION, FLAME, "#7AA8E0"];
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 5 }}>
      {Array.from({ length: 28 }).map((_, i) => (
        <span key={i} style={{ position: "absolute", top: 0, left: `${(i * 37) % 100}%`, width: 7, height: 7 + (i % 3) * 2, borderRadius: i % 2 ? 2 : 0, background: colors[i % colors.length], animation: `confettiFall ${1.6 + (i % 5) * 0.25}s ease-in ${(i % 7) * 0.08}s forwards` }} />
      ))}
    </div>
  );
}

const wrap = { minHeight: "100%", width: "100%", boxSizing: "border-box", background: `radial-gradient(1200px 600px at 50% -10%, ${C.bg2}, ${C.bg1})`, padding: "14px 12px", display: "flex", flexDirection: "column", fontFamily: 'ui-sans-serif, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: C.ink };
const card = { background: C.surface, border: `1px solid ${C.line}`, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,.25)" };
const badge = { position: "absolute", top: 6, right: 6, width: 18, height: 18, borderRadius: "50%", background: JADE, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2 };
const tileStyle = (done) => ({ position: "relative", border: `1px solid ${done ? JADE_DEEP : C.line}`, background: done ? "linear-gradient(160deg,#2C5C46,#234A39)" : C.surfaceHi, borderRadius: 12, padding: "10px 6px 8px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 5, minHeight: 70 });
const tabBtn = (active) => ({ flex: 1, padding: "6px 0", borderRadius: 10, cursor: "pointer", fontSize: 12, fontWeight: 700, border: `1px solid ${active ? GOLD : C.line}`, background: active ? "rgba(231,180,90,.12)" : C.surface, color: active ? GOLD_SOFT : C.dim });