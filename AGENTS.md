# Agent instructions

The website of the WordPress theme Gunnr: a home page and the documentation, as static pages. The layout, components, search and commands come from the package [documentation-site](https://github.com/thomasguillot/documentation-site), which is built with Astro and Fumadocs. Its README describes what a page in Markdown can use, and `npx site` lists every command.

## Run it

```sh
npm install
npm run draft    # builds, checks and serves the draft on http://localhost:4401
```

A draft lands in `dist-draft/` and has a page with every component at `/draft/components/`. What gets published is `dist/`, which only `npm run build` writes. For work on a page, `npx site dev` reloads it after every change.

## Where things live

| Path | What it holds |
| --- | --- |
| `site.config.mjs` | The facts about the site: address, sidebar, sources, texts for search engines |
| `family.json` | The sites that this one knows, and which are out. The same file in each of them |
| `look.mjs` | The design: tokens that point to values of the theme |
| `look.css` | CSS on every page: what the package does not do yet. The same file on both sites |
| `src/pages/index.astro` | The home page |
| `images/` | The pictures of the documentation, and the social image |
| `social.mjs` | What the social image shows |
| `examples/` | The block markup of the live examples on Match day. The site of Gaffr has the same folder |
| `scripts/design.mjs` | Turns the theme into the design of the site. The site of Gaffr has the same file |
| `src/slots/` | The pictures of styles, typesets, templates and patterns that a page asks for |
| `src/pages/about.astro` | The About page. Its words are approved |
| `scripts/generate.mjs` | Reads the theme and writes its facts and the design |
| `scripts/pictures.mjs` | Takes the pictures |
| `generated/` | Written by the commands. Never edit it by hand |
| `sources/` | The products, fetched from GitHub. Not in Git |

## Refresh it after a release of Gunnr

The scripts read the theme from `sources/`, at the version in `ref` in `site.config.mjs`. Raise it, then run these in this order:

| Command | What it does | Time |
| --- | --- | --- |
| `npm run sources` | Fetches the products from GitHub | 1 minute |
| `npm run generate` | Facts and design, into `generated/` | seconds |
| `npm run docs` | The pages of the documentation, and what the search reads | seconds |
| `npm run examples` | The live examples on Match day, rendered in WordPress | 1 minute |
| `npm run pictures` | Every picture. Takes the start of a name or two: `npm run pictures -- h- shot-away` | 15 minutes |
| `npm run social` | The social image, from the home page of the last draft | seconds |

In full: `npm run sources`, `npm run generate`, `npm run docs`, `npm run examples`, `npm run pictures`, `npm run social`.

- WordPress runs in throwaway sites that the scripts start and delete. They share a port, so run one at a time. The scripts that take pictures need a browser once: `npx playwright-core install chromium`.
- A script checks what it needs before it changes anything, and replaces its old output only when the new one is complete.
- `generated/data/made-from.json` holds the commit that each part was made from. The build fails when a product has moved on. It does not notice old pictures: look at each one after `npm run pictures`.
- The build also makes `llms.txt`, `llms-full.txt` and a Markdown version of every page. Never edit them. The versions come from the product through `npm run generate`, the tagline is in `family.json`, and what else the product needs (`alone`), the license and the sidebar are in `site.config.mjs`. After a change to any of these, read `dist/llms.txt` before you publish: its first lines have to be true, and every page has to be in the right group. The files go live only when the site is published, so publish it after every release.
- Every picture comes from the demo Home, in the style Home, the default. Only what is about another style or typeset shows one: `shot-*` and `type-*` on the page Styles, and `demo-away.jpg` and `demo-third.jpg` on the home page. The patterns of the shop (`p-shop-*`) are taken on a second site, with WooCommerce and the shop of the demo. No picture has Gaffr in it: the live examples on Match day show its blocks.
- The typesets are read from `styles/typography/` of the theme. Their pictures are taken last, because each one is saved for the whole demo.
- The sizes and formats of the pictures are in the `AGENTS.md` of Gunnr, under Pictures.
- When a control in the editor gets another name, `npm run pictures` says which picture it could not take. It does not notice an ugly crop, so look at every new picture.

## Check it

| Command | What it checks |
| --- | --- |
| `npm run build` | Fails on a dead link, a missing picture, or a page that is in no menu. Its last line has to say 0 problems |
| `npm run audit` | Every page at four widths: accessibility, contrast, broken pictures, printing, and no JavaScript. Run `npm run draft` first |
| `npm run types` | The TypeScript |
| `npx site compare old new` | What differs for a visitor between two builds, with pictures. In a pull request, CI does this |
| `npm run family` | Whether the sites next to this folder have the same `family.json` and the same shared files. `npx site family copy` copies those of this one to the others |

Then look at the site at 390 and 1440 pixels.

## Publish it

The owner decides when. The site is out.

Spacefast is the host. `sf` is its command line tool: `npx spacefast`, signed in to the account of the owner.

1. Run `npm run build`, then `npm run ready`. Both have to say 0 problems. `ready` requests every address outside the site, and refuses a build that failed or is older than the source.
2. Publish the folder:

   ```sh
   cd dist
   sf publish . --prebuilt --space gunnr --spa false --message "What changed" --no-open --wait --yes
   ```

3. Run `npm run live`. It fails on a cookie, a request to another server, a script of the host, missing security headers, a page that does not open, or a site that search engines are told to skip.
4. Signed out, in a window of 390 pixels and in one of 1440, open the home page and a search, try a style, and press "Try it in WordPress Playground": WordPress has to open on the front page of the soccer magazine, with its shop, the live scores and the league table. That takes about 80 seconds. Press the download button.

Spacefast adds nothing to the pages of this Space: `spaceBar` is `off`, and `superpowers` has `enabled` false and `disable_all_injection` true. Keep it that way. The footer says that the site does not track, and Stats sets cookies.

When a page of the published site gets another address, add the old one to `moved` in `site.config.mjs`, which redirects it.

## Update the package

```sh
npm run update
```

It takes the newest version of documentation-site and compares the site before and after. Dependabot opens the same update as a pull request, where CI makes the comparison.

A change to a component, the layout or a check belongs in that package, because other sites use it too. To try one here before it has a version, run `npm install ../documentation-site`, and do not commit that.

## Rules

- State no fact about Gunnr by hand if `scripts/generate.mjs` can read it.
- The home page is for visitors who do not know Gunnr, and it is about Gunnr only. It says that it is free and open source. It does not say who makes it: that is on `/about/`, which only the footer and the sitemap link to. Keep names out of titles, descriptions, social images and the search.
- `src/pages/about.astro` is in British English on purpose, unlike the rest. The wording is approved, so do not correct it. The site of the other product has the same page.
- To change the look, change `look.mjs`, which names values of the theme, so the site follows the theme. Text has a contrast of WCAG AA. The audit measures it.
- Every page reads without JavaScript.
- No tracking, no cookies, no pop-ups. The footer says so.
- Write in US English, in short, plain sentences. No hype, no em dashes, no invented numbers, no testimonials. No first person outside the About page.
- Gunnr has four styles, named like the kits of a team: Home, Away, Third and Goalkeeper. A style sets the colors only. The lettering is a typeset: Matchday, which is the default, Stadium, Fanzine, Numbers, Tabloid and Encore. The site wears Home with Matchday. Pictures are in full color in every style. The three demo magazines are all called Gunnr, and go by the name of their style here. None is on the site. "Try it in WordPress Playground" opens Home with its shop and with Gaffr (a live match, live scores and the league table), from `demo/home/blueprint-shop.json` on the main branch of the theme, which `demos` in `site.config.mjs` names. The page about installing links to all three.
- `sources/gaffr` is there for the live examples and the band about Gaffr. Never suggest that one product needs the other: Gaffr works with any block theme, and Gunnr works alone.
- Say soccer in stories, and both soccer and football in descriptions. Say field and kickoff in running text. Every club, player, match and publication is made up. Never name or hint at a real one.
- `generated/data/heights.json` holds the first and the tallest height of each example. `npm run examples` writes it.
