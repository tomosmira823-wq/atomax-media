---
name: "atomax-standard-earthing-drawing"
description: "Draw an Atomax standard earthing drawing as DXF from TEMPLATE - EARTHING.dxf: earth bar schematic, layouts, typical details and Furse schedule in model space, project border in the layout."
---

# Atomax Standard Earthing Drawing (DXF)

Work as a senior electrical design engineer: the drawing must be buildable, testable and defensible, not just tidy. One DXF per drawing number:
- **Model space** – all earthing content, 1:1 mm, built from the template's symbols, conventions and copied details.
- **Paper space** – ONE layout named after the drawing number, holding the border chosen for the project, the title block, notes/legend panel, and ONE locked viewport.


## Atomax house rules (every drawing – these override anything below that disagrees)

- **Text height 2.0 minimum** for everything on the drawing (labels, cable text, notes, holds), except where David has set a size for a fixed template cell: the revision-row description 1.7 and the REFERENCE DOCUMENTS list 1.75 (they fit their title-block cells), and on the National Grid BCD the circuit lists 1.5 (template size at 1:1 on A1). Anywhere else a step below gives a smaller height, use 2.0 and make the box / pitch bigger to suit. Larger is fine for equipment names and headings.
- Multi-line text is MTEXT, never stacked single lines. Capitals, units written normally (mm², kW, kVA).
- **Nothing overlaps**: no text touching or crossing linework, cell lines or other text. Cables never overlap or cross each other: re-order before accepting a crossing. Runs are straight; a dog-leg only where two items cannot both be level.
- **Border by client**: Atomax jobs on the Atomax frame; BGEN jobs on the BGEN border; National Grid jobs on the National Grid sheet (from X11395-BGN-ZZ-XX-DR-E-7262: NG title box with NG and originator numbers, issue boxes along the bottom, no CDM box); other clients on their own title block when supplied. Use the **smallest sheet the drawing fits at 1:1** and **centre the drawing in the viewport**.
- **Numbers and revisions**: QS 006 (X + date - area - discipline - type - sequence). Revisions are always **two digits: P01, P02, A01, C01**. Revision history is cumulative, newest on top. Changed items get a revision triangle with the revision number; open items a HOLD cloud and a note.
- **Notes column**: NOTES, then the LEGEND (key) under the notes, then REFERENCE DOCUMENTS (drawing number - title). Note 1 says where the information came from and, if it is unverified site information, that it must be cross-checked on site.
- **Only what is written**: tags, cable numbers, cores, sizes, ratings and terminals exactly as in the source. Never invent a tag; where the source gives only a description, use the description. Obvious typos in the source are flagged, not copied. Unknowns are TBC with a note.

## Inputs

| File | Required | Notes |
|---|---|---|
| `TEMPLATE - EARTHING.dxf` | yes – David uploads it | Source of layers, styles, symbol blocks, typical details, Furse schedule. Output is built on a copy of it. Never edit the upload. |
| Border | yes | See Step 2. Atomax: `ATOMAX_A1_FRAME.dxf` (block `ATOMAX_A1_FRAME`). Client: the client's border DXF. If neither is attached, ask. |
| Design source | yes | Any of: earthing study/calcs, SLD, GA/site plan, earth bar/cable schedule, marked-up sketch, previous drawing, written description. |

## Step 1 – Collect project details (one message)

Send ONE SendUserMessage, pre-filled from the source, asking David to confirm/correct:

```
DRAWING TYPE ...................... schematic / layout plan / typical details / schedule (one per DXF)
BORDER ............................ Atomax A1 (default) / client border (attach) / other
CLIENT, PROJECT (2 lines), DRAWING TITLE (2 lines)
DRAWING NUMBER .................... X######-####-##-##-#### (use atomax-next-doc-number if the project folder is attached)
REVISION / DATE / DESCRIPTION ..... (P01 / today / ISSUED FOR REVIEW)
DRN / CHKD / APP, SCALE (NTS for schematic/details; 1:50/1:100/1:200 for layouts), SHEET x OF y
DESIGN BASIS ...................... earth fault level (kA) and clearance time (s) per voltage; soil resistivity (Ωm);
                                    target resistance (Ω); rod length/dia; HV substation? (ENA TS 41-24 EPR study ref)
CONDUCTOR LABEL STYLE ............. template '95mm² LSF Gn/Yw - E120' or '95mm² 6491B LSZH G/Y - E120' (see Template issues)
HOLDS / REFERENCE DOCUMENTS
```
If David isn't there, use the source values, `TBC` for unknowns, add each unknown as a HOLD, and list assumptions at the top of the reply. Never invent fault levels, resistivity, conductor sizes or cable numbers.

## Step 2 – Border (layout) for the specific project

Choose by who the drawing is issued under:

| Case | Border | How |
|---|---|---|
| Atomax design / Atomax numbering (default) | `ATOMAX_A1_FRAME` from `ATOMAX_A1_FRAME.dxf` | `Importer` the block, insert at (0,0) in the new A1 layout. Title-block field positions = same as the atomax-sld-dxf skill (verified Oct 2026; repeated below). Drawing area x 22–734, y 17–577. |
| Client drawing standard required (National Grid/BGEN, United Utilities, Sellafield, etc.) | Client's border DXF supplied by David | Import its block (or copy its paper-space entities) into the layout at its own origin; fill its ATTRIBs; measure its drawing area from the frame linework (the title column/inner border) and record it before drawing. |
| United Utilities via KMI Plus ONLY when David confirms | Template block `BORDER` (A1, UU + KMI Plus logos, Boulting address) | Attribs: A1, UNITED_UTILITIES_DRG_NO, REV, SITE_TITLE_LINE_1/2, DRAWING_TITLE_LINE_1–3, SCALE, MWHPM_M_NO, KMI_PLUS_DRG_NO, CONTRACT_NO. Drawing area ≈ x 57–660, y 46–548 (measure). Never use it for an Atomax-issued drawing – it carries third-party names and addresses. |

