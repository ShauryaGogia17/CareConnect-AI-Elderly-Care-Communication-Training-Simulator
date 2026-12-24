"""Render PROJECT_NOTE.md to a single-page PDF. Requires reportlab."""
from pathlib import Path
import re
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

root = Path(__file__).resolve().parents[1]
target = root / "output" / "pdf" / "project-note.pdf"
target.parent.mkdir(parents=True, exist_ok=True)
purple = colors.HexColor("#503587")
ink = colors.HexColor("#292437")
muted = colors.HexColor("#625b6c")
styles = {
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=28, leading=32, textColor=purple, spaceAfter=2),
    "sub": ParagraphStyle("sub", fontName="Helvetica", fontSize=12, leading=16, textColor=muted, spaceAfter=15),
    "heading": ParagraphStyle("heading", fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=purple, spaceBefore=8, spaceAfter=3),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=10.5, leading=14.2, textColor=ink, alignment=TA_LEFT, spaceAfter=5),
    "source": ParagraphStyle("source", fontName="Helvetica", fontSize=9, leading=12, textColor=muted, spaceBefore=9),
}
story = []

def inline_markup(text):
    pattern = re.compile(r"(\*\*.+?\*\*|\[[^\]]+\]\(https?://[^)]+\))")
    parts = pattern.split(text)
    rendered = []
    for part in parts:
        if part.startswith("**") and part.endswith("**"):
            rendered.append(f"<b>{escape(part[2:-2])}</b>")
        elif part.startswith("[") and "](" in part and part.endswith(")"):
            label, url = part[1:].split("](", 1)
            rendered.append(f'<link href="{escape(url[:-1])}" color="#503587">{escape(label)}</link>')
        else:
            rendered.append(escape(part))
    return "".join(rendered)

for block in (root / "PROJECT_NOTE.md").read_text().strip().split("\n\n"):
    lines = block.splitlines()
    for line in lines:
        if line.startswith("### "):
            story.append(Paragraph(escape(line[4:]), styles["heading"]))
        elif line.startswith("## "):
            story.append(Paragraph(escape(line[3:]), styles["sub"]))
        elif line.startswith("# "):
            story.append(Paragraph(escape(line[2:]), styles["title"]))
    body = " ".join(line for line in lines if not line.startswith("#"))
    if body.startswith("Source for pricing:"):
        url = "https://console.groq.com/docs/model/openai/gpt-oss-120b"
        story.append(Paragraph(f'Pricing source  <link href="{url}" color="#503587">Groq GPT OSS 120B model documentation</link>', styles["source"]))
    elif body:
        story.append(Paragraph(inline_markup(body), styles["body"]))

def footer(canvas, doc):
    canvas.setStrokeColor(colors.HexColor("#ded7ec"))
    canvas.line(42, 33, A4[0] - 42, 33)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(muted)
    canvas.drawString(42, 21, "CareConnect AI | Internship project note")
    canvas.drawRightString(A4[0] - 42, 21, str(doc.page))

doc = SimpleDocTemplate(str(target), pagesize=A4, leftMargin=42, rightMargin=42,
                        topMargin=36, bottomMargin=42, title="CareConnect AI Project Note")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
