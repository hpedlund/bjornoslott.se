# bjornoslott.se

The website for Björnö Slott. Plain static pages: no database, no server code and no packages to update.

## Build and preview

```sh
node build.mjs                          # writes the site to dist/
python3 -m http.server -d dist 8000     # then open http://localhost:8000
```

## Where things are

| Path | What it is |
|---|---|
| `src/pages/` | The pages. Title and description are at the top of each file, and the file's place decides its address |
| `src/layout.mjs` | Menu, header, footer, security settings and the structured data for search engines |
| `src/config.json` | Addresses of the dates and price sheets, ID of the Tally form, and whether search engines may list the site (`live`) |
| `src/redirects.json` | Old WordPress addresses and where they lead now |
| `public/` | Styling, scripts, fonts and web photos |
| `tools/images.py` | Adds or replaces a photo |
| `.github/workflows/publish.yml` | Builds and publishes the site |

This repository is public. Never put enquiries, passwords, names of guests or original photos in it. Name photos after what they show, not who.

The English page is `src/pages/en/index.html`. When facts change on the Swedish wedding pages, change them there too.

## Wedding dates

Dates come from the Google Sheet "Lediga datum". Visitors' browsers read it directly, so changes show without a new build.

To use another sheet:

1. Give the first tab the columns `Datum` and `Status`. Write dates as `2027-06-05`, with status Ledig, Preliminär or Bokad. Keep names and notes in another file.
2. Share it so anyone with the link can view it. The site can't read a private sheet.
3. Put its ID (the long code in its address) in `datesUrl` in `src/config.json`, in place of the current one.

Past dates are hidden. A date without a clear status shows "Fråga oss", never "Ledig". If the list can't load, visitors see how to contact you instead.

## Prices

Prices come from the Google Sheet "Priser" and are never stored here. Visitors' browsers read the sheet directly, so a new price shows at once. The sheet's address is `pricesUrl` in `src/config.json`, and it is shared like the dates sheet.

Pages use prices with `<price of="2027">`, `<price of="2027" get="min">` and `<price-table>`, inside `<prices>...</prices>`. If the sheet can't be read, or a price in the block is missing, visitors see a message asking them to get in touch. Passed seasons are hidden from the table.

`<floor-plan name="oversikt">` draws a sketch of Logen. The sketches (`oversikt`, `mindre`, `stort`) are described in `src/plans.mjs`.

`<price-calculator>` adds up a wedding from the season, `Bokningsavgift`, `Gasolvärmare` and `Lusthuset` in the same sheet. While `Lusthuset` has no price, the calculator says it is not in the total.

## Contact form

The form is made in Tally, and its ID (the last part of `tally.so/r/ID`) is `tallyFormId` in `src/config.json`. Change questions and texts in Tally; the site needs no update.

The site fills in three hidden fields: `datum` (the date a visitor clicked), `arende` (the first question's answer) and `detalj` (more about what they clicked, such as a viewing). Links choose them with `/kontakt/?arende=visning`; the choices are listed in `public/kontakt.js`. `arende` must match an option in the form exactly, so if you rename an option, change it there too.

## Visitor statistics

Google Tag Manager is fetched only after the visitor says yes, so nothing reaches Google before that. Its ID is `gtmId` in `src/config.json`. Without an ID, the question and the scripts are left out; then change the text in `src/pages/privacy-policy.html` too. `public/statistik.js` handles the answer.

The container is the one the old WordPress site uses. It holds Google Analytics (G-1DC1EK4YQ9), clicks on phone and email links, and Cookiebot. Cookiebot is switched off here, since this site asks the question itself; delete that tag in Tag Manager when the old site is gone. The security settings in `src/layout.mjs` allow only Google Analytics there: advertising tags, custom HTML and other services are blocked until they are added, and need their own question to the visitor.

## Publishing on GitHub Pages

Every change on `main` is built and published by `.github/workflows/publish.yml`.

To set it up:

1. Under Settings > Pages, choose GitHub Actions as the source.
2. Test the site on GitHub's own address. Then enter the domain in the same place and run the workflow again, so the links fit the new address.
3. Add the DNS records GitHub asks for, and leave every email record as it is.
4. Tick "Enforce HTTPS" when the certificate is ready.

`live` in `src/config.json` is `false` while the site is tested, which keeps it out of search engines. Set it to `true` when the site moves to bjornoslott.se.