Other title blocks in the template (`BOULTING A3 LANDSCAPE BORDER`, `MWH-A1`, `DWGTITLE`, `PROJECT TITLES`, `REV BLOCK`) are legacy – use only on David's instruction.

Always delete the template's `Layout1` (UU border with an old rev A, third-party reference drawings, scale bar).

### Atomax A1 frame title block (paper space, ATOMAX FRAME style, never plain left text into cells)

| Field | Call |
|---|---|
| Rev row (centre y 135.2) | `cell(REV,736.3,744.2,135.2)`, `cell(DATE,744.2,756.2,135.2)`, desc `cell(L1,756.2,796.2,137.0,1.7)` / `cell(L2,756.2,796.2,133.4,1.7)`, DRN/CHKD/APP `cell(x,796.2,804.2,135.2)`, `(804.2,812.2)`, `(812.2,820.2)`. Later revs: new 8 mm rows above (139.2–147.2 …) with dividers at x 744.2/756.2/796.2/804.2/812.2. |
| CLIENT | `left(v,741.4,91.9,2.0,819)` |
| PROJECT 1/2 | `left(v,741.4,76.9,…)`, `left(v,741.4,71.9,…)` |
| TITLE 1/2 | `left(v,741.4,60.9,…)`, `left(v,741.4,55.9,…)` |
| DRAWN / CHECKED / APPROVED | `left(v,741.4,36.9,2,778)` / `left(v,741.4,29.9,2,778)` / `left(v,783.4,29.9,2,819)` |
| DATE / SCALE | `left(v,786.3,36.9,2,803)` / `left(v,813.4,36.9,2,819.5)` |
| SHEET x OF y | text at (797.7,26.0) and (807.7,26.0) |
| DRAWING NUMBER / big REV | `left(v,748.5,17.2,4.0,807.5)` / `cell(rev,808.2,820.2,18.4,4.4)` |

NOTES panel: numbers x 738.4, text x 744.3, first baseline 568.5, pitch 3.33, ≤ ~50 chars/line, finish above y 408. LEGEND: samples x 738.2–751.0 on the layer they represent, labels x 756.4 from y 399.7, pitch 4.7. REFERENCE DOCUMENTS: x 738.3 from y 211.7, h 1.75, pitch 3.2, above y 141. With a client border, put notes/legend wherever its panel is; if it has none, put them in model space bottom-right.

## Step 3 – Template inventory (re-check every time: positions can move; anchors by text)

Layers / styles (template):

| Use | Layer / style |
|---|---|
| Earthing linework (bars, conductors, nests, ring bar) | `E-690___E-E-Earthing General` (col 2) |
| Earthing text | `E-690___T-E-Earthing General Text` (col 7) |
| Clean / instrument / IS earth | `E-691___E-E-Safety Earth` |
| Plan routes | `40x4mm Bare Cu Tape` (DASHED2), `95mm Cable` (CENTER2), `300mm Cable` (created – template's `240mm Cable` PHANTOM2 is labelled 300mm² in its legend; don't mix) |
| Building outline / hardscape | `Z-970___E-E-Hardscape`; sections `Z-907___E-E-Section Drawings` |
| Frame / frame text / viewport | `E-020___E-E-Drawing Frame` / `E-020___T-E-Drawing Frame Text` / `Z-020___O-E-Vport` (create if missing) |
| Text style | `BGEN ARIAL` (arial, width 1.0), h 2.0 for schematic text; detail text as copied |

House conventions measured from the template (the library reproduces them exactly):
- **Earth bar** (`MET n`, `SS-EBnn`): 6 mm deep body, studs on the centreline at **5 mm pitch**, filled 2 mm dots; title MTEXT bottom-centre 5 mm above the bar, 3 lines: `TAG` / `LOCATION` / `nn-WAY 50x6mm H.D.H.C.`. Way count = outgoing studs. Disconnecting test links `TL1`/`TL2` = racetrack cap with hook, 2 studs each, label under the cap. Spare/remote stud = open circle.
- **Conductor** off a bar: vertical line from the stud (50 mm typical), cable label rotated 90° on the LEFT of the line ending 5 mm below the stud centre, destination label rotated 90° centred on the line end, 2 mm gap. Label `95mm² LSF Gn/Yw - E120` (size / insulation / colour / cable ref).
- **Earth electrode nest**: 25 mm wide box, 0.5 width outline, one row per electrode `EE1…` with the IEC 60617 earth symbol and a dot, `NOTE n` bottom-left, title above. Conductors leave the nest from its underside – never route through the title.
- **Wall ring bar (plan)**: two concentric rounded rectangles 6 mm apart (R8 outer / R2 inner), studs on the centreline; tails to the MES in trench as 50x6 bar stubs with a break symbol and the standard label.

Copyable regions (anchor text → box offsets, Oct 2026). `region_box()` finds the anchor, so the regions survive moves:

