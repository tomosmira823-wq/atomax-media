---
name: "atomax-standard-termination-interconnection"
description: "Draw an Atomax standard termination / interconnection diagram (field device → cable → JB → multicore → panel/RIO terminals) as DXF from TEMPLATE - TERMINATION DRAWINGS.dxf, diagram in model space, project border in the layout."
---

# Atomax Standard Termination / Interconnection (DXF)

Produces one DXF per drawing number, built on top of a **copy** of `TEMPLATE - TERMINATION DRAWINGS.dxf`:

- **Model space** – the termination / interconnection diagram, 1:1 mm in sheet coordinates, drawn in the template's own style and layers (device box + cloud, terminal boxes, red cores, yellow cable boxes, JB with in | link | out terminals, multicore, destination terminal strip, divider, zone headings, IO-card tables, notes). Multi-sheet drawings: each sheet's diagram sits 1000 mm to the right of the previous one.
- **Paper space** – one layout per sheet (named after the drawing number, `… SHT n` for multi-sheet) holding the **project-specific border** + title block + revision rows, and ONE display-locked 1:1 viewport onto that sheet.

Work like a senior E&I design engineer: the drawing is a site wiring instruction, so every core, terminal and ferrule must be traceable to the source and nothing is guessed.


## Atomax house rules (every drawing – these override anything below that disagrees)

- **Text height 2.0 minimum** for everything on the drawing (labels, cable text, notes, holds), except where David has set a size for a fixed template cell: the revision-row description 1.7 and the REFERENCE DOCUMENTS list 1.75 (they fit their title-block cells), and on the National Grid BCD the circuit lists 1.5 (template size at 1:1 on A1). Anywhere else a step below gives a smaller height, use 2.0 and make the box / pitch bigger to suit. Larger is fine for equipment names and headings.
- Multi-line text is MTEXT, never stacked single lines. Capitals, units written normally (mm², kW, kVA).
- **Nothing overlaps**: no text touching or crossing linework, cell lines or other text. Cables never overlap or cross each other: re-order before accepting a crossing. Runs are straight; a dog-leg only where two items cannot both be level.
- **Border by client**: Atomax jobs on the Atomax frame; BGEN jobs on the BGEN border; National Grid jobs on the National Grid sheet (from X11395-BGN-ZZ-XX-DR-E-7262: NG title box with NG and originator numbers, issue boxes along the bottom, no CDM box); other clients on their own title block when supplied. Use the **smallest sheet the drawing fits at 1:1** and **centre the drawing in the viewport**.
- **Numbers and revisions**: QS 006 (X + date - area - discipline - type - sequence). Revisions are always **two digits: P01, P02, A01, C01**. Revision history is cumulative, newest on top. Changed items get a revision triangle with the revision number; open items a HOLD cloud and a note.
- **Notes column**: NOTES, then the LEGEND (key) under the notes, then REFERENCE DOCUMENTS (drawing number - title). Note 1 says where the information came from and, if it is unverified site information, that it must be cross-checked on site.
- **Only what is written**: tags, cable numbers, cores, sizes, ratings and terminals exactly as in the source. Never invent a tag; where the source gives only a description, use the description. Obvious typos in the source are flagged, not copied. Unknowns are TBC with a note.

## Inputs (check before starting)

