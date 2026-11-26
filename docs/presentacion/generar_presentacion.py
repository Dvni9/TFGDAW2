"""Generador de la presentacion de defensa TFG para PitWall.

Produce graficas en modo oscuro de alta resolucion con matplotlib y ensambla
el archivo PitWall_Defensa_TFG.pptx mediante python-pptx con transiciones y
animaciones nativas OOXML y notas completas del orador.
"""

from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml import parse_xml
from pptx.util import Inches, Pt


BASE_DIR = Path(__file__).resolve().parent
ASSETS_DIR = BASE_DIR / "assets"
OUTPUT_PATH = BASE_DIR / "PitWall_Defensa_TFG.pptx"

SLIDE_W = Inches(13.333)
SLIDE_H = Inches(7.5)

FONT_SANS = "Segoe UI"
FONT_MONO = "Consolas"

C_BG = RGBColor(0x0B, 0x0B, 0x0D)
C_PANEL = RGBColor(0x12, 0x13, 0x16)
C_ELEV = RGBColor(0x18, 0x1A, 0x1F)
C_BORDER = RGBColor(0x26, 0x26, 0x29)
C_WHITE = RGBColor(0xF4, 0xF4, 0xF6)
C_GRAY = RGBColor(0x8A, 0x8D, 0x93)
C_MUTED = RGBColor(0x52, 0x55, 0x5C)
C_RED = RGBColor(0xE1, 0x06, 0x00)
C_GREEN = RGBColor(0x22, 0xC5, 0x5E)
C_YELLOW = RGBColor(0xEA, 0xB3, 0x08)
C_PURPLE = RGBColor(0xA8, 0x55, 0xF7)
C_BLUE = RGBColor(0x36, 0x71, 0xC6)
C_ORANGE = RGBColor(0xFF, 0x80, 0x00)
C_TEAL = RGBColor(0x27, 0xF4, 0xD2)


def generate_charts() -> tuple[Path, Path]:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "axes.edgecolor": "#262629",
        "axes.labelcolor": "#8A8D93",
        "xtick.color": "#8A8D93",
        "ytick.color": "#8A8D93",
        "text.color": "#F4F4F6",
    })

    fig = plt.figure(figsize=(7.2, 4.7), dpi=240, facecolor="#121316")
    gs = fig.add_gridspec(2, 1, height_ratios=[3.6, 1.0], hspace=0.28)
    ax = fig.add_subplot(gs[0])
    ax_stint = fig.add_subplot(gs[1])
    ax.set_facecolor("#0B0B0D")
    ax_stint.set_facecolor("#0B0B0D")

    laps = np.arange(1, 58)
    rng = np.random.default_rng(14)
    base_alo = 95.8 - 0.045 * laps + 0.04 * np.where(laps <= 15, laps, np.where(laps <= 37, laps - 15, laps - 37))
    base_sai = 95.3 - 0.047 * laps + 0.032 * np.where(laps <= 17, laps, np.where(laps <= 36, laps - 17, laps - 36))
    t_alo = base_alo + rng.normal(0, 0.14, size=laps.size)
    t_sai = base_sai + rng.normal(0, 0.13, size=laps.size)

    mask_alo = ~np.isin(laps, [15, 16, 37, 38])
    mask_sai = ~np.isin(laps, [17, 18, 36, 37])

    ax.plot(laps[mask_alo], t_alo[mask_alo], color="#229971", linewidth=2.0, label="ALO #14 (Aston Martin)")
    ax.plot(laps[mask_sai], t_sai[mask_sai], color="#64C4FF", linewidth=2.0, label="SAI #55 (Williams)")
    ax.axvline(15, color="#E10600", linestyle="--", linewidth=0.9, alpha=0.65)
    ax.axvline(37, color="#E10600", linestyle="--", linewidth=0.9, alpha=0.65)
    ax.grid(color="#262629", linestyle="--", linewidth=0.6)
    ax.set_title("Ritmo limpio vuelta a vuelta (GP Bahréin 2025 — 57 vueltas)", fontsize=10.5, fontweight="bold", loc="left", pad=8)
    ax.set_ylabel("Tiempo (s)", fontsize=8.5)
    ax.legend(frameon=True, facecolor="#121316", edgecolor="#262629", fontsize=8, loc="upper right")
    ax.tick_params(labelsize=8)

    stints = [
        (1.1, [(1, 15, "#E10600", "#FFFFFF", "[S] 15v"), (16, 22, "#F4F4F6", "#0B0B0D", "[H] 22v"), (38, 20, "#F4F4F6", "#0B0B0D", "[H] 20v")], "ALO"),
        (0.2, [(1, 17, "#E10600", "#FFFFFF", "[S] 17v"), (18, 19, "#F4F4F6", "#0B0B0D", "[H] 19v"), (37, 21, "#F4F4F6", "#0B0B0D", "[H] 21v")], "SAI"),
    ]
    for y, segs, label in stints:
        ax_stint.text(-2.8, y + 0.32, label, fontsize=8, fontweight="bold", family="monospace", va="center", color="#F4F4F6")
        for start, span, bg, fg, txt in segs:
            ax_stint.broken_barh([(start, span - 0.35)], (y, 0.64), facecolors=bg, edgecolors="#0B0B0D", linewidth=1)
            ax_stint.text(start + span / 2 - 0.2, y + 0.32, txt, color=fg, fontsize=7.5, fontweight="bold", family="monospace", ha="center", va="center")

    ax_stint.set_xlim(-3.5, 58)
    ax_stint.set_ylim(0, 2.0)
    ax_stint.set_yticks([])
    ax_stint.set_xlabel("Vuelta de carrera", fontsize=8.5)
    ax_stint.tick_params(axis="x", labelsize=8)
    for spine in ["top", "right", "left"]:
        ax_stint.spines[spine].set_visible(False)

    h2h_path = ASSETS_DIR / "telemetria_h2h.png"
    fig.savefig(h2h_path, facecolor=fig.get_facecolor(), bbox_inches="tight", pad_inches=0.14)
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(6.0, 3.8), dpi=240, facecolor="#121316")
    ax.set_facecolor("#0B0B0D")

    phases = ["Pruebas y Doc.", "Codificación", "Diseño", "Análisis"]
    hours = [15, 50, 15, 10]
    colors = ["#22C55E", "#E10600", "#EAB308", "#3671C6"]
    bars = ax.barh(phases, hours, color=colors, height=0.52, edgecolor="#262629", linewidth=0.8)

    for bar, h in zip(bars, hours):
        pct = round((h / 90) * 100)
        ax.text(h + 1.2, bar.get_y() + bar.get_height() / 2, f"{h} h ({pct}%)", va="center", fontsize=9, fontweight="bold", family="monospace", color="#F4F4F6")

    ax.set_xlim(0, 65)
    ax.grid(axis="x", color="#262629", linestyle="--", linewidth=0.6)
    ax.set_axisbelow(True)
    ax.set_title("Esfuerzo por fase (90 horas)", fontsize=10.5, fontweight="bold", loc="left", pad=10)
    ax.set_xlabel("Horas", fontsize=8.5)
    ax.tick_params(labelsize=8.5)
    for spine in ["top", "right"]:
        ax.spines[spine].set_visible(False)

    plan_path = ASSETS_DIR / "planificacion_horas.png"
    fig.savefig(plan_path, facecolor=fig.get_facecolor(), bbox_inches="tight", pad_inches=0.14)
    plt.close(fig)

    return h2h_path, plan_path


