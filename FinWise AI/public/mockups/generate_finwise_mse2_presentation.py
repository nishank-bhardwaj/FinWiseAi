from __future__ import annotations

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt


WORKSPACE = Path(__file__).resolve().parents[2]
SOURCE_DECK = WORKSPACE.parent / "FinWise_MSE2_ppt.pptx"
OUTPUT_DECK = Path(__file__).resolve().parent / "FinWise_MSE2_Presentation.pptx"

PALETTE = {
    "F6F9FA": "F8FAFC",
    "198466": "1E3A8A",
    "4A9D80": "2563EB",
    "1E8B8F": "059669",
    "EBF3F4": "EFF6FF",
    "DAEDE5": "DBEAFE",
    "E0F1EA": "D1FAE5",
    "F1F8F6": "F8FAFC",
    "BED3D3": "CBD5E1",
    "AE7D22": "B45309",
    "367DA4": "2563EB",
    "182B36": "0F172A",
    "5B6F77": "475569",
}


def rgb_hex(color) -> str | None:
    try:
        return str(color.rgb).upper()
    except (AttributeError, TypeError, ValueError):
        return None


def recolor(color) -> None:
    old = rgb_hex(color)
    if old in PALETTE:
        color.rgb = RGBColor.from_string(PALETTE[old])


def recolor_deck(presentation: Presentation) -> None:
    for slide in presentation.slides:
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = RGBColor.from_string("F8FAFC")
        for shape in slide.shapes:
            try:
                if shape.fill.type is not None:
                    recolor(shape.fill.fore_color)
            except (AttributeError, TypeError, ValueError):
                pass
            try:
                if shape.line.color.type is not None:
                    recolor(shape.line.color)
            except (AttributeError, TypeError, ValueError):
                pass
            if not getattr(shape, "has_text_frame", False):
                continue
            for paragraph in shape.text_frame.paragraphs:
                for run in paragraph.runs:
                    try:
                        if run.font.color.type is not None:
                            recolor(run.font.color)
                    except (AttributeError, TypeError, ValueError):
                        pass


def find_textbox(slide, name: str):
    for shape in slide.shapes:
        if shape.name == name and shape.has_text_frame:
            return shape
    raise KeyError(f"Text box {name!r} was not found.")


def set_text(
    slide,
    name: str,
    text: str,
    *,
    font_pt: float | None = None,
    color: str | None = None,
    align=None,
    vertical_anchor=None,
    bold: bool | None = None,
) -> None:
    shape = find_textbox(slide, name)
    frame = shape.text_frame
    old_paragraph = frame.paragraphs[0] if frame.paragraphs else None
    old_run = next(
        (run for paragraph in frame.paragraphs for run in paragraph.runs if run.text.strip()),
        None,
    )
    old_font = old_run.font if old_run is not None else None
    font_name = old_font.name if old_font and old_font.name else "Arial"
    old_size = old_font.size.pt if old_font and old_font.size else 12
    old_bold = old_font.bold if old_font else False
    old_italic = old_font.italic if old_font else False
    old_color = rgb_hex(old_font.color) if old_font else None
    old_alignment = old_paragraph.alignment if old_paragraph is not None else None
    old_anchor = frame.vertical_anchor
    frame.clear()
    paragraph = frame.paragraphs[0]
    paragraph.alignment = align if align is not None else old_alignment
    run = paragraph.add_run()
    run.text = text
    run.font.name = font_name
    run.font.size = Pt(font_pt if font_pt is not None else old_size)
    run.font.bold = bold if bold is not None else old_bold
    run.font.italic = old_italic
    chosen_color = color or old_color
    if chosen_color:
        run.font.color.rgb = RGBColor.from_string(chosen_color)
    frame.vertical_anchor = vertical_anchor if vertical_anchor is not None else old_anchor
    frame.word_wrap = True


