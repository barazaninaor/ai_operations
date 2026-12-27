import { useState } from "react";
import { fmt } from "../engine.js";

// Drawings for the study articles. All are 520 units wide so that the text stays readable on a phone.
const FILL = { panel: "var(--panel)", ink: "var(--ink)", brick: "var(--brick)", line: "var(--line)", none: "none" };
const Svg = ({ h, label, cap, children }) => <figure className="fig"><svg viewBox={`0 0 520 ${h}`} role="img" aria-label={label}>{children}</svg>{cap && <figcaption>{cap}</figcaption>}</figure>;
const T = ({ x, y, s = 18, b, on, children }) => { const t = [children].flat().join(""); return <text x={x} y={y} fontSize={s} fontWeight={b ? 700 : 400} textAnchor="middle" direction={/[א-ת]/.test(t) ? "rtl" : "ltr"} fill={on === "ink" ? "var(--bg)" : on === "brick" ? "#fff" : on === "red" ? "var(--brickink)" : "var(--ink)"}>{t}</text>; };
const Box = ({ x, y, w, h, k = "panel", dash }) => <rect x={x} y={y} width={w} height={h} fill={FILL[k]} stroke="var(--ink)" strokeWidth="2" strokeDasharray={dash ? "7 5" : undefined} />;
// A box with centred lines of text; the first line is bold
const Cell = ({ x, y, w, h, k = "panel", lines, s = 17, dash }) => <><Box {...{ x, y, w, h, k, dash }} />{lines.map((t, i) => <T key={i} x={x + w / 2} y={y + h / 2 + s * 0.36 + (i - (lines.length - 1) / 2) * s * 1.4} s={s} b={i === 0} on={k}>{t}</T>)}</>;
function Arrow({ x1, y1, x2, y2 }) {
  const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${x2 - 12 * Math.cos(a + d)},${y2 - 12 * Math.sin(a + d)}`;
  return <g><line {...{ x1, y1, x2: x2 - 9 * Math.cos(a), y2: y2 - 9 * Math.sin(a) }} stroke="var(--ink)" strokeWidth="2.5" /><polygon points={`${x2},${y2} ${p(0.45)} ${p(-0.45)}`} fill="var(--ink)" /></g>;
}
const Time = ({ y }) => <><Arrow x1={20} y1={y} x2={500} y2={y} /><T x={470} y={y + 22} s={15}>זמן</T></>;

export const Players = () => <Svg h={250} label="הלקוחה, המשרד והבנק" cap="הבנק והמשרד רושמים את אותו תיק, כל אחד בנפרד. ההשוואה בין שתי הרשימות היא עיקר התפקיד.">
  <Cell x={350} y={10} w={160} h={70} lines={["הלקוחה", "הכסף שלה"]} /><Cell x={180} y={10} w={160} h={70} k="brick" lines={["המשרד", "ממליץ ומנהל"]} /><Cell x={10} y={10} w={160} h={70} lines={["הבנק", "שומר ומבצע"]} />
  <Arrow x1={260} y1={82} x2={260} y2={130} /><Arrow x1={90} y1={82} x2={90} y2={130} />
  <Cell x={180} y={132} w={160} h={52} lines={["ספרי המשרד"]} /><Cell x={10} y={132} w={160} h={52} lines={["דוח הבנק"]} />
  <T x={175} y={226} s={20} b on="red">האם שתי הרשימות זהות?</T></Svg>;

export const StockBond = () => <Svg h={210} label="מניה היא חלק בחברה, אג״ח היא הלוואה" cap="מניה: אתה שותף. אג״ח: אתה מלווה.">
  <T x={385} y={26} s={20} b>מניה</T><circle cx="385" cy="105" r="62" fill="var(--panel)" stroke="var(--ink)" strokeWidth="2" /><path d="M385 105 L385 43 A62 62 0 0 1 438.7 74 Z" fill="var(--brick)" stroke="var(--ink)" strokeWidth="2" /><T x={385} y={196} s={16}>פרוסה מהחברה</T>
  <T x={135} y={26} s={20} b>אג״ח</T><Cell x={175} y={70} w={75} h={60} lines={["אתה"]} /><Cell x={20} y={70} w={75} h={60} lines={["חברה"]} /><Arrow x1={170} y1={85} x2={100} y2={85} /><Arrow x1={100} y1={116} x2={170} y2={116} /><T x={135} y={74} s={15}>1,000</T><T x={135} y={140} s={15}>ריבית</T><T x={135} y={196} s={16}>הלוואה עם ריבית</T></Svg>;

export const Row = () => <Svg h={170} label="כמות כפול מחיר שווה שווי" cap="שלושת המספרים האלה מופיעים בכל דוח. אם אחד מהם שונה, קל לדעת איפה לחפש.">
  <Cell x={370} y={20} w={140} h={80} lines={["כמות", "50 מניות"]} /><T x={352} y={70} s={28} b>×</T><Cell x={195} y={20} w={140} h={80} lines={["מחיר", "100 דולר"]} /><T x={177} y={70} s={28} b>=</T><Cell x={10} y={20} w={150} h={80} k="brick" lines={["שווי", "5,000 דולר"]} />
  <T x={440} y={135} s={15}>כמה יש</T><T x={265} y={135} s={15}>כמה עולה אחת</T><T x={85} y={135} s={15}>כמה הכול שווה</T></Svg>;

export const Settle = () => <Svg h={270} label="ציר זמן: עסקה ביום שני, סליקה ביום שלישי" cap="ביום שני בערב הספרים כבר מראים את המניות, והבנק עוד לא. שניהם צודקים.">
  <Cell x={20} y={10} w={230} h={62} k="brick" lines={["יום שני 30/11", "קונים: Trade Date"]} s={16} /><Cell x={270} y={10} w={230} h={62} k="ink" lines={["יום שלישי 1/12", "סליקה: Settlement"]} s={16} />
  <T x={135} y={102} s={15}>בספרים</T><Cell x={20} y={110} w={230} h={40} lines={["150 מניות"]} /><Cell x={270} y={110} w={230} h={40} lines={["150 מניות"]} /><T x={385} y={102} s={15}>בספרים</T>
  <T x={135} y={172} s={15}>בבנק</T><Cell x={20} y={180} w={230} h={40} dash lines={["100 מניות"]} /><Cell x={270} y={180} w={230} h={40} lines={["150 מניות"]} /><T x={385} y={172} s={15}>בבנק</T><Time y={236} /></Svg>;

export const Split = () => <Svg h={200} label="פיצול 2 ל-1" cap="פיצול 2:1. כמו לחתוך פיצה ליותר משולשים: יש יותר חתיכות, אבל אותה כמות פיצה.">
  <Cell x={330} y={20} w={170} h={110} k="brick" lines={["מניה אחת", "60 דולר"]} /><Arrow x1={315} y1={75} x2={255} y2={75} />
  <Cell x={130} y={20} w={110} h={110} lines={["מניה", "30 דולר"]} /><Cell x={14} y={20} w={110} h={110} lines={["מניה", "30 דולר"]} /><T x={415} y={165} b>שווי: 60</T><T x={127} y={165} b>שווי: 60</T></Svg>;

export const Spin = () => <Svg h={200} label="ספין-אוף: חברה אחת הופכת לשתיים" cap="ספין-אוף. המניה הישנה זולה יותר, ולידה הופיעה מניה חדשה. הסכום נשאר 5,000.">
  <Cell x={330} y={20} w={175} h={120} k="brick" lines={["חברת האם", "100 × 50", "5,000 דולר"]} /><Arrow x1={318} y1={80} x2={258} y2={80} />
  <Cell x={14} y={20} w={235} h={76} lines={["חברת האם: 4,000", "100 × 40"]} /><Cell x={14} y={104} w={235} h={56} k="ink" lines={["חברה חדשה: 1,000", "25 × 40"]} s={16} /></Svg>;

export const Tax = () => <Svg h={190} label="דיבידנד של 80 דולר: 60 ללקוחה ו-20 מס" cap="החברה חילקה 80. לחשבון הגיעו 60. ההפרש לא נעלם: הוא מס.">
  <T x={260} y={24} b>ברוטו: 80 דולר (מה שהחברה חילקה)</T><Cell x={10} y={40} w={375} h={70} lines={["נטו: 60", "מה שנכנס לחשבון"]} /><Cell x={385} y={40} w={125} h={70} k="brick" lines={["מס: 20", "25%"]} />
  <T x={197} y={142} s={16}>זה מה שהבנק מראה</T><T x={447} y={142} s={16}>זה הפער</T></Svg>;

export const Fx = () => <Svg h={210} label="אותם 5,000 אירו בשני שערים" cap="אותה החזקה באירו. שער אחר נותן שווי אחר בדולרים.">
  <Cell x={345} y={65} w={165} h={70} k="brick" lines={["5,000 אירו", "100 × 50"]} /><Arrow x1={340} y1={85} x2={245} y2={48} /><Arrow x1={340} y1={115} x2={245} y2={152} />
  <Cell x={10} y={14} w={230} h={68} lines={["בנק: 5,425 דולר", "שער 1.0850"]} /><Cell x={10} y={120} w={230} h={68} lines={["ספרים: 5,395 דולר", "שער 1.0790"]} /></Svg>;

export const BondLife = () => <Svg h={220} label="חיי אג״ח: משלמים 1,000, מקבלים 50 בכל שנה, ובסוף גם 1,000" cap="אג״ח לשלוש שנים, ערך נקוב 1,000 וקופון 5%. מעל הקו נכנס כסף, ומתחתיו יוצא. גובה העמודות להמחשה בלבד.">
  <Time y={120} /><rect x="40" y="122" width="60" height="68" fill="var(--brick)" /><T x={70} y={210} s={16} b>משלמים 1,000</T>
  {[185, 290].map((x, i) => <g key={x}><rect x={x} y="96" width="50" height="22" fill="var(--ink)" /><T x={x + 25} y={86} s={16} b>50</T><T x={x + 25} y={144} s={15}>{`שנה ${i + 1}`}</T></g>)}
  <rect x="395" y="34" width="50" height="84" fill="var(--ink)" /><T x={420} y={24} s={16} b>1,050</T><T x={420} y={144} s={15}>שנה 3</T></Svg>;

// The 3-year bond with par 1,000 and a 5% yearly coupon that runs through the bond articles
export const price = (y, n = 3) => { let p = 1000 / (1 + y / 100) ** n; for (let i = 1; i <= n; i++) p += 50 / (1 + y / 100) ** i; return p; };
export function MarketRate() {
  const [y, set] = useState(7), p = price(y), k = y > 5 ? "ניכיון" : y < 5 ? "פרמיה" : "פארי", h = (p - 850) / 1.5;
  return <div className="play"><Svg h={240} label={`ריבית בשוק ${y} אחוז, מחיר האג״ח ${fmt(p, 0)}, ${k}`} cap="הזז את הסרגל. האג״ח תמיד אותה אג״ח: ערך נקוב 1,000, קופון 5%, שלוש שנים. ההבדלים בגובה מוגדלים כדי שיהיה קל לראות.">
    <line x1="20" y1="210" x2="500" y2="210" stroke="var(--ink)" strokeWidth="2.5" /><rect x="200" y={210 - h} width="120" height={h} fill="var(--brick)" />
    <line x1="60" y1="110" x2="460" y2="110" stroke="var(--ink)" strokeWidth="2" strokeDasharray="7 5" /><T x={420} y={98} s={21}>פארי: 1,000</T>
    <T x={260} y={200 - h} s={25} b>{fmt(p, 0)}</T><T x={105} y={150} s={28} b on="red">{k}</T><T x={260} y={234} s={20}>מחיר האג״ח היום</T></Svg>
    <label className="field"><span>הריבית שאג״ח חדשה ודומה משלמת: <bdi dir="ltr">{y}%</bdi></span><input type="range" min="2" max="9" step="1" value={y} dir="ltr" onChange={(e) => set(+e.target.value)} /></label>
    <p aria-live="polite">הקופון קבוע, 5%. {y > 5 ? "בשוק אפשר לקבל יותר, ולכן קונים את האג״ח הזאת רק בהנחה." : y < 5 ? "בשוק מקבלים פחות, ולכן מוכנים לשלם עליה יותר." : "זה בדיוק מה שמקבלים בשוק, ולכן אין הנחה ואין תוספת."}</p></div>;
}
export const Pull = () => { const X = (n) => 60 + (3 - n) * 130, Y = (p) => 130 - (p - 1000) * 1.4, line = (y) => [3, 2, 1, 0].map((n) => `${X(n)},${Y(price(y, n))}`).join(" ");
  return <Svg h={270} label="בסוף כל המחירים מגיעים ל-1,000" cap="אם הריבית בשוק לא משתנה, המחיר מתקרב כל שנה לערך הנקוב. ביום הפירעון כולם מקבלים 1,000.">
    {[3, 5, 7].map((y) => <polyline key={y} points={line(y)} fill="none" stroke={y === 5 ? "var(--ink)" : "var(--brickink)"} strokeWidth="3" strokeDasharray={y === 5 ? "7 5" : undefined} />)}
    <T x={95} y={36} s={16} b>פרמיה: 1,057</T><T x={95} y={120} s={16} b>פארי: 1,000</T><T x={95} y={228} s={16} b>ניכיון: 948</T><T x={482} y={136} s={16} b>1,000</T>
    {["היום", "שנה 1", "שנה 2", "פירעון"].map((t, i) => <T key={t} x={X(3 - i)} y={260} s={15}>{t}</T>)}</Svg>; };
export const TwoGains = () => <Svg h={200} label="שני מקורות הרווח של מי שקונה בניכיון" cap="מי שקנה ב-948 מרוויח פעמיים: גם ריבית וגם את ההפרש עד 1,000. התשואה לפדיון סופרת את שניהם.">
  <Cell x={365} y={20} w={145} h={74} lines={["קופונים", "3 פעמים 50 = 150"]} s={16} /><Cell x={188} y={20} w={145} h={74} lines={["הפרש מחיר", "כ-52 בסוף"]} s={16} /><T x={349} y={65} s={24} b>+</T>
  <Cell x={10} y={20} w={145} h={74} k="brick" lines={["רווח כולל", "כ-202"]} s={16} /><T x={171} y={65} s={24} b>=</T><Cell x={60} y={125} w={400} h={50} lines={["קופון לבד: 5%. תשואה לפדיון: 7%"]} /></Svg>;

export const Accrued = () => <Svg h={200} label="הריבית נצברת בין תשלום לתשלום" cap="הריבית נצברת כל יום. מי שמוכר באמצע מקבל מהקונה את החלק שכבר צבר.">
  <polygon points="40,150 180,103 180,150" fill="var(--brick)" /><polyline points="40,150 460,10 460,150" fill="none" stroke="var(--ink)" strokeWidth="2.5" /><line x1="180" y1="150" x2="180" y2="60" stroke="var(--ink)" strokeWidth="2" strokeDasharray="6 4" />
  <T x={180} y={48} s={16} b>היום: נצברו 100</T><T x={405} y={135} s={16}>קופון: 300</T><line x1="20" y1="150" x2="500" y2="150" stroke="var(--ink)" strokeWidth="2.5" /><T x={62} y={174} s={15}>קופון קודם</T><T x={180} y={174} s={15}>אחרי 60 יום</T><T x={440} y={174} s={15}>אחרי 180 יום</T></Svg>;

export const Saw = () => <Svg h={230} label="הריבית הצבורה עולה עד יום הקופון ואז חוזרת לאפס" cap="ערך נקוב 20,000, קופון 6% פעמיים בשנה. הצבורה גדלה כל יום, וביום התשלום מתאפסת ומתחילה מחדש.">
  <polygon points="40,180 125,133 125,180" fill="var(--brick)" /><polyline points="40,180 245,66 245,180 450,66 450,180" fill="none" stroke="var(--ink)" strokeWidth="3" /><line x1="20" y1="180" x2="500" y2="180" stroke="var(--ink)" strokeWidth="2.5" />
  <T x={110} y={110} s={16} b>30/11: 250</T><T x={245} y={50} s={16} b>קופון 600</T><T x={450} y={50} s={16} b>קופון 600</T><T x={50} y={206} s={15}>15/09</T><T x={245} y={206} s={15}>15/03</T><T x={450} y={206} s={15}>15/09</T></Svg>;
export const Ratings = () => <Svg h={250} label="סולם הדירוגים: BBB-‎ ומעלה הוא דירוג השקעה" cap="הקו עובר בין BBB-‎ לבין BB+‎. מעליו Investment Grade, ומתחתיו High Yield.">
  {["AAA", "AA", "A", "BBB"].map((t, i) => <Cell key={t} x={20 + i * 122} y={14} w={114} h={50} lines={[t]} />)}<T x={260} y={92} s={16} b>Investment Grade: סיכון נמוך, ריבית נמוכה</T>
  <line x1="20" y1="112" x2="500" y2="112" stroke="var(--ink)" strokeWidth="3" strokeDasharray="9 6" /><T x={260} y={142} s={16} b>High Yield: סיכון גבוה, ריבית גבוהה</T>
  {["BB", "B", "CCC", "D"].map((t, i) => <Cell key={t} x={20 + i * 122} y={160} w={114} h={50} k="brick" lines={[t]} />)}<T x={444} y={236} s={15}>D: לא שילם</T></Svg>;

export function Seesaw() {
  const [d, setD] = useState(1), a = d * 7, chg = -6 * d;
  return <div className="play"><Svg h={215} label={`הריבית בשוק משתנה ב-${d} אחוז, מחיר האג״ח משתנה ב-${chg} אחוז`} cap="הזז את הסרגל. המח״מ המתוקן באיור הוא 6.">
    <g transform={`rotate(${-a} 260 125)`}><rect x="60" y="119" width="400" height="12" fill="var(--ink)" /><Cell x={350} y={55} w={110} h={62} k="brick" lines={["ריבית", (d > 0 ? "+" : "") + d + "%"]} /><Cell x={60} y={55} w={110} h={62} lines={["מחיר", (chg > 0 ? "+" : "") + chg + "%"]} /></g>
    <polygon points="260,131 225,200 295,200" fill="var(--ink)" /></Svg>
    <label className="field"><span>שינוי בריבית בשוק: <bdi dir="ltr">{d > 0 ? "+" : ""}{d}%</bdi></span><input type="range" min="-2" max="2" step="0.5" value={d} dir="ltr" onChange={(e) => setD(+e.target.value)} /></label>
    <p aria-live="polite">אג״ח ששווה 10,000 תהיה שווה בערך <b>{fmt(10000 * (1 + chg / 100), 0)}</b>.</p></div>;
}

export const Growth = () => <Svg h={290} label="התיק עלה מ-10,000 ל-11,000, הלקוחה הפקידה 11,000, ואז ירד מ-22,000 ל-20,900" cap="הקפיצה הגדולה באמצע היא כסף חדש של הלקוחה, ולא רווח.">
  {[[30, 10000, "ינואר", "ink"], [155, 11000, "לפני ההפקדה", "ink"], [280, 22000, "אחרי ההפקדה", "ink"], [405, 20900, "דצמבר", "ink"]].map(([x, v, t]) => <g key={x}><rect x={x} y={240 - v / 120} width="85" height={v / 120} fill="var(--ink)" />{x === 280 && <rect x={x} y={240 - v / 120} width="85" height={11000 / 120} fill="var(--brick)" />}<T x={x + 42} y={232 - v / 120} s={16} b>{fmt(v, 0)}</T><T x={x + 42} y={260} s={14}>{t}</T></g>)}
  <T x={135} y={110} s={18} b>+10%</T><T x={322} y={106} s={15} b on="brick">הפקדה</T><T x={384} y={30} s={18} b>−5%</T><line x1="20" y1="240" x2="500" y2="240" stroke="var(--ink)" strokeWidth="2.5" /><T x={260} y={284} s={14}>הזמן מתקדם משמאל לימין</T></Svg>;

export const Wrap = () => <Svg h={210} label="שלוש קרנות סל עם תוכן שונה" cap="שלוש עטיפות זהות, שלושה אפיקים שונים. שואלים מה יש בפנים.">
  {[[355, "מניות", "אפיק: מניות"], [185, "אג״ח", "אפיק: אג״ח"], [15, "זהב", "אפיק: סחורות"]].map(([x, t, c]) => <g key={x}><Box x={x} y={14} w={150} h={130} k="none" dash /><T x={x + 75} y={40} s={17} b>ETF</T><Cell x={x + 22} y={56} w={106} h={68} k="brick" lines={[t]} s={20} /><T x={x + 75} y={178} s={17} b>{c}</T></g>)}</Svg>;

export const Matrix = () => <Svg h={330} label="טבלה: כמות זהה או שונה, שווי זהה או שונה" cap="שתי שאלות מצמצמות את החיפוש לכיוון אחד.">
  <T x={330} y={24} b>הכמות זהה</T><T x={115} y={24} b>הכמות שונה</T>
  <Cell x={225} y={36} w={210} h={130} lines={["תקין", "אם רק המחיר", "שונה פי 100:", "אגורות"]} /><Cell x={10} y={36} w={210} h={130} k="brick" lines={["פיצול", "יותר מניות,", "כל אחת זולה יותר"]} />
  <Cell x={225} y={172} w={210} h={130} k="ink" lines={["מחיר או שער", "ריבית צבורה,", "שער מטבע,", "תאריך מחיר"]} /><Cell x={10} y={172} w={210} h={130} lines={["חסרה תנועה", "עסקה שלא סולקה,", "או רישום חסר"]} />
  <T x={478} y={96} b s={17}>השווי</T><T x={478} y={118} b s={17}>זהה</T><T x={478} y={232} b s={17}>השווי</T><T x={478} y={254} b s={17}>שונה</T></Svg>;

export const Clean = () => <Svg h={190} label="הסרת פרטים מזהים לפני שליחה ל-AI" cap="מוציאים את מה שמזהה את הלקוח. ה-AI לא צריך את זה כדי לעזור.">
  <Cell x={285} y={14} w={225} h={140} lines={["לפני", "דנה לוי", "חשבון 12-345678", "דיבידנד 60 דולר"]} /><Arrow x1={278} y1={84} x2={242} y2={84} /><Cell x={10} y={14} w={225} h={140} k="ink" lines={["אחרי", "לקוח א׳", "חשבון 1", "דיבידנד נטו"]} /></Svg>;

export const Letter = () => <Svg h={270} label="ארבעת חלקי ההודעה" cap="ארבעה חלקים, משפט אחד לכל אחד.">
  {[["1. מה הפער", "ב-Pine Tech יש 200 בבנק ו-100 בספרים"], ["2. למה", "פיצול 2:1 שלא נרשם בספרים"], ["3. מה עשיתי", "הכנתי תיקון ל-200 מניות"], ["4. מה אני צריך", "אישור עד מחר ב-12:00"]].map(([a, b], i) => <Cell key={a} x={10} y={8 + i * 64} w={500} h={56} k={i === 3 ? "brick" : "panel"} lines={[a, b]} s={16} />)}</Svg>;
