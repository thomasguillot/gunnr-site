import { defineSite } from 'documentation-site/config';

// The name, the address, the tagline and the port are in family.json, which the other sites have too.
export default defineSite( {
	slug: 'gunnr',
	kind: 'theme',
	repository: 'https://github.com/thomasguillot/gunnr',
	scheme: 'light',
	icon: { color: '#cf0a1d', path: 'M9 6h14v5H14v10h4v-3h-2v-4h7v12H9z' },
	social: 'Gunnr: The front page that fills itself, below the front pages of three magazines',
	readers: 'For the people who fill the pages, and for those who build on the theme.',
	alone: 'It works without Gaffr, and without any other plugin.',
	license: 'GPL',
	free: true,
	avoid: [ '—' ],
	everything: 'Every style, pattern and template is in the theme.',
	note: 'The clubs, players and matches on these pages are made up.',
	links: [ { text: 'About', href: '/about/' } ],
	menu: { text: 'Styles', href: '/styles/' },
	sources: {
		gunnr: { repository: 'https://github.com/thomasguillot/gunnr.git', ref: '1.0.0' },
		// For the live examples on Match day.
		gaffr: { repository: 'https://github.com/thomasguillot/gaffr.git', ref: '1.0.0', build: [ 'npm ci --no-audit --no-fund', 'npm run build' ] },
	},
	// The three magazines. `seed` picks the content, and `search` is the word of the one page of results.
	demos: [
		{ href: '/demo/two-blocks-over/', name: 'Two Blocks Over', seed: 'two-blocks-over', search: 'soup', blueprint: 'demo/two-blocks-over/blueprint.json' },
		{ href: '/demo/doors-at-eight/', name: 'Doors at Eight', seed: 'doors-at-eight', search: 'record', blueprint: 'demo/doors-at-eight/blueprint.json' },
		{ href: '/demo/ellery-post/', name: 'The Ellery Post', seed: 'ellery-post', search: 'goal', blueprint: 'demo/ellery-post/blueprint.json' },
	],
	examples: { plugin: 'gaffr', themes: [ { slug: 'gunnr', name: 'Gunnr' } ], styles: '.example>.wp-block-gaffr-lineup{max-width:30rem}' },
	related: {
		slug: 'gaffr',
		relation: 'Gaffr is a plugin for live and match coverage.',
		menu: true,
		pages: [
			{ here: '/match-day/', there: '/cover/live/' },
			{ here: '/match-day/#scoreboard', there: '/blocks/scoreboard/' },
			{ here: '/match-day/#live-blog', there: '/blocks/live-blog/' },
			{ here: '/match-day/#match-stats', there: '/blocks/match-stats/' },
			{ here: '/match-day/#lineup', there: '/blocks/lineup/' },
			{ here: '/match-day/#match-timeline', there: '/blocks/timeline/' },
			{ here: '/match-day/#standings', there: '/blocks/standings/' },
			{ here: '/match-day/#form-guide', there: '/blocks/form-guide/' },
			{ here: '/match-day/#player-card', there: '/blocks/player-card/' },
			{ here: '/docs/', there: '/docs/' },
			{ here: '/install/', there: '/install/' },
			{ here: '/contribute/', there: '/contribute/' },
			{ here: '/changelog/', there: '/changelog/' },
			{ here: '/about/', there: '/about/' },
		],
	},
	// The site of the other product has the same files: "npm run family" says when they differ.
	alike: [ 'look.mjs', 'scripts/design.mjs', 'examples' ],
	docs: [
		{
			title: 'Getting started',
			pages: [
				{ text: 'Install Gunnr', href: '/install/', doc: 'install.md', keywords: 'download upload activate requirements demo' },
				{ text: 'Your first stories', href: '/first-stories/', doc: 'first-stories.md', keywords: 'post article featured image excerpt long read' },
				{ text: 'How the front page works', href: '/front-page/', doc: 'front-page.md', keywords: 'home lead sticky latest editor picks category newsletter' },
			],
		},
		{
			title: 'Guides',
			pages: [
				{ text: 'Headers and footers', href: '/headers-and-footers/', doc: 'headers-and-footers.md', keywords: 'menu navigation logo title masthead' },
				{ text: 'Match day', href: '/match-day/', doc: 'match-day.md', keywords: 'gaffr soccer football live blog scoreboard standings' },
			],
		},
		{
			title: 'Styles and patterns',
			pages: [
				{ text: 'Styles', href: '/styles/', doc: 'styles.md', keywords: 'color palette dark mode light mode night day variation' },
				{ text: 'Patterns', href: '/patterns/', doc: 'patterns.md', keywords: 'review fact box timeline listings quote grid newsletter' },
				{ text: 'Templates', href: '/templates/', doc: 'templates.md', keywords: 'layout archive category author search 404' },
			],
		},
		{
			title: 'Developers',
			pages: [
				{ text: 'How the theme is built', href: '/develop/structure/', doc: 'develop/structure.md', keywords: 'files scripts build python code' },
				{ text: 'Add a style', href: '/develop/add-a-style/', doc: 'develop/add-a-style.md', keywords: 'colors contrast texture' },
				{ text: 'Change a typeface', href: '/develop/change-a-typeface/', doc: 'develop/change-a-typeface.md', keywords: 'font family woff2' },
				{ text: 'Make a child theme', href: '/develop/child-theme/', doc: 'develop/child-theme.md', keywords: 'css functions override' },
				{ text: 'Accessibility', href: '/accessibility/', doc: 'accessibility.md', keywords: 'wcag contrast keyboard screen reader' },
			],
		},
		{
			title: 'Project',
			pages: [
				{ text: 'Contribute', href: '/contribute/', doc: 'CONTRIBUTING.md', keywords: 'bug issue pull request help' },
				{ text: 'Changelog', href: '/changelog/', doc: 'changelog.md', keywords: 'version release' },
			],
		},
	],
} );
