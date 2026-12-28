// Packs skill/investment-operations into public/skill: a ZIP for tools that install skills, and one text file for any chat.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const NAME = "investment-operations", root = new URL("../skill/" + NAME + "/", import.meta.url), out = new URL("../public/skill/", import.meta.url);
const ORDER = ["reconciliation", "events-tax-fx", "bonds", "returns", "classification", "review-and-writing", "terms"].map((x) => `references/${x}.md`);
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !/__pycache__/.test(f.parentPath))
  .map((f) => relative(fileURLToPath(root), join(f.parentPath, f.name)).replaceAll("\\", "/")).sort();
const read = (f) => readFileSync(new URL(f, root), "utf8").replaceAll("\r\n", "\n");

function zip(list) {
  const parts = [], dir = [];
  let at = 0;
  for (const [path, text] of list) {
    const name = Buffer.from(path), raw = Buffer.from(text), data = deflateRawSync(raw), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE((46 << 9) | (12 << 5) | 1, 8); // fixed date
    h.writeUInt32LE(crc32(raw), 10); h.writeUInt32LE(data.length, 14); h.writeUInt32LE(raw.length, 18); h.writeUInt16LE(name.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(at, 10); // normal file permissions
    const local = Buffer.concat([Buffer.from("PK\x03\x04"), h, name, data]);
    dir.push(Buffer.concat([Buffer.from("PK\x01\x02"), Buffer.from([20, 3]), h, tail, name]));
    parts.push(local); at += local.length;
  }
  const d = Buffer.concat(dir), end = Buffer.alloc(18);
  end.writeUInt16LE(list.length, 4); end.writeUInt16LE(list.length, 6); end.writeUInt32LE(d.length, 8); end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, d, Buffer.from("PK\x05\x06"), end]);
}
const body = read("SKILL.md").replace(/^---\n[\s\S]*?\n---\n+/, "");
const one = `אלה ההוראות והידע שלפיהם צריך לעבוד בשיחה הזאת. קרא את כל הקובץ. הקבצים שמוזכרים בו מופיעים כאן בהמשך, כל אחד תחת הכותרת ״קובץ״.\n\n${body}\n${ORDER.map((f) => `\n---\n\n# קובץ: ${f}\n\n${read(f).trim()}\n`).join("")}\n---\n\n# קובץ: scripts/ops.py\n\nאם אפשר להריץ Python, לשמור את הקוד כקובץ ולהשתמש בו. אם לא, להתעלם ממנו ולחשב לפי הנוסחאות.\n\n\`\`\`python\n${read("scripts/ops.py").trim()}\n\`\`\`\n`;
mkdirSync(out, { recursive: true });
writeFileSync(new URL(NAME + ".zip", out), zip(files.map((f) => [`${NAME}/${f}`, read(f)])));
// Gemini refuses a skill that holds a script, so its package has the same knowledge without the code
const plain = read("SKILL.md").replace(/^\| [^|\n]+ \| `scripts\/ops\.py`.*\n/m, "").replace(/^6\. .*$/m, "6. מחשבים שלב אחרי שלב וכותבים כל שלב, כדי שאפשר יהיה לחזור עליו במחשבון.");
if (/ops\.py|scripts\//.test(plain)) throw new Error("the package for Gemini still mentions code");
writeFileSync(new URL(NAME + "-gemini.zip", out), zip(files.filter((f) => f.endsWith(".md")).map((f) => [`${NAME}/${f}`, f === "SKILL.md" ? plain : read(f)])));
writeFileSync(new URL(NAME + ".md", out), "\ufeff" + one); // the mark makes Windows read the Hebrew correctly
console.log(`skill: ${files.length} files, ${one.length} characters in the text version`);