| Key | Anchor | Content | Size mm |
|---|---|---|---|
| `section_rod_tape` | `4800mm Earth Electrodes` | Section: rods + pits + 40x4 tape 600 BGL + 300x300 chamber (3.5 mm text) | 286×76 |
| `rebar_clamp` | `RC705` | RC705 re-bar clamp detail | 62×44 |
| `pit_earth_bar` | `Inspection Chamber with Pit` | Inspection chamber with pit-mounted earth bar | 69×56 |
| `lp_steelwork` | `Lightning Protection Connection` | LP connection to structural steelwork | 74×55 |
| `pit_interconnect` | `40x4mm Cu Tape IN` | Interconnection of earth bar in inspection chamber | 95×40 |
| `furse_schedule` | `SYMBOL` | Furse symbol / part / quantity / detail table | 177×207 |
| `legend_lines` | `40x4mm BARE COPPER TAPE` | Conductor legend (tape / 95 / 300) | 83×35 |
| `electrode_caution` | `Vertical earth electrodes` | Underground-services caution note | 86×40 |
| `mes_plan_example` | `PLAN - MES CONNECTIONS` | Worked example of a switchroom MES plan – reference/geometry donor only | 615×304 |

Symbol blocks (insert at the template scale shown – they are inch-based): `RB205+CG270+ST200` 0.0709, `Earth_Red` (rod-in-pit plan symbol) 0.00945, `PT205` 0.9, `CR105_A Clamp` 0.0709/0.0787, `BN105` 0.118, `BOND_GRN` (bond to plant) 0.0354, `Earth Bar 10 Way` 0.0295 rot 90, `PT007` 0.0787, `Re-bar Clamp` 0.394 rot 90, `copper-E-Rod` 0.00394. On a layout at 1:N multiply by N. Catalogue-render any block before use and look at it.

## Step 4 – Engineering checks before drawing (show the numbers in the calc box / notes)

Run these in Python and keep the results; anything failing or unknown becomes a HOLD, never a silent assumption.
- Protective/earthing conductor CSA (BS 7671 543.1.3 adiabatic): `S = √(I²t)/k`. k: separate thermoplastic 70 °C Cu = 143 (Table 54.2); thermosetting 90 °C = 176; core in a cable = 115; bare Cu (Table 54.6) 159 normal / 228 visible-restricted / 138 fire risk. Check every bar and conductor `k²S² ≥ I²t`.
- HV systems (> 1 kV): conductor and electrode design to BS EN 50522 / ENA TS 41-24 using the HV fault level and **backup** clearance time; the drawing doesn't replace an EPR/hot-site assessment – reference the study or HOLD it.
- Electrode resistance (BS 7430): single rod `R = ρ/(2πL)·[ln(8L/d) − 1]`; n rods spaced s `R = (1/n)·ρ/(2πL)·[ln(8L/d) − 1 + λL/s]`, `λ = 2·Σ(1/2 … 1/n)`. Rod spacing ≥ rod length. Compare with the target and state it.
- Earth bars on insulated supports with disconnecting links for testing (BS 7430). LPS down conductors bonded to the local earth pit (BS EN 62305-3). Hazardous-area IS earth kept separate per BS EN 60079-14 where applicable.
- Every conductor on the schematic appears on the plan and in the cable schedule with the same size/ref; Furse quantities derived from the design (rods, couplers, pits, clamps, tape metres +10 %), not copied.

## Step 5 – Build (Python + ezdxf)

`pip install --break-system-packages ezdxf matplotlib pillow` if missing. Write the library below to `earthing_lib.py` in the working dir, then a build script:

