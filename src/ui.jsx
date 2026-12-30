import { useEffect, useState } from "react";
import { clean, group, result, sheetHtml } from "./clean.js";

// State that survives a refresh. Everything stays in this browser.
export function useSaved(key, init) {
  const [v, set] = useState(() => {
    try { const s = localStorage.getItem("ops." + key); return s === null ? init : JSON.parse(s); } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem("ops." + key, JSON.stringify(v)); } catch { /* private window */ } }, [key, v]);
  return [v, set];
}
async function toClipboard(t, near, html) {
  // Only the copy event can carry number formats for Excel
  if (html) {
    const put = (e) => { e.preventDefault(); e.clipboardData.setData("text/plain", t); e.clipboardData.setData("text/html", html); };
    const a = document.createElement("textarea"), back = document.activeElement; a.value = t; near.append(a); a.select(); document.addEventListener("copy", put);
    const ok = document.execCommand("copy"); document.removeEventListener("copy", put); a.remove(); back?.focus({ preventScroll: true });
    if (ok) return true;
  }
  try { await navigator.clipboard.writeText(t); return true; }
  catch {
    const a = document.createElement("textarea");
    a.value = t; near.append(a); a.select();
    const ok = document.execCommand("copy"); a.remove(); return ok;
  }
}
// A small button after a value. It copies the text beside it, without notes, ready for Excel. Beside a field it gets the text itself.
export function CopyIcon({ step, text }) {
  const [ok, set] = useState("");
  const go = async (e) => {
    let t = text;
    if (t === undefined) { const c = e.currentTarget.parentElement.cloneNode(true); c.querySelectorAll("small, button").forEach((x) => x.remove()); t = (step ? result : clean)(c.textContent); }
    set(await toClipboard(t, document.body) ? "הועתק" : "ההעתקה נחסמה"); setTimeout(() => set(""), 1400);
  };
  return <button type="button" className="cp" onClick={go} aria-label={ok || "העתקת הערך"} title={ok || "העתקת הערך"}>{ok === "הועתק" ? "✓" : ok ? "✕" : <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3V2.8c0-.7-.6-1.3-1.3-1.3H2.8c-.7 0-1.3.6-1.3 1.3v6.4c0 .7.6 1.3 1.3 1.3H3" /></svg>}</button>;
}
export const Cell = ({ children }) => <td className="n">{children}{[children].flat()[0] !== "–" && <CopyIcon />}</td>;
export const Run = ({ children }) => <bdi dir="ltr" className="run">{children}<CopyIcon step /></bdi>;
export function Copy({ text, sheet, children = "העתקה" }) {
  const [ok, set] = useState("");
  const go = async () => {
    const t = typeof text === "function" ? text() : text;
    set(await toClipboard(t, document.body, sheet && sheetHtml(t)) ? "הועתק" : "ההעתקה נחסמה");
    setTimeout(() => set(""), 1600);
  };
  return <button type="button" className="ghost" onClick={go} aria-live="polite">{ok || children}</button>;
}
export const Field = ({ label, hint, children }) => (<label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>);
// A field with a copy button. text is what the button copies
export const Box = ({ text, children }) => <span className="box">{children}{text && <CopyIcon text={text} />}</span>;
// Adds the separators while typing, and keeps the cursor after the same digit
function typed(e) {
  const el = e.target, raw = el.value, g = group(raw);
  if (g !== raw) {
    const n = raw.slice(0, el.selectionStart).replace(/,/g, "").length; let i = 0;
    for (let k = 0; k < n; i++) if (g[i] !== ",") k++;
    el.value = g; el.setSelectionRange(i, i);
  }
  return g;
}
// words: a field for text, where a number stays exactly as typed
export const Input = ({ label, value, onChange, hint, words, ...p }) => {
  const plain = words || p.type, v = plain ? value : group(String(value)), el = <input value={v} onChange={(e) => onChange(plain ? e.target.value : typed(e))} dir={p.type ? undefined : "auto"} aria-label={typeof label === "string" ? label : undefined} {...p} />;
  return <Field label={label} hint={hint}>{p.type === "search" ? el : <Box text={p.type === "date" ? v.split("-").reverse().join("/") : words ? v : clean(v)}>{el}</Box>}</Field>;
};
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
