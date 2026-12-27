// The glossary page. Hebrew name and definition come from TERMS in data.js; here are the plain example, the bank's English and its translation.
// [term, plain explanation, line as a bank writes it, translation, article id]. All names and numbers are invented.
// Terms that the preparation document does not list
export const EXTRA_TERMS = ["Delivery versus Payment (DVP)", "Free of Payment (FOP)", "Current Yield", "Retrocession"];
export const GROUPS = [
  ["העסקה והסליקה", [
    ["Trade Date", "היום שבו סיכמנו על קנייה ועל מחיר. עוד לא עבר כסף.", "Trade Date: 30/11/2026. Bought 50 River Energy at USD 40.00.", "תאריך עסקה 30/11/2026. נקנו 50 מניות River Energy במחיר 40 דולר.", "settle"],
    ["Settlement", "הרגע שבו הכסף והמניות מתחלפים בפועל. בארה״ב זה יום עסקים אחד אחרי העסקה.", "The trade is pending settlement on 1 December.", "העסקה ממתינה לסליקה ב-1 בדצמבר.", "settle"],
    ["Value Date", "היום שממנו הכסף נחשב שלך, או יצא ממך, לצורך חישוב ריבית. הוא יכול להיות שונה מהיום שבו השורה נרשמה.", "Booking Date: 01/12/2026. Value Date: 02/12/2026.", "נרשם ב-1/12, והכסף נחשב מ-2/12.", "settle"],
    ["Custodian", "הבנק ששומר על הכסף ועל הניירות של הלקוח. המשרד נותן הוראות, והקסטודיאן מחזיק.", "Please send the transfer request to the custodian.", "נא לשלוח את בקשת ההעברה לבנק המשמורן.", "work"],
    ["Delivery versus Payment (DVP)", "הנייר עובר רק אם הכסף עובר, באותו רגע. כך אף צד לא נשאר בלי כלום.", "Settlement type: DVP.", "סוג הסליקה: מסירה כנגד תשלום.", "settle"],
    ["Free of Payment (FOP)", "ניירות עוברים בלי כסף כנגדם, למשל כשלקוח מעביר תיק מבנק לבנק.", "Received 200 shares free of payment from Bank B.", "התקבלו 200 מניות מבנק B, ללא תשלום.", "settle"],
  ]],
  ["אירועים בחברה ומס", [
    ["Corporate Action", "החברה עשתה משהו ששינה את ההחזקה, אף שאיש לא קנה או מכר.", "Corporate Action notice: please send your instructions by 10 December.", "הודעה על פעולה תאגידית: נא לשלוח הוראות עד 10 בדצמבר. כאן הלקוח צריך להחליט.", "actions"],
    ["Stock Split", "כמו לפרוט שטר: יותר מניות, כל אחת זולה יותר, ואותו שווי.", "Stock Split 2:1. New quantity: 200. New price: USD 30.00.", "פיצול 2:1. כמות חדשה 200, מחיר חדש 30 דולר.", "actions"],
    ["Ex-Date", "מי שקונה מהיום הזה והלאה כבר לא יקבל את הדיבידנד הקרוב.", "Ex-Date: 27/11/2026. Payment Date: 10/12/2026.", "יום האקס 27/11, והכסף ישולם ב-10/12.", "dividend"],
    ["Withholding Tax", "המס יורד עוד לפני שהדיבידנד מגיע. לכן נכנס פחות ממה שחולק.", "Gross Dividend: USD 80.00. Withholding Tax 25%: USD 20.00. Net: USD 60.00.", "דיבידנד ברוטו 80, מס במקור 20, נטו 60 דולר.", "dividend"],
  ]],
  ["אג״ח", [
    ["Par Value", "הסכום שיוחזר בסוף ההלוואה. הקופון מחושב ממנו, ולא מהמחיר ששילמת.", "Par Value: USD 10,000. Price: 98.50.", "ערך נקוב 10,000 דולר. המחיר הוא 98.5% ממנו, כלומר 9,850.", "row"],
    ["Coupon", "הריבית הקבועה שהאג״ח משלמת.", "Coupon payment 6%, semi-annual: USD 300.00.", "תשלום קופון של 6% בשנה, פעמיים בשנה: 300 דולר על 10,000 נקוב.", "bonds"],
    ["Maturity", "היום שבו ההלוואה נגמרת והערך הנקוב מוחזר.", "Maturity: 31/08/2030.", "מועד הפירעון 31/08/2030.", "bonds"],
    ["Discount", "קונים בזול מהסכום שיוחזר, כי הקופון נמוך ממה שמקבלים היום בשוק.", "Price: 94.75. The bond trades at a discount.", "המחיר 94.75. האג״ח נסחרת בניכיון.", "bonds"],
    ["At Par", "משלמים בדיוק את הסכום שיוחזר. התשואה שווה לקופון.", "Issue Price: 100.00 (at par).", "מחיר ההנפקה 100, כלומר בפארי.", "bonds"],
    ["Premium", "משלמים יותר ממה שיוחזר, כי הקופון גבוה ממה שמקבלים היום בשוק.", "Price: 105.66. The bond trades at a premium.", "המחיר 105.66. האג״ח נסחרת בפרמיה.", "bonds"],
    ["Current Yield", "כמה ריבית מקבלים בשנה ביחס למחיר ששילמת, בלי לספור את הרווח או ההפסד על המחיר.", "Coupon: 5.00%. Price: 94.75. Current Yield: 5.28%.", "קופון 5 על מחיר 94.75 נותן תשואה שוטפת של 5.28%.", "ytm"],
    ["Accrued Interest", "ריבית שכבר נצברה ועוד לא שולמה. הקונה משלם אותה למוכר.", "Accrued Interest (60 days): USD 100.00.", "ריבית צבורה על 60 יום: 100 דולר.", "accrued"],
    ["Clean Price", "המחיר בלי הריבית שנצברה. זה המחיר שמפרסמים.", "Clean Price: 98.00.", "מחיר נקי: 98 לכל 100 נקוב.", "accrued"],
    ["Dirty Price", "המחיר כולל הריבית שנצברה. זה מה שמשלמים בפועל.", "Dirty Price: 99.00, including accrued interest of 1.00.", "מחיר מלוכלך 99, כולל ריבית צבורה של 1.", "accrued"],
    ["Yield to Maturity", "הרווח השנתי למי שקונה היום ומחזיק עד הסוף, אם הכול משולם. בדוחות מקצרים: YTM.", "5-year bond. Coupon: 4.00%. Price: 97.00. YTM: 4.68%.", "אג״ח לחמש שנים. הקופון 4%, אבל קונים בזול, ב-97, ולכן התשואה גבוהה ממנו: 4.68%.", "ytm"],
    ["Duration", "כמה המחיר רגיש לריבית. מח״מ 6 פירושו ירידה של בערך 6% אם הריבית תעלה ב-1%.", "Modified Duration: 6.0.", "מח״מ מתוקן: 6.", "duration"],
    ["Investment Grade", "הלווה נחשב בטוח יחסית: דירוג BBB-‎ ומעלה. מקצרים: IG.", "The fund invests only in Investment Grade bonds.", "הקרן משקיעה רק באג״ח בדירוג השקעה.", "assets"],
    ["High Yield", "הלווה מסוכן יותר, ולכן משלם ריבית גבוהה יותר. עדיין אג״ח, ולא מניה. מקצרים: HY.", "Rating: BB. Segment: High Yield.", "דירוג BB, בתחום התשואה הגבוהה.", "assets"],
  ]],
  ["קרנות ומוצרים", [
    ["NAV", "השווי של יחידה אחת בקרן: מה שיש לה, פחות מה שהיא חייבת, חלקי מספר היחידות.", "NAV per unit: EUR 125.40 as of 30/11/2026.", "שווי יחידה 125.40 אירו, נכון ל-30/11/2026.", "assets"],
    ["Money Market", "הלוואות קצרות ובטוחות יחסית. קרן כספית מחזיקה אותן ומשמשת במקום פיקדון.", "USD Money Market Fund, Class I.", "קרן כספית דולרית, מחלקה I. הסיווג, מזומן או אג״ח, תלוי במדיניות המשרד.", "assets"],
    ["Structured Note", "הבטחה של בנק לשלם לפי נוסחה. אם הבנק קורס, הכסף בסכנה.", "Structured Note linked to S&P 500. Barrier: 70%.", "מוצר מובנה שצמוד למדד S&P 500, עם מחסום ב-70% מהמחיר ההתחלתי.", "assets"],
    ["Retrocession", "עמלה שקרן או בנק משלמים למי שהביא את הלקוח. חשוב לדעת אם היא חוזרת ללקוח.", "Retrocessions are credited to the client in full.", "עמלות ההפצה מזוכות ללקוח במלואן.", null],
  ]],
  ["השקעות פרטיות", [
    ["Private Credit", "קרן שמלווה כסף לחברות, מחוץ לבנקים ולבורסה. אי אפשר למכור מיד.", "Asset Class: Private Credit. Liquidity: none before 2031.", "אפיק: אשראי פרטי. אי אפשר לפדות לפני 2031.", "assets"],
    ["Direct Lending", "סוג של אשראי פרטי: הקרן עצמה היא המלווה, ישירות מול החברה.", "Direct Lending Fund II, senior secured loans.", "קרן הלוואות ישירות שנייה, הלוואות בכירות עם ביטחונות.", "assets"],
    ["Limited Partnership", "הצורה המשפטית של רוב הקרנות הפרטיות. המנהל מנהל, והמשקיעים רק שמים כסף. בשם הקרן כותבים L.P.", "Growth Partners IV, a Limited Partnership (L.P.).", "Growth Partners IV, שותפות מוגבלת.", "assets"],
    ["Commitment", "הסכום המקסימלי שהלקוח הבטיח להעביר לקרן. בהתחלה עוד לא עובר כלום.", "Commitment: USD 100,000. Unfunded: USD 70,000.", "התחייבות של 100,000 דולר. 70,000 מתוכם עוד לא נקראו.", "assets"],
    ["Capital Call", "הקרן דורשת עכשיו חלק מההתחייבות. חייבים מזומן מוכן ביום הנקוב. נקרא גם Drawdown.", "Capital Call No. 1: USD 30,000, due 15 December 2026.", "קריאה ראשונה לכסף: 30,000 דולר, לתשלום עד 15/12/2026.", "assets"],
    ["Distribution", "כסף שהקרן מחזירה למשקיעים. הכיוון הפוך מ-Capital Call.", "Distribution: USD 12,000, of which return of capital USD 8,000.", "חלוקה של 12,000 דולר, מתוכם 8,000 הם החזר של הכסף שהושקע.", "assets"],
  ]],
  ["ההתאמה", [
    ["Reconciliation", "להשוות את רשימת הבנק לספרי המשרד, ולהסביר כל הבדל.", "Monthly reconciliation as of 30/11/2026.", "התאמה חודשית, נכון ל-30/11/2026.", "recon"],
    ["Break", "הבדל שעוד אין לו הסבר או תיקון.", "Open breaks: 2. Cash break: USD 15.00.", "שני פערים פתוחים, ואחד מהם של 15 דולר במזומן.", "recon"],
  ]],
  ["נדל״ן, לחזרה מהירה", [
    ["NOI", "מה שנשאר מהשכירות אחרי הוצאות תפעול, ולפני הלוואה ומס.", "NOI: USD 120,000 per year.", "הכנסה תפעולית נקייה של 120,000 דולר בשנה.", null],
    ["CapEx", "הוצאה גדולה שמשפרת את הנכס לשנים, כמו גג חדש.", "CapEx budget: USD 45,000 for a new roof.", "תקציב השקעה של 45,000 דולר לגג חדש.", null],
    ["Rent Roll", "הטבלה של השוכרים: מי, כמה משלם ועד מתי.", "Please attach the current rent roll.", "נא לצרף את רשימת השוכרים העדכנית.", null],
  ]],
];