def add_card_shadow(shape) -> None:
    if shape.shape_type != MSO_SHAPE_TYPE.AUTO_SHAPE:
        return
    try:
        if rgb_hex(shape.fill.fore_color) != "FFFFFF":
            return
    except (AttributeError, TypeError, ValueError):
        return
    sp_pr = shape._element.spPr
    effect_list = sp_pr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}effectLst")
    if effect_list is not None:
        return
    effect_list = OxmlElement("a:effectLst")
    shadow = OxmlElement("a:outerShdw")
    shadow.set("blurRad", "38100")
    shadow.set("dist", "19050")
    shadow.set("dir", "5400000")
    shadow.set("algn", "ctr")
    shadow.set("rotWithShape", "0")
    shadow_color = OxmlElement("a:srgbClr")
    shadow_color.set("val", "94A3B8")
    alpha = OxmlElement("a:alpha")
    alpha.set("val", "14000")
    shadow_color.append(alpha)
    shadow.append(shadow_color)
    effect_list.append(shadow)
    sp_pr.append(effect_list)


def update_slide(presentation: Presentation, slide_number: int, updates: dict[str, tuple]) -> None:
    slide = presentation.slides[slide_number - 1]
    for name, spec in updates.items():
        text, *options = spec
        set_text(slide, name, text, **(options[0] if options else {}))


def set_position(slide, name: str, *, y: float, height: float | None = None) -> None:
    shape = find_textbox(slide, name)
    shape.top = Inches(y)
    if height is not None:
        shape.height = Inches(height)


def add_textbox(slide, name: str, x: float, y: float, w: float, h: float, text: str,
                *, size: float, color: str = "475569", bold: bool = False) -> None:
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    shape.name = name
    shape.text_frame.clear()
    shape.text_frame.word_wrap = True
    shape.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    paragraph = shape.text_frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = text
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = RGBColor.from_string(color)


