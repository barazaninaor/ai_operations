import { PAGES, compute, defaults, show } from "./quick.js";
import { Ask, Big, Head, Input, Select, useForm } from "./ui.jsx";

function Calc({ c }) {
  const init = defaults(c), [v, on, set] = useForm("q." + c.id, init), r = compute(c, v);
  const same = c.f.every(([k]) => v[k] === init[k]);
  return <section className="calc" id={"c-" + c.id}><h3>{c.t}</h3>
    <Ask onReset={same ? null : () => set(init)}>{c.ask}</Ask>
    <div className="grid">{c.f.map(([k, label, , o = {}]) => (o.pick ? <Select key={k} label={label} value={v[k]} onChange={on(k)} options={o.pick} /> : <Input key={k} label={label} value={v[k]} onChange={on(k)} type={o.date ? "date" : undefined} inputMode={o.date ? undefined : "text"} autoComplete="off" />))}</div>
    {r.miss.length ? <p className="warn">חסר מספר, או שהמספר לא מתאים. לבדוק את: {r.miss.join(", ")}.</p> : <>
      <Big items={r.out.map(([k, x, u = ""]) => [k, typeof x === "number" ? show(x, Math.abs(x) < 10 && !u ? 4 : 2) + (Number.isFinite(x) ? u : "") : x])} />
      <ol className="how">{r.how.map(([t, x]) => <li key={t}>{t}{x && <>: <bdi dir="ltr" className="run">{x}</bdi></>}</li>)}</ol></>}
  </section>;
}
export const QUICK = PAGES.map(([id, title, about, list]) => [id, title, function Quick() {
  return <><Head title={title}>{about} מעל כל מחשבון שאלה לדוגמה, והמספרים שבו הם של השאלה. אפשר להחליף אותם.</Head>
    <ul className="jump">{list.map((c) => <li key={c.id}><button type="button" className="link" onClick={() => document.getElementById("c-" + c.id).scrollIntoView({ behavior: "smooth" })}>{c.t}</button></li>)}</ul>
    {list.map((c) => <Calc key={c.id} c={c} />)}</>;
}]);
