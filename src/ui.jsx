import { useEffect, useState } from "react";

// State that survives a refresh. Everything stays in this browser.
export function useSaved(key, init) {
  const [v, set] = useState(() => {
    try { const s = localStorage.getItem("ops." + key); return s === null ? init : JSON.parse(s); } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem("ops." + key, JSON.stringify(v)); } catch { /* private window */ } }, [key, v]);
  return [v, set];
}
export function Copy({ text, children = "העתקה" }) {
  const [ok, set] = useState("");
  const go = async () => {
    const t = typeof text === "function" ? text() : text;
    try { await navigator.clipboard.writeText(t); set("הועתק"); }
    catch {
      const a = document.createElement("textarea");
      a.value = t; document.body.append(a); a.select();
      set(document.execCommand("copy") ? "הועתק" : "ההעתקה נחסמה"); a.remove();
    }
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
  <dl className="big">{items.filter(Boolean).map(([k, v, note]) => <div key={k}><dt>{k}</dt><dd dir="ltr">{v}</dd>{note && <p>{note}</p>}</div>)}</dl>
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