```python
import sys; sys.path.insert(0, '.')
import ezdxf
from ezdxf.math import Matrix44
from ezdxf.addons import Importer
from earthing_lib import *

NEEDED = ['furse_schedule', 'legend_lines']        # REGIONS keys this sheet uses
SCALE_N, REV = 1, 'P01'                            # 1 for NTS sheets, N for a 1:N layout
doc = ezdxf.readfile('in/template.dxf'); msp = doc.modelspace(); E = Earthing(doc)
copies = {k: E.copy_region(msp, region_box(msp, k), (0, 0)) for k in NEEDED}   # harvest FIRST
for c in copies.values(): fix_template_text(c)
for e in list(msp): msp.delete_entity(e)                                          # then clear the palette
def place(k, x, y, s=1.0):
    m = Matrix44.scale(s) @ Matrix44.translate(x, y, 0)
    for c in copies[k]: c.transform(m); msp.add_entity(c)

# --- model space content (examples)
st = E.earth_bar(60, 480, 18, 'MET 11', 'NORTH LV SWITCHROOM')            # TL both ends by default
E.conductor(st[0], 480, E.cable_label(240, 'E160'), 'LV SWITCHBOARD EARTH BAR')
nx, nyb = E.earth_nest(140, 380, 'NORTH EARTH NEST', ('EE1', 'EE2', 'EE3', 'EE4'))
route(E, [(nx, nyb), (nx, nyb - 10), (st[17], nyb - 10), (st[17], 480)])  # leave nest from underside
for p, q in [('RB205-FU', '12 No.'), ('TC066', '120 Mtr')]: set_schedule_qty(copies['furse_schedule'], p, q)
place('furse_schedule', 520, 260)

# --- layout + border
DWG = 'X######-####-##-##-####'
lay = doc.layouts.new(DWG)
lay.page_setup(size=(841, 594), margins=(0, 0, 0, 0), units='mm', scale=(1, 1))   # scale MUST be (1,1)
for n in [l for l in doc.layouts.names() if l not in ('Model', DWG)]: doc.layouts.delete(n)
fdoc = ezdxf.readfile('in/ATOMAX_A1_FRAME.dxf'); imp = Importer(fdoc, doc); imp.import_block('ATOMAX_A1_FRAME'); imp.finalize()
lay.add_blockref('ATOMAX_A1_FRAME', (0, 0), dxfattribs={'layer': 'E-020___E-E-Drawing Frame'})
# title block helpers (centred / width-factor capped so text never crosses a cell line)
from PIL import ImageFont
from ezdxf.enums import TextEntityAlignment as TA
if 'ATOMAX FRAME' not in doc.styles: doc.styles.add('ATOMAX FRAME', font='arial.ttf').dxf.width = 0.85
_F = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', 1000)
def adv(s, h): return _F.getlength(s) / 1000 * h / 0.716
def cell(s, xl, xr, y, h=2.0, pad=1.0):
    t = lay.add_text(s, dxfattribs=dict(layer='E-020___T-E-Drawing Frame Text', height=h, style='ATOMAX FRAME'))
    t.set_placement(((xl + xr) / 2, y), align=TA.MIDDLE_CENTER); t.dxf.width = round(min(0.85, (xr - xl - 2 * pad) / adv(s, h)), 3)
def left(s, x, y, h, xmax):
    t = lay.add_text(s, dxfattribs=dict(layer='E-020___T-E-Drawing Frame Text', height=h, style='ATOMAX FRAME', insert=(x, y)))
    t.dxf.width = round(min(0.85, (xmax - x - 0.8) / adv(s, h)), 3)
if 'Z-020___O-E-Vport' not in doc.layers: doc.layers.add('Z-020___O-E-Vport', color=7)
AX0, AY0, AX1, AY1 = 22, 17, 734, 577                       # drawing area of the chosen border
vp = lay.add_viewport(center=((AX0+AX1)/2, (AY0+AY1)/2), size=(AX1-AX0, AY1-AY0),
                      view_center_point=((AX0+AX1)/2, (AY0+AY1)/2), view_height=(AY1-AY0) * SCALE_N)
vp.dxf.layer = 'Z-020___O-E-Vport'; vp.dxf.flags |= 16384  # display locked
doc.header['$INSUNITS'] = 4; doc.layouts.set_active_layout(DWG)
doc.saveas(f'out/{DWG}-{REV}.dxf')
```

Sheet rules:
- **Schematic / details / schedule (NTS)**: model space in sheet coordinates inside the border's drawing area, `SCALE_N = 1`. Earth bars in rows (upstream MET/MES at top, sub-bars below), 5 mm pitch never changed; ≥ 15 mm between labels of adjacent bars; legend + Furse schedule + calc box bottom-right; caution note near the electrodes.
  - **Fill the sheet (NTS only).** At 2.0 mm text a schematic with three or four bars covers under half of an A1 sheet. Compose it compactly in a region of `712/Z x 560/Z` mm (Z = 1.3 to 1.5, e.g. 508 x 400 at Z = 1.4) and set the viewport `view_height = 560 / Z`, `view_center_point` = region centre. Text then plots at 2.0·Z mm. Scale the copied `electrode_caution` block by about 1/Z so its 3.5 mm text does not balloon. Never do this on a to-scale sheet.
  - **Bar-to-bar interlinks are drawn stud to stud, never as two unconnected stubs with destination labels.** Put the links on the END studs of the upstream bar so they leave left and right without crossing its other conductors. On the upstream bar: `E.conductor(sx, y, label, '', length=36)`, then a 0.35-wide polyline at one common level across to the downstream bar. On the downstream bar the link arrives from ABOVE on stud 1: `E.conductor(sx, y, label, '', length=40, down=False)`. Check stud 1 is clear of the centred bar title (`sx < title_centre - title_half_width - 2`, widths from `adv()`); shorten the LOCATION line if it is not. Label each run on the horizontal: ref, size, route, length above the line; from/to below.
  - Add an `INTERCONNECTION OF EARTH BARS` note listing every link, and say explicitly where there is NO direct conductor between two bars (radial arrangement).
  - Enter each interlink in the conductor schedule once, from the upstream bar.
  - Layout that works for one upstream bar and two sub-bars: upstream bar top-centre, sub-bars lower-left and lower-right with their nests to the right, interlink level about 36 mm under the upstream bar, conductor schedule bottom-right, calc box + interconnection note + caution bottom-left.
- **Layout plan (to scale 1:N)**: model space in real mm (site coordinates if the GA is supplied – keep them), `SCALE_N = N`, viewport `view_height = drawing-area height × N` and `view_center_point` = centre of the plan content in model space (not the sheet centre). Text and symbol blocks × N (2.5 mm paper text → 2.5·N). Routes on the conductor layers; rods with `Earth_Red`, bonds with `BOND_GRN`; ring bars with `E.ring_bar` scaled.
  - **Minimum paper text 2.5 mm on a plan** (cable refs included), 3.0 for equipment names and electrode tags, 4.0 for the plan title. 1.6 to 2.0 mm refs are unreadable on an A3 print.
  - Every crossing or tee of buried bare conductors gets a dot (bonded). Say so in a note.
  - Draw every conductor that is on the schematic: the incoming interlink runs right through to the earth bar (bonded to the perimeter electrode where it crosses), and the bar-to-electrode tails are drawn and referenced. If bonds land on the nearest buried conductor on the plan but on the bar in the schematic, state that in a note on the plan.
  - Add overall dimensions (fence and electrode, both directions), a `PLAN - ...` title with the scale under the plan, and a `CONNECTION SCHEDULE (THIS SHEET)` table (REF / CONDUCTOR / FROM / TO) plus an electrode note below it. Set `view_center_point` so the plan sits in the upper part of the sheet and the tables below.
  - Place tag and ref labels clear of each other and of the long conductor labels; put labels for stubs between a fence and an outside electrode in that gap.
