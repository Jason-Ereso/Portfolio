"""Build a resume .txt/.docx/.pdf from a JSON file using Microsoft Word (pywin32).

Usage:  python resume-build/build_resume.py content/resume.creative.json public/resume/Jason_Ereso_Video_Editor_Resume --public
        --public leaves out content/resume.private.json (phone) for the copy served on the website.
"""
import json
import os
import sys
import win32com.client as win32

args = [a for a in sys.argv[1:] if not a.startswith("--")]
PUBLIC = "--public" in sys.argv
DATA = json.load(open(args[0], encoding="utf-8"))
BASE = os.path.abspath(args[1])
# Private extras (phone) live in a gitignored file next to the data and are left out with --public.
PRIVATE = os.path.join(os.path.dirname(os.path.abspath(args[0])), "resume.private.json")
if not PUBLIC and os.path.exists(PRIVATE):
    DATA["contact"][1:1] = json.load(open(PRIVATE, encoding="utf-8"))["extraContact"]

FONT, BODY, NAME, HEAD, TECH = "Calibri", 10.5, 16, 11.5, 9.5
MARGIN = 0.6 * 72
TEXT_WIDTH = 8.5 * 72 - 2 * MARGIN  # Letter width minus margins
WD_ALIGN_LEFT, WD_ALIGN_CENTER, WD_TAB_RIGHT = 0, 1, 2
WD_BORDER_BOTTOM, WD_PAPER_LETTER = -3, 2


# ---------- plain text ----------
def build_text(d):
    out = [d["name"], " | ".join(d["contact"]), "", "PROFESSIONAL SUMMARY", d["summary"], "",
           "SKILLS & TOOLS"]
    out += [f"{k}: {v}" for k, v in d["skills"]]
    out += ["", "WORK EXPERIENCE"]
    for e in d["experience"]:
        loc = f" | {e['location']}" if e["location"] else ""
        out += [f"{e['title']} | {e['company']}{loc} | {e['dates']}"]
        out += [f"- {b}" for b in e["bullets"]]
        if e["tech"]:
            out.append(f"Technologies: {e['tech']}")
        out.append("")
    out.append(d.get("projectsHeading", "PROJECTS"))
    for p in d["projects"]:
        out += [f"{p['title']} | {p['context']} | {p['dates']}"]
        out += [f"- {b}" for b in p["bullets"]]
        if p["tech"]:
            out.append(f"Technologies: {p['tech']}")
        out.append("")
    out.append("EDUCATION")
    for ed in d["education"]:
        out += [ed["degree"], f"{ed['school']} | {ed['dates']}"]
    out += ["", "CERTIFICATIONS"] if d["certifications"] else []
    out += [f"- {c}" + (f" | {dt}" if dt else "") for c, dt in d["certifications"]]
    return "\n".join(out) + "\n"


