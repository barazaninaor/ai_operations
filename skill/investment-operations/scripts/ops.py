#!/usr/bin/env python3
"""Investment operations calculations. Python standard library only (openpyxl is needed just for .xlsx files).

  python ops.py recon BANK BOOKS                 compare holdings (csv, tsv or xlsx)
  python ops.py moves BANK BOOKS                 compare cash movements
  python ops.py returns FLOWS --d0 D --v0 X --d1 D --v1 X
                                                 FLOWS columns: date, amount (+ in, - out), before (value just before)
                                                 list external flows only
  python ops.py bond --settle D --maturity D --coupon 6 [--freq 2] [--basis 30/360|act/act|act/365]
                     (--ytm 5 | --clean 98.5) [--face 20000]
  python ops.py settle il|us|eu D [--holidays D,D]
  python ops.py selftest

Dates: 2026-11-30 or 30/11/2026 (day first). Percentages are written as 6 and not 0.06.
The causes are hypotheses made from the numbers. Prove each one from the movements or a bank notice.
"""
import argparse
import csv
import datetime as dt
import math
import re
import sys

FIELDS = {  # the first match wins
    "id": r"^(id|ref|reference|מזהה|אסמכתא)", "isin": r"isin|מספר נייר|security id", "accrued": r"accrued|צבורה",
    "before": r"before|לפני", "qty": r"qty|quantity|nominal|units|shares|כמות|יחידות|נקוב|\bpar\b", "ccy": r"ccy|curr|מטבע",
    "date": r"date|תאריך", "amount": r"amount|סכום", "value": r"value|שווי", "price": r"price|מחיר|שער",
    "name": r"name|security|description|asset|שם|נייר|תיאור",
}


def num(x):
    if x is None or isinstance(x, (int, float)):
        return x
    t = re.sub(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069\s,₪$€£%]", "", str(x)).replace("−", "-").replace("–", "-")
    if re.fullmatch(r"\(.*\)", t):
        t = "-" + t[1:-1]
    try:
        return float(t)
    except ValueError:
        return None


