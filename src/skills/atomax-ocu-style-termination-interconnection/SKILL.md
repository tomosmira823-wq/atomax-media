---
name: "atomax-ocu-style-termination-interconnection"
description: "Draw an Atomax OCU STYLE termination / interconnection diagram as DXF: terminal blocks in model space from the OCU template, project border and title block in the paper-space layout."
---

# Atomax OCU STYLE termination / interconnection (DXF)

Produces panel-to-panel termination / interconnection diagrams in the Atomax "OCU style":
left panel terminal box (FERRULE | TERMINAL | FERRULE | CORE) → cable route zone with cable
label → right panel terminal box (CORE | FERRULE | TERMINAL | FERRULE), with function descriptions
outboard of each box. **All diagram content goes in MODEL space at 1:1**; the **border /
title block lives in the paper-space LAYOUT** (one layout per sheet, viewport 1:1).


## Atomax house rules (every drawing – these override anything below that disagrees)

- **Text height 2.0 minimum** for everything on the drawing (labels, cable text, notes, holds), except where David has set a size for a fixed template cell: the revision-row description 1.7 and the REFERENCE DOCUMENTS list 1.75 (they fit their title-block cells), the cable note under a cable 1.8 (David's generator), and on the National Grid BCD the circuit lists 1.5 (template size at 1:1 on A1). Anywhere else a step below gives a smaller height, use 2.0 and make the box / pitch bigger to suit. Larger is fine for equipment names and headings.
- Multi-line text is MTEXT, never stacked single lines. Capitals, units written normally (mm², kW, kVA).
- **Nothing overlaps**: no text touching or crossing linework, cell lines or other text. Cables never overlap or cross each other: re-order before accepting a crossing. Runs are straight; a dog-leg only where two items cannot both be level.
- **Border by client**: Atomax jobs on the Atomax frame; BGEN jobs on the BGEN border; National Grid jobs on the National Grid sheet (from X11395-BGN-ZZ-XX-DR-E-7262: NG title box with NG and originator numbers, issue boxes along the bottom, no CDM box); other clients on their own title block when supplied. Use the **smallest sheet the drawing fits at 1:1** and **centre the drawing in the viewport**.
- **Numbers and revisions**: QS 006 (X + date - area - discipline - type - sequence). Revisions are always **two digits: P01, P02, A01, C01**. Revision history is cumulative, newest on top. Changed items get a revision triangle with the revision number; open items a HOLD cloud and a note.
- **Notes column**: NOTES, then the LEGEND (key) under the notes, then REFERENCE DOCUMENTS (drawing number - title). Note 1 says where the information came from and, if it is unverified site information, that it must be cross-checked on site.
- **Only what is written**: tags, cable numbers, cores, sizes, ratings and terminals exactly as in the source. Never invent a tag; where the source gives only a description, use the description. Obvious typos in the source are flagged, not copied. Unknowns are TBC with a note.

## Inputs
1. **Template DXF**: `Template - Terminations OCU style.dxf` (attached, or from the project /
   standards folder). It supplies layers (`PDF4_EF8001G5XX_SCHEMEL`, `PDF4_Text`, `RED MARK UP 2`),
   text style `PDF ArialMT`, the A3 layout `Layout1` (DWG To PDF.pc3, ISO_expand_A3, acadlt.ctb),
   the 1:1 viewport and the Atomax `TITLE BOX` block. If it isn't available, ask for it. Do not
   rebuild the border by hand.
2. **Termination data**: from the cable schedule / schematics / wiring diagrams the user supplies.
   Capture it as JSON (schema below) or as the Excel input (sheets `TitleBlock`, `Cores`, one row per core).
   Never invent terminal numbers, cable tags or core counts: unknowns stay blank / `XXX` and are reported.
3. **Border choice** (per project):
   - Default: the Atomax A3 border already in the template layout (title block filled automatically).
   - Client / project border: `--border client_border.dxf` (the layout entities or model-space
     geometry of that DXF are imported into the layout) + `--viewport x0,y0,x1,y1` = drawable
     paper window in mm. Fill its block attributes via `title_block.attributes` {TAG: value};
     `{sheet}` / `{sheets}` placeholders are substituted per sheet.
   - Choose the border from the client/DNO/site standard named in the project (e.g. a client-specific
     frame for DNO work). If the project doesn't state one, use the Atomax A3 border and say so.

## JSON schema
```json
{"title_block": {"drawing_number":"X######-####-##-##-####","revision":"P01","site":"",
   "title_lines":["SITE","INTERCONNECTION DIAGRAM","PANEL A TO PANEL B",""],
   "originator_number":"","drawn":"","checked":"","date":"DD/MM/YYYY","status":"S3",
   "attributes": {"OPTIONAL_TAG":"value for project border blocks"}},
 "border": "optional path to project border DXF",
 "groups": [{"left_panel":"11 kV SWITCHBOARD K10","right_panel":"TX1-NER",
   "cables":[{"tag":"C101","label":"optional, default {tag}_{n}CORE_{csa}mm²","csa":"2.5","cores":12,
     "confirm_on_site":false,"note":"optional small text under cable label",
     "cores_data":[{"core":"1","l_desc":"BUCHHOLZ ALARM","l_fer_out":"","l_term":"XDC 51","l_fer_in":"",
                    "r_fer_in":"","r_term":"L21","r_fer_out":"","r_desc":"BUCHHOLZ ALARM"}]}]}]}
```
Excel input (`Cores` sheet columns): Left Panel, Right Panel, Cable Tag, Cable Label, CSA (mm²), Cores (total),
Core, Left Description, Left Ferrule (wiring), Left Terminal, Left Ferrule (cable), Right Ferrule (cable),
Right Terminal, Right Ferrule (wiring), Right Description, Confirm On Site (Y/N), Note. `TitleBlock` sheet:
Field | Value rows (drawing_number, revision, site, title_1..title_4, originator_number, drawn, checked, date,
status, border). Rows with the same Left+Right Panel form one group; rows with the same Cable Tag form one cable.

Conventions applied automatically: blank ferrules take the terminal ref; if declared cores > listed cores, the extra
cores are drawn `SPARE`; consecutive identical descriptions are merged and centred; a panel name is repeated only
when it changes on the sheet; `confirm_on_site` adds the red revcloud "CABLE NUMBER AND NUMBER OF
CORES TO BE CONFIRMED BY SITE…" note (layer `RED MARK UP 2`). The template's own red mark-ups are stripped.

HOLDS (David, Nov 2026): the generator has no notes panel. If holds are added to a sheet (in the project border's notes area or as model-space text), put them under their own `HOLDS (H1 = HOLD 1, H2 = HOLD 2 ...)` heading after any notes and number them from 1. Never continue the count from the last note, and do not prefix the text with `H1 -`. Refer to them on the drawing as H1, H2 …

## Workflow
1. `pip install ezdxf matplotlib openpyxl --break-system-packages` (if missing).
2. Save the two scripts below as `build_ocu_interconnection.py` and `render_check.py`, and
   pass the template with `--template`.
3. Extract the data into JSON/XLSX. Group by panel pair and keep the cable/core order from the schedule.
4. Build:
   `python build_ocu_interconnection.py data.json OUT.dxf --template TEMPLATE.dxf --report qa.json [--border B.dxf --viewport x0,y0,x1,y1]`
5. Render and check EVERY layout: `python render_check.py OUT.dxf OUT` → `OUT_Sheet_n.png` + `OUT.pdf`.
   Look at each PNG: text sits inside its cell, descriptions don't hit the border, labels stay inside the
   cable zone, the title block is correct (sheet n of N, revision, title lines) and nothing sits under the title block.
6. Review `qa.json`: warnings (missing terminals, core-count mismatch, long text) and info
   (several cores on one terminal: confirm common/loop and the terminal's conductor rating).
   Raise these with the user. Don't silently "fix" design data.
7. Deliver the DXF (and the PDF from the native layouts) named by drawing number.
   State the border used, the sheet count and any open QA points.

## Geometry (measured from the OCU template, do not change)
- Box width 77.2925; left box X0 1659.6761, columns 0/17.937/43.892/61.830/77.293;
  right box X0 1827.1876, columns 0/15.463/33.400/59.355/77.293.
- Header 13.7445 high (text 3.725 below top), core rows 6.8518, text h 2.2063 `PDF ArialMT`, MTEXT attach 5.
- First header top at y 601.188; keep content above y 406 (title block). About 26 cores max per cable per sheet;
  longer cables are split "(1 OF 2)". Each further sheet is drawn 600 mm to the right in model space, with its own
  layout `Sheet n` (viewport view centre shifted).
- Core ticks run to x 1743.943 (L) / 1820.213 (R), bus lines between the extreme ticks, the cable line crosses at the
  middle of the bundle, cable-zone lines at x 1757.279 / 1806.878 (colour 7, lw 0.25).
- Gap between cables in a group 2.481 (header on the first cable only); gap between groups 9.356; panel name 5.244 above header.
- Template paper-space items filled: TITLE BOX attribs by order [drawing no, sheet, sheets, revision,
  originator no, site, title 1-4]; handles CE7 issue, 2A3E drawn, 2A3F checked, 2A40 date, 192C status.
  If a different revision of the template is supplied and the handles differ, update these constants.

## Limitations
- Straight panel-to-panel cables only (no intermediate marshalling hops in one block; draw those as two groups).
- With a project border, the 406 mm bottom limit and the top start are still template-based. Set `--viewport`
  so the window covers model y 374–619, or adjust `TOP_Y`/`BOTTOM_LIMIT`.
- The ezdxf render is a check, not a plot. The final PDF for issue should be plotted from the DXF layout in AutoCAD,
  where the CTB/pen settings apply.

## scripts/build_ocu_interconnection.py
```python
#!/usr/bin/env python3
"""
Atomax OCU STYLE termination / interconnection diagram generator.

Draws termination/interconnection blocks in MODEL SPACE using the exact
geometry of 'Template - Terminations OCU style.dxf', paginates them into
A3 sheets, and places a border + filled title block in each LAYOUT
(one layout per sheet, viewport at 1:1).

Usage:
  python build_ocu_interconnection.py INPUT.(json|xlsx) OUTPUT.dxf
        [--template TEMPLATE.dxf] [--border BORDER.dxf]
        [--viewport x0,y0,x1,y1] [--report report.json]
"""
import argparse, copy, json, math, os, sys
import ezdxf
from ezdxf.addons import Importer

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_TEMPLATE = os.path.join(HERE, "..", "assets", "Template_Terminations_OCU_style.dxf")

# ---------------------------------------------------------------- geometry
# All values measured from the OCU template (model units = paper mm, VP 1:1)
LX0 = 1659.676128690417                       # left terminal box, left edge
LCOLS = [0.0, 17.937428094482, 43.892497937010, 61.829926031492, 77.292520831296]
#         FERRULE(wiring) | TERMINAL | FERRULE(cable) | CORE
RX0 = 1827.187572354963                       # right terminal box, left edge
RCOLS = [0.0, 15.462594799804, 33.400022894286, 59.355092736814, 77.292520831296]
#         CORE | FERRULE(cable) | TERMINAL | FERRULE(wiring)
BOX_W = 77.292520831296
L_TICK_X = 1743.943179715805                  # cable bus line, left
R_TICK_X = 1820.213042160872                  # cable bus line, right
ZONE_X = (1757.27864507225, 1806.877576804424)  # cable-route zone lines
CABLE_MID_X = (ZONE_X[0] + ZONE_X[1]) / 2
HDR_H = 13.744528710938                       # header row height
ROW_H = 6.851811187744                        # core row height
CABLE_GAP = 2.4808                            # gap between cables in a group
GROUP_GAP = 9.3561                            # gap between groups (incl. name)
NAME_DY = 5.2440                              # panel name above header top
HDR_TXT_DY = 3.7247                           # header text below header top
DESC_DX = 11.5308                             # description offset from box
TXT_H = 2.206337300353943
TOP_Y = 601.1879616204571                     # first header top on a sheet
BOTTOM_LIMIT = 406.0                          # keep clear of title block
SHEET_DX = 600.0                              # model x-offset per sheet
VP_VIEW_CENTRE = (1781.848776004034, 496.8508193333746)
ZONE_TOP_EXTRA = 7.7162                       # zone lines start above 1st header

LAY_LINE = "PDF4_EF8001G5XX_SCHEMEL"
LAY_TXT = "PDF4_Text"
LAY_MARK = "RED MARK UP 2"
STYLE = "PDF ArialMT"

# paper-space template entities (handles in the supplied template)
H_ISSUE, H_DRAWN, H_CHECKED, H_DATE, H_STATUS = "CE7", "2A3E", "2A3F", "2A40", "192C"
TITLE_ATTR_ORDER = ["drawing_number", "sheet", "sheets", "revision",
                    "originator_number", "site", "title_1", "title_2",
                    "title_3", "title_4"]

warnings = []
infos = []


def info(msg):
    infos.append(msg)


def warn(msg):
    warnings.append(msg)
    print("WARNING:", msg, file=sys.stderr)


# ---------------------------------------------------------------- input
def load_input(path):
    if path.lower().endswith(".json"):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    if path.lower().endswith((".xlsx", ".xlsm")):
        return load_xlsx(path)
    raise SystemExit("Input must be .json or .xlsx")


def _s(v):
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def load_xlsx(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True)
    data = {"title_block": {}, "groups": []}
    if "TitleBlock" in wb.sheetnames:
        for row in wb["TitleBlock"].iter_rows(min_row=2, values_only=True):
            if row and row[0]:
                data["title_block"][_s(row[0])] = _s(row[1])
        if data["title_block"].get("border"):
            data["border"] = data["title_block"].pop("border")
    ws = wb["Cores"]
    hdr = [_s(c).lower() for c in next(ws.iter_rows(min_row=1, max_row=1, values_only=True))]
    col = {h: i for i, h in enumerate(hdr)}

    def g(r, name):
        i = col.get(name)
        return _s(r[i]) if i is not None and i < len(r) else ""

    groups, gidx = [], {}
    for r in ws.iter_rows(min_row=2, values_only=True):
        if not r or not any(r):
            continue
        lp, rp, tag = g(r, "left panel"), g(r, "right panel"), g(r, "cable tag")
        if not tag:
            continue
        gk = (lp, rp)
        if gk not in gidx:
            gidx[gk] = {"left_panel": lp, "right_panel": rp, "cables": [], "_c": {}}
            groups.append(gidx[gk])
        grp = gidx[gk]
        if tag not in grp["_c"]:
            cab = {"tag": tag, "label": g(r, "cable label"), "csa": g(r, "csa (mm²)") or g(r, "csa"),
                   "cores": g(r, "cores (total)"), "confirm_on_site": g(r, "confirm on site").upper().startswith("Y"),
                   "note": g(r, "note"), "cores_data": []}
            grp["_c"][tag] = cab
            grp["cables"].append(cab)
        grp["_c"][tag]["cores_data"].append({
            "core": g(r, "core"),
            "l_desc": g(r, "left description"), "l_fer_out": g(r, "left ferrule (wiring)"),
            "l_term": g(r, "left terminal"), "l_fer_in": g(r, "left ferrule (cable)"),
            "r_fer_in": g(r, "right ferrule (cable)"), "r_term": g(r, "right terminal"),
            "r_fer_out": g(r, "right ferrule (wiring)"), "r_desc": g(r, "right description"),
        })
    for grp in groups:
        grp.pop("_c")
    data["groups"] = groups
    return data


def normalise(data):
    for gi, grp in enumerate(data["groups"]):
        for cab in grp["cables"]:
            cd = cab.get("cores_data", [])
            n = int(cab.get("cores") or len(cd) or 0)
            if cab.get("cores") and int(cab["cores"]) != len(cd):
                if len(cd) < n:
                    warn(f"{cab['tag']}: {n} cores declared, {len(cd)} listed - remaining shown as SPARE")
                    for k in range(len(cd), n):
                        cd.append({"core": str(k + 1), "l_term": "SPARE", "r_term": "SPARE", "spare": True})
                else:
                    warn(f"{cab['tag']}: {n} cores declared but {len(cd)} listed - check cable size")
            for i, c in enumerate(cd):
                c.setdefault("core", str(i + 1))
                c["core"] = _s(c["core"]) or str(i + 1)
                for k in ("l_desc", "l_fer_out", "l_term", "l_fer_in", "r_fer_in", "r_term", "r_fer_out", "r_desc"):
                    c[k] = _s(c.get(k))
                if c.get("spare") or c["l_term"].upper() == "SPARE":
                    c["l_term"] = c["l_term"] or "SPARE"
                    c["r_term"] = c["r_term"] or "SPARE"
                # OCU convention: ferrules carry the terminal reference unless stated
                if c["l_term"].upper() != "SPARE":
                    c["l_fer_out"] = c["l_fer_out"] or c["l_term"]
                    c["l_fer_in"] = c["l_fer_in"] or c["l_term"]
                if c["r_term"].upper() != "SPARE":
                    c["r_fer_in"] = c["r_fer_in"] or c["r_term"]
                    c["r_fer_out"] = c["r_fer_out"] or c["r_term"]
                if not c["l_term"] or not c["r_term"]:
                    warn(f"{cab['tag']} core {c['core']}: missing terminal reference")
                for k in ("l_desc", "r_desc"):
                    if len(c[k]) > 30:
                        warn(f"{cab['tag']} core {c['core']}: description '{c[k]}' >30 chars, may clip at border")
            cab["cores_data"] = cd
            if not cab.get("label"):
                csa = _s(cab.get("csa"))
                cab["label"] = f"{cab['tag']}_{len(cd)}CORE" + (f"_{csa}mm²" if csa else "")
            if len(cab["label"]) > 26:
                warn(f"{cab['tag']}: cable label '{cab['label']}' >26 chars, may overrun cable zone")
    # multiple cores landing on one terminal: normal for commons, so report once per terminal
    seen = {}
    for grp in data["groups"]:
        for cab in grp["cables"]:
            for c in cab["cores_data"]:
                for panel, term in ((grp["left_panel"], c["l_term"]), (grp["right_panel"], c["r_term"])):
                    if term and term.upper() != "SPARE":
                        seen.setdefault((panel, term), []).append(f"{cab['tag']}/{c['core']}")
    for (panel, term), uses in seen.items():
        if len(uses) > 1:
            info(f"'{panel}' terminal {term} takes {len(uses)} cores ({', '.join(uses)}) - confirm common/loop and max conductors per terminal")
    return data


# ---------------------------------------------------------------- pagination
def paginate(data):
    """Returns list of sheets; each sheet = list of group-blocks:
       {left_panel,right_panel,cables:[{...cab, cores_data:slice, part}]}"""
    usable = TOP_Y - BOTTOM_LIMIT
    max_rows_alone = int((usable - HDR_H) // ROW_H)
    sheets, cur, y = [], [], TOP_Y

    def new_sheet():
        nonlocal cur, y
        if cur:
            sheets.append(cur)
        cur, y = [], TOP_Y

    for grp in data["groups"]:
        # split oversize cables into parts
        cab_parts = []
        for cab in grp["cables"]:
            cd = cab["cores_data"]
            if len(cd) <= max_rows_alone:
                cab_parts.append(dict(cab))
            else:
                chunks = [cd[i:i + max_rows_alone] for i in range(0, len(cd), max_rows_alone)]
                for k, ch in enumerate(chunks):
                    p = dict(cab)
                    p["cores_data"] = ch
                    p["part"] = (k + 1, len(chunks))
                    cab_parts.append(p)
        block = None
        for cab in cab_parts:
            need = len(cab["cores_data"]) * ROW_H
            if block is None:
                need += HDR_H + (0 if not cur else GROUP_GAP)
            else:
                need += CABLE_GAP
            if y - need < BOTTOM_LIMIT:
                new_sheet()
                block = None
                need = HDR_H + len(cab["cores_data"]) * ROW_H
            if block is None:
                if cur:
                    y -= GROUP_GAP
                block = {"left_panel": grp["left_panel"], "right_panel": grp["right_panel"],
                         "cables": [], "top": y}
                cur.append(block)
                y -= HDR_H
            else:
                y -= CABLE_GAP
            cab["top"] = y
            block["cables"].append(cab)
            y -= len(cab["cores_data"]) * ROW_H
            block["bottom"] = y
    new_sheet()
    return sheets


# ---------------------------------------------------------------- drawing
def txt(msp, s, x, y, attach=5, h=TXT_H, layer=LAY_TXT):
    if not s:
        return
    m = msp.add_mtext(s, dxfattribs={"layer": layer, "style": STYLE, "char_height": h})
    m.dxf.attachment_point = attach
    m.dxf.insert = (x, y)
    return m


def line(msp, a, b):
    msp.add_line(a, b, dxfattribs={"layer": LAY_LINE})


def tick(msp, a, b):
    msp.add_lwpolyline([a, b], dxfattribs={"layer": LAY_LINE, "lineweight": 25})


def revcloud(msp, x0, y0, x1, y1, arc=2.5):
    pts = []
    def edge(ax, ay, bx, by):
        L = math.hypot(bx - ax, by - ay)
        n = max(1, round(L / arc))
        for i in range(n):
            pts.append((ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 0, 0, 0.52056705))
    edge(x0, y1, x0, y0); edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1)
    msp.add_lwpolyline(pts, format="xyseb", close=True, dxfattribs={"layer": LAY_MARK})


def draw_box(msp, ox, x0, cols, top, nrows, header):
    h_total = (HDR_H if header else 0) + nrows * ROW_H
    bot = top - h_total
    msp.add_lwpolyline([(ox + x0, top), (ox + x0 + BOX_W, top), (ox + x0 + BOX_W, bot), (ox + x0, bot)],
                       close=True, dxfattribs={"layer": LAY_LINE})
    for c in cols[1:-1]:
        line(msp, (ox + x0 + c, top), (ox + x0 + c, bot))
    y = top - (HDR_H if header else 0)
    rows_top = y
    for i in range(nrows - (0 if header else 1)):
        if header and i == 0:
            line(msp, (ox + x0, y), (ox + x0 + BOX_W, y))
        y -= ROW_H
        if y > bot + 0.01:
            line(msp, (ox + x0, y), (ox + x0 + BOX_W, y))
    return rows_top, bot


def merged_descs(cd, key):
    """yield (desc, first_idx, last_idx) merging consecutive identical descriptions"""
    out, i = [], 0
    while i < len(cd):
        d = cd[i][key]
        j = i
        while j + 1 < len(cd) and d and cd[j + 1][key] == d:
            j += 1
        if d:
            out.append((d, i, j))
        i = j + 1
    return out


def draw_block(msp, ox, block, prev):
    top = block["top"]
    cx = lambda x0, cols, k: ox + x0 + (cols[k] + cols[k + 1]) / 2
    # panel names (OCU style: a name is repeated only when it changes on the sheet)
    if prev is None or prev["left_panel"] != block["left_panel"]:
        txt(msp, "\\L" + block["left_panel"], ox + LX0 + BOX_W / 2, top + NAME_DY)
    if prev is None or prev["right_panel"] != block["right_panel"]:
        txt(msp, "\\L" + block["right_panel"], ox + RX0 + BOX_W / 2, top + NAME_DY)
    # header texts
    for k, s in enumerate(["FERRULE", "TERMINAL", "FERRULE", "CORE"]):
        txt(msp, s, cx(LX0, LCOLS, k), top - HDR_TXT_DY)
    for k, s in enumerate(["CORE", "FERRULE", "TERMINAL", "FERRULE"]):
        txt(msp, s, cx(RX0, RCOLS, k), top - HDR_TXT_DY)
    for ci, cab in enumerate(block["cables"]):
        cd = cab["cores_data"]
        n = len(cd)
        header = ci == 0
        btop = top if header else cab["top"]
        rtop, _ = draw_box(msp, ox, LX0, LCOLS, btop, n, header)
        draw_box(msp, ox, RX0, RCOLS, btop, n, header)
        mids = [rtop - ROW_H * (i + 0.5) for i in range(n)]
        for i, c in enumerate(cd):
            ty = mids[i] - 0.28
            for k, s in enumerate([c["l_fer_out"], c["l_term"], c["l_fer_in"], c["core"]]):
                txt(msp, s, cx(LX0, LCOLS, k), ty)
            for k, s in enumerate([c["core"], c["r_fer_in"], c["r_term"], c["r_fer_out"]]):
                txt(msp, s, cx(RX0, RCOLS, k), ty)
            # core ticks
            tick(msp, (ox + LX0 + BOX_W, mids[i]), (ox + L_TICK_X, mids[i]))
            tick(msp, (ox + RX0, mids[i]), (ox + R_TICK_X, mids[i]))
        for key, x, att in (("l_desc", ox + LX0 - DESC_DX, 6), ("r_desc", ox + RX0 + BOX_W + DESC_DX, 4)):
            for d, a, b in merged_descs(cd, key):
                txt(msp, d, x, (mids[a] + mids[b]) / 2, attach=att)
        # cable bus + cable
        if n > 1:
            line(msp, (ox + L_TICK_X, mids[-1]), (ox + L_TICK_X, mids[0]))
            line(msp, (ox + R_TICK_X, mids[-1]), (ox + R_TICK_X, mids[0]))
        k = n // 2
        cy = rtop - ROW_H * k if n % 2 == 0 else mids[k]
        line(msp, (ox + L_TICK_X, cy), (ox + R_TICK_X, cy))
        label = cab["label"]
        if cab.get("part"):
            label += f" ({cab['part'][0]} OF {cab['part'][1]})"
        txt(msp, label, ox + CABLE_MID_X, cy + 0.6, attach=8)
        ny = cy - 1.2
        if cab.get("note"):
            txt(msp, cab["note"], ox + CABLE_MID_X, ny, attach=2, h=1.8)
            ny -= 2.6 * (1 + len(cab["note"]) // 24)
        if cab.get("confirm_on_site"):
            w = 42.61
            m = msp.add_mtext("CABLE NUMBER AND NUMBER OF CORES TO BE CONFIRMED BY SITE AS THIS MAY ALREADY BE INSTALLED",
                              dxfattribs={"layer": LAY_MARK, "style": STYLE, "char_height": TXT_H})
            m.dxf.attachment_point = 2
            m.dxf.insert = (ox + CABLE_MID_X, ny - 1.5)
            m.dxf.width = w
            revcloud(msp, ox + CABLE_MID_X - 23.1, ny - 1.5 - 4 * 3.7 - 2.5, ox + CABLE_MID_X + 23.1, cy + 4.6)


def draw_sheet(msp, sheet, si):
    ox = si * SHEET_DX
    for bi, block in enumerate(sheet):
        draw_block(msp, ox, block, sheet[bi - 1] if bi else None)
    top = sheet[0]["top"] + ZONE_TOP_EXTRA
    bot = sheet[-1]["bottom"]
    for zx in ZONE_X:
        msp.add_lwpolyline([(ox + zx, top), (ox + zx, bot)],
                           dxfattribs={"layer": LAY_LINE, "lineweight": 25, "color": 7})


# ---------------------------------------------------------------- layouts / border
def clear_model(doc):
    msp = doc.modelspace()
    for e in list(msp):
        if e.dxf.layer.upper().startswith("PDF") or e.dxf.layer == LAY_MARK:
            msp.delete_entity(e)


def apply_border(doc, border_path, vp_rect):
    """Replace template border/title block in Layout1 with a project border."""
    ps = doc.layout("Layout1")
    vps = [e for e in ps.query("VIEWPORT") if e.dxf.id != 1]
    for e in list(ps):
        if e.dxftype() != "VIEWPORT":
            ps.delete_entity(e)
    src = ezdxf.readfile(border_path)
    src_layout = None
    for lay in src.layouts:
        if lay.name != "Model" and len([e for e in lay if e.dxftype() != "VIEWPORT"]):
            src_layout = lay
            break
    imp = Importer(src, doc)
    if src_layout is not None:
        imp.import_entities([e for e in src_layout if e.dxftype() != "VIEWPORT"], ps)
    else:
        imp.import_entities(list(src.modelspace()), ps)
    imp.finalize()
    if vp_rect and vps:
        x0, y0, x1, y1 = vp_rect
        v = vps[0]
        v.dxf.center = ((x0 + x1) / 2, (y0 + y1) / 2)
        v.dxf.width, v.dxf.height = x1 - x0, y1 - y0
        v.dxf.view_height = y1 - y0
    print(f"Project border imported from {border_path}")


def set_entity_text(ps, handle, value):
    if value is None:
        return
    for e in ps:
        if e.dxf.handle == handle:
            if e.dxftype() == "TEXT":
                e.dxf.text = value
            else:
                prefix = "\\pxqc;" if e.text.startswith("\\pxqc;") else ""
                e.text = prefix + value
            return True


def fill_title(ps, tb, sheet_no, sheets, use_template_border):
    vals = dict(tb)
    vals["sheet"], vals["sheets"] = str(sheet_no), str(sheets)
    titles = tb.get("title_lines", [])
    for i in range(4):
        vals.setdefault(f"title_{i+1}", titles[i] if i < len(titles) else "")
    attr_map = tb.get("attributes", {})  # explicit TAG -> value for project borders
    for ins in ps.query("INSERT"):
        if ins.dxf.name == "TITLE BOX" and use_template_border:
            for a, key in zip(ins.attribs, TITLE_ATTR_ORDER):
                if key in vals and vals[key] is not None:
                    a.dxf.text = str(vals[key])
        for a in ins.attribs:
            if a.dxf.tag in attr_map:
                v = str(attr_map[a.dxf.tag]).replace("{sheet}", str(sheet_no)).replace("{sheets}", str(sheets))
                a.dxf.text = v
    if use_template_border:
        set_entity_text(ps, H_ISSUE, tb.get("revision"))
        set_entity_text(ps, H_DRAWN, tb.get("drawn"))
        set_entity_text(ps, H_CHECKED, tb.get("checked"))
        set_entity_text(ps, H_DATE, tb.get("date"))
        set_entity_text(ps, H_STATUS, tb.get("status"))


def clone_layout(doc, src_name, new_name):
    src = doc.layout(src_name)
    attribs = src.dxf_layout.dxf.all_existing_dxf_attribs()
    keep = {k: v for k, v in attribs.items() if k not in (
        "handle", "owner", "name", "taborder", "block_record_handle", "viewport_handle")}
    new = doc.layouts.new(new_name)
    for k, v in keep.items():
        try:
            new.dxf_layout.dxf.set(k, v)
        except Exception:
            pass
    for e in src:
        if e.dxftype() == "VIEWPORT" and e.dxf.id == 1:
            continue
        if e.dxftype() in ("POLYLINE",) and e.reactors and e.reactors.get():
            continue  # hatch boundary helpers - hatch itself carries geometry
        try:
            new.add_entity(e.copy())
        except Exception as ex:
            warn(f"Could not copy {e.dxftype()} {e.dxf.handle} to {new_name}: {ex}")
    return new


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--template", default=DEFAULT_TEMPLATE)
    ap.add_argument("--border", help="project border DXF to place in the layout(s)")
    ap.add_argument("--viewport", help="paper-space drawable window x0,y0,x1,y1 (mm) for a project border")
    ap.add_argument("--report", help="write QA report JSON here")
    a = ap.parse_args()

    data = normalise(load_input(a.input))
    tb = data.get("title_block", {})
    border = a.border or data.get("border")
    vp_rect = tuple(float(v) for v in a.viewport.split(",")) if a.viewport else None

    doc = ezdxf.readfile(a.template)
    clear_model(doc)
    ps1 = doc.layout("Layout1")
    for e in list(ps1):                                  # strip template red-line markups
        if e.dxf.layer == LAY_MARK:
            ps1.delete_entity(e)
    if border:
        apply_border(doc, border, vp_rect)

    sheets = paginate(data)
    msp = doc.modelspace()
    for si, sh in enumerate(sheets):
        draw_sheet(msp, sh, si)

    n = len(sheets)
    doc.layouts.rename("Layout1", "Sheet 1")
    for si in range(1, n):
        clone_layout(doc, "Sheet 1", f"Sheet {si + 1}")
    for si in range(n):
        ps = doc.layout(f"Sheet {si + 1}")
        for v in ps.query("VIEWPORT"):
            if v.dxf.get("status", 1) == 1 or v.dxf.width > 420:   # paper-space overall viewport
                continue
            v.dxf.view_center_point = (VP_VIEW_CENTRE[0] + si * SHEET_DX, VP_VIEW_CENTRE[1])
        fill_title(ps, tb, si + 1, n, use_template_border=not border)
    doc.set_modelspace_vport(height=260, center=(VP_VIEW_CENTRE[0], VP_VIEW_CENTRE[1]))
    auditor = doc.audit()
    for err in auditor.errors:
        warn(f"Audit: {err.message}")
    doc.saveas(a.output)

    rep = {"output": a.output, "sheets": n,
           "cables": sum(len(b["cables"]) for s in sheets for b in s),
           "cores": sum(len(c["cores_data"]) for s in sheets for b in s for c in b["cables"]),
           "warnings": warnings, "info": infos}
    if a.report:
        with open(a.report, "w", encoding="utf-8") as f:
            json.dump(rep, f, indent=2)
    print(json.dumps(rep, indent=2))


if __name__ == "__main__":
    main()
```

## scripts/render_check.py
```python
#!/usr/bin/env python3
"""Render every paper-space layout of a DXF to PNG (visual check) and one A3 PDF.
Usage: python render_check.py drawing.dxf out_prefix [layout ...]"""
import sys, ezdxf, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from ezdxf.addons.drawing import RenderContext, Frontend
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, BackgroundPolicy, ColorPolicy

d = ezdxf.readfile(sys.argv[1]); out = sys.argv[2]
names = [l.name for l in d.layouts if l.name != "Model"] if len(sys.argv) < 4 else sys.argv[3:]
cfg = Configuration(background_policy=BackgroundPolicy.WHITE, color_policy=ColorPolicy.BLACK)
with PdfPages(out + ".pdf") as pdf:
    for n in names:
        fig = plt.figure(figsize=(16.54, 11.69)); ax = fig.add_axes([0, 0, 1, 1])
        Frontend(RenderContext(d), MatplotlibBackend(ax), config=cfg).draw_layout(d.layout(n), finalize=True)
        fn = f"{out}_{n.replace(' ', '_')}.png"; fig.savefig(fn, dpi=110); pdf.savefig(fig); plt.close(fig)
        print(fn)
print(out + ".pdf")
```