- **Typical details**: `place()` the regions at 1.0 (1.7 for the three small ones when the sheet would otherwise be sparse), title `TYPICAL EARTHING DETAILS`, scale NTS. Two rows: row 1 = Furse schedule left, the project trench section centre, bonding schedule + caution right; row 2 = the standard details and any project electrode detail. Captions `DETAIL n - ...` at 3.5 mm, underlined, on one common baseline under each row, with a 2.5 mm sub-line saying where it applies. Project-specific sections (cable trench with earth conductor, earth electrode in pit) are drawn at 1:5 and 1:20 on the sheet with 2.5 mm text and leaders to a text column on the right. If `section_rod_tape` is not in the uploaded template, draw a simple electrode section (rods, coupling, pit, conductor depth, conductor brought up into the pit to the rod head) and say in the reply that it is a project sketch, not a template detail.
- Regenerate the template's long calculation note as clean MTEXT (its glyphs are corrupted – see below) on `E-690___T-E-Earthing General Text`, numbers from Step 4.

### Standard notes (edit per job; put in NOTES panel)
1. EARTH ELECTRODE RESISTANCE TESTS TO BE CARRIED OUT ON ALL ELECTRODE EARTH NESTS.
2. EARTHING CONDUCTORS FOR [V] SWITCHGEAR ARE RATED FOR A [t] SECOND EARTH FAULT OF [I] kA (SEE CALCULATION).
3. UNLESS OTHERWISE STATED ALL EARTH CABLES 1c 6491B LSZH G/Y SINGLES.
4. INSTALLATION MUST CONFORM TO BS 7430 CODE OF PRACTICE FOR PROTECTIVE EARTHING [and BS EN 50522 / ENA TS 41-24 for HV].
5. FOR TESTING PURPOSES IN ACCORDANCE WITH BS 7430, ALL ELECTRICAL EARTH BARS SHALL BE MOUNTED ON INSULATED POSTS WITH DISCONNECTING LINKS.
6. LIGHTNING AIR TERMINALS OR BUILDING MESH SHALL BE CONNECTED TO THE LOCAL EARTH PIT (BS EN 62305-3).
7. VERTICAL ELECTRODES ONLY TO BE INSTALLED WHERE UNDERGROUND SERVICES INFORMATION HAS BEEN PROVIDED; OTHERWISE ALTERNATIVE ELECTRODES TO BE AGREED.
HOLDS: list every TBC (structure, existing earthing tie-in, soil resistivity, fault level…).

**HOLDS numbering (David, Nov 2026).** HOLDS go under their own `HOLDS` heading after the notes and are numbered from 1 (1, 2, 3 …). Never continue the count from the last note. Reset the note counter at every sub-heading in the NOTES panel (`n = 0` when a heading is written). Do not prefix the hold text with `H1 -`; the list number is the hold number. Refer to holds in the drawing body as H1, H2 … and make the heading `HOLDS (H1 = HOLD 1, H2 = HOLD 2 ...)` so the reference is clear. Use the same hold numbers on every sheet of a set.

## Step 6 – Verify (mandatory)

1. Reopen: `doc.audit()` no errors; layout has border + title texts + one 1:N viewport (`view_height/height == N`); model space has the content; only `Model` + the drawing layout exist.
2. Render layout AND model (ezdxf drawing addon, `fig.set_size_inches(33.1, 23.4)` after drawing) and look: nothing outside the border's drawing area, no text crossing bars/lines/cells, nest titles clear, test links drawn correctly, details legible. Also judge the sheet as a whole: if content covers under about half the drawing area, or any plan text is under 2.5 mm, fix it before delivering (see Sheet rules) rather than reporting it as a limit.
3. Cross-check: way counts, every conductor size/ref against the schedule/source, Furse quantities vs the design, legend layers match what's drawn, notes match the calcs, HOLDS cover every TBC.

## Step 7 – Deliver

SendUserFile the DXF (display attach). When David asks to see the drawings, plot each layout to an A1 PDF with the ezdxf matplotlib backend (figure 841 x 594 mm, `ax.set_xlim(0, 841)`, `ax.set_ylim(0, 594)`, black on white), merge the sheets into one PDF and send it with display render. Call it a check print: it is not an issue PDF and is not saved to the job folder unless asked. Reply briefly: border used, what's in model vs paper space, design basis and calc results (pass/fail), template items fixed, assumptions/HOLDS. For issue, PDF from this native DXF layout (atomax-transmittal-issue).

## Template issues (Oct 2026) – handled, and flag if still present