def apply_content(presentation: Presentation) -> None:
    updates = {
        1: {
            "TextBox 4": ("MSE-2 PROJECT PRESENTATION", {"font_pt": 12}),
            "TextBox 5": ("FinWise AI", {"font_pt": 42}),
            "TextBox 6": ("AI-Powered Financial Decision-Support Application", {"font_pt": 22}),
            "TextBox 7": (
                "Explore how everyday money choices may affect future cash flow, commitments and goals.",
                {"font_pt": 17},
            ),
            "TextBox 10": ("Simulations", {"font_pt": 10}),
            "TextBox 13": ("Cash flow", {"font_pt": 10}),
            "TextBox 16": ("Compare", {"font_pt": 10}),
            "TextBox 19": ("AI insights", {"font_pt": 10}),
            "TextBox 21": ("FinWise demo profile", {"font_pt": 16}),
            "TextBox 22": ("DEFAULT MONTHLY BASELINE", {"font_pt": 9}),
            "TextBox 24": ("Baseline surplus", {"font_pt": 9}),
            "TextBox 25": ("₹ 13,657", {"font_pt": 17.5}),
            "TextBox 26": ("Income", {"font_pt": 10}),
            "TextBox 27": ("₹ 34,000", {"font_pt": 10}),
            "TextBox 28": ("Baseline costs", {"font_pt": 10}),
            "TextBox 29": ("₹ 20,343", {"font_pt": 10}),
            "TextBox 30": ("Savings target", {"font_pt": 10}),
            "TextBox 31": ("₹ 7,500", {"font_pt": 10}),
            "TextBox 33": ("Explore a purchase scenario", {"font_pt": 11}),
            "TextBox 34": (
                "AI Fundamentals & Python Programming  •  Assessment: MSE-2  •  Date: [Enter Date]",
                {"font_pt": 10},
            ),
            "TextBox 35": ("FINWISE  /  01", {"font_pt": 9}),
            "TextBox 37": (
                "TEAM MEMBERS  •  [Student 1 - Roll No.]  •  [Student 2 - Roll No.]\n"
                "[Student 3 - Roll No.]  •  [Student 4 - Roll No.]",
                {"font_pt": 9},
            ),
        },
        2: {
            "TextBox 5": ("Problem Identification", {"font_pt": 28}),
            "TextBox 6": (
                "Students and young adults often cannot see how everyday choices affect future cash flow.",
                {"font_pt": 15},
            ),
            "TextBox 12": ("Impulse purchases", {"font_pt": 14}),
            "TextBox 13": ("Immediate spending can crowd out savings and planned goals.", {"font_pt": 12}),
            "TextBox 16": ("Hidden subscription drain", {"font_pt": 13}),
            "TextBox 17": ("Small recurring charges are easy to miss and add up each month.", {"font_pt": 12}),
            "TextBox 20": ("EMI & debt commitments", {"font_pt": 14}),
            "TextBox 21": ("Installments reduce future flexibility and available cash.", {"font_pt": 12}),
            "TextBox 23": ("FIVE COMMON FINANCIAL CHALLENGES", {"font_pt": 15}),
            "TextBox 24": ("“Can I afford this without compromising my goals?”", {"font_pt": 25}),
            "TextBox 26": ("Fragmented financial data", {"font_pt": 11}),
            "TextBox 27": ("Money details live in separate places.", {"font_pt": 10}),
            "TextBox 29": ("Future cash-flow uncertainty", {"font_pt": 10}),
            "TextBox 30": ("Repayment impact is hard to picture.", {"font_pt": 10}),
            "TextBox 32": ("Explore options", {"font_pt": 12}),
            "TextBox 33": ("Compare before committing.", {"font_pt": 10}),
        },
        3: {
            "TextBox 5": ("Proposed Solution", {"font_pt": 28}),
            "TextBox 6": (
                "A decision-support flow combines deterministic financial calculations with understandable AI explanations.",
                {"font_pt": 15},
            ),
            "TextBox 13": ("Profile baseline", {"font_pt": 13}),
            "TextBox 14": ("Income, costs, commitments and goals", {"font_pt": 11}),
            "TextBox 19": ("Calculate", {"font_pt": 14}),
            "TextBox 20": ("TypeScript cash flow and EMI formulas", {"font_pt": 11}),
            "TextBox 25": ("Simulate", {"font_pt": 14}),
            "TextBox 26": ("Project 12 months and compare scenarios", {"font_pt": 11}),
            "TextBox 31": ("Explain", {"font_pt": 14}),
            "TextBox 32": ("Gemini summarizes calculated trade-offs", {"font_pt": 11}),
            "TextBox 35": ("Novelty", {"font_pt": 14}),
            "TextBox 36": ("Pairs deterministic simulations with AI explanations.", {"font_pt": 11}),
            "TextBox 39": ("Feasibility", {"font_pt": 14}),
            "TextBox 40": ("Uses the implemented TypeScript, Express and Firebase stack.", {"font_pt": 11}),
            "TextBox 43": ("Impact", {"font_pt": 14}),
            "TextBox 44": ("Helps users reason before committing money.", {"font_pt": 11}),
        },
        4: {
            "TextBox 5": ("Turning Financial Challenges into Practical Solutions", {"font_pt": 24}),
            "TextBox 6": ("FinWise translates common money questions into calculations and comparisons.", {"font_pt": 15}),
            "TextBox 17": ("Impulse purchase", {"font_pt": 12}),
            "TextBox 20": ("Model upfront cost", {"font_pt": 12}),
            "TextBox 23": ("See balance after purchase", {"font_pt": 11}),
            "TextBox 25": ("Subscription drain", {"font_pt": 12}),
            "TextBox 28": ("Track recurring expenses", {"font_pt": 12}),
            "TextBox 31": ("See monthly subscription load", {"font_pt": 11}),
            "TextBox 33": ("EMI & debt commitments", {"font_pt": 12}),
            "TextBox 36": ("Compare tenure, APR and EMI", {"font_pt": 12}),
            "TextBox 39": ("Review payment trade-offs", {"font_pt": 11}),
            "TextBox 41": ("Scattered data & uncertain outlook", {"font_pt": 12}),
            "TextBox 44": ("Project cash flow and compare options", {"font_pt": 12}),
            "TextBox 47": ("See buffer and goal impact", {"font_pt": 11}),
            "TextBox 49": (
                "Target users: Students  •  Young professionals  •  First-time earners",
                {"font_pt": 13},
            ),
        },
        5: {
            "TextBox 5": ("Product Requirements & User Journey", {"font_pt": 27}),
            "TextBox 6": ("Functional scope, quality expectations and decision flow for the MSE-2 prototype.", {"font_pt": 15}),
            "TextBox 12": ("Functional requirements", {"font_pt": 12}),
            "TextBox 13": (
                "• Set profile & baseline  |  • Record recurring / one-time costs  |  • Enter purchase or EMI  |  "
                "• Run 12-month simulation  |  • Compare alternatives",
                {"font_pt": 10},
            ),
            "TextBox 16": ("Non-functional & acceptance", {"font_pt": 11}),
            "TextBox 17": (
                "• Readable, currency-aware results  |  • Consistent 12-month projections  |  "
                "• Acceptance: comparisons shown  |  • Surface API errors  |  • User decides",
                {"font_pt": 10},
            ),
            "TextBox 19": ("USER JOURNEY  •  FROM INPUT TO INSIGHT", {"font_pt": 11}),
            "TextBox 23": ("Baseline", {"font_pt": 10}),
            "TextBox 24": ("Income & costs", {"font_pt": 9}),
            "TextBox 29": ("Scenario", {"font_pt": 10}),
            "TextBox 30": ("Purchase / EMI", {"font_pt": 9}),
            "TextBox 35": ("Simulate", {"font_pt": 10}),
            "TextBox 36": ("Project cash flow", {"font_pt": 9}),
            "TextBox 41": ("Review AI", {"font_pt": 10}),
            "TextBox 42": ("Insights & options", {"font_pt": 9}),
            "TextBox 47": ("Decide & track", {"font_pt": 8}),
            "TextBox 48": ("Save / track", {"font_pt": 9}),
            "TextBox 49": (
                "USER STORY: As a student, I want to test a purchase against my cash flow and goals before choosing.",
                {"font_pt": 11},
            ),
        },
        6: {
            "TextBox 5": ("Solution Architecture", {"font_pt": 28}),
            "TextBox 6": (
                "Implemented flow: user inputs move through the React UI, Express API, TypeScript engine and connected services.",
                {"font_pt": 15},
            ),
            "TextBox 12": ("USER", {"font_pt": 11}),
            "TextBox 13": ("Students & young adults", {"font_pt": 12}),
            "TextBox 16": ("MSE-2 COMPONENTS", {"font_pt": 10}),
            "TextBox 18": ("React UI", {"font_pt": 12}),
            "TextBox 19": ("Profile • costs • goals", {"font_pt": 9}),
            "TextBox 21": ("Express + TS", {"font_pt": 11}),
            "TextBox 22": ("POST /api/simulate • financeMath.ts", {"font_pt": 9}),
            "TextBox 24": ("Gemini AI", {"font_pt": 12}),
            "TextBox 25": ("Analyze • explain • compare", {"font_pt": 9}),
            "TextBox 30": ("Firebase", {"font_pt": 11}),
            "TextBox 31": ("Profiles • expenses • saved sims", {"font_pt": 8.5}),
            "TextBox 35": ("✓", {"font_pt": 22}),
            "TextBox 36": ("Compare & review", {"font_pt": 11}),
            "TextBox 38": (
                "Current implementation uses TypeScript; no Python calculation module or financial-data API is present.",
                {"font_pt": 10},
            ),
        },
        7: {
            "TextBox 5": ("Technical Architecture", {"font_pt": 28}),
            "TextBox 6": (
                "Three-layer view of the implemented stack; AI generation is an application service.",
                {"font_pt": 15},
            ),
            "TextBox 11": ("PRESENTATION", {"font_pt": 10}),
            "TextBox 13": ("React 19 · Vite 8", {"font_pt": 12}),
            "TextBox 14": ("React UI, forms and Three.js financial visualizations.", {"font_pt": 11}),
            "TextBox 17": ("APPLICATION", {"font_pt": 10}),
            "TextBox 19": ("Express 4 · TypeScript 7", {"font_pt": 12}),
            "TextBox 20": ("financeMath.ts calculates EMI, monthly metrics and 12-month projections.", {"font_pt": 11}),
            "TextBox 23": ("APPLICATION", {"font_pt": 10}),
            "TextBox 25": ("Google GenAI SDK", {"font_pt": 12}),
            "TextBox 26": ("Gemini analysis/chat; generated guidance is separate from calculated results.", {"font_pt": 11}),
            "TextBox 29": ("DATA", {"font_pt": 10}),
            "TextBox 31": ("Firebase Auth + Firestore", {"font_pt": 12}),
            "TextBox 32": ("Firestore: users/{uid}, with expenses and simulations subcollections.", {"font_pt": 11}),
            "TextBox 35": ("Robustness", {"font_pt": 12}),
            "TextBox 36": ("Required payload checks; API failures return errors.", {"font_pt": 10}),
            "TextBox 39": ("Modifiability", {"font_pt": 12}),
            "TextBox 40": ("UI, calculation engine, API and data services are separated.", {"font_pt": 10}),
            "TextBox 43": ("Scalability", {"font_pt": 12}),
            "TextBox 44": ("Cloud Firestore is used; load scale is not tested.", {"font_pt": 10}),
            "TextBox 45": (
                "STACK  React 19  •  Express 4  •  TypeScript 7  •  Firebase 13  •  Gemini SDK 3  •  Vite 8",
                {"font_pt": 9},
            ),
        },
        8: {
            "TextBox 5": ("Open-Source Frameworks & Tools", {"font_pt": 27}),
            "TextBox 6": ("Versions below are from the project manifests; no Python framework is used in the prototype.", {"font_pt": 15}),
            "TextBox 12": ("Re", {"font_pt": 16}),
            "TextBox 13": ("REACT 19.3.1", {"font_pt": 12}),
            "TextBox 14": ("Frontend UI", {"font_pt": 11}),
            "TextBox 15": ("Components, state and interactive screens.", {"font_pt": 10}),
            "TextBox 18": ("Ex", {"font_pt": 16}),
            "TextBox 19": ("EXPRESS 4.22.3", {"font_pt": 11}),
            "TextBox 20": ("Backend API", {"font_pt": 11}),
            "TextBox 21": ("JSON routes and TypeScript simulation calls.", {"font_pt": 10}),
            "TextBox 24": ("AI", {"font_pt": 16}),
            "TextBox 25": ("GENAI 3.6.1", {"font_pt": 12}),
            "TextBox 26": ("AI integration", {"font_pt": 11}),
            "TextBox 27": ("Gemini analysis and chat via Google SDK.", {"font_pt": 10}),
            "TextBox 30": ("Fb", {"font_pt": 16}),
            "TextBox 31": ("FIREBASE 13.4.0", {"font_pt": 11}),
            "TextBox 32": ("Data & identity", {"font_pt": 11}),
            "TextBox 33": ("Firebase Auth and Firestore client SDK.", {"font_pt": 10}),
            "TextBox 36": ("V+", {"font_pt": 16}),
            "TextBox 37": ("VITE 8.3.8 · TS 7", {"font_pt": 10}),
            "TextBox 38": ("Build & tooling", {"font_pt": 11}),
            "TextBox 39": ("Vite, TypeScript and Tailwind CSS.", {"font_pt": 10}),
            "TextBox 41": (
                "Open-source libraries support inspectable, modular development; Firebase cloud services are external.",
                {"font_pt": 12},
            ),
        },
        9: {
            "TextBox 5": ("Third-Party API Integration", {"font_pt": 28}),
            "TextBox 6": ("Gemini explains computed results; Firebase Auth and Firestore provide identity and storage.", {"font_pt": 15}),
            "TextBox 12": ("AI REQUEST", {"font_pt": 11}),
            "TextBox 13": (
                "• POST /api/ai/analyze  |  • POST /api/ai/chat  |  • Profile, expenses and scenario  |  "
                "• Computed simulation metrics",
                {"font_pt": 12},
            ),
            "TextBox 16": ("AI", {"font_pt": 18}),
            "TextBox 17": ("Gemini API", {"font_pt": 14}),
            "TextBox 18": (
                "@google/genai server SDK; model ID gemini-4-hydrogen. GEMINI_API_KEY is read from the environment.",
                {"font_pt": 11},
            ),
            "TextBox 21": ("USER OUTCOME", {"font_pt": 11}),
            "TextBox 22": (
                "• Verdict & summary  |  • Cash-flow notes  |  • Alternatives  |  • Action plan",
                {"font_pt": 12},
            ),
            "TextBox 25": (
                "Flow: 1 Express validates → 2 Gemini SDK generates → 3 API maps result to UI. Firebase client SDK; no bank API.",
                {"font_pt": 11},
            ),
        },
        10: {
            "TextBox 5": ("Working Prototype Demonstration", {"font_pt": 27}),
            "TextBox 6": ("Four editable screenshot placeholders for the implemented FinWise experience.", {"font_pt": 15}),
            "TextBox 12": ("01  HOME", {"font_pt": 10}),
            "TextBox 13": ("Home & Google sign-in", {"font_pt": 13}),
            "TextBox 15": ("DROP REAL SCREENSHOT HERE", {"font_pt": 10, "align": PP_ALIGN.CENTER, "vertical_anchor": MSO_ANCHOR.MIDDLE}),
            "TextBox 16": ("Home & login", {"font_pt": 10}),
            "TextBox 20": ("02  BASELINE", {"font_pt": 10}),
            "TextBox 21": ("Income & expense baseline", {"font_pt": 13}),
            "TextBox 23": ("DROP REAL SCREENSHOT HERE", {"font_pt": 10, "align": PP_ALIGN.CENTER, "vertical_anchor": MSO_ANCHOR.MIDDLE}),
            "TextBox 24": ("Income & expenses", {"font_pt": 10}),
            "TextBox 28": ("03  SIMULATOR", {"font_pt": 10}),
            "TextBox 29": ("Purchase / EMI simulation", {"font_pt": 13}),
            "TextBox 31": ("DROP REAL SCREENSHOT HERE", {"font_pt": 10, "align": PP_ALIGN.CENTER, "vertical_anchor": MSO_ANCHOR.MIDDLE}),
            "TextBox 32": ("Scenario & AI advice", {"font_pt": 10}),
            "TextBox 36": ("04  INSIGHTS", {"font_pt": 10}),
            "TextBox 37": ("Compare & track scenarios", {"font_pt": 13}),
            "TextBox 39": ("DROP REAL SCREENSHOT HERE", {"font_pt": 10, "align": PP_ALIGN.CENTER, "vertical_anchor": MSO_ANCHOR.MIDDLE}),
            "TextBox 40": ("Comparison & history", {"font_pt": 10}),
            "TextBox 42": (
                "Prototype highlights: Firebase Auth • expense baseline • simulations • saved scenarios • Gemini insights.",
                {"font_pt": 10},
            ),
        },
        11: {
            "TextBox 5": ("Limitations & ESE Roadmap", {"font_pt": 28}),
            "TextBox 6": ("MSE-2 scope is a decision-support prototype; the items at right are planned, not implemented.", {"font_pt": 15}),
            "TextBox 12": ("CURRENT MSE-2 LIMITS", {"font_pt": 12}),
            "TextBox 13": (
                "• Estimates depend on accurate inputs  |  • TypeScript calculations; no Python module  |  "
                "• No bank / UPI import or financial-data API  |  • AI output can be wrong; not certified financial, tax or investment advice",
                {"font_pt": 12},
            ),
            "TextBox 15": ("PLANNED FOR ESE", {"font_pt": 12}),
            "TextBox 18": ("Advanced forecasting", {"font_pt": 12}),
            "TextBox 19": ("Trend-based cash-flow projections", {"font_pt": 11}),
            "TextBox 23": ("Statement parsing", {"font_pt": 12}),
            "TextBox 24": ("Import bank / UPI transactions", {"font_pt": 11}),
            "TextBox 28": ("Automated goal alerts", {"font_pt": 12}),
            "TextBox 29": ("Timely savings and commitment nudges", {"font_pt": 11}),
            "TextBox 33": ("Multi-goal insights", {"font_pt": 12}),
            "TextBox 34": ("Compare and balance multiple goals", {"font_pt": 11}),
            "TextBox 35": (
                "Educational decision support only; outcomes are not guaranteed and the user makes the final decision.",
                {"font_pt": 10},
            ),
        },
        12: {
            "TextBox 2": ("Key Takeaways", {"font_pt": 32}),
            "TextBox 3": (
                "Data-driven. Practical. Empowering. Explore the impact—then make your own decision.",
                {"font_pt": 20},
            ),
            "TextBox 7": ("Data-driven", {"font_pt": 15}),
            "TextBox 8": ("Transparent formulas turn financial inputs into projections.", {"font_pt": 12}),
            "TextBox 12": ("Practical", {"font_pt": 15}),
            "TextBox 13": ("Compare purchases, EMIs and alternatives side by side.", {"font_pt": 12}),
            "TextBox 17": ("Empowering", {"font_pt": 15}),
            "TextBox 18": ("AI explains trade-offs; the user remains the decision-maker.", {"font_pt": 12}),
            "TextBox 20": ("FinWise AI", {"font_pt": 22}),
            "TextBox 21": ("Financial decision support, not financial advice.", {"font_pt": 13}),
            "TextBox 26": ("Thank you!  •  Questions & feedback are welcome", {"font_pt": 15}),
            "TextBox 27": ("FINWISE  /  12", {"font_pt": 9}),
        },
    }

    for slide_number, replacements in updates.items():
        update_slide(presentation, slide_number, replacements)

    slide7 = presentation.slides[6]
    set_position(slide7, "TextBox 39", y=3.12)
    set_position(slide7, "TextBox 40", y=3.50)
    set_position(slide7, "TextBox 43", y=4.18)
    set_position(slide7, "TextBox 44", y=4.56)
    add_textbox(slide7, "Buildability heading", 9.80, 5.24, 2.60, 0.32, "Buildability",
                size=12, color="1E3A8A", bold=True)
    add_textbox(slide7, "Buildability detail", 9.80, 5.59, 2.60, 0.52,
                "Existing stack and focused scope support a student prototype.",
                size=10, color="475569")
    slide1 = presentation.slides[0]
    set_position(slide1, "TextBox 24", y=2.02, height=0.25)
    set_position(slide1, "TextBox 25", y=2.29, height=0.40)
    journey_step = find_textbox(presentation.slides[4], "TextBox 47")
    journey_step.left = Inches(8.13)
    journey_step.width = Inches(0.95)
    slide6 = presentation.slides[5]
    set_position(slide6, "TextBox 31", y=5.38, height=0.32)
    slide11 = presentation.slides[10]
    set_position(slide11, "TextBox 35", y=6.57, height=0.38)


