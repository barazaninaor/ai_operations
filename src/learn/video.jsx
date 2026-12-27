import { useEffect, useRef, useState } from "react";
import { SCENES } from "./scenes.jsx";
import { Extra, useSaved } from "../ui.jsx";
import { VIDEOS } from "./video-lines.js";
import { TIMES } from "./video-times.js";

const EXTRA = ["ytm1", "ytm2", "duration2"];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, SPEEDS = [1, 1.25, 1.5];
// Which shot and line are on screen at time t
export function at(id, t) {
  const T = TIMES[id], n = T.length - 1; let i = 0; while (i < n - 1 && t >= T[i + 1]) i++;
  let s = 0, k = i; while (k >= VIDEOS[id].shots[s].length) k -= VIDEOS[id].shots[s++].length;
  return { line: i, shot: s, b: k + Math.min(0.999, Math.max(0, (t - T[i]) / (T[i + 1] - T[i]))), cap: VIDEOS[id].shots[s][k][0] };
}
export function Video({ id }) {
  const v = VIDEOS[id], T = TIMES[id], len = T.at(-1), au = useRef(null), box = useRef(null);
  const [t, setT] = useState(0), [play, setPlay] = useState(false), [bad, setBad] = useState(false), [speed, setSpeed] = useSaved("speed", 1), [seen, setSeen] = useSaved("seen." + id, false);
  useEffect(() => { if (!play) return; let r; const f = () => { setT(au.current.currentTime); r = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(r); }, [play]);
  const go = (x) => { const y = Math.min(len - 0.05, Math.max(0, x)); au.current.currentTime = y; setT(y); };
  const start = () => { document.querySelectorAll("audio").forEach((a) => a !== au.current && a.pause()); if (au.current.ended || t >= len - 0.1) go(0); au.current.playbackRate = speed; au.current.play().catch((e) => e.name !== "AbortError" && setBad(true)); };
  const toggle = () => (play ? au.current.pause() : start());
  const s = at(id, t), Scene = SCENES[id][s.shot], fresh = t === 0 && !play;
  // Before the first play the poster is the end of the first shot
  const poster = VIDEOS[id].shots[0].length - 0.01;
  return <section className="video" ref={box} aria-label={"סרטון: " + v.title}><h3>{v.title} <small>{mmss(len)}{seen && ", נצפה"}</small>{EXTRA.includes(id) && <> <Extra /></>}</h3>
    <div className="stage"><svg viewBox="0 0 640 360" aria-hidden="true">{Scene(fresh ? poster : s.b)}</svg><button className={"big" + (play ? " on" : "")} onClick={toggle} aria-label={play ? "עצירה" : "הפעלה"}>{!play && <svg viewBox="0 0 80 80" width="80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="var(--brick)" /><polygon points="31,22 31,58 60,40" fill="#fff" /></svg>}</button></div>
    <p className="cap">{fresh ? "לחץ להפעלה. יש קריינות וכתוביות." : s.cap}</p>
    <input type="range" min="0" max={len} step="0.05" value={t} dir="ltr" aria-label="מיקום בסרטון" aria-valuetext={mmss(t)} onChange={(e) => go(+e.target.value)} />
    <div className="ctl"><button onClick={toggle}>{play ? "עצירה" : "הפעלה"}</button><button className="ghost" onClick={() => go(t - T[s.line] > 1.5 || !s.line ? T[s.line] : T[s.line - 1])}>משפט אחורה</button><button className="ghost" onClick={() => { const n = SPEEDS[(SPEEDS.indexOf(speed) + 1) % 3]; setSpeed(n); au.current.playbackRate = n; }}>מהירות {speed}</button>{document.fullscreenEnabled && <button className="ghost" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen())}>מסך מלא</button>}<span dir="ltr">{mmss(t)} / {mmss(len)}</span></div>
    {bad && <p className="no">הקול לא נטען. כדאי לבדוק את החיבור ולרענן. את האנימציה אפשר להזיז עם הסרגל.</p>}
    <audio ref={au} src={import.meta.env.BASE_URL + `voice/${id}.mp3?v=2-${len}`} preload="none" onPlay={() => setPlay(true)} onPause={() => setPlay(false)} onEnded={() => { setPlay(false); setT(len); setSeen(true); }} onError={() => setBad(true)} /></section>;
}
const PARTS = [["אג״ח מההתחלה", "bonds", ["bonds1", "bonds2"]], ["ריבית צבורה", "accrued", ["accrued1", "accrued2"]], ["מח״מ", "duration", ["duration1"]], ["סוגי אג״ח", "bondtypes", ["types1", "types2"]]];
const MORE = [["חישוב מח״מ", "duration", ["duration2"]], ["תשואה לפדיון", "ytm", ["ytm1", "ytm2"]]];
export function Playlist() {
  const mins = (P) => Math.round(P.flatMap((x) => x[2]).reduce((s, id) => s + TIMES[id].at(-1), 0) / 60);
  const Group = ([t, a, l]) => <div key={t}><h2>{t}</h2>{l.map((id) => <Video key={id} id={id} />)}<p><a href={"#study/" + a}>למאמר המלא</a>, <a href={"#exams/" + a}>למבדק</a></p></div>;
  return <div className="art"><p><a href="#study">חומר הלימוד</a></p><h1>אג״ח בסרטונים</h1><p className="lead">{PARTS.flatMap((x) => x[2]).length} סרטונים על החומר המרכזי, ביחד {mins(PARTS)} דקות. אחריהם {MORE.flatMap((x) => x[2]).length} סרטונים להעשרה, {mins(MORE)} דקות. כל סרטון נמצא גם בתוך המאמר שלו.</p>
    {PARTS.map(Group)}<h2 className="more">להעשרה בלבד</h2>{MORE.map(Group)}</div>;
}