| Input | Required | Notes |
|---|---|---|
| `TEMPLATE - TERMINATION DRAWINGS.dxf` | yes – David attaches it (or it's in the project folder) | Source of layers, linetypes, text styles and the border blocks. Never edit the original – copy it to the working dir. |
| Source data | yes | Any of: IO schedule / tag-to-terminal list (xlsx), cable schedule, client loop / termination drawings (PDF/DWG/DXF), marked-up sketch, written description. |
| Border | decided per project (below) | Template holds BGEN/Boulting borders; Atomax own-frame jobs need `ATOMAX_A1_FRAME.dxf`. |

Install if missing: `pip install --break-system-packages ezdxf pymupdf matplotlib pillow openpyxl`.

## Step 1 – Pick the border for the project

| Project | `border` value | What it is |
|---|---|---|
| BGEN jobs whose previous drawings use the landscape title strip (e.g. Girvan Malt, X11481-02-…) | `BOULTING_A3_LANDSCAPE` | `BOULTING A3 LANDSCAPE BORDER` + `BOULTING A3 LANDSCAPE REVBOX` – the border used in the template layout. Drawing area 384 × 228 mm. Default for BGEN instrument loop / termination drawings. |
| BGEN jobs on the newer ISO 19650 numbering (`XXXXXX-BGN-XX-XX-XX-X-XXXXX`) | `BGEN_A3` | `BGEN A3 BORDER` (vertical title column + `BGEN A3 REVISION HISTORY` rows). Drawing area only 314 mm wide → use `"spacing":"compact"`. A 7-field number fills the partial number fields; any other format goes in the custom field. The block's hard-coded "Cargill PLC" address is removed from the output copy (`strip_border_text`) – tell David. |
| Atomax-UK direct jobs | `ATOMAX_A1` + `"atomax_frame": "<path>/ATOMAX_A1_FRAME.dxf"` | Atomax A1 frame (same field positions as the atomax-sld-dxf skill). Ask for the frame file if not attached. If David supplies an Atomax A3 frame, add it to `BORDERS` (block name, area, viewport, title-field positions) and use that instead. |
| Other client border | add an entry to `BORDERS` | Import the client's border block (ezdxf `Importer`), read its ATTDEF tags, map title fields, measure the usable area from its frame lines. |

Rule: match the border on the project's existing issued drawings. If unsure, ask in the Step 2 message; if David's not around, use the table above and state the choice at the top of the reply.

## Step 2 – Confirm project details (one message)

Send ONE SendUserMessage listing these, pre-filled from the source / previous drawings, and ask David to confirm or correct:

```
BORDER ............................ (from Step 1)
CLIENT 1/2 ........................ e.g. WILLIAM GRANT & SONS LTD.
PROJECT 1/2 ....................... e.g. GIRVAN SOUTH MALT PLANT
DRAWING TITLE 1–4 ................. e.g. INSTRUMENT LOOP DIAGRAM / MALT FLOOR LEVEL 1 & 2 / C04-DV01
DRAWING NUMBER / REV .............. e.g. X11481-02-MLT-05-80-0010 / P01
REVISION ROWS ..................... rev, date dd.mm.yyyy, description, DRN, CHKD, APP (oldest first)
DRAWN / CHECKED / APPROVED / DATE / SCALE (default N.T.S.) / SUITABILITY (BGEN_A3) / COMPT.
ZONE HEADINGS ..................... e.g. FLOOR LEVEL 1 & 2 | RIO 1 PANEL
JB TERMINAL RAIL IDs .............. e.g. X1, X2 … (if the source numbers every cable 1..n in one JB)
IO CARD TABLES .................... TYPE / MODEL / RACK / SLOT per card
NOTES ............................. none / list
HOLDS ............................. none / list (own heading, numbered from 1 - never continued from the notes)
```

If he isn't there to answer, use the source values, put `TBC` where unknown, and list the assumptions at the top of the final reply.

## Step 3 – Read the source and build the spec

Read terminals, tags and cores **exactly as written** on the source (PDF: crop at high zoom and read; schedule: read cells). Never infer a terminal number from a pattern. Anything unreadable or missing → `TBC` (the device gets a revision/hold cloud automatically).

Write `spec.json` (the `//` comments below are explanation only – real JSON has none):

```json
{
 "template": "in/TEMPLATE - TERMINATION DRAWINGS.dxf",
 "out": "out/<DWG NO>-<REV>.dxf",
 "border": "BOULTING_A3_LANDSCAPE",
 "atomax_frame": "in/ATOMAX_A1_FRAME.dxf",           // ATOMAX_A1 only
 "strip_border_text": ["Cargill"],                    // optional, BGEN borders default
 "banner": "",                                        // optional e.g. "PRELIMINARY"
 "title": {"number": "...", "rev": "P01", "client1": "", "client2": "", "project1": "", "project2": "",
           "title1": "", "title2": "", "title3": "", "title4": "", "title5": "",
           "drawn": "TM", "checked": "DM", "approved": "DM", "date": "11.08.2026",
           "scale": "N.T.S.", "compt": "", "suitability": "", "client_drawing_number": ""},
 "revisions": [{"rev": "P01", "date": "11.08.2026", "desc": "ISSUED FOR INFORMATION", "drn": "TM", "chkd": "DM", "app": "DM"}],
 "sheets": [{
   "zones": ["FLOOR LEVEL 1 & 2", "RIO 1 PANEL"],    // left (field + JB) | right (destination); optional
   "spacing": "standard",                             // "compact" to fit narrow borders
   "devices": [{                                      // top-to-bottom order on the sheet
      "tag": "C04-DV01-BP", "subtitle": "(A-4121-BZS01)",
      "cable": "E/C04-DV01_JB/C019", "cable_spec": "5C 1.5mm² SWA", "cable_cores": 5,
      "jb_strip": "X1",                               // terminal rail ID shown above the JB group
      "cloud": null,                                  // true/false; default = cloud if any field is TBC
      "cores": [{"dev_term": "TBC", "dev_core": "C04-DV01-BP/001",
                 "jb_core": "C04-DV01-BP-001", "jb_term": "1", "jb_term_out": "1",
                 "out_core": "C04-DV01-BP-001"}]     // out_core "" = not continued (spare parked at JB)
   }],
   "mid": {"type": "jb", "tag": "C04-DV01_JB"},      // "jb" = in|link|out terminals; "panel" = direct termination
   "outgoing": [{"cable": "E/HDU-MALT/RIO1/C018", "cable_spec": "12C 1.5mm² SWA", "cable_cores": 12,
                 "dest": "RIO1 X1",                   // optional label above the strip
                 "terminals": [{"core": "C04-DV01-BP-001", "term": "41"}]}],   // in strip order
   "tables": [{"title": "LIMIT SWITCH", "rows": [["TYPE", "ALLEN-BRADLEY"], ["MODEL", "5094-IB16"], ["RACK", "FLOOR 1 & 2"], ["SLOT", "1"]]}],
   "notes": ["…"],
   "holds": ["…"]          // optional; drawn under HOLDS: and numbered from 1
 }]
}
```

Drawing types this covers:
- **Interconnection via JB** (template case): field devices → JB (mid.type `jb`) → multicore(s) → panel/RIO/marshalling strip. Several multicores: each takes the JB out cores listed in its `terminals`; keep each multicore's devices contiguous.
- **Direct termination**: devices → panel terminals (mid.type `panel`, no `outgoing`); `jb_term` = panel terminal, `jb_core` = ferrule at the panel end.
- **JB-only**: mid.type `jb`, no `outgoing` (outgoing side shows cores/ferrules only).

Sheet capacity (A3 landscape, standard spacing): ≈ 30 terminal rows incl. group gaps – four 5-core devices per sheet as in the template. The script stops with a clear message if a sheet overflows; then split devices across sheets (`sheets` list, `SHT n OF m`) or ask David whether further sheets get new drawing numbers.

### Engineering rules (apply while building the spec)

- Show **every** core of every cable, spares included: spare cores terminated at both ends on their own terminals and labelled `SPARE` (or parked at the JB with `out_core` blank) – never dropped. Core count drawn must equal `cable_cores`.
- Core / ferrule IDs at both ends of each core; keep the source convention exactly (template: `/00n` at the device, `-00n` at JB and panel).
- One wire per terminal side unless the source shows a link or common (0V / 24V / screen); show commons explicitly.
- Screens / drain wires and CPC/earth cores get their own terminal and label (`SCN`, `E`) where the source has them.
- Every JB terminal must be uniquely identifiable on site: rail ID (`jb_strip`) + terminal number. If the source repeats 1..n per cable in one JB, raise it as a query.
- IS and non-IS circuits never share a JB terminal rail or multicore; if the source mixes them, stop and query.
- Cable tags, types and core counts must agree with the cable schedule when one is supplied – list any mismatch.
- No invented values: anything missing → `TBC` + cloud, and listed in the reply.

## Step 4 – Run the generator

Write the script below to `atomax_termination.py` (outside any input folder) and run `python3 atomax_termination.py spec.json`. It:
1. opens the template copy, deletes ALL template model-space content (the sample diagram and the stray far-away junk on GUID layers), keeps layers/styles/linetypes;
2. draws each sheet in model space using the template's measured geometry (4.484 mm terminal pitch, 8.97 mm terminal boxes, 0.72 width-factor 2.0 mm core text, 2.5 mm cable tags in 7.41 mm boxes, 3.0 mm equipment headers);
3. creates one layout per sheet with the border block (attributes filled), rev rows, and a 1:1 locked viewport, then deletes the template layout;
4. purges unused blocks (template ≈ 21 MB → ≈ 0.9 MB), saves, re-audits, and prints WARNINGS from the engineering checks (core counts, duplicate terminals, cores that never land, rev mismatch, clashes).

Treat every WARNING as a query: fix the spec or carry it into the reply. The ~400 audit "fixes" reported are invalid dictionary keys inherited from the template (it has the same) – harmless.

## Step 5 – Verify (mandatory before sending)

1. Render each layout and Model with the ezdxf drawing addon + matplotlib (`fig.set_size_inches(24, 17)` after drawing, dpi 150) and LOOK at them: title block filled and not overlapping cell lines; no text crossing boxes; clouds not touching cable boxes; strip centred on its multicore; tables clear of the strip.
2. Zoom-render the JB and the destination strip and read every core label and terminal number back against the source, one by one.
3. Reopen the DXF: audit has no errors; each layout has exactly one border insert + one 1:1 viewport (`view_height == height`).
4. Per the transmittal rule, PDFs are always made later from this native DXF layout, not from a checking copy.

## Step 6 – Deliver

SendUserFile the DXF (display `attach`) and, if useful, the layout render PNG. Reply briefly: border used and why, sheets produced, assumptions / TBCs, every WARNING and engineering query (e.g. duplicate JB terminal numbers, spare cores not shown in the source, cable schedule mismatches), and anything removed from the border (Cargill text).

## Lessons learned

- The template's model space contains junk from other drawings thousands of mm away (GUID layers, "From Generator" texts) – always delete all model-space content before drawing; never copy it.
- The template layout's viewport is 1:1 but offset to a far model-space origin – the script makes a fresh viewport onto sheet coordinates instead.
- `BGEN A3 BORDER`'s `CUSTOM_DRAWING_NO.` attribute is invisible by default and the number separators are static text – handled by `bgen_number()`.
- BGEN A3 is too narrow for standard spacing (348 mm needed vs 314 mm) – use `compact`.
- In compact spacing the device box must stop before the cable box (fixed in `xl()`).

## Generator script (`atomax_termination.py`)

```python
#!/usr/bin/env python3
"""Atomax standard termination / interconnection drawing generator.

Usage:  python3 atomax_termination.py spec.json
Builds the DXF on top of a COPY of TEMPLATE - TERMINATION DRAWINGS.dxf:
  * Model space  = the termination / interconnection diagram, 1:1 mm in sheet coords
                   (one sheet per spec 'sheets' entry, sheets laid side by side in model space)
  * Paper space  = one layout per sheet with the project border + title block + rev rows
                   and ONE locked 1:1 viewport onto that sheet's model area.
"""
import json, sys, math, copy
import ezdxf
from ezdxf.addons import Importer
from PIL import ImageFont

# ----------------------------------------------------------------- template geometry (mm)
P = 4.484            # terminal pitch / row height
TW = 8.97            # terminal box width
LW = 4.484           # JB link (disconnect) cell width
LBL_OFF = 10.46      # gap terminal edge -> core label
CAB_GAP = 13.69      # bundle -> cable box
CAB_H = 7.41         # cable box height
GRP_GAP = 17.84      # gap between device groups (last term bottom -> next first term top)
DEV_W = 57.28        # field device box width
DEV_TERM_IN = 2.45   # device box left -> device terminal left
BOX_PAD = 1.35       # terminal block -> device box top/bottom
JB_PAD_X = 6.84      # bundle -> JB box side
JB_HDR = 10.33       # JB header band height
JB_TOP_GAP = 16.45   # JB box top -> first terminal top
JB_BOT_GAP = 7.35    # last terminal bottom -> JB box bottom
TXT_W = 0.72         # width factor for core / terminal text
STYLE = 'ATOMAX ARIAL'

LAYERS = {  # template layers (created if missing)
    'CLOUD': 1, 'E-EQUIPMENT': 1, 'EQUIPMENT HEADER TEXT': 5, 'TERMINAL': 4, 'CORES': 1,
    'CABLE AND TERMINAL TEXT': 7, 'cable': 2, 'E-DIVIDE': 4, 'TABLE': 7, 'PDF_0-35_TEXT': 7,
    'Z-903___T-E-Notes Text': 7, 'Z-020___O-E-Vport': 7, 'E-020___E-E-Drawing Frame': 7,
    'E-020___T-E-Drawing Frame Text': 7,
}

_F = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', 1000)
def tlen(s, h, w=1.0):
    """approx Arial text length in mm (cap height = h)."""
    return _F.getlength(s) / 1000 * h / 0.716 * w

# ----------------------------------------------------------------- borders
BORDERS = {
    # key: block, revbox, sheet (paper w,h), area (x0,y0,x1,y1 usable for diagram),
    #      vp (x0,y0,x1,y1 viewport = inner frame), layout_from_template
    'BOULTING_A3_LANDSCAPE': dict(block='BOULTING A3 LANDSCAPE BORDER', revbox='BOULTING A3 LANDSCAPE REVBOX',
                                  rev_origin=(89.0, 9.0), rev_pitch=4.0, rev_max=7,
                                  area=(8, 42, 392, 270), vp=(5, 40, 395, 272), band_top=272),
    'BGEN_A3': dict(block='BGEN A3 BORDER', revbox='BGEN A3 REVISION HISTORY',
                    rev_origin=(325.0, 149.0), rev_pitch=12.5, rev_max=10,
                    area=(8, 8, 322, 280), vp=(5, 5, 325, 282), band_top=282),
    'ATOMAX_A1': dict(block='ATOMAX_A1_FRAME', revbox=None, area=(24, 19, 732, 575),
                      vp=(22, 17, 734, 577), band_top=577),
}

def field_map(border, t):
    """title dict -> attribute tags for template borders."""
    if border == 'BOULTING_A3_LANDSCAPE':
        return {'DRAWING_NUMBER': t['number'], 'REV': t['rev'], 'TITLE1': t.get('title1', ''),
                'TITLE2': t.get('title2', ''), 'TITLE3': t.get('title3', ''), 'TITLE4': t.get('title4', ''),
                'TITLE5': t.get('title5', ''), 'DRN': t.get('drawn', ''), 'DATE': t.get('date', ''),
                'CHKD': t.get('checked', ''), 'APRVD': t.get('approved', ''), 'SCALE': t.get('scale', 'N.T.S.'),
                'COMPT.': t.get('compt', ''), 'SHT': str(t['sheet']), 'SHTX': str(t['sheets']),
                'CLIENT_1': t.get('client1', ''), 'CLIENT_2': t.get('client2', ''),
                'PROJECT_1': t.get('project1', ''), 'PROJECT_2': t.get('project2', ''),
                'CLIENT_DRAWING_NUMBER': t.get('client_drawing_number', '')}
    if border == 'BGEN_A3':
        return {'CLIENT_1': t.get('client1', ''), 'CLIENT_2': t.get('client2', ''),
                'PROJECT_1': t.get('project1', ''), 'PROJECT_2': t.get('project2', ''),
                'TITLE1': t.get('title1', ''), 'TITLE2': t.get('title2', ''), 'TITLE3': t.get('title3', ''),
                'TITLE4': t.get('title4', ''), 'DRAWN_BY': t.get('drawn', ''), 'CHECKED_BY': t.get('checked', ''),
                'APPROVED_BY': t.get('approved', ''), 'DATE': t.get('date', ''), 'SCALE': t.get('scale', 'NTS'),
                'SUITABILITY': t.get('suitability', ''), 'SHEET_A': str(t['sheet']), 'SHEET_B': str(t['sheets']),
                'REVISION': t['rev'], 'CUSTOM_DRAWING_NO.': t['number'],
                **{k: '' for k in ('PARTIAL_DRAWING_NUMBER(PROJECT_NO)', 'PARTIAL_DRAWING_NUMBER(ORIGINATOR)',
                   'PARTIAL_DRAWING_NUMBER(FUNCTIONAL_BREAKDOWN)', 'PARTIAL_DRAWING_NUMBER(LEVELS_AND_LOCATIONS)',
                   'PARTIAL_DRAWING_NUMBER(TYPE)', 'PARTIAL_DRAWING_NUMBER(ROLE)', 'PARTIAL_DRAWING_NUMBER(NUMBER)')}}
    return {}

def rev_map(border, r):
    if border == 'BOULTING_A3_LANDSCAPE':
        return {'REV': r['rev'], 'DATE': r['date'], 'DESC1': r['desc'], 'DRAWN': r.get('drn', ''),
                'CHECKED': r.get('chkd', ''), 'APPROVED': r.get('app', '')}
    if border == 'BGEN_A3':
        return {'Revision': r['rev'], 'REV_DATE': r['date'], 'DR_NUMBER': r.get('number', ''),
                'DR_BY': r.get('drn', ''), 'CH_BY': r.get('chkd', ''), 'AP_BY': r.get('app', ''),
                'REVISION_DESCRIPTION': r['desc']}
    return {}

# ----------------------------------------------------------------- helpers
class Out:
    def __init__(self, doc, space, dx=0.0):
        self.doc, self.s, self.dx = doc, space, dx
    def line(self, a, b, layer, **kw):
        self.s.add_line((a[0] + self.dx, a[1]), (b[0] + self.dx, b[1]), dxfattribs=dict(layer=layer, **kw))
    def rect(self, x0, y0, x1, y1, layer):
        self.s.add_lwpolyline([(x0 + self.dx, y0), (x1 + self.dx, y0), (x1 + self.dx, y1), (x0 + self.dx, y1)],
                              close=True, dxfattribs=dict(layer=layer))
    def circle(self, c, r, layer):
        self.s.add_circle((c[0] + self.dx, c[1]), r, dxfattribs=dict(layer=layer))
    def mtext(self, s, x, y, h, attach, layer='CABLE AND TERMINAL TEXT', wf=None, width=None):
        txt = '\\P'.join(s) if isinstance(s, (list, tuple)) else s
        if wf: txt = '{\\W%s;%s}' % (wf, txt)
        a = dict(layer=layer, char_height=h, attachment_point=attach, style=STYLE)
        if width: a['width'] = width
        m = self.s.add_mtext(txt, dxfattribs=a); m.dxf.insert = (x + self.dx, y); return m
    def cloud(self, x0, y0, x1, y1, layer='CLOUD', arc=5.0):
        pts = []
        def edge(a, b):
            L = math.dist(a, b); n = max(1, round(L / arc))
            for i in range(n):
                pts.append((a[0] + (b[0] - a[0]) * i / n + self.dx, a[1] + (b[1] - a[1]) * i / n, 0, 0, 0.521))
        edge((x0, y1), (x0, y0)); edge((x0, y0), (x1, y0)); edge((x1, y0), (x1, y1)); edge((x1, y1), (x0, y1))
        self.s.add_lwpolyline(pts, format='xyseb', close=True, dxfattribs=dict(layer=layer))

def has_tbc(dev):
    return any('TBC' in str(v).upper() for c in dev['cores'] for v in c.values())

# ----------------------------------------------------------------- one sheet
def draw_sheet(o, sh, area, band_top, warn):
    ax0, ay0, ax1, ay1 = area
    mid = sh.get('mid')                         # JB / intermediate / destination panel
    mid_type = (mid or {}).get('type', 'jb')    # 'jb' (in|link|out) or 'panel' (single terminal column)
    devs = sh['devices']
    outs = sh.get('outgoing', [])
    compact = sh.get('spacing', 'standard') == 'compact'
    lo = 3.0 if compact else LBL_OFF          # terminal edge -> core label
    cg = 8.0 if compact else CAB_GAP     # bundle -> cable box

    # ---- column widths from content
    dev_lbl = max([tlen(c.get('dev_core', ''), 2, TXT_W) for d in devs for c in d['cores']] + [10])
    in_lbl = max([tlen(c.get('jb_core', ''), 2, TXT_W) for d in devs for c in d['cores']] + [10])
    out_lbl = max([tlen(c.get('out_core', ''), 2, TXT_W) for d in devs for c in d['cores']] + [10])
    pnl_lbl = max([tlen(t.get('core', ''), 2, TXT_W) for oc in outs for t in oc['terminals']] + [10])
    run = lambda lbl: max(36.64 if sh.get('spacing', 'standard') == 'standard' else 0, lbl + lo + 3)
    cabw = max([50.0 if sh.get('spacing', 'standard') == 'standard' else 0] +
               [tlen(d['cable'], 2.5) + (5 if compact else 8) for d in devs] + [tlen(c['cable'], 2.5) + (5 if compact else 8) for c in outs])
    hdr_w = max([tlen(l, 3) + 4 for d in devs for l in [d['tag'], d.get('subtitle', '')]] + [20 if compact else DEV_W])
    dev_w = max(DEV_W, hdr_w)
    def xl(x_dev):
        dev_w_ = dev_w
        x_dterm = x_dev + DEV_TERM_IN
        x_dterm_r = x_dterm + TW
        x_dbundle = x_dterm_r + run(dev_lbl)
        if compact: dev_w_ = max(hdr_w, x_dbundle - x_dev + 3.0)   # box must stop short of the cable box
        else: dev_w_ = max(dev_w_, x_dbundle - x_dev + 9.22)
        x_cab = x_dbundle + cg
        x_jbundle = x_cab + cabw + cg
        x_jin = x_jbundle + run(in_lbl)
        if mid_type == 'jb':
            x_link = x_jin + TW; x_jout = x_link + LW; x_jout_r = x_jout + TW
            x_obundle = x_jout_r + run(out_lbl) if outs else x_jout_r + run(out_lbl)
            x_jb0, x_jb1 = x_jbundle - JB_PAD_X, x_obundle + JB_PAD_X
        else:
            x_jout_r = x_jin + TW
            x_obundle = None
            x_jb0, x_jb1 = x_jbundle - JB_PAD_X, x_jout_r + max(JB_PAD_X, 0) + 6
            x_jb1 = max(x_jb1, x_jbundle - JB_PAD_X + tlen(mid['tag'], 3) + 8)
        right = x_jb1
        if outs:
            x_ocab = x_obundle + cg
            x_div = x_ocab + cabw + 3.43
            x_pbundle = x_ocab + cabw + cg
            x_pterm = x_pbundle + run(pnl_lbl)
            right = x_pterm + TW
        return {k: v for k, v in locals().items() if k.startswith('x_') or k in ('right', 'dev_w_')}
    L = xl(ax0 + 6.1)
    if sh.get('align', 'centre') == 'centre':
        L = xl(ax0 + 6.1 + max(0.0, (ax1 - 2 - L['right']) / 2))
    L.setdefault('x_ocab', None); L.setdefault('x_div', None); L.setdefault('x_pbundle', None); L.setdefault('x_pterm', None)
    L.setdefault('x_link', None); L.setdefault('x_jout', None)
    globals().update(L); dev_w = L['dev_w_']
    if right > ax1 - 2:
        raise SystemExit(f'Sheet {sh.get("name")}: diagram {right - ax0:.0f} mm wide, border area only '
                         f'{ax1 - ax0:.0f} mm. Use "spacing":"compact", a larger border, or split.')

    # ---- zone band (headers + line) in model space
    zones = sh.get('zones')
    top = ay1
    if zones:
        yb = band_top - 12.0
        o.line((area[0] - 3, yb), (area[2] + 3, yb), 'PDF_0-35_TEXT')
        left_mid = (ax0 + (x_div if outs else right)) / 2
        o.mtext(zones[0], left_mid, yb + 5, 3.0, 1, 'PDF_0-35_TEXT')
        if outs and len(zones) > 1:
            o.mtext(zones[1], (x_div + ax1) / 2, yb + 5, 3.0, 1, 'PDF_0-35_TEXT')
        top = yb
    if outs:
        o.line((x_div, top), (x_div, ay0), 'E-DIVIDE')

    # ---- vertical layout
    jb_top = top - 19.47
    y = jb_top - JB_TOP_GAP                     # first terminal top
    rows = {}                                   # out_core label -> y (for outgoing bundles)
    out_rows = []
    for d in devs:
        n = len(d['cores'])
        ytop, ybot = y, y - n * P
        # field device box + header + optional cloud
        bt, bb = ytop + BOX_PAD, ybot - BOX_PAD
        o.rect(x_dev, bb, x_dev + dev_w, bt, 'E-EQUIPMENT')
        hdr = [d['tag']] + ([d['subtitle']] if d.get('subtitle') else [])
        o.mtext(hdr, x_dev + dev_w / 2, bt + 1.49, 3.0, 8, 'EQUIPMENT HEADER TEXT')
        cloud = d.get('cloud', has_tbc(d))
        if cloud:
            o.cloud(x_dev - 2.1, bb - 0.56, min(x_dev + dev_w + 2.26, x_cab - 1.5), bt + 1.49 + 4.57 * len(hdr))
        ys = []
        for i, c in enumerate(d['cores']):
            t0 = ytop - i * P; t1 = t0 - P; yc = t0 - P / 2; ys.append(yc)
            # device terminal
            o.rect(x_dterm, t1, x_dterm_r, t0, 'TERMINAL')
            o.mtext(c.get('dev_term', ''), x_dterm + TW / 2, yc + 0.2, 2.0, 5, wf=TXT_W)
            o.line((x_dterm_r, yc), (x_dbundle, yc), 'CORES')
            if c.get('dev_core'): o.mtext(c['dev_core'], x_dterm_r + lo, yc + 1.44, 2.0, 4, wf=TXT_W)
            # mid terminal(s)
            o.line((x_jbundle, yc), (x_jin, yc), 'CORES')
            if c.get('jb_core'): o.mtext(c['jb_core'], x_jin - lo, yc + 1.44, 2.0, 6, wf=TXT_W)
            o.rect(x_jin, t1, x_jin + TW, t0, 'TERMINAL')
            o.mtext(str(c.get('jb_term', '')), x_jin + TW / 2, yc + 0.2, 2.0, 5, wf=TXT_W)
            if mid_type == 'jb':
                o.rect(x_link, t1, x_jout, t0, 'TERMINAL')
                o.circle((x_link + LW / 2, yc), 0.5, 'TERMINAL')
                o.rect(x_jout, t1, x_jout_r, t0, 'TERMINAL')
                o.mtext(str(c.get('jb_term_out', c.get('jb_term', ''))), x_jout + TW / 2, yc + 0.2, 2.0, 5, wf=TXT_W)
                if c.get('out_core'):
                    o.line((x_jout_r, yc), (x_obundle, yc), 'CORES')
                    o.mtext(c['out_core'], x_jout_r + lo, yc + 1.44, 2.0, 4, wf=TXT_W)
                    rows[c['out_core']] = yc; out_rows.append(yc)
        if d.get('jb_strip'):                    # terminal rail ID above the JB group
            xr = (x_jin + (x_jout_r if mid_type == 'jb' else x_jin + TW)) / 2
            o.mtext(d['jb_strip'], xr, ytop + 1.0, 2.0, 8, 'EQUIPMENT HEADER TEXT')
        # device -> mid cable
        o.line((x_dbundle, ys[0]), (x_dbundle, ys[-1]), 'CORES')
        o.line((x_jbundle, ys[0]), (x_jbundle, ys[-1]), 'CORES')
        ym = (ys[0] + ys[-1]) / 2
        o.line((x_dbundle, ym), (x_cab, ym), 'cable', color=2)
        o.rect(x_cab, ym - CAB_H / 2, x_cab + cabw, ym + CAB_H / 2, 'cable')
        o.line((x_cab + cabw, ym), (x_jbundle, ym), 'cable', color=2)
        o.mtext(d['cable'], x_cab + cabw / 2, ym + 0.06, 2.5, 5)
        if d.get('cable_spec'):
            o.mtext(d['cable_spec'], x_cab + cabw / 2, ym - CAB_H / 2 - 1.6, 2.0, 5, wf=TXT_W)
        y = ybot - GRP_GAP
    last_bot = y + GRP_GAP
    jb_bot = last_bot - JB_BOT_GAP
    if jb_bot < ay0 + 2:
        raise SystemExit(f'Sheet {sh.get("name")}: content runs {ay0 + 2 - jb_bot:.0f} mm below the drawing area '
                         f'- move devices to another sheet.')
    # mid box
    if mid:
        o.rect(x_jb0, jb_bot, x_jb1, jb_top, 'E-EQUIPMENT')
        o.rect(x_jb0, jb_top - JB_HDR, x_jb1, jb_top, 'E-EQUIPMENT')
        o.mtext(mid['tag'], (x_jb0 + x_jb1) / 2, jb_top - JB_HDR / 2, 3.0, 5, 'EQUIPMENT HEADER TEXT')

    # ---- outgoing multicores + destination terminal strips
    used_bottom = None
    for oc in outs:
        ys = [rows[t['core']] for t in oc['terminals'] if t.get('core') in rows]
        if not ys:
            warn.append(f'{oc["cable"]}: none of its cores match JB out_core labels'); continue
        y_hi, y_lo = max(ys), min(ys)
        o.line((x_obundle, y_hi), (x_obundle, y_lo), 'CORES')
        ym = (y_hi + y_lo) / 2
        n = len(oc['terminals'])
        st = ym + n * P / 2                     # strip top (strip centred on cable)
        if used_bottom is not None and st > used_bottom - 6: st = used_bottom - 6
        ym_strip = st - n * P / 2
        o.line((x_obundle, ym), (x_ocab, ym), 'cable', color=2)
        o.rect(x_ocab, ym - CAB_H / 2, x_ocab + cabw, ym + CAB_H / 2, 'cable')
        o.mtext(oc['cable'], x_ocab + cabw / 2, ym + 0.06, 2.5, 5)
        if oc.get('cable_spec'):
            o.mtext(oc['cable_spec'], x_ocab + cabw / 2, ym - CAB_H / 2 - 1.6, 2.0, 5, wf=TXT_W)
        pys = []
        for i, t in enumerate(oc['terminals']):
            t0 = st - i * P; yc = t0 - P / 2; pys.append(yc)
            o.rect(x_pterm, t0 - P, x_pterm + TW, t0, 'TERMINAL')
            o.mtext(str(t['term']), x_pterm + TW / 2, yc + 0.2, 2.0, 5, wf=TXT_W)
            o.line((x_pbundle, yc), (x_pterm, yc), 'CORES')
            if t.get('core'): o.mtext(t['core'], x_pterm - lo, yc + 1.44, 2.0, 6, wf=TXT_W)
        o.line((x_pbundle, pys[0]), (x_pbundle, pys[-1]), 'CORES')
        if abs(ym_strip - ym) > 0.01:            # strip had to shift: dog-leg the cable
            o.line((x_ocab + cabw, ym), (x_pbundle - 4, ym), 'cable', color=2)
            o.line((x_pbundle - 4, ym), (x_pbundle - 4, ym_strip), 'cable', color=2)
            o.line((x_pbundle - 4, ym_strip), (x_pbundle, ym_strip), 'cable', color=2)
        else:
            o.line((x_ocab + cabw, ym), (x_pbundle, ym), 'cable', color=2)
        if oc.get('dest'):
            o.mtext(oc['dest'], x_pterm + TW / 2, st + 2.0, 2.5, 8, 'EQUIPMENT HEADER TEXT')
        used_bottom = st - n * P
        if used_bottom < ay0 + 2: raise SystemExit(f'{oc["cable"]}: terminal strip runs below drawing area')

    # ---- info tables (e.g. IO card TYPE/MODEL/RACK/SLOT), stacked bottom-up, right of the drawing area
    tx1 = ax1 - 9.9; ty = ay0 + 8
    for tb in reversed(sh.get('tables', [])):
        rws = tb['rows']; rh = 4.49
        kw = max([tlen(r[0], 2, TXT_W) for r in rws] + [8]) + 3
        vw = max([tlen(r[1], 2, TXT_W) for r in rws] + [15]) + 3
        tx0 = tx1 - kw - vw
        h = rh * len(rws)
        o.rect(tx0, ty, tx1, ty + h, 'TABLE')
        o.line((tx0 + kw, ty), (tx0 + kw, ty + h), 'TABLE')
        for i, (k, v) in enumerate(rws):
            yr = ty + h - (i + 1) * rh
            if i: o.line((tx0, yr + rh), (tx1, yr + rh), 'TABLE')
            o.mtext(k, tx0 + 1.5, yr + rh / 2, 2.0, 4, wf=TXT_W)
            o.mtext(v, tx0 + kw + 1.5, yr + rh / 2, 2.0, 4, wf=TXT_W)
        m = o.mtext(tb['title'], (tx0 + tx1) / 2, ty + h + 1.4, 3.0, 8, 'TABLE')
        m.text = '{\\L%s}' % tb['title']
        ty += h + 7
        if used_bottom is not None and ty > used_bottom - 2:
            warn.append(f'table {tb["title"]} may clash with the terminal strip - check render')
    # ---- notes (bottom-left, below the mid box if space)
    if sh.get('notes') or sh.get('holds'):
        lines = []
        if sh.get('notes'):
            lines += ['NOTES:'] + [f'{i + 1}. {n}' for i, n in enumerate(sh['notes'])]
        if sh.get('holds'):          # holds restart at 1 under their own heading (David, Nov 2026)
            lines += ['HOLDS (H1 = HOLD 1, H2 = HOLD 2 ...):'] + [f'{i + 1}. {n}' for i, n in enumerate(sh['holds'])]
        o.mtext(lines, ax0 + 4, ay0 + 3.5 * len(lines) + 2, 2.0, 7, 'Z-903___T-E-Notes Text')
        if jb_bot < ay0 + 3.5 * len(lines) + 6:
            warn.append('notes may clash with the diagram - check render')

# ----------------------------------------------------------------- purge unused blocks
def purge_blocks(doc):
    used, stack = set(), []
    for lay in doc.layouts:
        for e in lay:
            if e.dxftype() == 'INSERT': stack.append(e.dxf.name)
            if e.dxftype() == 'DIMENSION' and e.dxf.hasattr('geometry'): stack.append(e.dxf.geometry)
    while stack:
        n = stack.pop()
        if n in used or n not in doc.blocks: continue
        used.add(n)
        for e in doc.blocks.get(n):
            if e.dxftype() == 'INSERT': stack.append(e.dxf.name)
    for b in list(doc.blocks):
        nm = b.name
        if nm.lower().startswith(('*model_space', '*paper_space')) or nm in used: continue
        try: doc.blocks.delete_block(nm, safe=False)
        except Exception: pass

# ----------------------------------------------------------------- Atomax A1 frame title text
def atomax_a1_titles(lay, t, revs):
    from ezdxf.enums import TextEntityAlignment as TA
    FS = 'ATOMAX FRAME'
    def cell(s, xl, xr, y, h=2.0):
        e = lay.add_text(s, dxfattribs=dict(layer='E-020___T-E-Drawing Frame Text', height=h, style=FS))
        e.set_placement(((xl + xr) / 2, y), align=TA.MIDDLE_CENTER)
        e.dxf.width = round(min(0.85, (xr - xl - 2) / max(tlen(s, h), 0.1)), 3)
    def left(s, x, y, h, xmax):
        e = lay.add_text(s, dxfattribs=dict(layer='E-020___T-E-Drawing Frame Text', height=h, style=FS, insert=(x, y)))
        e.dxf.width = round(min(0.85, (xmax - x - 0.8) / max(tlen(s, h), 0.1)), 3)
    for i, r in enumerate(revs):
        yc = 135.2 + 8 * i
        if i:
            y0 = 131.2 + 8 * i + 8
            lay.add_line((736.2, y0), (820.2, y0), dxfattribs=dict(layer='E-020___E-E-Drawing Frame'))
            for x in (744.2, 756.2, 796.2, 804.2, 812.2):
                lay.add_line((x, y0 - 8), (x, y0), dxfattribs=dict(layer='E-020___E-E-Drawing Frame'))
        cell(r['rev'], 736.3, 744.2, yc); cell(r['date'], 744.2, 756.2, yc)
        d = r['desc'] if isinstance(r['desc'], list) else [r['desc']]
        if len(d) == 1: cell(d[0], 756.2, 796.2, yc, 1.7)
        else: cell(d[0], 756.2, 796.2, yc + 1.8, 1.7); cell(d[1], 756.2, 796.2, yc - 1.8, 1.7)
        cell(r.get('drn', ''), 796.2, 804.2, yc); cell(r.get('chkd', ''), 804.2, 812.2, yc); cell(r.get('app', ''), 812.2, 820.2, yc)
    left(t.get('client1', ''), 741.4, 91.9, 2.0, 819)
    left(t.get('project1', ''), 741.4, 76.9, 2.0, 819); left(t.get('project2', ''), 741.4, 71.9, 2.0, 819)
    left(t.get('title1', ''), 741.4, 60.9, 2.0, 819); left(t.get('title2', ''), 741.4, 55.9, 2.0, 819)
    left(t.get('drawn_name', t.get('drawn', '')), 741.4, 36.9, 2.0, 778)
    left(t.get('checked_name', t.get('checked', '')), 741.4, 29.9, 2.0, 778)
    left(t.get('approved_name', t.get('approved', '')), 783.4, 29.9, 2.0, 819)
    left(t.get('date', ''), 786.3, 36.9, 2.0, 803); left(t.get('scale', 'NTS'), 813.4, 36.9, 2.0, 819.5)
    left(str(t['sheet']), 797.7, 26.0, 2.0, 805); left(str(t['sheets']), 807.7, 26.0, 2.0, 815)
    left(t['number'], 748.5, 17.2, 4.0, 807.5); cell(t['rev'], 808.2, 820.2, 18.4, 4.4)

PARTS = ('PROJECT_NO', 'ORIGINATOR', 'FUNCTIONAL_BREAKDOWN', 'LEVELS_AND_LOCATIONS', 'TYPE', 'ROLE', 'NUMBER')
def bgen_number(doc, br, number):
    """BGEN border: 7-field ISO 19650 number -> the 7 partial fields (separators are in the frame);
    any other format -> the (normally hidden) CUSTOM field, and the static '-' separators are removed."""
    import re
    parts = re.split(r'[-.]', number)
    att = {a.dxf.tag: a for a in br.attribs}
    if len(parts) == 7:
        for k, v in zip(PARTS, parts): att[f'PARTIAL_DRAWING_NUMBER({k})'].dxf.text = v
        att['CUSTOM_DRAWING_NO.'].dxf.text = ''
    else:
        c = att['CUSTOM_DRAWING_NO.']; c.dxf.text = number; c.dxf.invisible = 0
        c.dxf.layer = 'E-020___T-E-Drawing Frame Text'
        blk = doc.blocks.get(br.dxf.name)
        for e in list(blk.query('TEXT')):
            if e.dxf.text.strip() == '-' and e.dxf.insert.y < 10 and e.dxf.insert.x > 325: blk.delete_entity(e)

# ----------------------------------------------------------------- engineering checks (before drawing)
def validate(sh, warn):
    from collections import Counter
    nm = sh.get('name', '')
    for d in sh['devices']:
        n = d.get('cable_cores')
        if n and len(d['cores']) > n:
            warn.append(f"{nm} {d['cable']}: {len(d['cores'])} cores drawn but cable is {n}-core")
        if n and len(d['cores']) < n:
            warn.append(f"{nm} {d['cable']}: only {len(d['cores'])} of {n} cores shown - show spares")
    jt = Counter(f"{d.get('jb_strip', '')}:{c.get('jb_term')}" for d in sh['devices'] for c in d['cores']
                 if c.get('jb_term') not in (None, ''))
    if sh.get('mid', {}).get('unique_terminals', True):
        for k, v in jt.items():
            if v > 1: warn.append(f"{nm} mid terminal '{k}' used {v} times - give each device a jb_strip (rail ID, e.g. X1) "
                                  f"or renumber; set mid.unique_terminals=false only if confirmed")
    landed = {t.get('core') for oc in sh.get('outgoing', []) for t in oc['terminals']}
    for d in sh['devices']:
        for c in d['cores']:
            if c.get('out_core') and sh.get('outgoing') and c['out_core'] not in landed:
                warn.append(f"{nm} JB out core {c['out_core']} does not land on any destination terminal")
    for oc in sh.get('outgoing', []):
        tc = Counter(str(t['term']) for t in oc['terminals'] if str(t['term']).upper() not in ('SPARE', ''))
        for k, v in tc.items():
            if v > 1 and k.upper() not in ('0V', '24V', '+24V', 'E', 'SCN', 'SCREEN'):
                warn.append(f"{oc['cable']}: destination terminal '{k}' used {v} times")
        n = oc.get('cable_cores')
        if n and len(oc['terminals']) > n:
            warn.append(f"{oc['cable']}: {len(oc['terminals'])} cores drawn but cable is {n}-core")

# ----------------------------------------------------------------- main
def build(spec):
    doc = ezdxf.readfile(spec['template'])
    border = spec.get('border', 'BOULTING_A3_LANDSCAPE')
    B = BORDERS[border]
    msp = doc.modelspace()
    for e in list(msp): msp.delete_entity(e)                    # template sample + stray junk
    for n, c in LAYERS.items():
        if n not in doc.layers: doc.layers.add(n, color=c)
    if 'CENTER' in doc.linetypes and 'E-DIVIDE' in doc.layers:
        doc.layers.get('E-DIVIDE').dxf.linetype = 'CENTER'
    if STYLE not in doc.styles: doc.styles.add(STYLE, font='arial.ttf')
    if 'ATOMAX FRAME' not in doc.styles: doc.styles.add('ATOMAX FRAME', font='arial.ttf').dxf.width = 0.85

    if border == 'ATOMAX_A1':
        fdoc = ezdxf.readfile(spec['atomax_frame'])
        imp = Importer(fdoc, doc); imp.import_block('ATOMAX_A1_FRAME'); imp.finalize()

    strip = spec.get('strip_border_text', ['Cargill'] if border.startswith('BGEN') else [])
    if strip:
        blk = doc.blocks.get(B['block'])
        for e in list(blk):
            if e.dxftype() in ('TEXT', 'MTEXT'):
                txt = e.dxf.text if e.dxftype() == 'TEXT' else e.text
                if any(k.lower() in txt.lower() for k in strip):
                    blk.delete_entity(e); print('removed border text:', txt[:60].replace('\\P', ' '))
    keep = [l for l in doc.layouts.names_in_taborder() if l != 'Model']
    tl = spec['title']; sheets = spec['sheets']; warn = []
    revs = spec.get('revisions', [])
    if revs and revs[-1]['rev'] != tl['rev']:
        warn.append(f"title-block REV {tl['rev']} differs from latest revision row {revs[-1]['rev']}")
    for si, sh in enumerate(sheets):
        name = sh.get('layout') or (tl['number'] if len(sheets) == 1 else f"{tl['number']} SHT {si + 1}")
        dx = si * 1000.0                                          # sheets side by side in model space
        validate(sh, warn)
        draw_sheet(Out(doc, msp, dx), sh, B['area'], B['band_top'], warn)
        if border == 'ATOMAX_A1':
            lay = doc.layouts.new(name)
            lay.page_setup(size=(841, 594), margins=(0, 0, 0, 0), units='mm', scale=(1, 1))
        else:
            lay = doc.layouts.new(name)
            src = doc.layouts.get(keep[0])                       # copy plot settings from template layout
            for k in ('paper_width', 'paper_height', 'plot_origin_x_offset', 'plot_origin_y_offset',
                      'canonical_media_name', 'plot_configuration_file', 'plot_paper_units', 'plot_rotation',
                      'plot_type', 'current_style_sheet', 'standard_scale_type', 'scale_numerator',
                      'scale_denominator', 'plot_layout_flags', 'left_margin', 'bottom_margin',
                      'right_margin', 'top_margin', 'paper_image_origin_x', 'paper_image_origin_y'):
                if src.dxf_layout.dxf.hasattr(k):
                    lay.dxf_layout.dxf.set(k, src.dxf_layout.dxf.get(k))
            for k in ('limmin', 'limmax', 'extmin', 'extmax'):
                if src.dxf_layout.dxf.hasattr(k): lay.dxf_layout.dxf.set(k, src.dxf_layout.dxf.get(k))
        t = dict(tl, sheet=sh.get('sheet', si + 1), sheets=tl.get('sheets', len(sheets)))
        br = lay.add_blockref(B['block'], (0, 0), dxfattribs={'layer': 'E-020___E-E-Drawing Frame'})
        if border == 'ATOMAX_A1':
            atomax_a1_titles(lay, t, revs)
        else:
            br.add_auto_attribs(field_map(border, t))
            if border == 'BGEN_A3': bgen_number(doc, br, t['number'])
            for ri, r in enumerate(revs[-B['rev_max']:]):
                x0, y0 = B['rev_origin']
                rb = lay.add_blockref(B['revbox'], (x0, y0 + ri * B['rev_pitch']),
                                      dxfattribs={'layer': 'E-020___E-E-Drawing Frame'})
                rb.add_auto_attribs(rev_map(border, r))
            if spec.get('banner'):                               # e.g. INFORMATION ONLY / PRELIMINARY
                lay.add_text(spec['banner'], dxfattribs=dict(layer='E-020___T-E-Drawing Frame Text', height=8,
                             style=STYLE, insert=(B['vp'][0] + 5, B['vp'][1] + 3)))
        vx0, vy0, vx1, vy1 = B['vp']
        w, h = vx1 - vx0, vy1 - vy0
        vp = lay.add_viewport(center=((vx0 + vx1) / 2, (vy0 + vy1) / 2), size=(w, h),
                              view_center_point=((vx0 + vx1) / 2 + dx, (vy0 + vy1) / 2), view_height=h)
        vp.dxf.layer = 'Z-020___O-E-Vport'; vp.dxf.flags |= 16384  # display locked, 1:1
    for n in keep: doc.layouts.delete(n)                          # remove the template layout
    purge_blocks(doc)
    doc.header['$INSUNITS'] = 4; doc.header['$TILEMODE'] = 0
    x0, y0, x1, y1 = B['vp']
    doc.set_modelspace_vport(height=(y1 - y0) * 1.05, center=((x0 + x1) / 2, (y0 + y1) / 2))
    doc.layouts.set_active_layout(doc.layouts.names_in_taborder()[1])
    doc.saveas(spec['out'])
    a = ezdxf.readfile(spec['out']).audit()
    print('saved', spec['out'], '| audit errors:', len(a.errors), '| fixes:', len(a.fixes))
    for w_ in warn: print('WARNING:', w_)

if __name__ == '__main__':
    build(json.load(open(sys.argv[1])))
```