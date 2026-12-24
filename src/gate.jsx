import { useEffect, useState } from "react";

// Entry screen. There is no server: this keeps casual visitors out, it is not strong security.
// open(code) resolves to true when the code is right.
export function Gate({ title, open, children }) {
  const [ok, setOk] = useState(false), [code, setCode] = useState(""), [msg, setMsg] = useState("");
  const enter = async (c, quiet) => {
    const good = await open(c).catch(() => false);
    if (good) { try { sessionStorage.setItem("gate", c); } catch { /* private window */ } setOk(true); }
    else if (!quiet) { setMsg("הקוד שגוי"); setCode(""); }
  };
  useEffect(() => { let c = null; try { c = sessionStorage.getItem("gate"); } catch { /* private window */ } if (c) enter(c, true); }, []);
  if (ok) return children;
  return <form className="lock" onSubmit={(e) => { e.preventDefault(); enter(code.trim()); }}>
    <h1>{title}</h1>
    <label htmlFor="code">קוד כניסה</label>
    <input id="code" type="password" inputMode="numeric" autoComplete="off" autoFocus dir="ltr" value={code} onChange={(e) => { setCode(e.target.value); setMsg(""); }} />
    <p role="alert">{msg}</p>
    <button>כניסה</button>
  </form>;
}
