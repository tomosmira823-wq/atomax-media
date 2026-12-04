---
name: "atomax-national-grid-bcd"
description: "Draw an Atomax National Grid BCD (energisation/switching-state block diagram) as DXF from TEMPLATE - BCD - National Grid.dxf, diagram in model space, project border in the layout."
---

# Atomax National Grid BCD → DXF

One DXF per drawing:
- **Model space** – the BCD, drawn 1:1 in mm in sheet coordinates using the conventions of `TEMPLATE - BCD - National Grid.dxf` (equipment boxes, energised/de-energised hatching, supply cabling, switch states, bus-sections, responsibility boundary, stage markers, circuit lists).
- **Paper space** – one layout per sheet, named after the drawing number, holding the border chosen for this project (Step 2), the filled title block, the legend, and ONE locked 1:1 viewport onto the model.

Work as a senior E&I design engineer: the diagram must be electrically true for the stage it shows. Never invent ratings, tags, switching states or circuit names – use `TBC` and list it.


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
| `TEMPLATE - BCD - National Grid.dxf` | yes – David uploads it (or it's in the linked Templates folder) | Output is built on a **copy** of it, so layers, linetypes (DASHED, CENTER), text styles and the DOTS hatch all come from the template. Never edit the original. |
| Border | yes – see Step 2 | DXF only. ezdxf can't read DWG/DWT: if only a .dwg/.dwt exists, ask David for a DXF export (AutoCAD: SAVEAS → DXF 2018). |
| Source of the system | yes | Existing SLD / LVAC schematic / previous BCD (PDF, DXF), switching programme or outage plan, LVAC circuit schedule, mark-up, or written description. |
| Stage definition | yes | Which stage/condition each sheet shows (e.g. existing, during outage stage 1, final), and per item: energised / de-energised, switch OPEN/CLOSED, in/out of service. |

Install if missing: `pip install --break-system-packages ezdxf matplotlib pillow pymupdf`.

## Step 1 – Get the project details (one message)

Send ONE SendUserMessage, pre-filled from the source where possible:

```
CLIENT ............................ (e.g. NATIONAL GRID)
MAIN CONTRACTOR (legend "NEW BY …") (default BGEN)
SITE / PROJECT line 1 / line 2 .... (e.g. RAYLEIGH 400kV SUBSTATION / LVAC REPLACEMENT)
DRAWING TITLE line 1 / line 2 ..... (e.g. BLOCK CONNECTION DIAGRAM / STAGE 1 - TX2 OUTAGE)
DRAWING NUMBER .................... (Atomax X######-####-##-##-#### or client number; if none, use atomax-next-doc-number)
REVISION / DATE / DESCRIPTION ..... (e.g. P01 / today / ISSUED FOR REVIEW)
DRN / CHKD / APP .................. (blank allowed)
SCALE ............................. (default NTS)
STAGES ............................ (one sheet per stage? sheet x of y)
BORDER ............................ (client border required? which one? – see Step 2)
RESPONSIBILITY BOUNDARY ........... (e.g. DNO WORKS / LV INSTALLATION, NGET / CONTRACTOR, none)
NOTES / REFERENCE DOCUMENTS ....... (switching programme no., SLD no., etc.)
```

If David isn't there to answer: take values from the source, put `TBC`, and list every assumption at the top of the reply.

## Step 2 – Choose the border (the "suitable border for the project")

Pick in this order and say which one was used and why:

1. **Border David names or the contract requires** (e.g. a National Grid or BGEN frame on an NG job via BGEN). Use the DXF he supplies.
2. **The border already used on this project.** If the project folder is linked/attached, open an issued DXF drawing from the same job (same job number, `…\Drawings` / SLD folder) and copy its paper-space frame: the block that is inserted there (`Importer.import_block`), or its loose paper-space entities, plus its title-block layout. Same project means the same border and the same title-block fields.
3. **Atomax standard frame** from `ATOMAX ALL TEMPLATES.dwt` (`Templates\BORDERS`), as DXF – normally `ATOMAX_A1_FRAME.dxf` (block `ATOMAX_A1_FRAME`, the frame `atomax-sld-dxf` uses). Don't use the older archived A3 border files.
4. **Never** use the legacy borders inside the BCD template (`BORDER` = United Utilities A1, `BOULTING A3 LANDSCAPE BORDER`, `MWH-A1`, `UU_*`, `DWGTITLE`, `PROJECT TITLES`, `REV BLOCK`, `AZ_LOGO`). They belong to other clients and are purged in Step 5.

**Sheet size:** default **A1** (841 × 594). The template text heights (3.0 equipment, 2.4 states, 1.5 circuit lists) are 1:1 sizes for A1. Only use A3 if David or the client asks. A3 at half scale would print the 1.5 circuit lists at 0.75 mm, which is unreadable. So for A3, draw at A3 sheet size and scale every text height and box by 0.7 (minimum circuit-list text 1.8 mm on A3), or keep A1 and tell David.

If the diagram does not fit one A1 at these sizes, spread it over more A1 sheets (continuation arrows between sheets) rather than going up to A0; never shrink the text (the A3 scaling above only when David or the client asks for A3).

**Title block:**
- Border is a block with ATTDEFs → insert with `add_auto_attribs({tag: value})`. Map the fields by reading the tags first. Print them.
- Border with plain-text cells (ATOMAX_A1_FRAME) → place text in the cells, centred, with the width factor capped so nothing crosses a cell line. ATOMAX_A1_FRAME positions (paper mm, style `ATOMAX FRAME` = arial.ttf, width 0.85; add the style if missing):

| Field | Position |
|---|---|
| Rev row (centre y 135.2) | REV x 736.3–744.2 · DATE 744.2–756.2 · DESCRIPTION 756.2–796.2 (2 lines h1.7 at y 137.0 / 133.4) · DRN 796.2–804.2 · CHKD 804.2–812.2 · APP 812.2–820.2 |
| Later revisions | new 8 mm rows above (139.2–147.2 …): draw the top line + dividers at x 744.2/756.2/796.2/804.2/812.2 on `E-020___E-E-Drawing Frame` |
| CLIENT | left x 741.4, y 91.9, h2.0, max x 819 |
| PROJECT lines | x 741.4, y 76.9 / 71.9 |
| DRAWING TITLE lines | x 741.4, y 60.9 / 55.9 |
| DRAWN / CHECKED names | x 741.4, y 36.9 / 29.9 (max x 778) · APPROVED x 783.4, y 29.9 |
| DATE / SCALE | x 786.3, y 36.9 (max 803) / x 813.4, y 36.9 |
| SHEET x OF y | x 797.7 and 807.7, y 26.0 |
| DRAWING NUMBER | x 748.5, y 17.2, h4.0, max x 807.5 |
| REVISION (big) | centred 808.2–820.2, y 18.4, h4.4 |
| NOTES panel | numbers x 738.4, text x 744.3, first baseline 568.5, h2.0, pitch 3.33, stop above y 408. HOLDS (David, Nov 2026): list under their own `HOLDS (H1 = HOLD 1, H2 = HOLD 2 ...)` heading after the notes and number from 1; never continue the count from the last note; reset the counter at every sub-heading; no `H1 -` prefix in the text; refer to them on the drawing as H1, H2 … |
| LEGEND panel | `legend(738.2, 399.7, space=lay)` |
| REFERENCE DOCUMENTS | x 738.3 from y 211.7 down, h1.75, pitch 3.2, stop above y 141 |
| Drawing area (model, 1:1) | x 22–734, y 17–577 |

  Width capping: measure Arial advance with Liberation Sans (`ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', 1000)`). Cap height is 0.716 em, so `adv_mm = getlength(s)/1000*h/0.716`. Then use `width = min(0.85, (cell_w - 2)/adv_mm)`.
- Other borders: measure their cell lines first (query LINE/LWPOLYLINE in the border block, list x/y) and build the same kind of table before placing text.
- The legend (key) goes in the notes column under the notes. Only if the border has no notes column (or no legend panel), draw it in model space at the right of the diagram (as the template does).

## Step 3 – Template conventions (measured Oct 2026 – re-check if the template changes)

Model space of the template holds two worked NG LVAC examples (≈ x −134 400 … −133 070). They are built from **plain entities, not blocks**, with colour overrides. Layout1 is an empty A4 page. Reproduce the look exactly with the library below.

| Meaning | How it's drawn |
|---|---|
| Equipment (TX, generator, CB, board) | closed box, standard 42 × 22.8, layer 0, **colour 82 DASHED** = existing by others / **colour 1 continuous** = new by contractor |
| Energised | DOTS hatch, scale 0.5, **colour 3** (green), on `E-600___T-E-Electrical Services Text` |
| De-energised | DOTS hatch, scale 0.5, **colour 1** (red) |
| Not part of the energisation story | box with no hatch (e.g. board title cell) |
| CURRENT SUPPLY CABLING | LWPOLYLINE colour 5, const width 1.0 |
| EXISTING BY OTHERS (connection not in the supply arrangement) | LINE/LWPOLYLINE colour 82 DASHED |
| NEW BY \<contractor\> | colour 1 continuous |
| Open switch (vertical feeder) | 3 LWPOLYLINEs, colour 5, width 0.5, on `E-610___E-E-Electrical Supply General`, plus `OPEN` text h2.4 to the right |
| Closed switch | conductor straight through, `CLOSED` text only (template convention) |
| Bus-section | horizontal blade in the bus-section cell, `BUS-SECTION OPEN/CLOSED` h2.4 above the board |
| Switchboard | long dashed box split by colour-82 dashed dividers into hatched sections; `LHS`/`RHS` h2.4 in the bottom corners, `ENERGISED` h2.4 centred, board name h3.0 in an un-hatched cell or centred on the board |
| RMU | two 33 × 14.6 CB cells side by side, tee (width 1.0) up to `SINGLE 11kV SUPPLY`, `RMU` h3.0 |
| DB | 12.9 × 7.6 dashed box with a diagonal, `DB` label, compartment ways with vertical `COMP n` labels |
| Responsibility boundary | LINE CENTER, ltscale 2, on the E-600 text layer, labels in boxed text (`DNO WORKS` above, `LV INSTALLATION` below) |
| Stage / sequence marker | CIRCLE r 4.675 + TEXT h 6.26 on layer 0, just left of the item (ties to a numbered note) |
| Circuit lists | MTEXT h1.5 under each board section on `E-610___T-E-Electrical Supply General Text`; `**` = essential supply, ending `** DENOTES ESSENTIAL SUPPLIES` |
| Labels | MTEXT, style `Standard`, on `E-600___T-E-Electrical Services Text` (blue bylayer), equipment h3.0 centred in the box, uppercase |

How to read the colours: **line type/colour = ownership and supply arrangement**, **hatch = energisation state**, **switch symbol + text = switching state**. In the template a de-energised transformer can still have a blue cable with an OPEN switch. Don't "correct" that – it is the existing supply route.

Deliberate improvement over the template: the template draws open switches 1.8 mm beside a conductor that runs straight through. The library breaks the conductor and draws the blade on the conductor axis, so an open switch reads as open. Mention this in the reply the first time.

## Step 4 – Library (write to `work/bcd_lib.py`, then use it)

```python
"""Atomax National Grid BCD drawing library (ezdxf).
Geometry, colours, hatches and text sizes measured from TEMPLATE - BCD - National Grid.dxf (Oct 2026).
Model space is drawn 1:1 in mm in SHEET coordinates so the paper-space viewport is 1:1.
"""
import ezdxf
from ezdxf.blkrefs import find_unreferenced_blocks

# ---- template conventions -------------------------------------------------
TXT   = 'E-600___T-E-Electrical Services Text'      # blue (bylayer 5) labels, boundary line, legend
SUP   = 'E-610___E-E-Electrical Supply General'     # switch symbols, de-energised hatch (bylayer red 10)
SUPT  = 'E-610___T-E-Electrical Supply General Text'  # circuit lists
L0    = '0'
C_EXIST, C_NEW, C_SUPPLY, C_ENER, C_DEENER = 82, 1, 5, 3, 1   # ACI colours
BOX_W, BOX_H = 42.0, 22.8          # standard equipment box
H_EQ, H_STATE, H_LIST, H_LEG = 3.0, 2.4, 1.5, 2.0
HATCH_SCALE, HATCH_SCALE_LEG = 0.5, 0.25
CW_SUPPLY, CW_SWITCH = 1.0, 0.5


class BCD:
    def __init__(self, template_path, contractor='BGEN'):
        self.doc = ezdxf.readfile(template_path)
        self.msp = self.doc.modelspace()
        self.contractor = contractor
        for e in list(self.msp):              # remove the two worked examples
            self.msp.delete_entity(e)

    # ---------- primitives ----------
    def _pl(self, pts, color, layer=L0, lt='Continuous', cw=0.0, closed=False):
        return self.msp.add_lwpolyline(pts, close=closed, dxfattribs=dict(
            layer=layer, color=color, linetype=lt, const_width=cw))

    def _hatch(self, x0, y0, x1, y1, state, scale=HATCH_SCALE):
        if state not in ('E', 'D'):
            return None
        h = self.msp.add_hatch(color=C_ENER if state == 'E' else C_DEENER,
                               dxfattribs=dict(layer=TXT))
        h.set_pattern_fill('DOTS', scale=scale, color=C_ENER if state == 'E' else C_DEENER)
        h.paths.add_polyline_path([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], is_closed=True)
        return h

    def text(self, s, x, y, h=H_EQ, attach=5, layer=TXT, width=None, rot=0):
        m = self.msp.add_mtext(s.replace('\n', '\\P'), dxfattribs=dict(
            layer=layer, char_height=h, style='Standard', attachment_point=attach, rotation=rot))
        m.dxf.insert = (x, y)
        if width:
            m.dxf.width = width
        return m

    def outline(self, x0, y0, x1, y1, scope='existing'):
        if scope == 'new':
            return self._pl([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], C_NEW, closed=True)
        return self._pl([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], C_EXIST, lt='DASHED', closed=True)

    # ---------- equipment ----------
    def equip(self, cx, cy, label, state=None, scope='existing', w=BOX_W, h=BOX_H, marker=None):
        """Transformer / generator / CB / any source or item. state 'E' energised, 'D' de-energised, None = not hatched.
        Returns dict of connection points (top/bottom centre)."""
        x0, y0, x1, y1 = cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2
        self._hatch(x0, y0, x1, y1, state)
        self.outline(x0, y0, x1, y1, scope)
        self.text(label, cx, cy, H_EQ, 5, width=w - 2)
        if marker is not None:
            self.marker(x0 - 5.8, cy + 0.8, marker)
        return dict(top=(cx, y1), bot=(cx, y0), left=(x0, cy), right=(x1, cy), box=(x0, y0, x1, y1))

    def marker(self, cx, cy, n):
        """Stage / sequence marker: circle r4.675 + number h6.26 (template)."""
        self.msp.add_circle((cx, cy), 4.674683849, dxfattribs=dict(layer=L0))
        t = self.msp.add_text(str(n), dxfattribs=dict(layer=L0, height=6.26, style='Standard'))
        t.set_placement((cx, cy), align=ezdxf.enums.TextEntityAlignment.MIDDLE_CENTER)

    def board(self, x0, y_top, sections, title, title_w=50.4, h=BOX_H, scope='existing'):
        """Switchboard drawn as a long dashed box split into sections.
        sections: list of dicts {w, state 'E'/'D'/None, label (centre, h2.4) , tag (LHS/RHS corner), list (circuit list text)}
        A dict {'title': True} marks where the un-hatched title cell goes; {'bus': 'OPEN'/'CLOSED', 'w': ..} marks a bus-section cell.
        Returns x-edges of each cell so feeders can be attached."""
        y0, y1 = y_top - h, y_top
        x = x0
        cells = []
        for s in sections:
            w = s.get('w', 50.4)
            xa, xb = x, x + w
            if s.get('title'):
                self.text(title, (xa + xb) / 2, (y0 + y1) / 2, H_EQ, 5, width=w + 20)
            elif 'bus' in s:
                self.bus_section((xa + xb) / 2, y0 + h * 0.8, s['bus'] == 'OPEN') if s.get('symbol', True) else None
                self.text(f"BUS-SECTION {s['bus']}", xa + 1.0, y1 + 1.0, H_STATE, 7)
            else:
                self._hatch(xa, y0, xb, y1, s.get('state'))
                if s.get('label'):
                    self.text(s['label'], (xa + xb) / 2, (y0 + y1) / 2, H_STATE, 5)
                if s.get('tag') == 'LHS':
                    self.text('LHS', xa + 0.8, y0 + 0.8, H_STATE, 7)
                elif s.get('tag') == 'RHS':
                    self.text('RHS', xb - 0.8, y0 + 0.8, H_STATE, 9)
                if s.get('list'):
                    self.text(s['list'], xa + 1.5, y0 - 4.0, H_LIST, 1, layer=SUPT, width=80)
            cells.append((xa, xb))
            x = xb
        self.outline(x0, y0, x, y1, scope)
        for xa, _ in cells[1:]:                       # dashed dividers between cells
            self.msp.add_line((xa, y0), (xa, y1), dxfattribs=dict(layer=L0, color=C_EXIST, linetype='DASHED'))
        return dict(cells=cells, top=y1, bot=y0, x0=x0, x1=x)

    # ---------- connections ----------
    def cable(self, pts, kind='supply'):
        """kind: 'supply' = CURRENT SUPPLY CABLING (blue, width 1.0); 'existing' = EXISTING BY OTHERS (green dashed);
        'new' = NEW BY <contractor> (red)."""
        if kind == 'supply':
            return self._pl(pts, C_SUPPLY, cw=CW_SUPPLY)
        if kind == 'new':
            return self._pl(pts, C_NEW)
        return self._pl(pts, C_EXIST, lt='DASHED')

    def feeder(self, x, y_from, y_to, kind='supply', switch=None, sw_y=None):
        """Vertical connection from y_from down to y_to (board top). switch: 'OPEN' / 'CLOSED' / None.
        Open switch: conductor broken, blade drawn on the conductor axis just above sw_y (default y_to)."""
        sw_y = y_to if sw_y is None else sw_y
        if switch == 'OPEN':
            self.cable([(x, y_from), (x, sw_y + 13.4)], kind)
            self.cable([(x, sw_y + 4.9), (x, y_to)], kind)
            self.open_switch_v(x, sw_y)
            self.text('OPEN', x + 2.5, sw_y + 8.5, H_STATE, 4)
        else:
            self.cable([(x, y_from), (x, y_to)], kind)
            if switch == 'CLOSED':
                self.text('CLOSED', x + 2.5, sw_y + 8.5, H_STATE, 4)

    def open_switch_v(self, x, y0):
        self._pl([(x, y0 + 4.9), (x - 2.7, y0 + 11.1)], C_SUPPLY, SUP, cw=CW_SWITCH)
        self._pl([(x, y0 + 13.4), (x, y0 + 10.9)], C_SUPPLY, SUP, cw=CW_SWITCH)
        self._pl([(x, y0 + 2.5), (x, y0 + 4.9)], C_SUPPLY, SUP, cw=CW_SWITCH)

    def bus_section(self, xc, y, open_=True):
        xs = xc - 5.5
        if open_:
            self._pl([(xs, y), (xs + 2.5, y), (xs + 8.7, y + 2.7)], C_SUPPLY, SUP, cw=CW_SWITCH)
        else:
            self._pl([(xs, y), (xs + 2.5, y), (xs + 8.7, y)], C_SUPPLY, SUP, cw=CW_SWITCH)
        self._pl([(xs + 11.0, y), (xs + 8.5, y)], C_SUPPLY, SUP, cw=CW_SWITCH)

    def rmu(self, cx, y_bot, states=('E', 'D'), labels=('11kV CIRCUIT\nBREAKER', '11kV CIRCUIT\nBREAKER'),
            supply='SINGLE 11kV SUPPLY'):
        """Two RMU circuit-breaker cells 33 x 14.6 side by side, tee to incoming supply (template geometry).
        Returns bottom connection points of each CB."""
        w, h = 33.0, 14.6
        xl = cx - w
        pts = []
        for i, (st, lb) in enumerate(zip(states, labels)):
            x0 = xl + i * w
            self._hatch(x0, y_bot, x0 + w, y_bot + h, st)
            self.outline(x0, y_bot, x0 + w, y_bot + h)
            self.text(lb, x0 + w / 2, y_bot + h / 2, H_EQ, 5, width=w)
            pts.append((x0 + w / 2, y_bot))
        yt = y_bot + h
        for xm, _ in pts:
            self._pl([(xm, yt), (xm, yt + 6.6)], 256, TXT, cw=CW_SUPPLY)
        self._pl([(pts[0][0], yt + 6.6), (pts[1][0], yt + 6.6)], 256, TXT, cw=CW_SUPPLY)
        self._pl([(cx, yt + 6.6), (cx, yt + 15.3)], 256, TXT, cw=CW_SUPPLY)
        self.msp.add_line((cx, yt + 15.3), (cx, yt + 22.8), dxfattribs=dict(layer=L0, color=C_EXIST, linetype='DASHED'))
        self.text('RMU', cx, yt + 4.8, H_EQ, 8)
        self.text(supply, cx, yt + 28.0, H_EQ, 5, width=40)
        return pts

    def db(self, cx, y_top, comps=('COMP 1', 'COMP 2'), feed_from=None):
        """Small DB symbol 12.9 x 7.6 with diagonal, fed from above (feed_from = y of the board bottom);
        compartment ways drawn below with rotated labels. Place it BELOW the board, never inside it."""
        x0, x1, y0 = cx - 6.45, cx + 6.45, y_top - 7.6
        if feed_from is not None:
            self.msp.add_line((cx, feed_from), (cx, y_top + 4.5), dxfattribs=dict(layer=L0, color=C_EXIST, linetype='DASHED'))
        self._pl([(x0, y0), (x1, y0), (x1, y_top), (x0, y_top)], C_EXIST, lt='DASHED', closed=True)
        self.msp.add_line((x1, y_top), (x0, y0), dxfattribs=dict(layer=L0, color=C_EXIST, linetype='DASHED'))
        self.text('DB', cx + 4.0, y_top + 2.0, H_EQ, 7)
        for i, c in enumerate(comps):
            xx = cx - 1.9 + 4.0 * i
            self.msp.add_line((xx, y0), (xx, y0 - 16.4), dxfattribs=dict(layer=L0, color=C_EXIST, linetype='DASHED'))
            self.text(c, xx - 0.6, y0 - 17.0, H_STATE, 9, rot=90)   # reads bottom-to-top, ends just under the way

    def boundary(self, x0, x1, y, above='DNO WORKS', below='LV INSTALLATION', label_x=None):
        """Responsibility boundary - CENTER linetype, ltscale 2 (template)."""
        self.msp.add_line((x0, y), (x1, y), dxfattribs=dict(layer=TXT, linetype='CENTER', ltscale=2.0))
        lx = label_x if label_x is not None else x1 - 60
        for txt, yy in ((above, y + 10.7), (below, y - 7.1)):
            if not txt:
                continue
            w = max(32.1, len(txt) * 2.4 + 4)
            self._pl([(lx, yy - 3.35), (lx + w, yy - 3.35), (lx + w, yy + 3.35), (lx, yy + 3.35)], 256, TXT, closed=True)
            self.text(txt, lx + 1.2, yy, H_EQ, 4)

    def legend(self, x, y_top, space=None):
        """Draw the template legend. space=paper-space layout to put it in the border's LEGEND panel."""
        keep = self.msp
        if space is not None:
            self.msp = space
        rows = [('EXISTING BY OTHERS', 'line', C_EXIST, 'DASHED', 0.0),
                (f'NEW BY {self.contractor}', 'line', C_NEW, 'Continuous', 0.0),
                ('CURRENT SUPPLY CABLING', 'line', C_SUPPLY, 'Continuous', 1.0)]
        y = y_top
        for lab, _, col, lt, cw in rows:
            self._pl([(x, y), (x + 12.2, y)], col, TXT, lt=lt, cw=cw)
            self.text(lab, x + 14.4, y, H_LEG, 4)
            y -= 5.7
        y -= 2.5
        for lab, st in (('ENERGISED', 'E'), ('DE-ENERGISED', 'D')):
            self._hatch(x, y - 3.2, x + 12.6, y + 3.2, st, HATCH_SCALE_LEG)
            self._pl([(x, y - 3.2), (x + 12.6, y - 3.2), (x + 12.6, y + 3.2), (x, y + 3.2)], 256, TXT, closed=True)
            self.text(lab, x + 14.4, y, H_LEG, 4)
            y -= 8.5
        self.msp = keep
        return y

    # ---------- finishing ----------
    def purge_foreign_blocks(self):
        """Remove unreferenced legacy blocks (United Utilities / Boulting / MWH borders, logos, pipework details)."""
        n = 0
        for name in find_unreferenced_blocks(self.doc):
            if name.startswith('*Model') or name.startswith('*Paper'):
                continue
            try:
                self.doc.blocks.delete_block(name, safe=False); n += 1
            except Exception:
                pass
        return n
```

### Usage pattern

```python
import sys; sys.path.insert(0, 'work'); from bcd_lib import *
b = BCD('in/template.dxf', contractor='BGEN')            # copy of the template, examples removed
tx1 = b.equip(150, 400, 'EXISTING 500kVA\nTRANSFORMER\nTX1', 'E', marker=1)
cb  = b.rmu(300, 424.5, ('E', 'D'))
b.cable([tx1['right'], (cb[0][0], 400), cb[0]], 'supply')
b.boundary(40, 640, 378)                                  # DNO WORKS / LV INSTALLATION
lv = b.board(130, 297, [dict(w=440, state='E')], '')
b.text('EXISTING LVAC SWITCHBOARD\n(ENERGISED)', 350, 285.6, 3.0, 5, width=150)
b.feeder(150, tx1['bot'][1], 297, 'supply')              # closed, no symbol
g = b.equip(351, 355, 'EXISTING 375kVA\nGENERATOR 2', 'D')
b.feeder(351, g['bot'][1], 297, 'supply', switch='OPEN')
mv = b.board(190, 230, [dict(w=105, state='E', label='ENERGISED', tag='LHS', list='...\n\n** DENOTES ESSENTIAL SUPPLIES'),
                        dict(bus='OPEN', w=55), dict(w=105, state='E', label='ENERGISED', tag='RHS', list='...')], '')
b.text('EXISTING MVAC\nSWITCHBOARD', 322.5, 214, 3.0, 5, width=60)
b.db(300, 262, feed_from=274.2)                          # BELOW the board it is fed from
```

Layout rules for the diagram:
- Top to bottom: incoming supply / RMU → transformers & DNO items → responsibility boundary → generators → main LVAC board → sub-boards / DBs → circuit lists. Sources sit above the board they feed. Keep feeders vertical with one dog-leg at most.
- Equipment pitch ≥ 58 mm centre-to-centre (42 box + clearance). Board sections ≥ 50 mm. Leave ≥ 10 mm between a circuit list and the next object. Lists can be long: size the gap below the board to fit them (h1.5 at ≈ 2.5 mm per line).
- Items in the same row share one centre-line y. Feeders land on the board top at their section's x.
- Labels: uppercase, rating first (`EXISTING 500kVA TRANSFORMER SGT1`), `(OUT OF SERVICE)` / `(DNO)` / `(ENERGISED)` on their own line.
- Multiple stages: one layout (sheet) per stage. Draw each stage in its own model-space window, offset by +1000 mm in x per stage (stage n at x + 1000·(n−1)), and centre each viewport on its own window. Keep identical positions between stages so only the states change.

## Step 5 – Layout, border and finish

```python
from ezdxf.addons import Importer
doc = b.doc
print('purged', b.purge_foreign_blocks())       # BEFORE importing the border; strips UU/Boulting/MWH blocks (~11 MB -> ~2.6 MB)
DWG, REV = '<DRAWING NUMBER>', '<REV>'
lay = doc.layouts.new(DWG)                      # one per sheet: DWG, DWG-SH2 ...
lay.page_setup(size=(841, 594), margins=(0, 0, 0, 0), units='mm', scale=(1, 1))   # scale MUST be (1, 1)
for n in [l for l in doc.layouts.names() if l not in ('Model', DWG)]:
    doc.layouts.delete(n)                       # removes the template's empty A4 Layout1
fdoc = ezdxf.readfile('in/<border>.dxf')
imp = Importer(fdoc, doc); imp.import_block('<BORDER BLOCK>'); imp.finalize()
lay.add_blockref('<BORDER BLOCK>', (0, 0), dxfattribs={'layer': 'E-020___E-E-Drawing Frame'})
# ... title block text / attributes (Step 2), NOTES, REFERENCE DOCUMENTS, legend(…, space=lay)
for v in list(lay.query('VIEWPORT')):
    if v.dxf.id != 1: lay.delete_entity(v)
vp = lay.add_viewport(center=(378, 297), size=(712, 560), view_center_point=(378, 297), view_height=560)  # 1:1
vp.dxf.layer = 'VIEWPORT' if 'Z-020___O-E-Vport' not in doc.layers else 'Z-020___O-E-Vport'
vp.dxf.flags |= 16384                           # display locked
doc.header['$INSUNITS'] = 4; doc.header['$TILEMODE'] = 0
doc.set_modelspace_vport(height=580, center=(378, 297))
doc.layouts.set_active_layout(DWG)
doc.saveas(f'out/{DWG}-{REV}.dxf')
```

For a different border size, set `page_setup(size=…)` and the viewport to the border's drawing area (still 1:1). If the border is drawn in model space in the source (not paper space), move it to paper space at the origin.

## Step 6 – Engineering check (do it, then report it)

Make a state table, one row per item: source/item, energised?, path to which source, through which switches (OPEN/CLOSED). Confirm:
1. Every **energised** item has a path to an energised source through CLOSED devices.
2. Every **de-energised** item has no such path, or is isolated by an OPEN device that is shown.
3. No unintended **parallel** of two sources (e.g. transformer + generator, or two transformers through a CLOSED bus-section). If the stage really parallels them, it must be stated in a note.
4. Bus-section states agree with the hatching on each side.
5. Each stage differs from the previous one only by the switching operations in the programme.

Any conflict between the source and the requested states → don't fix it silently. Draw what David specified, and list each conflict in the reply as a query.

## Step 7 – Verify the file (mandatory before sending)

1. Reopen with ezdxf: `audit().has_errors` is False. Model space has content in the drawing window. Each layout has the border + 1:1 viewport (`view_height == height`).
2. Scan block names and all TEXT/MTEXT/ATTDEF for other clients (`UNITED UTIL`, `BOULTING`, `MWH`, `KMI`, ` UU `): there must be none.
3. Render the layout AND model space (ezdxf drawing addon + matplotlib, white background; call `fig.set_size_inches(33.1, 23.4)` after drawing). Look at them, plus zoomed crops of the title block, every board, the switches and the legend. Check for no text crossing lines or cell borders, no symbol overlaps, circuit lists clear of the next object, and DBs below their board.
4. Check every label, rating, state and circuit name against the source / David's stage definition.

## Step 8 – Deliver

SendUserFile the DXF (display `attach`). If a project folder is connected, also save it to the drawings folder under its document number. Reply briefly with:
- the border used and why (Step 2);
- the sheets/stages;
- the state-check result and any queries (Step 6);
- TBCs and assumptions;
- anything drawn beyond the template's symbol set.

## Lessons learned

- The template has no symbol blocks: everything is plain linework with colour overrides. Use the library, don't hunt for blocks.
- The template carries 560+ legacy blocks from other clients (UU, Boulting, MWH, pipework details). Purge before issue: they'd show up in the client's block list and bloat the file.
- Layout1 in the template is A4 portrait with a stale viewport onto the examples. Delete it, never reuse it.
- `page_setup(scale=1)` breaks the viewport; always use `scale=(1, 1)`.
- Don't put the DB symbol inside a board outline. It hangs below the board on a dashed feed.