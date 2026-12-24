# Ordalee design guide

Status: approved, 22 December 2026.

## 1. Direction

The main reference is a mobile invoice concept ("A2"): a bold blue header, a
white card that overlaps it, small grey capital labels, large light amounts and
a lot of white space.

What we take: the blue, the overlap, the label and amount styles, the soft
rounded cards and the calm spacing.

What stays ours: the torn receipt edge (section 5), the naira-first number
format, the wording, and layouts built around Ordalee's real data. We do not
copy the reference's artwork, text or photos.

**Who it is for:** sellers in shops and markets, on small Android phones, often
in sunlight, with one hand and a weak network. When looks and use disagree, use
wins.

Three rules for every screen:

1. One blue area, one main action.
2. The amount is the biggest thing on the screen.
3. It must work with a long name, a big amount and no internet.

**What Ordalee is:** a sales record that tells a seller if today made a profit
or a loss. Receipts are one of its tools, not the main point.

## 2. Colour

| Token | Value | Use |
| --- | --- | --- |
| `--primary` | `#3560DB` | Buttons, links, active tab, focus ring |
| `--primary-strong` | `#1E3CC0` | Badge on blue, pressed button |
| `--primary-soft` | `#EAF0FD` | Selected chip, icon background |
| `--hero-from` / `--hero-to` | `#4169DF` / `#3158CF` | Blue header, top to bottom |
| `--background` | `#F4F6FB` | Page |
| `--card` | `#FFFFFF` | Cards, sheets, inputs |
| `--panel` | `#F7F8FD` | Amount panel inside a white card |
| `--foreground` | `#1D2433` | Main text |
| `--muted-foreground` | `#626B80` | Labels, helper text |
| `--border` | `#E4E8F1` | Dividers, card edges |
| `--input` | `#8791A8` | Input borders |
| `--success` / soft | `#177349` / `#E6F4EE` | Saved, synced |
| `--warning` / soft | `#8F5208` / `#FDF1DF` | Offline, waiting to sync |
| `--destructive` / soft | `#BE3428` / `#FCEBE9` | Errors, void |
| `--dot` | `#E87266` | Small status dot only, never text |

- The blues, panel and dot come from the reference. The main blue is slightly
  darker than the reference header so white text is easier to read outdoors.
- Text pairs above meet WCAG AA (4.5:1). Check any new pair before using it.
- Colour never carries meaning alone. Always add a word or an icon.
- The old teal, gold and cream are removed everywhere, including the PDF, the
  app manifest, the app icons and the emails.
- Light mode only for now.

## 3. Type

**Inter** for everything, including money. It replaces Manrope and JetBrains
Mono, and it includes the naira sign (₦).

| Style | Size / line | Weight | Use |
| --- | --- | --- | --- |
| Hero amount | 40 / 44 | 500 | Today's sales, receipt total |
| Title | 26 / 32 | 700 | Page and business name |
| Heading | 18 / 24 | 600 | Card and section titles |
| Body | 16 / 24 | 400 or 500 | Text, inputs, item names |
| Small | 14 / 20 | 400 | Helper text, dates |
| Label | 12 / 16 | 600, capitals, 0.06em | `TOTAL`, `PAID BY`, `ITEMS` |

- Money uses tabular numbers so columns line up.
- The currency sign is lighter than the number: `₦` at weight 300, 65% opacity.
- Amounts shrink before they wrap: 40, then 32, then 26. Never cut an amount.
- Inputs stay at 16px or more, or iPhones zoom in on focus.
- Labels are never smaller than 12px.

## 4. Space, corners, shadow

- Spacing steps: 4, 8, 12, 16, 20, 24, 32. Page side margin: 20.
- Corners: hero 28 (bottom only), card 20, panel 14, button and input 12, chip full.
- Card shadow: `0 8px 24px rgba(40, 62, 120, 0.08)`. Overlapping card:
  `0 16px 40px rgba(40, 62, 120, 0.14)`. No other shadows.
- Touch targets are at least 48px high.

## 5. The Ordalee signature: the torn edge

A saved receipt ends in a zigzag edge, like paper torn from a printer. It is
used in one place only: the receipt card. Do not put it on other cards.

