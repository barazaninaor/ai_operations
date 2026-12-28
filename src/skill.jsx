import { Copy, Head } from "./ui.jsx";
import text from "../skill/investment-operations/SKILL.md?raw";

const FILE = import.meta.env.BASE_URL + "skill/investment-operations";
const SHORT = "אלה ההוראות והידע שלפיהם צריך לעבוד בשיחה הזאת.\n\n" + text.replace(/^---\r?\n[\s\S]*?\r?\n---\s+/, "");
const START = "קרא את כל הקובץ המצורף ועבוד לפיו לאורך כל השיחה. בתשובה הבאה כתוב רק: מוכן, ואילו סוגי משימות אתה מכיר.";
const ASKS = [
  ["התאמה", "מצורפים דוח הבנק וספרי המשרד. מצא את כל הפערים, הסבר את סיבת השורש של כל אחד, וסגור את המזומן עד הסכום האחרון."],
  ["תשואה", "מצורפת רשימת תנועות ושוויים. סווג כל תנועה כחיצונית או פנימית, וחשב TWR ו-MWR. הצג כל שלב."],
  ["סיווג", "סווג כל נייר ברשימה לאפיק, עם נימוק קצר. מה שלא ודאי, כתוב מה חסר והיכן בודקים."],
  ["ביקורת AI", "בדוק את הטקסט הזה מול הנתונים, טענה אחרי טענה. סמן מה נכון, מה שגוי, ומה הנוסח המתוקן."],
  ["הודעה", "כתוב הודעה פנימית קצרה על הפער הזה, ומייל באנגלית לבנק."],
  ["בדיקה חוזרת", "בדוק את התשובה הקודמת שלך כאילו מישהו אחר כתב אותה. חשב מחדש כל מספר בדרך אחרת."],
];
export function Skill() {
  return <>
    <Head title="סקיל להורדה">הידע המקצועי של האתר, בקובץ שמעלים לכלי AI. הכלי עובד לפיו, גם בחשבון שאינו שלך.</Head>
    <section><h3>איזו גרסה לקחת</h3>
      <div className="scroll"><table><thead><tr><th>המצב</th><th>מה לוקחים</th></tr></thead><tbody>
        <tr><td>צ׳ט רגיל שאפשר לצרף לו קובץ. מתאים כמעט תמיד</td><td><a className="btn" href={FILE + ".md"} download="investment-operations.md">הורדת קובץ טקסט</a></td></tr>
        <tr><td>Gemini, התקנה כסקיל. אותו ידע, בלי קוד, כי Gemini חוסם קוד</td><td><a className="btn" href={FILE + "-gemini.zip"} download="investment-operations-gemini.zip">הורדת ZIP ל-Gemini</a></td></tr>
        <tr><td>Claude או ChatGPT עם אפשרות להתקין סקיל</td><td><a className="btn" href={FILE + ".zip"} download="investment-operations.zip">הורדת ZIP</a></td></tr>
        <tr><td>אי אפשר לצרף קבצים</td><td><Copy text={SHORT}>העתקת הגרסה הקצרה</Copy></td></tr>
      </tbody></table></div>
      <p className="note">בגרסה הקצרה יש רק הכללים המרכזיים. בכל האחרות יש את כל הידע. בקובץ הטקסט וב-ZIP הרגיל יש גם קוד לחישובים.</p></section>
    <section><h3>בצ׳ט רגיל</h3><ol className="steps"><li>פותחים שיחה חדשה ומצרפים את קובץ הטקסט.</li><li>שולחים איתו את המשפט הזה: <p className="out">{START}</p><Copy text={START} /></li><li>רק אחרי שהכלי עונה, שולחים את המשימה והקבצים.</li><li>בשיחה חדשה מצרפים את הקובץ שוב.</li></ol></section>
    <section><h3>התקנה כסקיל</h3><ul className="steps"><li><b>Claude:</b> <bdi dir="ltr">Customize › Skills › + › Create skill › Upload a skill</bdi>. לבחור את ה-ZIP בלי לפתוח אותו.</li><li><b>ChatGPT:</b> <bdi dir="ltr">Plugins › Skills › Add › Upload from your computer</bdi>. לא בכל חשבון זה קיים.</li><li><b>Gemini, מהמחשב:</b> <bdi dir="ltr">Customize › Skills › Create › Upload</bdi>. לבחור את ה-ZIP ל-Gemini. בשיחה כותבים / ובוחרים את הסקיל.</li><li>התפריטים משתנים. אם לא מוצאים, עוברים לקובץ הטקסט.</li><li>בחשבון של מישהו אחר מבקשים רשות לפני שמתקינים, ומסירים בסוף.</li></ul></section>
    <section><h3>בקשות מוכנות</h3>{ASKS.map(([t, x]) => <div key={t}><p><b>{t}:</b> {x}</p><div className="bar"><Copy text={x} /></div></div>)}</section>
    <p className="warn">הסקיל עוזר, אבל גם איתו AI טועה. לבדוק לבד כל מספר לפני שמגישים, ולכתוב בהצהרת השימוש שעבדת עם סקיל שהכנת מראש.</p>
  </>;
}