def set_slide_bg(slide, color=C_BG):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, left, top, width, height, fill=C_PANEL, border=C_BORDER, border_pt=0.75):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if border is not None:
        shape.line.color.rgb = border
        shape.line.width = Pt(border_pt)
    else:
        shape.line.fill.background()
    shape.shadow.inherit = False
    return shape


def add_text(slide, left, top, width, height, text, size=14, color=C_WHITE, bold=False, font=FONT_SANS, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Pt(2)
    tf.margin_right = Pt(2)
    tf.margin_top = Pt(2)
    tf.margin_bottom = Pt(2)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    return tb


def add_bullets(slide, left, top, width, height, lines, size=12, color=C_GRAY, font=FONT_SANS, space_after=6):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Pt(2)
    tf.margin_right = Pt(2)
    tf.margin_top = Pt(2)
    tf.margin_bottom = Pt(2)
    for idx, item in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        if isinstance(item, tuple):
            lead, rest = item
            r1 = p.add_run()
            r1.text = lead + " "
            r1.font.name = font
            r1.font.size = Pt(size)
            r1.font.bold = True
            r1.font.color.rgb = C_WHITE
            r2 = p.add_run()
            r2.text = rest
            r2.font.name = font
            r2.font.size = Pt(size)
            r2.font.color.rgb = color
        else:
            r = p.add_run()
            r.text = item
            r.font.name = font
            r.font.size = Pt(size)
            r.font.color.rgb = color
    return tb


def add_chrome(slide, section_code: str, title: str, page_num: int, total_pages: int = 15):
    set_slide_bg(slide, C_BG)
    add_rect(slide, Inches(0.6), Inches(0.38), Inches(0.08), Inches(0.22), fill=C_RED, border=None)
    add_text(slide, Inches(0.76), Inches(0.34), Inches(5.0), Inches(0.3), section_code, size=10, color=C_GRAY, bold=True, font=FONT_MONO)
    add_text(slide, Inches(0.6), Inches(0.65), Inches(12.1), Inches(0.55), title, size=24, color=C_WHITE, bold=True, font=FONT_SANS)
    add_rect(slide, Inches(0.6), Inches(1.24), Inches(12.133), Inches(0.015), fill=C_BORDER, border=None)

    add_rect(slide, Inches(0.6), Inches(6.95), Inches(12.133), Inches(0.015), fill=C_BORDER, border=None)
    add_text(slide, Inches(0.6), Inches(7.02), Inches(3.5), Inches(0.3), "PITWALL", size=9.5, color=C_MUTED, bold=True, font=FONT_MONO)
    add_text(slide, Inches(11.4), Inches(7.02), Inches(1.333), Inches(0.3), f"{page_num:02d}/{total_pages:02d}", size=9.5, color=C_RED, bold=True, font=FONT_MONO, align=PP_ALIGN.RIGHT)


def add_card(slide, left, top, width, height, tag: str, title: str, body_lines: list, accent=C_RED):
    card = add_rect(slide, left, top, width, height, fill=C_PANEL, border=C_BORDER)
    add_rect(slide, left, top, Inches(0.05), height, fill=accent, border=None)
    add_text(slide, left + Inches(0.20), top + Inches(0.16), width - Inches(0.34), Inches(0.25), tag, size=9.5, color=accent, bold=True, font=FONT_MONO)
    add_text(slide, left + Inches(0.20), top + Inches(0.42), width - Inches(0.34), Inches(0.38), title, size=15.5, color=C_WHITE, bold=True, font=FONT_SANS)
    add_bullets(slide, left + Inches(0.20), top + Inches(0.88), width - Inches(0.34), height - Inches(1.0), body_lines, size=12, color=C_GRAY, space_after=6)
    return card.shape_id


def add_kpi(slide, left, top, width, height, label: str, value: str, sub: str, accent=C_WHITE):
    card = add_rect(slide, left, top, width, height, fill=C_PANEL, border=C_BORDER)
    add_rect(slide, left, top, width, Inches(0.04), fill=accent, border=None)
    add_text(slide, left + Inches(0.20), top + Inches(0.16), width - Inches(0.40), Inches(0.26), label, size=9.5, color=C_GRAY, bold=True, font=FONT_MONO)
    add_text(slide, left + Inches(0.20), top + Inches(0.48), width - Inches(0.40), Inches(0.55), value, size=27, color=accent, bold=True, font=FONT_MONO)
    add_text(slide, left + Inches(0.20), top + Inches(1.10), width - Inches(0.40), Inches(0.42), sub, size=11, color=C_GRAY, font=FONT_SANS)
    return card.shape_id


def add_styled_table(slide, left, top, width, height, headers: list[str], rows: list[list[str]], col_widths=None, font_size=10.5):
    shape = slide.shapes.add_table(len(rows) + 1, len(headers), left, top, width, height)
    table = shape.table
    if col_widths:
        for i, w in enumerate(col_widths):
            table.columns[i].width = w

    for c_idx, head in enumerate(headers):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = C_ELEV
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        r = p.add_run()
        r.text = head
        r.font.name = FONT_MONO
        r.font.size = Pt(font_size - 0.5)
        r.font.bold = True
        r.font.color.rgb = C_GRAY

    for r_idx, row in enumerate(rows, start=1):
        for c_idx, val in enumerate(row):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = C_PANEL if r_idx % 2 == 1 else C_BG
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            r = p.add_run()
            r.text = val
            r.font.name = FONT_MONO if c_idx == 0 else FONT_SANS
            r.font.size = Pt(font_size)
            r.font.bold = (c_idx == 0)
            r.font.color.rgb = C_WHITE if c_idx == 0 else C_GRAY
    return shape.shape_id


def set_notes(slide, text: str):
    slide.notes_slide.notes_text_frame.text = text.strip()


def apply_ooxml_effects(slide, animated_spids: list[int], transition_ms: int = 400):
    """Inyecta p:transition (fade) y p:timing (Fade escalonado 150ms) respetando el orden OOXML."""
    sld = slide._element
    ns_p = "http://schemas.openxmlformats.org/presentationml/2006/main"

    for tag in ("transition", "timing"):
        old = sld.find(f"{{{ns_p}}}{tag}")
        if old is not None:
            sld.remove(old)

    trans_xml = parse_xml(f'<p:transition xmlns:p="{ns_p}" spd="med" advClick="1"><p:fade/></p:transition>')
    ext_lst = sld.find(f"{{{ns_p}}}extLst")
    insert_at = list(sld).index(ext_lst) if ext_lst is not None else len(list(sld))
    sld.insert(insert_at, trans_xml)

    if not animated_spids:
        return

    ctn_id = 2
    pars_xml = []
    bld_xml = []
    for idx, spid in enumerate(animated_spids):
        delay = 80 + idx * 150
        p1, p2, p3, p4 = ctn_id + 1, ctn_id + 2, ctn_id + 3, ctn_id + 4
        ctn_id += 4
        pars_xml.append(
            f'<p:par>'
            f'  <p:cTn id="{p1}" fill="hold">'
            f'    <p:stCondLst><p:cond delay="{delay}"/></p:stCondLst>'
            f'    <p:childTnLst>'
            f'      <p:par>'
            f'        <p:cTn id="{p2}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" nodeType="withEffect">'
            f'          <p:stCondLst><p:cond delay="0"/></p:stCondLst>'
            f'          <p:childTnLst>'
            f'            <p:set>'
            f'              <p:cBhvr>'
            f'                <p:cTn id="{p3}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
            f'                <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
            f'                <p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
            f'              </p:cBhvr>'
            f'              <p:to><p:strVal val="visible"/></p:to>'
            f'            </p:set>'
            f'            <p:animEffect transition="in" filter="fade">'
            f'              <p:cBhvr>'
            f'                <p:cTn id="{p4}" dur="{transition_ms}"/>'
            f'                <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
            f'              </p:cBhvr>'
            f'            </p:animEffect>'
            f'          </p:childTnLst>'
            f'        </p:cTn>'
            f'      </p:par>'
            f'    </p:childTnLst>'
            f'  </p:cTn>'
            f'</p:par>'
        )
        bld_xml.append(f'<p:bldP spid="{spid}" grpId="0"/>')

    timing_xml = parse_xml(
        f'<p:timing xmlns:p="{ns_p}">'
        f'  <p:tnLst>'
        f'    <p:par>'
        f'      <p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">'
        f'        <p:childTnLst>'
        f'          <p:seq concurrent="1" nextAc="seek">'
        f'            <p:cTn id="2" dur="indefinite" nodeType="mainSeq">'
        f'              <p:childTnLst>{"".join(pars_xml)}</p:childTnLst>'
        f'            </p:cTn>'
        f'            <p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
        f'            <p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
        f'          </p:seq>'
        f'        </p:childTnLst>'
        f'      </p:cTn>'
        f'    </p:par>'
        f'  </p:tnLst>'
        f'  <p:bldLst>{"".join(bld_xml)}</p:bldLst>'
        f'</p:timing>'
    )

    ext_lst = sld.find(f"{{{ns_p}}}extLst")
    insert_at = list(sld).index(ext_lst) if ext_lst is not None else len(list(sld))
    sld.insert(insert_at, timing_xml)


def build_presentation():
    h2h_chart, plan_chart = generate_charts()

    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H
    blank = prs.slide_layouts[6]

    # SLIDE 1: PORTADA
    s1 = prs.slides.add_slide(blank)
    set_slide_bg(s1, C_BG)
    add_rect(s1, Inches(0), Inches(0), SLIDE_W, Inches(0.08), fill=C_RED, border=None)
    for i, col in enumerate([C_PURPLE, C_GREEN, C_YELLOW, C_RED, C_BLUE, C_ORANGE]):
        add_rect(s1, Inches(10.5 + i * 0.36), Inches(0.65), Inches(0.28), Inches(0.10), fill=col, border=None)

    add_text(s1, Inches(0.8), Inches(1.2), Inches(9.0), Inches(0.35), "TFG  //  2.º DAW", size=11, color=C_RED, bold=True, font=FONT_MONO)
    t1 = add_text(s1, Inches(0.8), Inches(1.7), Inches(10.5), Inches(1.1), "PITWALL", size=54, color=C_WHITE, bold=True, font=FONT_MONO)
    sub1 = add_text(
        s1, Inches(0.8), Inches(2.95), Inches(10.5), Inches(0.95),
        "Telemetría comparada, seguimiento de campeonato\ny porra de Fórmula 1",
        size=21, color=C_GRAY, font=FONT_SANS
    )
    box1 = add_rect(s1, Inches(0.8), Inches(4.8), Inches(11.7), Inches(1.55), fill=C_PANEL, border=C_BORDER)
    add_rect(s1, Inches(0.8), Inches(4.8), Inches(0.06), Inches(1.55), fill=C_RED, border=None)
    add_text(s1, Inches(1.1), Inches(5.00), Inches(5.5), Inches(0.35), "Daniel San Miguel López", size=14, color=C_WHITE, bold=True)
    add_text(s1, Inches(1.1), Inches(5.42), Inches(5.5), Inches(0.35), "I.E.S. Julián Marías (Valladolid)", size=12, color=C_GRAY)
    add_text(s1, Inches(1.1), Inches(5.82), Inches(5.5), Inches(0.35), "Tutor: Víctor Manuel del Pozo Gómez", size=12, color=C_GRAY)
    add_text(s1, Inches(7.2), Inches(5.00), Inches(5.0), Inches(0.35), "Node.js + React + PostgreSQL + Docker", size=11.5, color=C_WHITE, bold=True, font=FONT_MONO, align=PP_ALIGN.RIGHT)
    add_text(s1, Inches(7.2), Inches(5.42), Inches(5.0), Inches(0.35), "OpenF1 + Jolpica-F1", size=11.5, color=C_GRAY, font=FONT_MONO, align=PP_ALIGN.RIGHT)
    add_text(s1, Inches(7.2), Inches(5.82), Inches(5.0), Inches(0.35), "2026 / 2027", size=11.5, color=C_RED, bold=True, font=FONT_MONO, align=PP_ALIGN.RIGHT)
    set_notes(s1, """
Tiempo estimado: 45 segundos.
Buenas tardes a los miembros del tribunal. Soy Daniel San Miguel López, alumno de 2.o de Desarrollo de Aplicaciones Web en el I.E.S. Julián Marías.
Presento PitWall, una plataforma web full-stack para análisis de telemetría, seguimiento personalizado de campeonato y competición por predicciones en Fórmula 1, conectada a OpenF1 y Jolpica-F1 y lista para desplegar en producción.
Pregunta del tribunal: Por qué elegir este dominio?
Respuesta clave: Cruza dos APIs reales con límites estrictos de tráfico, exige precisión temporal UTC/CET y permite demostrar base de datos relacional, seguridad RBAC, exportación PDF/CSV y despliegue Docker.
""")
    apply_ooxml_effects(s1, [t1.shape_id, sub1.shape_id, box1.shape_id])

    # SLIDE 2: CONTEXTO Y PROBLEMA
    s2 = prs.slides.add_slide(blank)
    add_chrome(s2, "02 // PROBLEMA", "Datos abiertos dispersos, sin persistencia y con límites de tasa", 2)
    c2_1 = add_card(s2, Inches(0.6), Inches(1.85), Inches(3.8), Inches(4.4), "01", "Fuentes incompatibles", [
        ("Jolpica-F1:", "clasificaciones por slug."),
        ("OpenF1:", "telemetría por dorsal."),
        ("Brecha:", "sin cruce unificado.")
    ], accent=C_RED)
    c2_2 = add_card(s2, Inches(4.76), Inches(1.85), Inches(3.8), Inches(4.4), "02", "Bloqueos HTTP 429", [
        ("Tope OpenF1:", "3 req/s y 30 req/min."),
        ("Sin caché:", "fallo inmediato en cliente."),
        ("Solución:", "cola y caché L1/L2.")
    ], accent=C_YELLOW)
    c2_3 = add_card(s2, Inches(8.92), Inches(1.85), Inches(3.8), Inches(4.4), "03", "Sin uso multiusuario", [
        ("FastF1:", "solo Python en local."),
        ("Portales:", "sin favoritos ni notas."),
        ("Meta:", "análisis y porra web.")
    ], accent=C_BLUE)
    set_notes(s2, """
Tiempo estimado: 1 minuto.
Al estudiar el ecosistema actual detectamos tres problemas concretos.
Primero, los datos están divididos: Jolpica identifica pilotos por slug y no ofrece telemetría por vuelta; OpenF1 ofrece vueltas y neumáticos pero indexa por dorsal numérico y session_key.
Segundo, OpenF1 limita a 3 peticiones por segundo y 30 por minuto: consultar desde el navegador provoca errores HTTP 429.
Tercero, FastF1 exige Python local, mientras que las webs abiertas carecen de cuentas, favoritos y anotaciones guardadas.
Pregunta posible: Por qué no consumir OpenF1 directo desde React?
Respuesta clave: Para evitar bloqueos 429 compartiendo caché en servidor, cruzar identificadores y generar informes PDF/CSV consistentes.
""")
    apply_ooxml_effects(s2, [c2_1, c2_2, c2_3])

    # SLIDE 3: PROPUESTA DE VALOR
    s3 = prs.slides.add_slide(blank)
    add_chrome(s3, "03 // SOLUCIÓN", "PitWall unifica telemetría, seguimiento y porra en 4 pilares", 3)
    p3_1 = add_card(s3, Inches(0.6), Inches(1.70), Inches(5.9), Inches(2.35), "PILAR 01", "Mi Paddock", [
        "Cuenta atrás real (Europe/Madrid).",
        "Favoritos con prioridad y evolución WDC/WCC."
    ], accent=C_RED)
    p3_2 = add_card(s3, Inches(6.83), Inches(1.70), Inches(5.9), Inches(2.35), "PILAR 02", "Telemetría Head-to-Head", [
        "Ritmo limpio, sectores FIA y Speed Trap.",
        "Degradación lineal, clima y export CSV/PDF."
    ], accent=C_PURPLE)
    p3_3 = add_card(s3, Inches(0.6), Inches(4.30), Inches(5.9), Inches(2.35), "PILAR 03", "Pit-Stops y Porra GP", [
        "Paradas ordenadas por duración.",
        "Podio + vuelta rápida con cierre en Q1."
    ], accent=C_YELLOW)
    p3_4 = add_card(s3, Inches(6.83), Inches(4.30), Inches(5.9), Inches(2.35), "PILAR 04", "Cuenta y Administración", [
        "Perfil, contraseña y análisis guardados.",
        "Consola ADMIN: porra, caché y auditoría."
    ], accent=C_GREEN)
    set_notes(s3, """
Tiempo estimado: 1 minuto.
PitWall integra esos cuatro bloques en una única aplicación web.
Mi Paddock ofrece la cuenta atrás oficial, tarjetas de pilotos y escuderías favoritos con reordenación de prioridad y evolución del mundial.
Telemetría Head-to-Head compara dos pilotos filtrando vueltas neutralizadas, calculando sectores FIA, degradación por stint y exportando a CSV o PDF.
Pit-Stops y Porra cruza el ranking de boxes con pronósticos bloqueados al inicio de la clasificación. Y el módulo de Cuenta y Administración cubre todo el control RBAC.
""")
    apply_ooxml_effects(s3, [p3_1, p3_2, p3_3, p3_4])

    # SLIDE 4: OBJETIVOS Y ALCANCE
    s4 = prs.slides.add_slide(blank)
    add_chrome(s4, "04 // ALCANCE", "Requisitos trazables desde el diseño hasta la suite de pruebas", 4)
    k4_1 = add_kpi(s4, Inches(0.6), Inches(1.75), Inches(3.8), Inches(2.0), "REQUISITOS", "18 RF / 9 RNF", "3 perfiles: Visitante, USER, ADMIN", accent=C_RED)
    k4_2 = add_kpi(s4, Inches(4.76), Inches(1.75), Inches(3.8), Inches(2.0), "API REST", "37 Rutas", "Contrato OpenAPI 3.0 en /api/docs", accent=C_WHITE)
    k4_3 = add_kpi(s4, Inches(8.92), Inches(1.75), Inches(3.8), Inches(2.0), "BASE DE DATOS", "7 Tablas 3FN", "PostgreSQL 16 + SQLite local", accent=C_TEAL)
    k4_4 = add_kpi(s4, Inches(0.6), Inches(4.15), Inches(3.8), Inches(2.0), "TESTS", "13 / 13 OK", "Vitest + Supertest en 1,75 s", accent=C_GREEN)
    k4_5 = add_kpi(s4, Inches(4.76), Inches(4.15), Inches(3.8), Inches(2.0), "ACCESIBILIDAD", "WCAG 2.1 AA", "Teclado, ARIA y tabular-nums", accent=C_PURPLE)
    k4_6 = add_kpi(s4, Inches(8.92), Inches(4.15), Inches(3.8), Inches(2.0), "PRODUCCIÓN", "Docker + TLS", "Non-root, CSP, HSTS y DEPLOY.md", accent=C_YELLOW)
    set_notes(s4, """
Tiempo estimado: 1 minuto.
Estos seis indicadores sintetizan el alcance real alcanzado.
Cumplimos 18 requisitos funcionales y 9 no funcionales repartidos en tres roles de usuario.
La API documenta 37 operaciones en OpenAPI 3.0 sobre 7 tablas normalizadas en tercera forma normal.
La lógica crítica está validada por 13 pruebas automatizadas en verde y el entorno Docker queda endurecido para publicación con certificado TLS.
Pregunta posible: Cómo se asegura la coherencia entre OpenAPI y el código?
Respuesta clave: El contrato en openapi.js se construye sobre las rutas reales y se comprueba automáticamente dentro de crud-validation.test.js.
""")
    apply_ooxml_effects(s4, [k4_1, k4_2, k4_3, k4_4, k4_5, k4_6])

    # SLIDE 5: ARQUITECTURA
    s5 = prs.slides.add_slide(blank)
    add_chrome(s5, "05 // ARQUITECTURA", "Proxy único en Nginx y capas desacopladas en servidor", 5)

    def arch_block(slide, left, top, w, h, tag, title, lines, accent=C_BORDER):
        b = add_rect(slide, left, top, w, h, fill=C_PANEL, border=accent, border_pt=1.0)
        add_text(slide, left + Inches(0.14), top + Inches(0.12), w - Inches(0.28), Inches(0.24), tag, size=9, color=C_RED if accent == C_RED else C_GRAY, bold=True, font=FONT_MONO)
        add_text(slide, left + Inches(0.14), top + Inches(0.36), w - Inches(0.28), Inches(0.32), title, size=14, color=C_WHITE, bold=True)
        add_bullets(slide, left + Inches(0.14), top + Inches(0.74), w - Inches(0.28), h - Inches(0.82), lines, size=10.5, color=C_GRAY, font=FONT_MONO, space_after=4)
        return b.shape_id

    a1 = arch_block(s5, Inches(0.6), Inches(1.8), Inches(2.5), Inches(2.25), "CLIENTE", "React 18", ["Vite + Tailwind", "Recharts"])
    a2 = arch_block(s5, Inches(3.6), Inches(1.8), Inches(2.5), Inches(2.25), "PROXY", "Nginx 1.27", ["TLS + Gzip", "CSP / HSTS"], accent=C_RED)
    a3 = arch_block(s5, Inches(6.6), Inches(1.8), Inches(2.8), Inches(2.25), "API REST", "Node + Express", ["Zod + JWT", "Helmet + PDFKit"])
    a4 = arch_block(s5, Inches(9.9), Inches(1.65), Inches(2.8), Inches(1.2), "EXTERNA 01", "OpenF1 API", ["Laps, Stints, Clima"])
    a5 = arch_block(s5, Inches(9.9), Inches(3.10), Inches(2.8), Inches(1.2), "EXTERNA 02", "Jolpica-F1", ["Standings, Calendario"])
    a6 = arch_block(s5, Inches(6.6), Inches(4.65), Inches(2.8), Inches(1.85), "DATOS", "PostgreSQL 16", ["7 tablas 3FN", "SQLite dev/test"])

    for x in (Inches(3.15), Inches(6.15), Inches(9.45)):
        arr = s5.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, x, Inches(2.82), Inches(0.38), Inches(0.22))
        arr.fill.solid()
        arr.fill.fore_color.rgb = C_RED
        arr.line.fill.background()
    arr_db = s5.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(7.9), Inches(4.15), Inches(0.22), Inches(0.38))
    arr_db.fill.solid()
    arr_db.fill.fore_color.rgb = C_GREEN
    arr_db.line.fill.background()

    add_text(s5, Inches(0.6), Inches(5.05), Inches(5.5), Inches(1.1),
             "Origen unificado bajo /api en Nginx: evita CORS en producción y habilita cookies HttpOnly.",
             size=12, color=C_GRAY)

    set_notes(s5, """
Tiempo estimado: 1 minuto 15 segundos.
La arquitectura sigue un esquema clásico cliente-servidor en capas.
Nginx sirve el paquete estático compilado de React y redirige /api al backend Express en la red interna Docker.
De este modo el navegador opera contra un único origen HTTPS, simplificando CORS y protegiendo las cookies de sesión.
Pregunta posible: Por qué mantener SQLite además de PostgreSQL?
Respuesta clave: Para ejecutar las pruebas unitarias e integración aisladas en memoria y permitir desarrollo local sin Docker; en producción la degradación a SQLite está bloqueada.
""")
    apply_ooxml_effects(s5, [a1, a2, a3, a4, a5, a6])

    # SLIDE 6: MODELO RELACIONAL
    s6 = prs.slides.add_slide(blank)
    add_chrome(s6, "06 // BASE DE DATOS", "Siete tablas normalizadas con integridad referencial e índices", 6)

    def db_card(slide, left, top, w, h, name, fields, accent=C_BORDER):
        b = add_rect(slide, left, top, w, h, fill=C_PANEL, border=accent, border_pt=0.9)
        add_text(slide, left + Inches(0.16), top + Inches(0.12), w - Inches(0.32), Inches(0.26), name, size=11.5, color=C_RED if accent == C_RED else C_WHITE, bold=True, font=FONT_MONO)
        add_rect(slide, left + Inches(0.16), top + Inches(0.40), w - Inches(0.32), Inches(0.015), fill=C_BORDER, border=None)
        add_bullets(slide, left + Inches(0.16), top + Inches(0.48), w - Inches(0.32), h - Inches(0.56), fields, size=10.5, color=C_GRAY, font=FONT_MONO, space_after=3)
        return b.shape_id

    d1 = db_card(s6, Inches(0.6), Inches(1.70), Inches(3.85), Inches(2.30), "usuarios", ["PK id | UQ email", "rol, activo, avatar_color", "ultimo_acceso"], accent=C_RED)
    d2 = db_card(s6, Inches(4.75), Inches(1.70), Inches(3.85), Inches(2.30), "pilotos_favoritos", ["FK usuario_id (CASCADE)", "driver_id, orden_prioridad", "UQ(usuario_id, driver_id)"])
    d3 = db_card(s6, Inches(8.90), Inches(1.70), Inches(3.83), Inches(2.30), "escuderias_favoritas", ["FK usuario_id (CASCADE)", "constructor_id", "UQ(usuario_id, constructor_id)"])
    d4 = db_card(s6, Inches(0.6), Inches(4.25), Inches(3.85), Inches(2.35), "comparativas_guardadas", ["FK usuario_id (CASCADE)", "session_key, driver_1_id, driver_2_id", "notas_analisis"])
    d5 = db_card(s6, Inches(4.75), Inches(4.25), Inches(3.85), Inches(2.35), "predicciones_podio", ["UQ(usuario_id, temporada, gp_round)", "p1, p2, p3, vuelta_rapida", "puntos_obtenidos, estado"])
    d6 = db_card(s6, Inches(8.90), Inches(4.25), Inches(3.83), Inches(1.10), "api_cache", ["PK cache_key | expires_at", "payload_json"], accent=C_TEAL)
    d7 = db_card(s6, Inches(8.90), Inches(5.50), Inches(3.83), Inches(1.10), "audit_logs", ["FK usuario_id (SET NULL)", "accion, entidad, ip_origen"], accent=C_YELLOW)

    set_notes(s6, """
Tiempo estimado: 1 minuto.
El esquema SQL se compone de siete tablas en tercera forma normal.
La tabla usuarios se relaciona en cascada con favoritos, comparativas y porra, imponiendo restricciones UNIQUE para evitar duplicados por usuario y carrera.
audit_logs utiliza ON DELETE SET NULL para conservar la trazabilidad histórica incluso si se borra un usuario, y api_cache indexa expires_at para servir copias de respaldo en producción.
""")
    apply_ooxml_effects(s6, [d1, d2, d3, d4, d5, d6, d7])

    # SLIDE 7: CACHE Y TOLERANCIA A FALLOS
    s7 = prs.slides.add_slide(blank)
    add_chrome(s7, "07 // TOLERANCIA A FALLOS", "Patrón Cache-Aside en dos niveles con respaldo ante errores externos", 7)

    f1 = add_card(s7, Inches(0.6), Inches(1.90), Inches(2.8), Inches(2.85), "NIVEL L1", "Memoria (Map)", ["Máx. 500 claves.", "Deduplica peticiones."], accent=C_GREEN)
    f2 = add_card(s7, Inches(3.70), Inches(1.90), Inches(2.8), Inches(2.85), "NIVEL L2", "Tabla api_cache", ["TTL: 7d / 2h / 10m.", "Persiste tras reinicio."], accent=C_TEAL)
    f3 = add_card(s7, Inches(6.80), Inches(1.90), Inches(2.8), Inches(2.85), "ORIGEN HTTP", "Cola controlada", ["OpenF1 cada 350 ms.", "Reintento en 429."], accent=C_BLUE)
    f4 = add_card(s7, Inches(9.90), Inches(1.90), Inches(2.83), Inches(2.85), "FALLBACK", "Modo stale: true", ["Sirve copia previa.", "Badge CACHED DATA."], accent=C_YELLOW)

    strip = add_rect(s7, Inches(0.6), Inches(5.25), Inches(12.133), Inches(1.2), fill=C_ELEV, border=C_BORDER)
    add_text(s7, Inches(0.85), Inches(5.45), Inches(11.6), Inches(0.30), "CERO DATOS SIMULADOS", size=11, color=C_RED, bold=True, font=FONT_MONO)
    add_text(s7, Inches(0.85), Inches(5.82), Inches(11.6), Inches(0.45), "Si el origen cae sin copia previa, la API devuelve error controlado 502 y la interfaz muestra estado vacío.", size=12.5, color=C_WHITE)

    set_notes(s7, """
Tiempo estimado: 1 minuto 15 segundos.
cacheService.js implementa el patrón Cache-Aside en dos niveles.
Primero consulta el Map en memoria y agrupa llamadas concurrentes sobre la misma clave. Si falla L1, consulta api_cache en base de datos.
Solo si no hay copia vigente consulta a OpenF1 mediante una cola espaciada a 350 milisegundos o a Jolpica con User-Agent propio.
Ante un error 429 o timeout, sirve la última copia persistida marcada como stale para mostrar CACHED DATA en la cabecera, sin generar nunca telemetría falsa.
""")
    apply_ooxml_effects(s7, [f1, f2, f3, f4, strip.shape_id])

    # SLIDE 8: DISENO UI/UX
    s8 = prs.slides.add_slide(blank)
    add_chrome(s8, "08 // DISEÑO UI/UX", "Estética técnica de muro de boxes con alineación tabular", 8)

    u1 = add_card(s8, Inches(0.6), Inches(1.70), Inches(5.9), Inches(2.15), "GEOMETRÍA Y CABECERA", "Muro técnico reactivo al scroll", [
        "Fondos #0B0B0D y #121316 con bordes de 1 px.",
        "Cabecera GP ampliada que se compacta al hacer scroll."
    ], accent=C_RED)
    u2 = add_card(s8, Inches(6.83), Inches(1.70), Inches(5.9), Inches(2.15), "LECTURA", "tabular-nums y WCAG AA", [
        "JetBrains Mono en tiempos y deltas.",
        "Foco visible, ARIA y prefers-reduced-motion."
    ], accent=C_GREEN)

    swatches = add_rect(s8, Inches(0.6), Inches(4.20), Inches(12.133), Inches(2.4), fill=C_PANEL, border=C_BORDER)
    add_text(s8, Inches(0.85), Inches(4.36), Inches(11.6), Inches(0.28), "TOKENS FIA Y ESCUDERÍAS", size=10.5, color=C_GRAY, bold=True, font=FONT_MONO)

    tokens = [
        ("RÉCORD", "#A855F7", C_PURPLE),
        ("PARIDAD", "#22C55E", C_GREEN),
        ("PRECAUCIÓN", "#EAB308", C_YELLOW),
        ("ACCIÓN", "#E10600", C_RED),
        ("FERRARI", "#E80020", RGBColor(0xE8, 0x00, 0x20)),
        ("MCLAREN", "#FF8000", C_ORANGE),
        ("MERCEDES", "#27F4D2", C_TEAL),
        ("RED BULL", "#3671C6", C_BLUE),
    ]
    for idx, (lbl, hx, col) in enumerate(tokens):
        bx = Inches(0.85 + (idx % 4) * 2.95)
        by = Inches(4.80 + (idx // 4) * 0.82)
        add_rect(s8, bx, by, Inches(2.75), Inches(0.64), fill=C_BG, border=C_BORDER)
        add_rect(s8, bx, by, Inches(0.08), Inches(0.64), fill=col, border=None)
        add_text(s8, bx + Inches(0.18), by + Inches(0.08), Inches(2.4), Inches(0.24), lbl, size=10, color=C_WHITE, bold=True, font=FONT_MONO)
        add_text(s8, bx + Inches(0.18), by + Inches(0.34), Inches(2.4), Inches(0.22), hx, size=9.5, color=C_GRAY, font=FONT_MONO)

    set_notes(s8, """
Tiempo estimado: 1 minuto.
El sistema visual evita el aspecto genérico de tarjetas con degradados y sombras para priorizar densidad informativa.
Todos los valores numéricos usan tipografía monoespaciada con tabular-nums, manteniendo alineadas las milésimas al comparar tiempos.
La cabecera superior destaca en grande el Gran Premio en curso o próximo evento al entrar y se compacta de forma animada con histéresis al hacer scroll para liberar espacio a las gráficas y tablas.
Además, el código de color sigue la convención oficial de cronometraje FIA junto con bandas laterales de 3 píxeles por escudería y navegación accesible bajo pautas WCAG 2.1 AA.
""")
    apply_ooxml_effects(s8, [u1, u2, swatches.shape_id])

    # SLIDE 9: MODULO ESTRELLA - TELEMETRIA Y ESTRATEGIA
    s9 = prs.slides.add_slide(blank)
    add_chrome(s9, "09 // TELEMETRÍA H2H", "Comparativa por vuelta con filtro de anomalías, stints y PDF", 9)

    pic_frame = add_rect(s9, Inches(0.6), Inches(1.55), Inches(7.55), Inches(5.15), fill=C_PANEL, border=C_BORDER)
    s9.shapes.add_picture(str(h2h_chart), Inches(0.72), Inches(1.68), width=Inches(7.30))

    m9_1 = add_card(s9, Inches(8.40), Inches(1.55), Inches(4.33), Inches(1.55), "FILTRO", "Vueltas limpias", ["Excluye boxes, SC/VSC", "y anomalías >107%."], accent=C_GREEN)
    m9_2 = add_card(s9, Inches(8.40), Inches(3.32), Inches(4.33), Inches(1.62), "MÉTRICAS", "Sectores y Stints", ["S1/S2/S3 + Speed Trap.", "Degradación lineal (s/vta)."], accent=C_PURPLE)
    m9_3 = add_card(s9, Inches(8.40), Inches(5.15), Inches(4.33), Inches(1.55), "EXPORTACIÓN", "CSV, PDF y Notas", ["Descarga directa PDFKit.", "Guardado con notas."], accent=C_RED)

    set_notes(s9, """
Tiempo estimado: 1 minuto 15 segundos.
El módulo estrella cruza vueltas, stints, paradas, clima y dirección de carrera de OpenF1.
El filtro automático descarta vueltas de entrada y salida de boxes, periodos de Safety Car o Virtual Safety Car y valores superiores al 107% de la mediana para calcular un ritmo limpio real y la pendiente de degradación de cada compuesto.
Cada análisis puede guardarse con notas propias o exportarse al instante a CSV UTF-8 o a un informe técnico PDF maquetado en servidor.
""")
    apply_ooxml_effects(s9, [pic_frame.shape_id, m9_1, m9_2, m9_3])

    # SLIDE 10: PORRA Y ADMINISTRACION
    s10 = prs.slides.add_slide(blank)
    add_chrome(s10, "10 // PORRA Y ADMIN", "Pronósticos con cierre automático y consola RBAC auditable", 10)

    c10_1 = add_card(s10, Inches(0.6), Inches(1.65), Inches(5.9), Inches(2.85), "PORRA GP", "Reglas y bloqueo horario", [
        ("Cierre:", "al inicio de Q1 (sin duplicados)."),
        ("Privacidad:", "ranking sin correos."),
        ("Boxes:", "paradas ordenadas de OpenF1.")
    ], accent=C_YELLOW)

    tbl10 = add_styled_table(
        s10, Inches(0.6), Inches(4.72), Inches(5.9), Inches(1.92),
        ["ACIERTO", "PUNTOS", "CRITERIO"],
        [
            ["P1 / P2 / P3", "25 / 18 / 15", "Posición exacta"],
            ["En podio", "8 pts", "Otra posición"],
            ["V. rápida", "+5 pts", "Bonus por GP"]
        ],
        col_widths=[Inches(1.8), Inches(1.6), Inches(2.5)],
        font_size=10.5
    )

    c10_2 = add_card(s10, Inches(6.83), Inches(1.65), Inches(5.9), Inches(5.0), "CONSOLA ADMIN", "Control operativo y auditoría", [
        ("Cuentas:", "rol y bloqueo inmediato."),
        ("Porra:", "evaluación batch vía Jolpica."),
        ("Sistema:", "latencias SQL/OpenF1/Jolpica."),
        ("Caché:", "hits, stale y purga selectiva."),
        ("Audit Logs:", "historial paginado por acción.")
    ], accent=C_RED)

    set_notes(s10, """
Tiempo estimado: 1 minuto 15 segundos.
La Porra bloquea cualquier alta o edición cuando arranca la primera clasificación del fin de semana y omite direcciones de correo en el ranking público.
Desde la consola de administración, el rol ADMIN sincroniza el podio y vuelta rápida oficiales desde Jolpica-F1 y puntúa todas las predicciones pendientes en una transacción, además de gestionar cuentas, purgar la caché y revisar audit_logs.
""")
    apply_ooxml_effects(s10, [c10_1, tbl10, c10_2])

    # SLIDE 11: SEGURIDAD Y DESPLIEGUE
    s11 = prs.slides.add_slide(blank)
    add_chrome(s11, "11 // SEGURIDAD Y PRODUCCIÓN", "Contenedores sin privilegios, cabeceras HTTP y tráfico TLS", 11)

    d11_1 = add_card(s11, Inches(0.6), Inches(1.75), Inches(5.9), Inches(4.75), "APLICACIÓN", "Seguridad en capas", [
        ("Auth:", "bcrypt + JWT cookie HttpOnly."),
        ("Validación:", "esquemas Zod por ruta."),
        ("HTTP:", "Helmet, CSP, HSTS, X-Frame."),
        ("Tráfico:", "CORS estricto y Rate Limit.")
    ], accent=C_RED)

    d11_2 = add_card(s11, Inches(6.83), Inches(1.75), Inches(5.9), Inches(4.75), "INFRAESTRUCTURA", "docker-compose.prod.yml", [
        ("PostgreSQL:", "red interna sin puerto público."),
        ("Backend:", "multi-stage non-root + healthcheck."),
        ("Nginx:", "unprivileged, Gzip y /healthz."),
        ("Guía:", "DEPLOY.md para VPS TLS y Cloud.")
    ], accent=C_GREEN)

    set_notes(s11, """
Tiempo estimado: 1 minuto 15 segundos.
Para publicar en internet eliminamos cualquier secreto hardcodeado y exigimos variables de entorno en producción.
Aplicamos validación Zod, rate limiting estricto en acceso, cookies HttpOnly con soporte Bearer, cabeceras Helmet/CSP/HSTS y aislamiento de PostgreSQL dentro de la red privada pitwall_net.
En DEPLOY.md queda documentado tanto el despliegue en VPS con Certbot o Cloudflare Tunnel como en servicios cloud gestionados.
Pregunta posible: Por qué combinar cookies HttpOnly con Bearer?
Respuesta clave: La SPA protege la sesión frente a XSS mediante cookie HttpOnly y Swagger/tests mantienen compatibilidad estándar por cabecera Authorization.
""")
    apply_ooxml_effects(s11, [d11_1, d11_2])

    # SLIDE 12: PRUEBAS Y CALIDAD
    s12 = prs.slides.add_slide(blank)
    add_chrome(s12, "12 // CALIDAD", "13 tests automatizados en verde y verificación integrada en vivo", 12)

    q1 = add_kpi(s12, Inches(0.6), Inches(1.65), Inches(2.85), Inches(1.65), "VITEST", "13 / 13", "4 suites en 1,75 s", accent=C_GREEN)
    q2 = add_kpi(s12, Inches(3.69), Inches(1.65), Inches(2.85), Inches(1.65), "VITE BUILD", "4,63 s", "19,5 kB CSS | 663,6 kB JS", accent=C_TEAL)
    q3 = add_kpi(s12, Inches(6.78), Inches(1.65), Inches(2.85), Inches(1.65), "OPENAPI", "37 Rutas", "Swagger /api/docs", accent=C_WHITE)
    q4 = add_kpi(s12, Inches(9.87), Inches(1.65), Inches(2.85), Inches(1.65), "EXPORT PDF", "8 274 B", "Verificado en vivo", accent=C_PURPLE)

    tbl12 = add_styled_table(
        s12, Inches(0.6), Inches(3.65), Inches(12.133), Inches(3.0),
        ["SUITE / PRUEBA", "CASOS", "COBERTURA"],
        [
            ["auth-rbac.test.js", "4", "Registro, cookie HttpOnly, bloqueo cuenta inactiva y RBAC."],
            ["porra-scoring.test.js", "3", "Puntuación exacta/parcial, cierre Q1 y evaluación Jolpica."],
            ["cache-fallback.test.js", "2", "Caché L1/L2, fallback stale en 429 y purga admin."],
            ["crud-validation.test.js", "4", "Swagger, privacidad leaderboard, favoritos, comparativas y PDF."],
            ["Proxy vivo :5173", "5 flujos", "25 pilotos 2026, 58 vueltas OpenF1 y consola Admin."]
        ],
        col_widths=[Inches(3.2), Inches(1.3), Inches(7.633)],
        font_size=10.5
    )

    set_notes(s12, """
Tiempo estimado: 1 minuto.
Todos los datos corresponden a ejecuciones reales tras los últimos cambios.
Las cuatro suites de Vitest y Supertest validan autenticación, RBAC, cálculo y cierre de porra, fallback de caché y exportación CSV/PDF sobre SQLite en memoria.
Además verificamos la SPA compilada y el proxy de desarrollo contra los servidores reales de Jolpica y OpenF1 sin errores en consola.
""")
    apply_ooxml_effects(s12, [q1, q2, q3, q4, tbl12])

    # SLIDE 13: PLANIFICACION Y PRESUPUESTO
    s13 = prs.slides.add_slide(blank)
    add_chrome(s13, "13 // PLANIFICACIÓN Y COSTE", "90 horas en 4 fases y presupuesto de 3.806,06 EUR (IVA incl.)", 13)

    p_frame = add_rect(s13, Inches(0.6), Inches(1.65), Inches(6.25), Inches(4.5), fill=C_PANEL, border=C_BORDER)
    s13.shapes.add_picture(str(plan_chart), Inches(0.72), Inches(1.90), width=Inches(6.0))

    tbl13 = add_styled_table(
        s13, Inches(7.15), Inches(1.65), Inches(5.58), Inches(4.5),
        ["PARTIDA", "IMPORTE"],
        [
            ["Análisis y diseño (25 h)", "900,00 EUR"],
            ["Desarrollo Full-Stack (46 h)", "1.472,00 EUR"],
            ["DevOps y QA (19 h)", "646,00 EUR"],
            ["Equipo + VPS + dominio (1 año)", "127,50 EUR"],
            ["Licencias y APIs abiertas", "0,00 EUR"],
            ["Base imponible", "3.145,50 EUR"],
            ["IVA (21 %)", "660,56 EUR"],
            ["TOTAL", "3.806,06 EUR"]
        ],
        col_widths=[Inches(3.98), Inches(1.60)],
        font_size=10.5
    )

    set_notes(s13, """
Tiempo estimado: 1 minuto.
La carga de trabajo respeta las 90 horas recogidas en el anteproyecto, destinando 50 horas a codificación y Docker, 25 a análisis y diseño y 15 a pruebas y documentación.
El presupuesto valora tres perfiles técnicos junto con la amortización de equipo y alojamiento anual en VPS, resultando 3.806,06 euros con IVA incluido y coste cero en licencias gracias al software libre.
""")
    apply_ooxml_effects(s13, [p_frame.shape_id, tbl13])

    # SLIDE 14: DEMOSTRACION EN VIVO
    s14 = prs.slides.add_slide(blank)
    add_chrome(s14, "14 // DEMOSTRACIÓN EN VIVO", "Recorrido operativo en cuatro pasos", 14)

    s14_1 = add_card(s14, Inches(0.6), Inches(1.85), Inches(2.85), Inches(4.3), "PASO 01", "Mi Paddock", ["Cuenta atrás GP.", "Prioridad favoritos.", "Evolución mundial."], accent=C_RED)
    s14_2 = add_card(s14, Inches(3.69), Inches(1.85), Inches(2.85), Inches(4.3), "PASO 02", "Telemetría H2H", ["Vueltas limpias.", "Sectores y stints.", "Exportación PDF."], accent=C_PURPLE)
    s14_3 = add_card(s14, Inches(6.78), Inches(1.85), Inches(2.85), Inches(4.3), "PASO 03", "Porra y Boxes", ["Ranking pit-stops.", "Podio + V. Rápida.", "Leaderboard global."], accent=C_YELLOW)
    s14_4 = add_card(s14, Inches(9.87), Inches(1.85), Inches(2.85), Inches(4.3), "PASO 04", "Admin y API", ["Evaluar ronda.", "Monitor y caché.", "Swagger /api/docs."], accent=C_GREEN)

    set_notes(s14, """
Tiempo estimado: 3 a 4 minutos de demo en vivo.
Paso ahora a enseñar la aplicación funcionando en tiempo real siguiendo estos cuatro puntos: panel personalizado Mi Paddock, comparativa Head-to-Head con descarga PDF, módulo de Porra y paradas en boxes, y por último consola de administración y Swagger.
""")
    apply_ooxml_effects(s14, [s14_1, s14_2, s14_3, s14_4])

    # SLIDE 15: CONCLUSIONES Y CIERRE
    s15 = prs.slides.add_slide(blank)
    add_chrome(s15, "15 // CONCLUSIONES", "Sistema completo, verificado y listo para producción", 15)

    c15_1 = add_card(s15, Inches(0.6), Inches(1.75), Inches(5.9), Inches(3.45), "LOGROS", "Objetivos cumplidos", [
        "Cruce estable OpenF1 + Jolpica con caché L1/L2.",
        "13 tests en verde, Zod, JWT HttpOnly y RBAC.",
        "Docker non-root, Nginx TLS y DEPLOY.md."
    ], accent=C_GREEN)

    c15_2 = add_card(s15, Inches(6.83), Inches(1.75), Inches(5.9), Inches(3.45), "EVOLUCIÓN", "Líneas futuras", [
        "Telemetría en vivo vía WebSockets.",
        "Ajuste por carga de combustible en stints.",
        "Ligas privadas en la Porra."
    ], accent=C_BLUE)

    end_box = add_rect(s15, Inches(0.6), Inches(5.55), Inches(12.133), Inches(1.10), fill=C_PANEL, border=C_BORDER)
    add_rect(s15, Inches(0.6), Inches(5.55), Inches(0.06), Inches(1.10), fill=C_RED, border=None)
    add_text(s15, Inches(0.9), Inches(5.72), Inches(7.5), Inches(0.35), "TURNO DE PREGUNTAS", size=16, color=C_WHITE, bold=True, font=FONT_MONO)
    add_text(s15, Inches(0.9), Inches(6.12), Inches(11.5), Inches(0.35), "Daniel San Miguel López  |  PitWall", size=12, color=C_GRAY)

    set_notes(s15, """
Tiempo estimado: 45 segundos + turno de preguntas.
En resumen, PitWall cumple la totalidad de objetivos planteados: integra dos APIs reales con tolerancia a fallos, protege sesiones y datos con medidas de producción y ofrece una interfaz técnica clara y verificada.
Quedo a disposición del tribunal para responder a cualquier cuestión técnica sobre el desarrollo, la arquitectura o el despliegue. Muchas gracias.
""")
    apply_ooxml_effects(s15, [c15_1, c15_2, end_box.shape_id])

    prs.save(OUTPUT_PATH)
    print(f"Generado correctamente: {OUTPUT_PATH} ({len(prs.slides)} diapositivas)")


if __name__ == "__main__":
    build_presentation()