def validate(presentation: Presentation) -> None:
    if len(presentation.slides) != 12:
        raise ValueError(f"Expected 12 slides, found {len(presentation.slides)}.")
    all_text = "\n".join(
        shape.text
        for slide in presentation.slides
        for shape in slide.shapes
        if getattr(shape, "has_text_frame", False)
    )
    required = [
        "FinWise AI",
        "Impulse purchases",
        "Subscription drain",
        "EMI & debt commitments",
        "Fragmented financial data",
        "Future cash-flow uncertainty",
        "financeMath.ts",
        "gemini-4-hydrogen",
        "Firebase",
        "Advanced forecasting",
        "Statement parsing",
        "Automated goal alerts",
        "Multi-goal insights",
        "not financial advice",
    ]
    missing = [phrase for phrase in required if phrase.casefold() not in all_text.casefold()]
    if missing:
        raise ValueError(f"Required presentation content is missing: {missing}")
    if "MY_GEMINI_API_KEY" in all_text or "AIza" in all_text:
        raise ValueError("A credential-like value was found in the presentation text.")
    for slide in presentation.slides:
        for shape in slide.shapes:
            if not getattr(shape, "has_text_frame", False):
                continue
            if not shape.text.strip():
                continue
            if shape.left < 0 or shape.top < 0:
                raise ValueError(f"Shape {shape.name!r} extends beyond the slide origin.")
            if shape.left + shape.width > presentation.slide_width + Inches(0.01):
                raise ValueError(f"Shape {shape.name!r} extends beyond the right slide edge.")
            if shape.top + shape.height > presentation.slide_height + Inches(0.01):
                raise ValueError(f"Shape {shape.name!r} extends beyond the bottom slide edge.")


def main() -> None:
    if not SOURCE_DECK.exists():
        raise FileNotFoundError(f"Layout source deck not found: {SOURCE_DECK}")
    presentation = Presentation(str(SOURCE_DECK))
    recolor_deck(presentation)
    apply_content(presentation)
    for slide in presentation.slides:
        for shape in slide.shapes:
            add_card_shadow(shape)
    validate(presentation)
    presentation.save(str(OUTPUT_DECK))
    print(f"Created: {OUTPUT_DECK}")
    print(f"Slides: {len(presentation.slides)}")


if __name__ == "__main__":
    main()
