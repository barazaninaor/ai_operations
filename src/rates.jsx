import * as E from "./engine.js";
import { Ask, Big, Field, Head, Input, Say, useForm } from "./ui.jsx";

const trim = (x, d = 2) => E.fmt(x, d).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "").replace("-", "−");
const sg = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? "0" : (x > 0 ? "+" : "") + trim(x, d));
const N = ({ children }) => <bdi dir="ltr" className="run">{children}</bdi>;
const START = E.date("2026-12-01");
// One payment a year, whole years, 30/360, so nothing is accrued and the numbers can be checked by hand
export const plain = (coupon, years, rate) => E.bond({ settle: START, maturity: E.date(`${2026 + years}-12-01`), coupon: coupon / 100, freq: 1, ytm: rate / 100 });
const stateOf = (p) => (Math.abs(p - 100) < 0.005 ? "פארי" : p < 100 ? "ניכיון" : "פרמיה");
const INIT = { dy: 1, value: "200,000", dur: "6", coupon: 5, years: 5, rate: 5, tip: -1 };
const TRY = [
  ["הריבית עולה ב-1%", { coupon: 5, years: 5, rate: 5, dy: 1 }, "הקופון נשאר 5%, אבל בשוק כבר נותנים 6%. לכן המחיר יורד אל מתחת ל-100. עכשיו הזז את השינוי לצד השני, וראה שהמחיר עולה."],
  ["אותה עלייה, אג״ח ל-20 שנה", { coupon: 5, years: 20, rate: 5, dy: 1 }, "אותו קופון ואותה עלייה, והירידה הרבה יותר גדולה. מי שקנה תקוע 20 שנה עם ריבית נמוכה מהשוק. זה מח״מ גבוה."],
  ["קופון נמוך מהשוק", { coupon: 3, years: 5, rate: 5, dy: 0 }, "בלי שום שינוי בריבית, המחיר כבר מתחת ל-100. ההנחה מפצה על הקופון הנמוך. זה ניכיון."],
  ["בלי קופון בכלל", { coupon: 0, years: 10, rate: 5, dy: 1 }, "כל הכסף מגיע בסוף, ולכן מח״מ Macaulay שווה בדיוק למספר השנים. הגדל את הקופון, וראה שהמח״מ מתקצר."],
];
const Slide = ({ label, value, show, onChange, hint, ...p }) => <Field label={<>{label}: <N>{show}</N></>} hint={hint}><input type="range" dir="ltr" value={value} aria-valuetext={show} onChange={(e) => onChange(+e.target.value)} {...p} /></Field>;