- Schedule header `QUNATITY` and legend `95m² PVC` typos – `fix_template_text()` corrects them in copies.
- Legend layer `240mm Cable` is labelled 300mm² – use the created `300mm Cable` layer.
- Calc notes: `Ö`= √, `2p` = 2π, `108^` = ×10⁸ (font/stacking corruption) – never copy that MTEXT; regenerate.
- Conductor labels say `LSF` but the schedule says 6491B LSZH (6491B is LSZH, BS 7211) – ask David which label style; default to the template's unless told.
- Furse quantities and the 4800 mm electrode depth are from a previous job – recalculate.
- Furse schedule CG270/ST200 detail cells overflow (stacked ⅝" fraction + long text) – shorten to fit, e.g. `5/8" Threaded Coupling Shank` / `5/8" Driving Stud - Re-usable`.
- Most schematic linework in the template sits on layer `0`; new work goes on the E-690 layers.
- Copying the section detail logs `ignored DIMASSOC` – harmless (dimension stays, loses associativity).

## Library – write to `earthing_lib.py` (tested Oct 2026)

```python
"""Atomax standard earthing drawing helpers (ezdxf). Geometry copied from TEMPLATE - EARTHING.dxf."""
import ezdxf, math
from ezdxf import bbox
from ezdxf.math import Matrix44
from ezdxf.enums import TextEntityAlignment as TA

LE = 'E-690___E-E-Earthing General'          # earthing linework (colour 2)
LT = 'E-690___T-E-Earthing General Text'     # earthing text (colour 7)
LS = 'E-691___E-E-Safety Earth'              # safety / clean earth
L_TAPE, L_95, L_300 = '40x4mm Bare Cu Tape', '95mm Cable', '300mm Cable'
STY = 'BGEN ARIAL'                           # arial.ttf, width 1.0 - template earthing text style
H = 2.0                                      # standard text height (1:1 sheet mm)
PITCH, BAR_H = 5.0, 6.0                      # earth bar stud pitch / bar depth (template)


class Earthing:
    def __init__(self, doc, space=None):
        self.doc, self.s = doc, space if space is not None else doc.modelspace()
        if L_300 not in doc.layers:
            doc.layers.add(L_300, color=6, linetype='PHANTOM2')   # template '240mm Cable' layer is mislabelled 300mm²

    # ---------- primitives
    def text(self, s, x, y, h=H, rot=0, align=None, layer=LT, style=STY):
        t = self.s.add_text(s, dxfattribs=dict(layer=layer, height=h, style=style, rotation=rot))
        t.set_placement((x, y), align=align) if align else setattr(t.dxf, 'insert', (x, y))
        return t

    def mtext(self, s, x, y, h=H, attach=8, layer=LT, width=None, style=STY):
        m = self.s.add_mtext(s, dxfattribs=dict(layer=layer, char_height=h, style=style, attachment_point=attach))
        m.dxf.insert = (x, y)
        if width: m.dxf.width = width
        return m

    def line(self, p1, p2, layer=LE, **kw):
        return self.s.add_line(p1, p2, dxfattribs=dict(layer=layer, **kw))

    def pline(self, pts, layer=LE, closed=False, cw=0.0, fmt='xyb'):
        p = self.s.add_lwpolyline(pts, format=fmt, close=closed, dxfattribs=dict(layer=layer))
        if cw: p.dxf.const_width = cw
        return p

    def dot(self, x, y, d=2.0, layer=LE):
        """Filled stud / connection dot (template: 2-vertex bulge polyline, const width = d/2)."""
        return self.pline([(x - d / 4, y, 1), (x + d / 4, y, 1)], layer, closed=True, cw=d / 2)

    def hollow(self, x, y, r=0.5, layer=LE):
        """Open stud = spare / unused / remote connection (template uses r0.5 open circle)."""
        return self.s.add_circle((x, y), r, dxfattribs=dict(layer=layer))

    # ---------- earth bar (schematic)
    def earth_bar(self, x, y, ways, tag, location, size='50x6mm H.D.H.C.', tl_left=True, tl_right=True,
                  hollow=(), labels=True):
        """x,y = centre of the FIRST outgoing stud; studs on y at 5 mm pitch, bar body y-3..y+3.
        Returns list of stud x positions (len = ways). Each test-link cap adds 2 studs outside 'ways'."""
        studs = [x + i * PITCH for i in range(ways)]
        xl, xr = studs[0] - PITCH, studs[-1] + PITCH          # body extents for plain bar
        if tl_left:
            c = studs[0] - 2 * PITCH                          # cap stud centres c-5 .. c  (template TL1)
            self._tl_cap(c - PITCH, y, +1); self.dot(c - PITCH, y); self.dot(c, y)
            self.text('TL' + str(1), c - PITCH + 2, y - 4, align=TA.TOP_CENTER)
            xl = c - 1
        if tl_right:
            c = studs[-1] + 2 * PITCH
            self._tl_cap(c + PITCH, y, -1); self.dot(c, y); self.dot(c + PITCH, y)
            self.text('TL' + str(2), c + PITCH - 2, y - 4, align=TA.TOP_CENTER)
            xr = c + 1
        if tl_left or tl_right:
            self.line((xl, y - 3), (xr, y - 3))
            self.line((xl + (1 if tl_left else 0), y + 3), (xr - (1 if tl_right else 0), y + 3))
            if not tl_left: self.line((xl, y - 3), (xl, y + 3))
            if not tl_right: self.line((xr, y - 3), (xr, y + 3))
        else:
            self.pline([(xl, y - 3, 0), (xr, y - 3, 0), (xr, y + 3, 0), (xl, y + 3, 0)], closed=True)
        for i, sx in enumerate(studs):
            (self.hollow if i in hollow else self.dot)(sx, y)
        if labels:
            cx = (studs[0] + studs[-1]) / 2
            self.mtext(f'{tag}\\P{location}\\P{ways}-WAY {size}', cx, y + 5, attach=8)
        return studs

    def _tl_cap(self, c, y, d):
        """Disconnecting test-link cap. c = outer stud centre, d=+1 for left end, -1 for right end (template TL1/TL2)."""
        i = c + d * PITCH
        self.pline([(c, y - 3, -d), (c, y + 3, 0), (i, y + 3, -d), (i, y - 3, 0),
                    (i + d * 0.94, y - 0.34, d * 0.09), (i + d * 1.0, y, d), (i - d * 1.0, y, 0),
                    (i - d * 1.0, y - 3, 0), (c, y - 3, 0)])

    # ---------- conductors off a bar
    def conductor(self, sx, y, cable, dest, length=50.0, down=True, dest_gap=2.0, layer=LE):
        """Vertical earth conductor from stud (sx,y). Cable label rotated 90 left of the line, right-aligned at
        bar underside; destination label centred on the line end (template MET 11)."""
        k = -1 if down else 1
        y_end = y + k * length
        self.line((sx, y), (sx, y_end), layer=layer)
        if down:
            self.text(cable, sx - 1, y - 5, rot=90, align=TA.RIGHT)
            if dest: self.text(dest, sx, y_end - dest_gap, rot=90, align=TA.MIDDLE_RIGHT)
        else:
            self.text(cable, sx - 1, y + 5, rot=90, align=TA.LEFT)
            if dest: self.text(dest, sx, y_end + dest_gap, rot=90, align=TA.MIDDLE_LEFT)
        return y_end

    @staticmethod
    def cable_label(csa, ref, insul='LSF'):
        """House format '95mm² LSF Gn/Yw - E120' (template). See SKILL.md note on LSF vs LSZH."""
        return f'{csa}mm² {insul} Gn/Yw - {ref}'

    # ---------- earth electrode nest
    def earth_nest(self, x, y, title, electrodes=('EE1', 'EE2'), note='NOTE 1', w=25.0):
        """x,y = top-left of title baseline (template NORTH EARTH NEST). Returns (x_mid, y_bottom) of box."""
        n = max(len(electrodes), 2)
        hbox = 6 + 5 * n
        self.mtext(title, x, y, attach=7)
        self.pline([(x + w, y - 2 - hbox, 0), (x, y - 2 - hbox, 0), (x, y - 2, 0), (x + w, y - 2, 0)], closed=True, cw=0.5)
        for i, ee in enumerate(electrodes):
            yy = y - 7 - 5 * i
            self.text(ee, x + 8, yy, align=TA.MIDDLE_RIGHT)
            self.line((x + 15, yy), (x + 11, yy))
            for dx, hh in ((11, 1.5), (10, 1.0), (9, 0.5)):          # IEC 60617 earth symbol (rotated)
                self.line((x + dx, yy + hh), (x + dx, yy - hh))
            self.dot(x + 15, yy, d=1.0)
        if note: self.text(note, x + 1, y - 1 - hbox)
        return x + w / 2, y - 2 - hbox

    # ---------- plan items
    def ring_bar(self, x0, y0, x1, y1, ro=8.0, ri=2.0, studs=(), layer=LE):
        """Wall-mounted 50x6 ring bar drawn as two concentric rounded rectangles 6 mm apart (template MES plan).
        x0..y1 = OUTER extents. studs: list of (x, y) on bar centreline to dot."""
        for (a, b, c, d, r) in ((x0, y0, x1, y1, ro), (x0 + 6, y0 + 6, x1 - 6, y1 - 6, ri)):
            k = math.tan(math.radians(90) / 4)      # bulge for 90° arc
            self.pline([(a + r, b, 0), (c - r, b, k), (c, b + r, 0), (c, d - r, k), (c - r, d, 0), (a + r, d, k),
                        (a, d - r, 0), (a, b + r, k)], layer, closed=True)
        for p in studs: self.dot(*p)

    def bar_stub(self, x, y, length, direction=1, label=None, layer=LE):
        """50x6 bar tail to the MES in trench with break symbol. (x,y)=start on bar centreline, horizontal."""
        e = x + direction * length
        self.line((x, y - 3), (e, y - 3), layer); self.line((x, y + 3), (e, y + 3), layer)
        self.dot(x + direction * 4, y); self.dot(e - direction * 4, y)
        b = e + direction * 1.0                                   # break line
        self.pline([(b, y - 7, 0), (b, y - 1, 0), (b + 1.5, y, 0), (b - 1.5, y + 1, 0), (b, y + 2, 0), (b, y + 7, 0)], layer)
        if label:
            self.mtext(label, e + direction * 4, y + 12, attach=7 if direction > 0 else 9, width=45)

    def wall(self, pts, layer='Z-970___E-E-Hardscape'):
        return self.pline([(p[0], p[1], 0) for p in pts], layer)

    # ---------- template region copy (details, schedule, symbols)
    def copy_region(self, tmpl_msp, box, to, scale=1.0, layer_map=None):
        """Copy every template model-space entity whose bbox centre is inside box=(x0,y0,x1,y1)
        so that box's lower-left lands on `to`. Copies only - use BEFORE deleting template entities."""
        x0, y0, x1, y1 = box
        m = Matrix44.translate(-x0, -y0, 0) @ Matrix44.scale(scale) @ Matrix44.translate(to[0], to[1], 0)
        out, cache = [], bbox.Cache()
        for e in tmpl_msp:
            b = bbox.extents([e], cache=cache)
            if not b.has_data or not (x0 <= b.center.x <= x1 and y0 <= b.center.y <= y1): continue
            c = e.copy(); c.transform(m)
            if layer_map and c.dxf.layer in layer_map: c.dxf.layer = layer_map[c.dxf.layer]
            out.append(c)
        return out

    def add(self, entities):
        for e in entities: self.s.add_entity(e)


def find_text(msp, needle):
    """Template anchors: return insert point of first TEXT/MTEXT containing needle (positions can move)."""
    for e in msp.query('TEXT MTEXT MULTILEADER'):
        if e.dxftype() == 'MULTILEADER':
            mt = e.context.mtext
            if mt and needle in mt.default_content: return mt.insert.x, mt.insert.y
            continue
        t = e.text if e.dxftype() == 'MTEXT' else e.dxf.text
        if needle in t: return e.dxf.insert.x, e.dxf.insert.y
    raise KeyError(needle)


def route(E, pts, layer=LE):
    """Orthogonal interconnection (bar-to-bar, nest-to-bar, bar-to-MES). pts = [(x,y),...]; dots at both ends."""
    E.pline([(p[0], p[1], 0) for p in pts], layer)
    E.dot(*pts[0]); E.dot(*pts[-1])


TEMPLATE_TEXT_FIXES = {'QUNATITY': 'QUANTITY', '95m² PVC': '95mm² PVC'}


def fix_template_text(entities, fixes=TEMPLATE_TEXT_FIXES):
    """Correct known typos in copied template content (Oct 2026 template)."""
    for e in entities:
        if e.dxftype() == 'MTEXT':
            for a, b in fixes.items(): e.text = e.text.replace(a, b)
        elif e.dxftype() == 'TEXT':
            for a, b in fixes.items(): e.dxf.text = e.dxf.text.replace(a, b)


def set_schedule_qty(entities, part, qty):
    """Furse schedule: set the QUANTITY cell on the row whose PART No. cell contains `part` (e.g. 'RB205-FU').
    Quantity cell = nearest MTEXT to the right (25-50 mm) on the same row."""
    mts = [e for e in entities if e.dxftype() == 'MTEXT']
    p = next(e for e in mts if part in e.plain_text())
    px, py = p.dxf.insert.x, p.dxf.insert.y
    row = [e for e in mts if abs(e.dxf.insert.y - py) < 3 and 20 < e.dxf.insert.x - px < 50]
    q = min(row, key=lambda e: e.dxf.insert.x - px)
    q.text = qty
    return q

REGIONS = {   # anchor text, box offsets from anchor insert (x0, y0, x1, y1)
    'section_rod_tape': ('4800mm Earth Electrodes', -31.9, -6.9, 260.4, 74.7),
    'rebar_clamp': ('RC705', -3.0, -11.7, 64.6, 38.5),
    'pit_earth_bar': ('Inspection Chamber with Pit', -3.0, -11.6, 71.9, 50.3),
    'lp_steelwork': ('Lightning Protection Connection', -3.0, -11.7, 76.5, 49.1),
    'pit_interconnect': ('40x4mm Cu Tape IN', -37.8, -32.5, 63.0, 13.9),
    'furse_schedule': ('SYMBOL', -17.7, -200.8, 165.5, 11.9),
    'legend_lines': ('40x4mm BARE COPPER TAPE', -12.9, -38.3, 76.4, 3.0),
    'electrode_caution': ('Vertical earth electrodes', -3.0, -37.1, 89.5, 8.5),
    'mes_plan_example': ('PLAN - MES CONNECTIONS', -464.9, -225.4, 156.3, 84.5),
}


def region_box(msp, key):
    a, x0, y0, x1, y1 = REGIONS[key]
    ax, ay = find_text(msp, a)
    return (ax + x0, ay + y0, ax + x1, ay + y1)
```

## Lessons learned

- Harvest template regions BEFORE deleting model-space entities; copies are standalone until `add_entity`.
- A conductor entering a nest from above cuts the title – leave from the underside.
- The template layout is a third-party UU/KMI border – delete it; the project border is chosen in Step 2.
- `page_setup(scale=(1, 1))` always; viewport scale is set only by `view_height`.
- Nov 2026 (Gwrhyd X101126): first issue of the set was sent with sparse NTS sheets, 1.6 mm cable refs on the plan and interlinks shown only as labelled stubs. David asked for all three to be fixed. Apply the Sheet rules for sheet fill, 2.5 mm minimum plan text and stud-to-stud interlinks from the start.
- MTEXT `attachment_point=1` is top-left (7 is bottom-left). Use 1 for note blocks placed by their top-left corner.
- `set_schedule_qty` can match the detail column or the wrong row. Restrict the part match to the PART No. column (x within 12 mm of the header) and take the nearest quantity cell in y.
- Keep schematic, plan and schedule in step when one changes: conductor lengths in the schedule must match the plan after any re-route.
- The ezdxf renderer sometimes drops a paragraph break in wrapped MTEXT. Widen the MTEXT so lines do not wrap rather than changing the text.
- In-house changes before first issue stay at the same revision (job rule); save over the native DXF after staging it to get its modification time.