// [header, Hebrew, what it means]
export const COLUMNS = [
  ["As of / Statement Date", "נכון ל-", "תאריך הדוח. לוודא שהוא זהה בשני הצדדים לפני שמשווים."],
  ["Security / Description", "נייר ערך, תיאור", "שם הנייר. השם מתקצר אחרת בכל בנק, ולכן מתאימים לפי ISIN."],
  ["Quantity / Nominal", "כמות, או ערך נקוב", "במניות זה מספר המניות. באג״ח זה הערך הנקוב."],
  ["Price", "מחיר", "באג״ח באחוזים. בתל אביב באגורות."],
  ["Currency (CCY)", "מטבע", "המטבע שבו הנייר נסחר. ILS הוא שקל, ו-ILA הוא אגורות."],
  ["FX Rate", "שער חליפין", "השער שבו המירו למטבע הדוח."],
  ["Reference Currency", "מטבע הדוח", "המטבע שבו מוצג השווי הכולל."],
  ["Market Value", "שווי שוק", "כמה ההחזקה שווה בתאריך הדוח."],
  ["Average Cost / Cost Price", "עלות ממוצעת ליחידה", "כמה שילמו בממוצע על יחידה אחת."],
  ["Book Cost / Cost Value", "עלות כוללת", "כמה שילמו על כל ההחזקה. פיצול לא משנה אותה."],
  ["Unrealized P/L", "רווח או הפסד על הנייר", "השווי פחות העלות, כל עוד לא מכרו."],
  ["Realized P/L", "רווח או הפסד שמומש", "מה שהרוויחו או הפסידו אחרי מכירה."],
  ["Weight / % of Portfolio", "משקל בתיק", "כמה אחוזים מהתיק נמצאים בנייר הזה."],
  ["Asset Class", "אפיק", "מזומן, אג״ח, מניות וכו׳. הסיווג של הבנק יכול להיות שונה משל המשרד."],
  ["Gross / Net Amount", "ברוטו / נטו", "לפני מס ועמלות, ואחריהם."],
  ["Booking Date", "תאריך רישום", "היום שבו הבנק רשם את השורה."],
  ["Debit / Credit", "חובה / זכות", "בחשבון של הלקוח: Debit הוא כסף שיצא, Credit הוא כסף שנכנס."],
  ["Opening / Closing Balance", "יתרת פתיחה / סגירה", "המזומן בתחילת התקופה ובסופה."],
  ["Pending / Unsettled", "ממתין, טרם סולק", "עסקה שבוצעה ועוד לא נסלקה. מקור קלאסי לפער עיתוי."],
];
// [text, meaning, direction of cash]
export const MOVES = [
  ["Buy / Purchase", "קנייה", "יוצא"], ["Sell / Sale", "מכירה", "נכנס"],
  ["Subscription", "קניית יחידות בקרן", "יוצא"], ["Redemption", "פדיון: מכירת יחידות בקרן, או החזר של אג״ח בסוף חייה", "נכנס"],
  ["Cash Dividend", "דיבידנד במזומן", "נכנס"], ["Interest / Coupon Payment", "תשלום ריבית או קופון", "נכנס"],
  ["Withholding Tax", "ניכוי מס במקור", "יוצא"], ["Custody Fee", "דמי משמרת לבנק", "יוצא"], ["Management Fee", "דמי ניהול", "יוצא"],
  ["Cash Deposit", "הפקדה של הלקוח", "נכנס"], ["Withdrawal", "משיכה של הלקוח", "יוצא"],
  ["Securities Transfer In / Out", "העברת ניירות לתיק או ממנו", "אין, רק ניירות"],
  ["FX Spot", "המרת מטבע במחיר הנוכחי", "מטבע אחד יוצא, אחר נכנס"],
  ["Reversal / Cancellation", "ביטול של רישום קודם. מחפשים את השורה המקורית", "הפוך מהשורה שבוטלה"],
];