# ---------- Word document ----------
class Doc:
    """Writes paragraphs at the Selection, resetting formatting each time so nothing leaks."""

    def __init__(self, word):
        self.word = word
        self.doc = word.Documents.Add()
        ps = self.doc.PageSetup
        ps.PaperSize = WD_PAPER_LETTER
        for side in ("LeftMargin", "RightMargin"):
            setattr(ps, side, MARGIN)
        ps.TopMargin = ps.BottomMargin = 0.5 * 72
        st = self.doc.Styles(-1)  # Normal
        st.Font.Name, st.Font.Size, st.Font.Color = FONT, BODY, 0
        pf = st.ParagraphFormat
        pf.SpaceBefore, pf.SpaceAfter, pf.LineSpacingRule, pf.LineSpacing = 0, 0, 4, 12.5  # exactly 12.5pt
        self.sel = word.Selection
        self.tmpl = word.ListGalleries(1).ListTemplates(1)  # bullet gallery
        self.first = True

    def para(self, runs, align=WD_ALIGN_LEFT, before=0, after=0, tab=False, border=False, bullet=False):
        s = self.sel
        if not self.first:
            s.TypeParagraph()
        self.first = False
        # reset paragraph formatting inherited from the previous paragraph
        s.Range.ListFormat.RemoveNumbers()
        pf = s.ParagraphFormat
        pf.Borders(WD_BORDER_BOTTOM).LineStyle = 0
        pf.LeftIndent, pf.FirstLineIndent = 0, 0
        pf.TabStops.ClearAll()
        pf.Alignment, pf.SpaceBefore, pf.SpaceAfter = align, before, after
        if tab:
            pf.TabStops.Add(TEXT_WIDTH, WD_TAB_RIGHT)
        for text, fmt in runs:
            f = s.Font
            f.Name, f.Size, f.Color = FONT, fmt.get("size", BODY), fmt.get("color", 0)
            f.Bold, f.Italic = fmt.get("bold", False), fmt.get("italic", False)
            s.TypeText(text)
        if border:
            b = s.ParagraphFormat.Borders(WD_BORDER_BOTTOM)
            b.LineStyle, b.LineWidth = 1, 6
        if bullet:
            s.Range.ListFormat.ApplyListTemplate(self.tmpl, False)
            s.ParagraphFormat.LeftIndent, s.ParagraphFormat.FirstLineIndent = 14, -10

    def heading(self, text):
        self.para([(text, {"bold": True, "size": HEAD})], before=6, after=3, border=True)

    def bullet(self, text):
        self.para([(text, {})], before=1, after=1, bullet=True)

    def finish(self):
        # clickable but plain-looking links
        for text, url in DATA["links"].items():
            r = self.doc.Content
            if r.Find.Execute(text):
                self.doc.Hyperlinks.Add(r, url)
                r.Font.Color, r.Font.Underline = 0, 0


def header_line(d, title, org, loc, dates):
    org_txt = f",  {org}" + (f"  –  {loc}" if loc else "")
    d.para([(title, {"bold": True}), (org_txt, {}), ("\t" + dates, {})], before=4, tab=True)


def tech_line(d, tech):
    if tech:
        d.para([("Technologies: ", {"bold": True, "italic": True, "size": TECH, "color": 0x505050}),
                (tech, {"italic": True, "size": TECH, "color": 0x505050})], before=1, after=1)


def build_docx(word, data):
    d = Doc(word)
    d.para([(data["name"], {"bold": True, "size": NAME})], align=WD_ALIGN_CENTER)
    d.para([("  |  ".join(data["contact"]), {})], align=WD_ALIGN_CENTER, after=2)

    d.heading("PROFESSIONAL SUMMARY")
    d.para([(data["summary"], {})])

    d.heading("SKILLS & TOOLS")
    for k, v in data["skills"]:
        d.para([(f"{k}: ", {"bold": True}), (v, {})], after=1)

    d.heading("WORK EXPERIENCE")
    for e in data["experience"]:
        header_line(d, e["title"], e["company"], e["location"], e["dates"])
        for b in e["bullets"]:
            d.bullet(b)
        tech_line(d, e["tech"])

    d.heading(data.get("projectsHeading", "PROJECTS"))
    for p in data["projects"]:
        header_line(d, p["title"], p["context"], "", p["dates"])
        for b in p["bullets"]:
            d.bullet(b)
        tech_line(d, p["tech"])

    d.heading("EDUCATION")
    for ed in data["education"]:
        d.para([(ed["degree"], {"bold": True}), ("\t" + ed["dates"], {})], tab=True)
        d.para([(ed["school"], {})])

    if data["certifications"]:
        d.heading("CERTIFICATIONS")
    for c, dt in data["certifications"]:
        d.para([(c, {}), ("\t" + dt, {})], tab=True, after=1)

    d.finish()
    return d.doc


def main():
    with open(BASE + ".txt", "w", encoding="utf-8") as f:
        f.write(build_text(DATA))
    word = win32.DispatchEx("Word.Application")
    word.Visible = False
    try:
        doc = build_docx(word, DATA)
        doc.SaveAs2(BASE + ".docx", FileFormat=16)
        doc.SaveAs2(BASE + ".pdf", FileFormat=17)
        print("pages:", doc.ComputeStatistics(2))
        doc.Close(False)
    finally:
        word.Quit()
    print("wrote", BASE + ".{txt,docx,pdf}")


if __name__ == "__main__":
    main()
