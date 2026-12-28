import { useEffect, useState } from "react";
import { BONDS } from "./bonds.js";
import { compute, defaults, dropRow, fields, show } from "./calc.js";
import { PAGES } from "./quick.js";
import { Ask, Big, CopyIcon, Extra, Head, Input, Run, Select, useForm } from "./ui.jsx";

const sub = () => location.hash.split("/")[1];
function Calc({ c }) {
  const init = defaults(c), [v, on, set] = useForm("q." + c.id, init), r = compute(c, v);
  const same = Object.keys(init).every((k) => v[k] === init[k]);
  const add = () => { const n = v.n + 1; set({ ...v, n, ...Object.fromEntries(c.rows.f.map(([k]) => [k + n, ""])) }); requestAnimationFrame(() => document.getElementById(`${c.id}-${c.rows.f[0][0]}${n}`)?.focus()); };
  return <section className="calc" id={"c-" + c.id}><h3>{c.t}{c.x && <> <Extra /></>}</h3>
    <Ask onReset={same ? null : () => set(init)}>{c.ask}</Ask>
    <div className="grid">{c.f.map(([k, label, , o = {}]) => (o.pick ? <Select key={k} label={label} value={v[k]} onChange={on(k)} options={o.pick} /> : <Input key={k} label={label} value={v[k]} onChange={on(k)} type={o.date ? "date" : undefined} inputMode={o.date ? undefined : "text"} autoComplete="off" />))}</div>
    {c.rows && <><div className="rows">{Array.from({ length: v.n }, (_, x) => x + 1).map((i) => <div role="group" aria-label={c.rows.name(i)} key={i}><b>{c.rows.name(i)}</b>
      {c.rows.f.map(([k, label, o = {}]) => <Input key={k} id={`${c.id}-${k}${i}`} label={label} value={v[k + i] ?? ""} onChange={on(k + i)} type={o.date ? "date" : undefined} inputMode={o.date ? undefined : "text"} autoComplete="off" />)}
      <button type="button" className="ghost" disabled={v.n < 2} aria-label={"מחיקת " + c.rows.name(i)} onClick={() => set(dropRow(c, v, i))}>מחיקה</button></div>)}</div>
      <button type="button" onClick={add}>+ {c.rows.add}</button></>}
    {r.miss.length ? <p className="warn">חסר מספר, או שהמספר לא מתאים. לבדוק את: {r.miss.join(", ")}.</p> : <>
      <Big items={r.out.map(([k, x, u = ""]) => [k, typeof x === "number" ? show(x, Math.abs(x) < 10 && !u ? 4 : 2) + (Number.isFinite(x) ? u : "") : x])} />
      <ol className="how">{r.how.map(([t, x]) => <li key={t}>{t}{x && <>: <Run>{x}</Run></>}</li>)}</ol>
      {r.table && <div className="scroll"><table><thead><tr>{r.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{r.table.rows.map((l) => <tr key={l[0]}>{l.map((x, i) => <td key={i}><bdi>{x}</bdi>{i > 0 && <CopyIcon />}</td>)}</tr>)}</tbody></table></div>}</>}
    {c.tip && <p className="tip"><b>לשים לב:</b> {c.tip}</p>}
  </section>;
}
const page = ([id, title, about, list]) => [id, title, function Quick() {
  const [to, set] = useState(sub);
  useEffect(() => { const f = () => set(sub()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  // The main page scrolls to the top when it opens, so the jump to one calculator waits a moment
  useEffect(() => { if (!to) return; const r = setTimeout(() => document.getElementById("c-" + to)?.scrollIntoView(), 0); return () => clearTimeout(r); }, [to]);
  return <><Head title={title}>{about} מעל כל מחשבון שאלה לדוגמה, והמספרים שבו הם של השאלה. אפשר להחליף אותם.</Head>
    <ul className="jump">{list.map((c) => <li key={c.id}><button type="button" className="link" onClick={() => document.getElementById("c-" + c.id).scrollIntoView({ behavior: "smooth" })}>{c.t}</button>{c.x && <> <Extra /></>}</li>)}</ul>
    {list.map((c) => <Calc key={c.id} c={c} />)}</>;
}];
export const QUICK = Object.fromEntries(PAGES.map((p) => [p[0], page(p)]));
export const BOND_PAGES = BONDS.map(page);

// Every bond calculation in one searchable list
export function BondIndex() {
  const [q, set] = useState(""), words = q.toLowerCase().replace(/["״]/g, "").split(/\s+/).filter(Boolean);
  const hit = (c, t) => { const x = [t, c.t, c.ask, ...fields(c).map((f) => f[1])].join(" ").toLowerCase().replace(/["״]/g, ""); return words.every((w) => x.includes(w)); };
  const groups = BONDS.map(([id, t, about, l]) => [id, t, about, l.filter((c) => hit(c, t))]).filter(([, , , l]) => l.length);
  return <><Head title="כל מחשבוני האג״ח">{BONDS.flatMap((p) => p[3]).length} חישובים, אחד לכל דבר קטן. מחפשים מילה מהשאלה, למשל Macaulay, צבורה או מלוכלך.</Head>
    <div className="find"><Input id="find-bond" label="חיפוש חישוב" type="search" value={q} onChange={set} autoComplete="off" /></div>
    {groups.map(([id, t, about, l]) => <section key={id}><h2>{t}</h2><p className="note">{about}</p><ul className="lines">{l.map((c) => <li key={c.id}><a href={`#${id}/${c.id}`}><b>{c.t}{c.x && <> <Extra /></>}</b><span>{c.ask}</span></a></li>)}</ul></section>)}
    <div aria-live="polite">{!groups.length && <p className="warn">לא נמצא חישוב כזה. לנסות מילה אחת בלבד.</p>}</div>
    {!q && <section><h2>כלים מלאים</h2><ul className="lines"><li><a href="#rates"><b>שינוי בריבית</b><span>מזיזים את הריבית ורואים מה קורה למחיר ולכסף</span></a></li><li><a href="#bond"><b>אג״ח מלאה</b><span>מזינים אג״ח אחת לפי תאריכים, ומקבלים את כל הנתונים שלה ביחד</span></a></li></ul></section>}</>;
}
