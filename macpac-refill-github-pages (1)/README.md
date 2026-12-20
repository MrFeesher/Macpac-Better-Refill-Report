# Stock refill report tool

A browser-only utility for turning a pasted stock refill report into a printable daily replenishment report. It is an independent project, not an official Macpac system. Confirm workplace approval before using or publishing it.

## Try it locally

Unzip the project, then double-click `index.html` to open it in a current browser such as Chrome or Edge. Python, Node.js and installing packages are not required to **use** the tool.

1. Paste the entire report, including headers and footers, into **Original report**.
2. Click **Generate refill report**.
3. Review the retained rows and the **Review excluded rows** section. If necessary, adjust filters or add a product to the always-include list, and generate again.
4. Select **80 mm** or **58 mm** receipt width and click **Print report**.
5. Choose the receipt printer in the browser print dialog, set the printer driver's paper size to match your roll, use 100% scale and disable browser headers and footers. Use no browser margins if your printer supports it. The narrow layout has no row dividers, compact columns and repeating table headers when the driver paginates. The narrower option may wrap product names to preserve the full text.
6. You can also copy the compact text or download a text file.

## Put it on GitHub Pages

1. Create a new GitHub repository, for example `stock-refill-tool`.
2. Upload the contents of this project to its root. In particular, `index.html`, `style.css`, `catalogue.js` and `script.js` must be next to each other at the root, not inside an extra folder.
3. Commit the files to the `main` branch.
4. Open the repository's **Settings → Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
6. When deployment finishes, use the published site address shown in Settings → Pages, usually `https://YOUR-USERNAME.github.io/stock-refill-tool/`.
7. Bookmark that address on the approved work computers.

GitHub Free supports Pages for public repositories. A public repository/site is accessible to others, so **never commit actual stock refill reports, internal inventory/sales data, or personal information**. Use only the app source and non-confidential product codes. Ask your workplace's IT or management whether GitHub hosting is approved; opening the local HTML file from an approved internal location is an offline alternative.

## Filtering rules

- Six-digit product codes are matched exactly, without colour or size suffixes.
- Rows with no positive sales (including returns) or no remaining stock on hand are excluded.
- The default exclusions contain only the user-supplied 15 product codes, 16 name keywords and 9 exact size codes. No additional catalogue codes are loaded.
- Name keywords exactly match the supplied list, including the spaces in " HAT ". They are checked as literal substrings against the uppercased product name padded to at least 15 characters, matching the original Python report. Keywords like HIKING or ANKLE may match clothing too; edit or remove broad terms if needed.
- Sizes are matched exactly against the editable excluded sizes. The separate punctuation rule from the original Python script is enabled by default and can be switched off; it excludes sizes such as S/M or 08-0_U.
- Always-include product codes override code, keyword and size exclusions, but cannot override the positive sales and stock-on-hand rules.
- Original row order and the reported sold/SOH quantities are preserved. Repeated report rows are not combined. Do not paste overlapping reports unless you want duplicate rows.
- Product-looking rows with invalid fields are explicitly reported rather than silently disappearing.

## Maintaining exclusions

The **Exclusion settings** panel lets you edit codes, keywords and sizes or restore your exact default lists. Clicking **Save filters on this computer** stores only settings in that browser. This is not shared with other staff.

To change the site-wide default product codes, edit the array in `catalogue.js`. The default name and size lists are at the top of `script.js`. On first opening this update, saved settings from the previous expanded-catalogue version are deliberately ignored so that only the requested defaults apply. Subsequent saved settings persist until **Reset defaults** is selected.

## Privacy and printing

Reports are processed entirely in the browser, not uploaded or sent to GitHub. The app has no server, analytics, remote requests, or external dependencies; its Content Security Policy also blocks outgoing connections. Only optional filter settings are saved in localStorage, not pasted reports. Clear the report or close the tab after use. The browser/OS may retain clipboard data, downloads, print jobs or its own session history, so follow workplace procedures.

Printing uses the browser’s normal print dialog. The 80 mm setting limits the content to 68 mm, and the 58 mm setting limits content to 48 mm. The printer driver controls the actual paper width and roll length; the website does not force A4 or a fixed page height. Check print preview and test a short report on the physical printer. Automatic silent printing is not attempted.

## Files

- `index.html` — interface
- `style.css` — screen and printing styles
- `catalogue.js` — editable array with only the 15 user-supplied product codes
- `script.js` — report parser, filtering, copy, download and printing
- `tests/refill.test.js` — synthetic parser and filter tests
- `tests/ui.test.js` — simulated interface logic tests
- `.nojekyll` — serve the static files as-is on GitHub Pages

## Run tests (developer only)

With Node.js installed:

```sh
node --test tests/*.test.js
```

The tests use fictional example rows and demo colours. No real stock report is included. The interface tests simulate DOM and printing calls; verify the visual layout and print output in an actual work browser and printer before operational use.