The hero has two large, soft rounded shapes in a slightly darker blue. They sit
behind the text, are hidden from screen readers and do not move.

## 6. Components

**Hero.** Blue gradient. Holds the page's main fact. White text only. On the
home and receipt screens, the first white card overlaps it by 56px.

**Button.** 52px high, corner 12, weight 600.
- Primary: blue with white text. One per screen.
- Secondary: white with a border.
- Danger: red text, no fill. Always asks for confirmation.
- Waiting: the label changes ("Saving…") and the button is disabled.

**Input.** 52px high, white, label above. The placeholder is only an example.
Focus is a 2px blue ring. The error sits under the field, in words that say how
to fix it.

**Chip.** 40px high. Used for date filters and payment method (Cash, Transfer,
POS, Other). Chips replace the payment dropdown: one tap instead of two.

**Status badge.** Dot plus word: `Saved`, `Waiting to sync`, `Sync failed`,
`Voided`.

**Receipt row.** Customer name first, then number and date. Amount on the
right. Rows sit in one white card with dividers, not in separate boxes. Voided
rows have a line through the amount and the word "Voided".

**Bottom bar.** Home, Receipts, Customers, Products, Settings, with the New receipt
button above it.

## 7. Screens

**Sign up.** Phone number and password only. Then straight to business setup,
with the phone number already filled in.

**Log in.** One box for phone number or email. Email users keep working.

**Home.** Hero: business name, Today / This week / This month, then the word
Profit or Loss and the amount. The overlapping card shows how it was worked
out. If a cost is missing, say "at most" or "at least" and link to the sales
that need one. Never show a plain profit that is not complete.

**Costs are private.** They never appear on a receipt, the PDF or the product
buttons, because the customer may be looking at the screen.

**Expenses.** Amount, what it was for, note, date. The form says not to add
goods bought to sell, which would count them twice.

**New receipt.** Customer, saved products, items, payment chips, discount, notes. The total and
the Save button stay fixed at the bottom so they are always visible.

**Receipt.** Hero: status, customer, receipt number. The overlapping card shows
the date, payment method and total, then items, discount, tax and notes, then
the torn edge. Share on WhatsApp is the primary button and Download is
secondary. Void sits below, on its own.

**Sales.** Search, date chips, payment chips, then rows grouped by day. With a
payment type chosen, a card shows the money that came in and how many sales.
Money customers paid on old debts has its own line, so the seller can compare
the total with the bank. "Not fully paid" uses amber.

**Customers.** Who owes, biggest debt first, with the total in the hero. One
customer shows the balance, Record payment, Remind on WhatsApp and the history.
Money still owed is amber, a payment is green, and both always have words too.

**Products.** Name and usual price. On a new receipt, the six most sold show as
buttons: one tap adds one. The price can be changed on that receipt only.

**Settings.** Groups: business, login phone number, logo, log out.

**Shared receipt.** Made for a phone: 360 wide, as long as the content, with the
blue header, the total first and the torn edge. Sharing sends a picture, or a
PDF when the receipt is too long to read as a picture. "Download PDF" has the
same design. The picture and the PDF get their words from one file, so they
always say the same.

**Wide screens.** Bottom bar becomes a left side bar from 768px. Content stops
at 960px.

## 8. States

- **Loading:** grey blocks in the shape of the content. No full-page spinner.
- **Empty:** one line on what will appear, and one button to start.
- **Offline:** a thin amber bar, "No internet. Receipts are saved on this
  device." The app opens, makes, shows and shares receipts with no internet.
  Sales figures say when they were last updated.
- **Error:** say what happened and what to do next. Keep what was typed.

## 9. Motion

150 to 250ms, ease-out. Buttons press to 98%. The saved tick appears once. No
looping motion. Everything respects `prefers-reduced-motion`.

## 10. Words

Short and plain. "Save receipt", not "Submit". Use the same word all the way
through: a button that says "Void receipt" leads to "Receipt voided".

## 11. Check before shipping a screen

- [ ] 360px wide, with a 40-letter customer name and ₦12,500,000.00
- [ ] Text at 200% zoom
- [ ] Keyboard focus is visible, and every input has a label
- [ ] Loading, empty, offline and error states
- [ ] Contrast of any new colour pair
