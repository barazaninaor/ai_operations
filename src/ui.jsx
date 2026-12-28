import { useEffect, useState } from "react";
import { clean, result } from "./clean.js";

// State that survives a refresh. Everything stays in this browser.
export function useSaved(key, init) {
  const [v, set] = useState(() => {
    try { const s = localStorage.getItem("ops." + key); return s === null ? init : JSON.parse(s); } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem("ops." + key, JSON.stringify(v)); } catch { /* private window */ } }, [key, v]);
  return [v, set];
}
async function toClipboard(t, near) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch {
    const a = document.createElement("textarea");
    a.value = t; near.append(a); a.select();
    const ok = document.execCommand("copy"); a.remove(); return ok;
  }
}
// A small button after a value. It copies the text beside it, without notes, ready for Excel.
export function CopyIcon({ step }) {
  const [ok, set] = useState("");
  const go = async (e) => {
    const box = e.currentTarget.parentElement, c = box.cloneNode(true); c.querySelectorAll("small, button").forEach((x) => x.remove());
    set(await toClipboard((step ? result : clean)(c.textContent), document.body) ? "הועתק" : "ההעתקה נחסמה"); setTimeout(() => set(""), 1400);
  };
  return <button type="button" className="cp" onClick={go} aria-label={ok || "העתקת הערך"} title={ok || "העתקת הערך"}>{ok === "הועתק" ? "✓" : ok ? "✕" : <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3V2.8c0-.7-.6-1.3-1.3-1.3H2.8c-.7 0-1.3.6-1.3 1.3v6.4c0 .7.6 1.3 1.3 1.3H3" /></svg>}</button>;
}
export const Cell = ({ children }) => <td className="n">{children}{[children].flat()[0] !== "–" && <CopyIcon />}</td>;
export const Run = ({ children }) => <bdi dir="ltr" className="run">{children}<CopyIcon step /></bdi>;
export function Copy({ text, children = "העתקה" }) {
  const [ok, set] = useState("");
  const go = async () => {
    const t = typeof text === "function" ? text() : text;
    set(await toClipboard(t, document.body) ? "הועתק" : "ההעתקה נחסמה");
    setTimeout(() => set(""), 1600);
  };
  return <button type="button" className="ghost" onClick={go} aria-live="polite">{ok || children}</button>;
}
export const Field = ({ label, hint, children }) => (<label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>);
export const Input = ({ label, value, onChange, hint, ...p }) => (
  <Field label={label} hint={hint}><input value={value} onChange={(e) => onChange(e.target.value)} dir={p.type ? undefined : "auto"} {...p} /></Field>
);
export const Select = ({ label, value, onChange, options, hint }) => (
  <Field label={label} hint={hint}><select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
);
export const KIND = { ok: "תקין", timing: "עיתוי", conv: "מוסכמת רישום", real: "פער אמיתי", check: "לבירור" };
export const Tag = ({ t, children }) => <span className={"tag " + t}>{children || KIND[t]}</span>;
export const Big = ({ items }) => (
  <dl className="big">{items.filter(Boolean).map(([k, v, note]) => <div key={k}><dt>{k}</dt><dd dir="ltr">{v}{v !== "–" && <CopyIcon />}</dd>{note && <p>{note}</p>}</div>)}</dl>
);
export const Say = ({ children }) => (<aside className="say"><h3>איך להסביר את זה</h3>{children}</aside>);
export const Head = ({ title, children, onExample, onClear }) => (
  <header className="head"><div><h1>{title}</h1><p>{children}</p></div>
    <div className="acts">{onExample && <button type="button" className="ghost" onClick={onExample}>טעינת דוגמה</button>}{onClear && <button type="button" className="ghost" onClick={onClear}>ניקוי</button>}</div></header>
);
// Marks material that goes beyond the core topics
export const Extra = () => <span className="extra">להעשרה בלבד</span>;
// A form of text values kept in one saved object
export function useForm(key, init) {
  const [f, set] = useSaved(key, init);
  const v = { ...init, ...f };
  return [v, (k) => (x) => set({ ...v, [k]: x }), set];
}
// The sample question that a calculator answers with its default values
export const Ask = ({ children, onReset }) => (<div className="ask"><p><b>שאלה לדוגמה:</b> {children}</p>{onReset && <button type="button" className="link" onClick={onReset}>חזרה למספרים של השאלה</button>}</div>);
