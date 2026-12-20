# The Beirut waterfront edition

## Art direction

Three studies informed this edition. A typesetter’s catalogue prioritized dense indexes, a still life emphasized paper and cloth, and a panoramic waterfront placed the books in Beirut. The panorama won because its cedar, stone arches and rooftop line frame a real Arabic edition without an extra marketing headline. The index and still life studies informed the directory and the physical treatment of the book.

The publisher’s circular blue mark sits on a transparent masthead with a thin ink rule. The masthead becomes opaque after 18 pixels of travel. The coastal illustration runs full width, meeting the turned book at the stone parapet. A separate caption strip keeps the reader's controls legible. The hand-drawn skyline stays in its printed orientation in both languages.

## Color and type

| Token | Value | Role |
| --- | --- | --- |
| ink | #12294A | Headings, primary controls, author feature and footer |
| paper | #FDFAF3 | Main surface and raised navigation |
| accent | #A13C22 | Links, active states and small publication marks |
| muted | #595751 | Credits, secondary metadata |
| line | #D2C7B3 | Decorative rules |
| focus | #984521 | Visible outline with white inner edge |
| success / error | #265837 / #90261B | Reserved feedback colors |

Deep blue draws from the logo and the binding of Al-Mawrid. The warm red of the sun marks actions. Quiet green and apricot distinguish the children’s and dictionary collections. The deep blue sections use pale copper links to maintain contrast.

Amiri gives Arabic titles a calligraphic baseline. EB Garamond supplies English headings. IBM Plex Sans Arabic and IBM Plex Sans handle navigation, labels and prices. Amiri was preferred over a geometric Arabic heading family because its word shapes remain distinctive beside the covers. Keep Arabic tracking at its natural value. Display sizes adapt to the viewport, with separate narrow rules for long English headings. Local font licenses ship in public/fonts.

## Composition and motion

The main measure is 89% with a 1320px cap, rising to 91% on phones. Rules visually connect a section name and its action. Covers use their intrinsic proportions, a thin paper edge and a directional shadow. On small screens the shelf reveals a portion of the next book to signal scrolling. The caption stacks above the controls. The mobile crop retains the arched buildings and gives the volume its own silhouette.

A right-hand hinge, six flexible leaves, binding and separate stack shadows create the opening. The turn lasts about 1.65 seconds. Screen readers and keyboard users have equivalent HTML controls. A reduced-motion preference disables the scene. Touch browsers display a rendered poster while the WebGL scene warms; the first interaction stays usable even if the scene is still loading. The full layout must remain navigable with no GPU.

The footer keeps the official links visible as text. A price on a card is historical. The inquiry status belongs beside the price. No primary purchase action appears in the hero.

The homepage uses separate photographic and type specimens. Preserve original cover proportions. For low-resolution catalogue scans show a letter specimen with its catalogue code instead of enlarging the scan. Keep the collection portals connected through views of the same Beirut engraving. The opening is the navy bookcloth cover of the publisher's book (about 1.5 s): the mark and name are stamped in gold, a band of light crosses them, and the cover swings open on its spine (right in Arabic, left in English) onto the finished home page, header included, so nothing changes colour afterwards. One cover is mounted by the locale layout (app/OpeningCover.tsx, driven by app/intro.ts). It opens once the hero artwork is decoded, no sooner than 0.65 s and no later than 2 s. It replays after 15 minutes, can be skipped by tap or key, and is absent under reduced motion. The checkout confirmation plays a full-screen 3D wrap (app/demo/ParcelScene.tsx, about 3 s): the customer's own books are wrapped in kraft paper, tied with twine and sealed with the mark in wax, then it dissolves into the receipt, which keeps a still of the finished parcel (public/parcel.webp). Without WebGL, under reduced motion, or if it is not ready within 1.6 s, only the still is shown.