function Curve({ v, before, after }) {
  const W = 640, H = 342, lo = v.rate - 3, X = (r) => 70 + ((r - lo) / 6) * 540, rs = Array.from({ length: 49 }, (_, i) => lo + i / 8), ps = rs.map((r) => plain(v.coupon, v.years, r).clean);
  const max = Math.max(...ps), min = Math.min(...ps), pad = (max - min) * 0.12 + 1, Y = (p) => 285 - ((p - min + pad) / (max - min + 2 * pad)) * 265, r2 = v.rate + v.dy, line = (d) => before.clean * (1 - (before.mod * d) / 100);
  const T = ({ x, y, a = "middle", b, c, children }) => <text x={x} y={y} textAnchor={a} fontSize={b ? 20 : 16} fontWeight={b ? 800 : 500} fill={c || "var(--ink)"} stroke="var(--bg)" strokeWidth="5" paintOrder="stroke" direction={/[א-ת]/.test(children) ? "rtl" : "ltr"}>{children}</text>;
  const down = after.clean < before.clean, par = Y(100) > 24 && Y(100) < 284;
  return <figure className="curve"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`המחיר ${trim(before.clean)} בריבית ${trim(v.rate)} אחוז, ו-${trim(after.clean)} בריבית ${trim(r2)} אחוז`}>
    <line x1="70" y1="285" x2="620" y2="285" stroke="var(--ink)" strokeWidth="2" /><line x1="70" y1="15" x2="70" y2="285" stroke="var(--ink)" strokeWidth="2" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <T key={i} x={X(lo + i)} y={307}>{trim(lo + i) + "%"}</T>)}
    {par && <><line x1="70" x2="620" y1={Y(100)} y2={Y(100)} stroke="var(--soft)" strokeDasharray="3 6" />{(X(r2) > 100 || Math.abs(Y(after.clean) - Y(100)) > 45) && <T x={62} y={Y(100) + 5} a="end">100</T>}</>}
    <line x1={X(lo)} y1={Y(line(-3))} x2={X(lo + 6)} y2={Y(line(3))} stroke="var(--soft)" strokeWidth="2" strokeDasharray="9 6" />
    <polyline points={rs.map((r, i) => `${X(r)},${Y(ps[i])}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="4" />
    {v.dy !== 0 && <><path d={`M${X(v.rate)} ${Y(before.clean)}H${X(r2)}V${Y(after.clean)}`} fill="none" stroke={down ? "var(--red)" : "var(--up)"} strokeWidth="3" /><circle cx={X(r2)} cy={Y(after.clean)} r="9" fill={down ? "var(--red)" : "var(--up)"} /><T x={Math.min(X(r2), 575)} y={Y(after.clean) + (down && Y(after.clean) < 245 ? 30 : -16)} b c={down ? "var(--red)" : "var(--up)"}>{trim(after.clean)}</T></>}
    <circle cx={X(v.rate)} cy={Y(before.clean)} r="9" fill="var(--bg)" stroke="var(--ink)" strokeWidth="4" /><T x={X(v.rate)} y={Y(before.clean) + (v.dy < 0 ? 30 : -16)} b>{trim(before.clean)}</T>
    <T x={345} y={332}>הריבית בשוק</T></svg>
    <figcaption>עיגול ריק: המחיר לפני השינוי. עיגול מלא: אחריו. הקו המקווקו הוא הקירוב לפי מח״מ, והוא מדויק כשהשינוי קטן.</figcaption></figure>;
}

export function Rates() {
  const [v, on, set] = useForm("rates", INIT), dy = v.dy, D = E.num(v.dur), V = E.num(v.value);
  const move = (k) => (x) => set({ ...v, [k]: x, tip: -1 });
  const a = plain(v.coupon, v.years, v.rate), b = plain(v.coupon, v.years, v.rate + dy), real = (b.clean / a.clean - 1) * 100, est = -a.mod * dy;
  const word = dy > 0 ? "עלתה" : "ירדה", rows = [["ריבית משתנה", null], ...[2, 5, 10, 30].map((y) => [`קבועה, ${y === 2 ? "לשנתיים" : `ל-${y} ${y > 10 ? "שנה" : "שנים"}`}`, y])].map(([t, y]) => {
    if (!y) return [t, 0.25, -0.25 * dy]; const p = plain(v.rate, y, v.rate), q = plain(v.rate, y, v.rate + dy); return [t, p.mod, (q.clean / p.clean - 1) * 100]; });
  const big = Math.max(...rows.map((r) => Math.abs(r[2])), 0.01), money = Number.isFinite(V) ? V : 100000;
  return <><Head title="מה עושה שינוי בריבית" onExample={() => set(INIT)}>מזיזים את הריבית ורואים מיד מה קורה למחיר ולכסף. הסרגל הזה משפיע על כל העמוד.</Head>
    <div className="shift"><Slide label="הריבית בשוק משתנה ב" show={sg(dy) + "%"} value={dy} min="-3" max="3" step="0.25" onChange={move("dy")} />
      <div className="acts">{[-1, -0.5, 0, 0.25, 1, 2].map((x) => <button type="button" key={x} className="ghost" aria-pressed={dy === x} onClick={() => move("dy")(x)}><N>{sg(x)}%</N></button>)}</div></div>

    <section><h3>1. כשנותנים לך מח״מ</h3><p>זה החישוב שהכי סביר לפגוש במבדק. צריך רק את המח״מ המתוקן ואת שווי ההחזקה.</p>
      <Ask onReset={v.dur === INIT.dur && v.value === INIT.value && dy === INIT.dy ? null : () => set({ ...v, dur: INIT.dur, value: INIT.value, dy: INIT.dy, tip: -1 })}>החזקה של 200,000 באג״ח עם מח״מ מתוקן 6. הריבית עלתה ב-1%. בכמה כסף השתנה השווי?</Ask>
      <div className="grid"><Input label="מח״מ מתוקן" value={v.dur} onChange={on("dur")} inputMode="decimal" /><Input label="שווי ההחזקה" value={v.value} onChange={on("value")} inputMode="decimal" /></div>
      {Number.isFinite(D) && Number.isFinite(V) ? <><Big items={[["שינוי במחיר, בערך", sg(-D * dy) + "%"], ["שינוי בכסף", sg((-D * dy * V) / 100, 0)], ["שווי אחרי השינוי", trim(V * (1 - (D * dy) / 100), 0)]]} />
        <ol className="how"><li>אחוז השינוי: <N>{`−${trim(D)} × ${dy < 0 ? `(${sg(dy)}%)` : trim(dy) + "%"} = ${sg(-D * dy)}%`}</N></li><li>בכסף: <N>{`${trim(V, 0)} × ${sg(-D * dy)}% = ${sg((-D * dy * V) / 100, 0)}`}</N></li></ol>
        <p>{dy === 0 ? "הריבית לא זזה, ולכן גם המחיר לא." : <>הריבית {word}, ולכן המחיר {dy > 0 ? "יורד" : "עולה"}. הסימן תמיד הפוך.</>}{Math.abs(dy) > 1 && " בשינוי גדול מ-1% הקירוב כבר פחות מדויק."}</p></> : <p className="warn">צריך להזין מספר במח״מ ובשווי.</p>}</section>

    <section><h3>2. לבנות אג״ח ולראות מה קורה לה</h3><p>המחיר הוא לכל 100 ערך נקוב, עם קופון אחד בשנה. אפשר להתחיל מניסוי מוכן:</p>
      <div className="acts">{TRY.map(([t, x], i) => <button type="button" key={t} className="ghost" aria-pressed={v.tip === i} onClick={() => set({ ...v, ...x, tip: i })}>{t}</button>)}</div>
      <div aria-live="polite">{TRY[v.tip] && <p className="tip"><b>מה לראות:</b> {TRY[v.tip][2]}</p>}</div>
      <div className="lab"><div>
        <Slide label="קופון, קבוע עד הסוף" show={trim(v.coupon) + "%"} value={v.coupon} min="0" max="10" step="0.5" onChange={move("coupon")} />
        <Slide label="שנים עד הפירעון" show={String(v.years)} value={v.years} min="1" max="30" step="1" onChange={move("years")} />
        <Slide label="הריבית בשוק היום, לפני השינוי" show={trim(v.rate) + "%"} value={v.rate} min="3" max="10" step="0.5" onChange={move("rate")} /></div>
        <Curve v={v} before={a} after={b} /></div>
      <Big items={[["מחיר לפני", trim(a.clean), stateOf(a.clean)], ["מחיר אחרי", trim(b.clean), stateOf(b.clean)], ["שינוי במחיר", sg(real) + "%"], ["מח״מ מתוקן", trim(a.mod), "הרגישות לריבית"], ["מח״מ Macaulay", trim(a.mac), "המתנה ממוצעת, בשנים"]]} />
      <h3>למה זה קרה</h3><ul className="why">
        <li>{v.coupon === v.rate ? <>לפני השינוי הקופון שווה לריבית בשוק, <N>{trim(v.rate)}%</N>. לכן המחיר 100, פארי.</> : v.coupon < v.rate ? <>לפני השינוי הקופון, <N>{trim(v.coupon)}%</N>, נמוך מהריבית בשוק, <N>{trim(v.rate)}%</N>. לכן קונים רק בהנחה: ניכיון.</> : <>לפני השינוי הקופון, <N>{trim(v.coupon)}%</N>, גבוה מהריבית בשוק, <N>{trim(v.rate)}%</N>. לכן משלמים יותר מ-100: פרמיה.</>}</li>
        {dy !== 0 && <li>הריבית בשוק {word} ל-<N>{trim(v.rate + dy)}%</N>, והקופון נשאר <N>{trim(v.coupon)}%</N>. אג״ח חדשה נותנת עכשיו {dy > 0 ? "יותר, ולכן הישנה שווה פחות" : "פחות, ולכן הישנה שווה יותר"}.</li>}
        {dy !== 0 && <li>קירוב לפי מח״מ: <N>{`−${trim(a.mod)} × ${dy < 0 ? `(${sg(dy)}%)` : trim(dy) + "%"} = ${sg(est)}%`}</N>. החישוב המלא: <N>{sg(real)}%</N>.{Math.abs(real - est) > 0.5 ? " ההפרש נוצר כי הקשר הוא קו עקום ולא ישר, והשינוי גדול." : " כמעט זהה."}</li>}
        <li>{v.coupon === 0 ? <>אין קופונים בדרך, ולכן ההמתנה הממוצעת היא כל <N>{v.years}</N> השנים.</> : v.years === 1 ? "יש רק תשלום אחד, בעוד שנה, ולכן ההמתנה הממוצעת היא שנה." : <>הפירעון בעוד <N>{v.years}</N> שנים, אבל הקופונים מגיעים קודם. לכן ההמתנה הממוצעת קצרה יותר: <N>{trim(a.mac)}</N> שנים.</>}</li></ul></section>

    <section><h3>3. מי נפגע יותר</h3><p>{dy === 0 ? "הזז את השינוי בריבית כדי לראות הבדל." : <>אותו שינוי, <N>{sg(dy)}%</N>, על אג״ח שונות. כולן מתחילות במחיר 100, עם <N>{trim(money, 0)}</N> בכל אחת.</>}</p>
      <div className="scroll"><table className="who"><thead><tr><th>האג״ח</th><th>מח״מ מתוקן</th><th>שינוי במחיר</th><th>שינוי בכסף</th><th aria-label="השוואה" /></tr></thead><tbody>{rows.map(([t, m, c]) => <tr key={t}><td className="name">{t}</td><td className="n">{trim(m)}</td><td className="n">{sg(c)}%</td><td className="n">{sg((c * money) / 100, 0)}</td><td><i style={{ width: `${(Math.abs(c) / big) * 100}%`, background: c < 0 ? "var(--red)" : "var(--up)" }} /></td></tr>)}</tbody></table></div>
      <p>ככל שהפירעון רחוק יותר, המח״מ גבוה יותר והמחיר זז יותר. בריבית משתנה הקופון מתעדכן עם השוק, ולכן המח״מ קרוב לאפס. כאן הנחתי 0.25, כלומר עדכון כל שלושה חודשים.</p></section>

    <Say><p>מחיר וריבית זזים הפוך. המח״מ המתוקן אומר בכמה: מח״מ 6 פירושו בערך 6% במחיר על כל 1% בריבית.</p><p>זה קירוב. ליד כל מח״מ רושמים מקור ותאריך, כי הוא משתנה עם הזמן.</p></Say>
    <p>לאג״ח אמיתית, עם תאריכים וריבית צבורה: <a href="#bond">מחשבון אג״ח ומח״מ</a>.</p></>;
}