def date(x):
    if isinstance(x, dt.datetime):
        return x.date()
    if x is None or isinstance(x, dt.date):
        return x
    t = str(x).strip()
    m = re.match(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", t)
    if m:
        return dt.date(*map(int, m.groups()))
    m = re.fullmatch(r"(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})", t)
    if not m:
        return None
    d, mo, y = map(int, m.groups())
    return dt.date(y + 2000 if y < 100 else y, mo, d)


def load(path):
    """Rows as dicts with the keys of FIELDS. The header is the first row with two known columns."""
    if str(path).lower().endswith((".xlsx", ".xlsm")):
        import openpyxl
        book = openpyxl.load_workbook(path, data_only=True)
        if len(book.sheetnames) > 1:
            print(f"Note: {path} has sheets {book.sheetnames}. Only the first one is read.", file=sys.stderr)
        rows = [list(r) for r in book.worksheets[0].iter_rows(values_only=True)]
    else:
        text = open(path, encoding="utf-8-sig", newline="").read()
        sep = max("\t;|,", key=lambda s: text.split("\n")[0].count(s))
        rows = list(csv.reader(text.splitlines(), delimiter=sep))
    for i, head in enumerate(rows):
        cols = {}
        for j, h in enumerate(head):
            h = re.sub("value date", "date", str(h or ""), flags=re.I)
            if re.search(r"cost|average|עלות|fx rate|exchange|חליפין|weight|משקל|p/l", h, re.I):
                continue
            k = next((k for k, p in FIELDS.items() if k not in cols and re.search(p, h, re.I)), None)
            if k:
                cols[k] = j
        if len(cols) >= 2:
            break
    else:
        raise SystemExit(f"No header row was found in {path}")
    print(f"{path}: columns {cols}", file=sys.stderr)
    out = []
    for r in rows[i + 1:]:
        if not any(str(c or "").strip() for c in r):
            continue
        o = {k: (r[j] if j < len(r) else None) for k, j in cols.items()}
        for k in o:
            o[k] = date(o[k]) if k == "date" else str(o[k] or "").strip() if k in ("name", "isin", "ccy", "id") else num(o[k])
        out.append(o)
    return out


def near(a, b, tol=0.0005):
    return a is not None and b is not None and abs(a - b) <= tol * max(abs(a), abs(b), 1e-12)


def is_cash(r):
    n = r.get("name") or ""
    return bool(re.search(r"cash|מזומן|יתרת|עו.?ש|current account", n, re.I)) and not re.search(r"fund|etf|קרן", n, re.I)


def is_bond(r):
    n = r.get("name") or ""
    return bool(re.search(r"bond|note\b|t-?bill|treasury|אג.?ח|\d(\.\d+)?%", n, re.I)) and not re.search(r"etf|fund|קרן|structured", n, re.I)


def agorot(r):
    return bool(re.match(r"ila|ilx|אג|agorot|gbx", r.get("ccy") or "", re.I)) or (r.get("ccy") or "").strip() == "GBp"


def value(r):
    if r.get("value") is not None:
        return r["value"]
    q, p = r.get("qty"), r.get("price")
    if q is None:
        return None
    if p is None:
        return q if is_cash(r) else None
    return q * p / (100 if agorot(r) or is_bond(r) else 1)


def ratio(x):
    """A split ratio (new, old), or None."""
    y = x if x >= 1 else 1 / x
    if y < 1.2:
        return None
    n = round(y)
    f = (n, 1) if 2 <= n <= 200 and near(y, n) else next((p for p in ((3, 2), (4, 3), (5, 4), (5, 2), (5, 3)) if near(y, p[0] / p[1])), None)
    return f if not f or x >= 1 else (f[1], f[0])


def diagnose(a, b):
    """(type, cause) for a pair: a from the bank, b from the books. Types: ok, timing, convention, real, check."""
    va, vb = value(a), value(b)
    if is_cash(a):
        if va is None or vb is None:
            return "check", "A cash balance is missing."
        return ("ok", "Same cash balance.") if abs(va - vb) < 0.01 else ("check", "Cash gap: explain it from the movements until nothing is left.")
    x, y = (a.get("isin") or "").upper(), (b.get("isin") or "").upper()
    if x and y and x != y:
        return "real", "Similar name but a different ISIN: another share class, or a security replaced in a corporate action."
    if a.get("ccy") and b.get("ccy") and a["ccy"].upper() != b["ccy"].upper() and not (agorot(a) or agorot(b)):
        return "check", "Different currencies: compare in the original currency first."
    qa, qb, pa, pb = a.get("qty"), b.get("qty"), a.get("price"), b.get("price")
    if not qa or not qb or not pa or not pb or not va or not vb:
        return "check", "A quantity, price or value is missing or zero."
    same_q, same_p, same_v, rp = near(qa, qb, 1e-6), near(pa, pb), near(va, vb), pa / pb
    if same_q and same_p and same_v:
        return "ok", "Same quantity, price and value."
    if same_q and (near(rp, 100, 0.002) or near(rp, 0.01, 0.002)):
        return ("convention", "Agorot against shekels, same value.") if same_v else ("real", "Price unit differs by 100 and so does the value: one side did not divide by 100.")
    s = ratio(qa / qb)
    if s and near(qa / qb * rp, 1, 0.02):
        return "real", f"Split {s[0]}:{s[1]} that only one side booked. Total cost does not change."
    if same_q and same_p:
        r = va / vb
        if a.get("accrued") and near(va - vb, a["accrued"], 0.002):
            return "convention", "The gap equals the accrued interest that only the bank includes."
        if near(r, 100, 0.002) or near(r, 0.01, 0.002):
            return "real", "Value differs by 100: one side did not divide by 100."
        if abs(r - 1) < 0.1:
            return ("convention", "Probably accrued interest in one value only. Calculate it and compare.") if is_bond(a) else ("real", f"Probably another FX rate. Implied rates: bank {va / qa / pa:.4f}, books {vb / qb / pb:.4f}.")
        return "check", "Same quantity and price but a very different value."
    if same_q:
        if (is_bond(a) or is_bond(b)) and abs(pa - pb) < 6:
            return "convention", f"Probably dirty against clean price ({pa - pb:+.4f} points). Calculate accrued interest and compare."
        return "real", f"Same quantity, price differs by {(rp - 1) * 100:.2f}%: a stale price or another valuation date, or a spin-off if a new security appeared."
    if s and same_p and s in ((2, 1), (1, 2)):
        return "check", "Double quantity at the same price: a duplicate booking, or a split with an old price."
    return "timing", f"Gap of {abs(qa - qb):,.4g} units: look for a trade near the report date. Timing only if it settles after that date."


def reconcile(bank, books):
    left, out, rest = list(books), [], []

    def words(r):
        return {w for w in re.sub(r"[^\w ]|_", " ", (r.get("name") or "").lower()).split() if len(w) > 1}

    def pair(a, b, how):
        left.remove(b)
        out.append((a, b, how, *diagnose(a, b)))

    for a in bank:
        b = next((b for b in left if a.get("isin") and (b.get("isin") or "").upper() == a["isin"].upper()), None)
        pair(a, b, "isin") if b else rest.append(a)
    for a in rest:
        def score(b):
            x, y = words(a), words(b)
            if not x or not y or is_cash(a) != is_cash(b) or (is_cash(a) and a.get("ccy") and b.get("ccy") and a["ccy"] != b["ccy"]):
                return 0
            return len(x & y) / min(len(x), len(y))
        b = max(left, key=score, default=None)
        if b is not None and score(b) >= 0.6:
            pair(a, b, "name")
        else:
            out.append((a, None, "", "check", "Only at the bank: an unbooked purchase, a new security from a corporate action, or another ISIN."))
    out += [(None, b, "", "check", "Only in the books: an unsettled or failed purchase, or an unbooked sale or merger.") for b in left]
    return out


def match_moves(bank, books, max_days=5):
    A, B, out = list(bank), list(books), []

    def days(a, b):
        return abs((a["date"] - b["date"]).days) if a.get("date") and b.get("date") else 0

    def pull(test, kind, cause):
        for a in list(A):
            c = [b for b in B if (not a.get("ccy") or not b.get("ccy") or a["ccy"] == b["ccy"]) and test(a, b)]
            if c:
                b = min(c, key=lambda b: days(a, b))
                A[:] = [x for x in A if x is not a]
                B[:] = [x for x in B if x is not b]
                k = "timing" if kind == "ok" and days(a, b) else kind
                out.append((a, b, k, f"Same amount, {days(a, b)} days apart." if k == "timing" else cause(a, b)))

    pull(lambda a, b: abs(a["amount"] - b["amount"]) < 0.005 and days(a, b) <= max_days, "ok", lambda a, b: "Same amount and date.")
    for side, whole, name in ((A, bank, "bank"), (B, books, "books")):
        for r in list(side):
            if any(o is not r and abs(o["amount"] - r["amount"]) < 0.005 and days(o, r) == 0 and o.get("ccy") == r.get("ccy") for o in whole):
                side[:] = [x for x in side if x is not r]
                out.append((r if name == "bank" else None, r if name == "books" else None, "real", f"Possible duplicate in the {name}: same amount and day twice."))
    rates = (0.25, 0.3, 0.15, 0.1, 0.2, 0.35, 0.26375)

    def tax(a, b):
        return next((w for w in rates if a["amount"] > 0 and b["amount"] > 0 and near(a["amount"] / b["amount"], 1 - w, 0.0015)), None)

    pull(lambda a, b: tax(a, b) and days(a, b) <= 10, "real", lambda a, b: f"Withholding tax of {tax(a, b) * 100:g}%: the bank shows net and the books gross. Tax {b['amount'] - a['amount']:,.2f}.")
    pull(lambda a, b: a["amount"] and abs(a["amount"] + b["amount"]) < 0.005 and days(a, b) <= max_days, "real", lambda a, b: "Same amount with the opposite sign.")
    pull(lambda a, b: a["amount"] * b["amount"] > 0 and days(a, b) <= max_days and abs(a["amount"] / b["amount"] - 1) < 0.04, "real", lambda a, b: "Close amounts: another FX rate, or a fee.")
    out += [(a, None, "check", "Only at the bank: a fee, interest or an unbooked instruction.") for a in A]
    out += [(None, b, "check", "Only in the books: timing if it settles after the report date, otherwise ask the bank.") for b in B]
    return out


def returns(d0, v0, d1, v1, flows):
    """flows: [(date, amount, value just before or None)], external only. Fractions are returned."""
    T, byday = (d1 - d0).days, {}
    for d, amount, before in sorted(flows, key=lambda f: f[0]):
        if not d0 <= d <= d1:
            raise ValueError(f"A flow on {d} is outside the period")
        o = byday.get(d, (0, None))
        byday[d] = (o[0] + amount, o[1] if o[1] is not None else before)
    F = [(d, a, b) for d, (a, b) in byday.items()]
    net = sum(a for _, a, _ in F)
    gain = v1 - v0 - net
    dietz = gain / (v0 + sum(a * (d1 - d).days / T for d, a, _ in F))
    twr, steps = None, []
    if all(b is not None for _, _, b in F):
        g, start = 1, v0
        for d, a, b in F + [(d1, 0, v1)]:
            steps.append((d, start, b, b / start - 1))
            g *= b / start
            start = b + a
        twr = g - 1
    cf = [(d0, -v0)] + [(d, -a) for d, a, _ in F] + [(d1, v1)]

    def npv(r):
        return sum(c / (1 + r) ** ((d - d0).days / 365) for d, c in cf)
    lo, hi = -0.9999, 0.1
    while npv(lo) * npv(hi) > 0 and hi < 1e6:
        hi = hi * 2 + 0.1
    irr = None
    if npv(lo) * npv(hi) <= 0:
        for _ in range(200):
            m = (lo + hi) / 2
            lo, hi = (lo, m) if npv(lo) * npv(m) <= 0 else (m, hi)
        irr = (lo + hi) / 2
    return {"twr": twr, "steps": steps, "dietz": dietz, "xirr_annual": irr, "mwr_period": None if irr is None else (1 + irr) ** (T / 365) - 1, "gain": gain, "days": T}


def add_months(d, n):
    y, m = divmod(d.year * 12 + d.month - 1 + n, 12)
    last = (dt.date(y + (m == 11), (m + 1) % 12 + 1, 1) - dt.timedelta(1)).day
    return dt.date(y, m + 1, min(d.day, last))


def days360(a, b):
    d1 = min(a.day, 30)
    d2 = 30 if b.day == 31 and d1 == 30 else b.day
    return (b.year - a.year) * 360 + (b.month - a.month) * 30 + d2 - d1


def bond(settle, maturity, coupon, freq=2, basis="30/360", ytm=None, clean=None):
    """coupon and ytm are fractions, prices are per 100. freq 0 is a zero coupon bond."""
    if maturity <= settle:
        raise ValueError("Maturity must be after settlement")
    f, dates, k, d = freq or 1, [], 0, maturity
    while d > settle:
        dates.insert(0, d)
        k += 1
        d = add_months(maturity, -12 // f * k)
    c = coupon * 100 / f if freq else 0
    passed = days360(d, settle) if basis == "30/360" else (settle - d).days
    period = 360 / f if basis == "30/360" else (dates[0] - d).days
    accrued = 0 if not freq else coupon * 100 * passed / 365 if basis == "act/365" else c * passed / period
    flows = [(i + 1 - passed / period, c + (100 if i == len(dates) - 1 else 0)) for i in range(len(dates))]

    def price(y):
        return sum(a / (1 + y / f) ** n for n, a in flows)
    if ytm is None:
        if clean is None:
            raise ValueError("Give ytm or clean")
        lo, hi = -0.5, 2.0
        for _ in range(200):
            m = (lo + hi) / 2
            lo, hi = (m, hi) if price(m) > clean + accrued else (lo, m)
        ytm = (lo + hi) / 2
    dirty = price(ytm)
    mac = sum(n / f * a / (1 + ytm / f) ** n for n, a in flows) / dirty
    return {"last_coupon": d, "next_coupon": dates[0], "days": passed, "accrued": accrued, "clean": dirty - accrued, "dirty": dirty, "ytm": ytm, "macaulay": mac, "modified": mac / (1 + ytm / f)}


def settlement(market, trade, holidays=()):
    """Cycles checked in December 2026. Monday is 0. Tel Aviv trades Monday to Friday and also settles on Sunday."""
    lag = 1 if market in ("il", "us") or trade >= dt.date(2027, 10, 11) else 2
    good = (6, 0, 1, 2, 3, 4) if market == "il" else range(5)
    if trade.weekday() > 4 or trade in holidays:
        raise ValueError("The market is closed on the trade date")
    d = trade
    while lag:
        d += dt.timedelta(1)
        lag -= d.weekday() in good and d not in holidays
    return d


def selftest():
    D, ok = date, lambda a, b, t=1e-6: math.isclose(a, b, abs_tol=t)
    b = bond(D("30/11/2026"), D("15/09/2030"), 0.06, 2, ytm=0.06)
    assert b["days"] == 75 and ok(b["accrued"], 1.25)
    b = bond(D("1/12/2026"), D("1/12/2029"), 0.05, 1, ytm=0.05)
    assert ok(b["macaulay"], 2.8594, 1e-3) and ok(b["modified"], 2.7232, 1e-3)
    assert ok(bond(D("1/12/2026"), D("1/12/2029"), 0.05, 1, clean=94.7514)["ytm"], 0.07, 1e-5)
    r = returns(D("31/12/2025"), 5e6, D("30/09/2026"), 4605000, [(D("20/02/2026"), -1e6, 5150000), (D("12/05/2026"), 250000, 4240000), (D("01/07/2026"), -80000, 4520000)])
    assert ok(r["twr"], 0.0987, 1e-4)
    assert settlement("us", D("29/09/2026")) == D("30/09/2026") and settlement("eu", D("29/09/2026")) == D("01/10/2026")
    assert settlement("il", D("30/10/2026")) == D("01/11/2026")
    assert diagnose({"name": "X", "qty": 900, "price": 120}, {"name": "X", "qty": 300, "price": 360})[0] == "real"
    print("All checks passed")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    for n in ("recon", "moves"):
        q = s.add_parser(n)
        q.add_argument("bank")
        q.add_argument("books")
    q = s.add_parser("returns")
    q.add_argument("flows")
    for k in ("d0", "v0", "d1", "v1"):
        q.add_argument("--" + k, required=True)
    q = s.add_parser("bond")
    for k in ("settle", "maturity", "coupon"):
        q.add_argument("--" + k, required=True)
    q.add_argument("--freq", type=int, default=2, choices=(0, 1, 2, 4, 12))
    q.add_argument("--basis", default="30/360", choices=("30/360", "act/act", "act/365"))
    for k in ("ytm", "clean", "face"):
        q.add_argument("--" + k)
    q = s.add_parser("settle")
    q.add_argument("market", choices=("il", "us", "eu"))
    q.add_argument("trade")
    q.add_argument("--holidays", default="")
    s.add_parser("selftest")
    a = p.parse_args()
    show = lambda x: "-" if x is None else f"{x:,.2f}"
    if a.cmd == "selftest":
        return selftest()
    if a.cmd == "settle":
        return print(settlement(a.market, date(a.trade), [date(h) for h in a.holidays.split(",") if h]))
    if a.cmd == "bond":
        pc = lambda x: None if x is None else num(x) / 100
        r = bond(date(a.settle), date(a.maturity), pc(a.coupon), a.freq, a.basis, pc(a.ytm), num(a.clean))
        for k, v in r.items():
            print(f"{k}: {v * 100:.4f}%" if k == "ytm" else f"{k}: {v:.4f}" if isinstance(v, float) else f"{k}: {v}")
        if a.face:
            print(f"accrued in money: {num(a.face) * r['accrued'] / 100:,.2f}\nto pay (dirty): {num(a.face) * r['dirty'] / 100:,.2f}")
        return
    if a.cmd == "returns":
        r = returns(date(a.d0), num(a.v0), date(a.d1), num(a.v1), [(f["date"], f["amount"], f.get("before")) for f in load(a.flows)])
        for d, x, y, z in r["steps"]:
            print(f"until {d}: {x:,.2f} -> {y:,.2f} = {z * 100:.4f}%")
        for k in ("twr", "mwr_period", "xirr_annual", "dietz"):
            print(f"{k}: " + ("cannot be calculated" if r[k] is None else f"{r[k] * 100:.4f}%"))
        return print(f"gain: {r['gain']:,.2f} in {r['days']} days")
    bank, books = load(a.bank), load(a.books)
    print(f"Rows: bank {len(bank)}, books {len(books)}")
    if a.cmd == "recon":
        for x, y, how, kind, why in reconcile(bank, books):
            r = x or y
            print(f"[{kind}] {r.get('name')} | qty {show((x or {}).get('qty'))} / {show((y or {}).get('qty'))} | value {show(value(x) if x else None)} / {show(value(y) if y else None)}{' | matched by name' if how == 'name' and not is_cash(r) else ''}\n    {why}")
    else:
        for x, y, kind, why in match_moves(bank, books):
            r = x or y
            print(f"[{kind}] {r.get('date')} {r.get('name')} | {show((x or {}).get('amount'))} / {show((y or {}).get('amount'))}\n    {why}")
        for c in sorted({r.get("ccy") or "" for r in bank + books}):
            gap = sum(r["amount"] for r in bank if (r.get("ccy") or "") == c) - sum(r["amount"] for r in books if (r.get("ccy") or "") == c)
            print(f"Total {c}, bank less books: {gap:,.2f}")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    main()
