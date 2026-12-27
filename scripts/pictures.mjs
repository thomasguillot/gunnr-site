// Takes the pictures of the documentation from the three demo magazines of the theme in sources/, on throwaway sites. The front pages are
// demo-* and the styles shot-*. Two Blocks Over in Signal has the templates (t-*), patterns (p-*), headers (h-*) and editor (e-*).
// Needs a browser once: npx playwright-core install chromium. A name or two limits it, such as "t- e-sticky".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { folderOf } from 'documentation-site/files';
import { api, close, editor, finish, open, origin, show, visit } from 'documentation-site/playground';

const theme = folderOf( 'gunnr' );
const { patterns } = JSON.parse( readFileSync( join( root, 'generated/data/product.json' ), 'utf8' ) );
const only = process.argv.slice( 2 );
const images = join( root, 'images' );
const wanted = ( name ) => ! only.length || only.some( ( word ) => name.startsWith( word ) );
const failed = [];

const seed = ( magazine ) => open( [
	{ step: 'activateTheme', themeFolderName: 'gunnr' },
	{ step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug: 'simple-local-avatars' }, options: { activate: true } },
	{ step: 'wp-cli', command: `wp eval-file /wordpress/wp-content/themes/gunnr/demo/seed.php ${ magazine }` },
], [ [ theme, 'themes/gunnr' ], [ theme + '/demo/static-export-switch.php', 'mu-plugins/static-export-switch.php' ] ] );

async function picture( name, task ) {
	if ( ! wanted( name ) ) {
		return;
	}
	try {
		await task( { path: join( images, name ), ...( name.endsWith( '.jpg' ) && { type: 'jpeg', quality: 86 } ) } );
		console.log( name );
	} catch ( error ) {
		failed.push( name );
		console.error( name + ': ' + String( error ).split( '\n' ).slice( 0, 3 ).join( ' ' ) );
	}
}

const front = ( slug ) => picture( `demo-${ slug }.jpg`, ( file ) => visit( 1280, 1024, 2, async ( page ) => {
	await show( page, '/' );
	await page.screenshot( file );
} ) );

async function styles( ...names ) {
	for ( const name of names ) {
		await picture( `shot-${ name }.jpg`, ( file ) => visit( 1280, 900, 1, async ( page, context ) => {
			await context.addCookies( [ { name: 'wp_static_export', value: name + '.nolive', url: origin } ] );
			await show( page, '/' );
			await page.screenshot( file );
		} ) );
	}
}

const sidebar = async ( page ) => {
	const button = page.getByRole( 'button', { name: 'Settings', exact: true } );
	if ( await button.getAttribute( 'aria-pressed' ) === 'false' ) {
		await button.click();
		await page.waitForTimeout( 500 );
	}
	return page.locator( '.interface-complementary-area' );
};

const select = ( page, name, key ) => page.evaluate( ( [ type, value ] ) => {
	const store = window.wp.data.select( 'core/block-editor' );
	const id = store.getClientIdsWithDescendants().find( ( item ) => store.getBlockName( item ) === type && ( ! value || JSON.stringify( store.getBlockAttributes( item ) ).includes( value ) ) );
	window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id );
}, [ name, key ] );

// Two Blocks Over in Signal, the style a new site has.
async function documentation() {
	const story = '/the-counter-that-does-not-take-your-name/';
	const facts = await visit( 1280, 900, 1, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		const id = await page.evaluate( () => window.wp.data.resolveSelect( 'core' ).__experimentalGetCurrentGlobalStylesId() );
		await api( page, '/wp/v2/global-styles/' + id, 'POST', { styles: {}, settings: {} } );
		const [ post ] = await api( page, '/wp/v2/posts?slug=' + story.replaceAll( '/', '' ) );
		const [ long ] = await api( page, '/wp/v2/posts?slug=the-bakers-hour' );
		const [ author ] = await api( page, '/wp/v2/users?search=Obeng' );
		return { post: post.id, long: new URL( long.link ).pathname, author: new URL( author.link ).pathname };
	} );

	for ( const [ name, path ] of [ [ 'front', '/' ], [ 'latest', '/latest/' ], [ 'section', '/category/eat/' ], [ 'author', facts.author ], [ 'search', '/?s=soup' ], [ '404', '/nothing-here/' ], [ 'article', story ], [ 'long', facts.long ], [ 'page', '/about/' ] ] ) {
		await picture( `t-${ name }.jpg`, ( file ) => visit( 1280, 900, 1.5, async ( page ) => {
			await show( page, path );
			await page.screenshot( file );
		} ) );
	}
	for ( const part of [ 'header', 'footer' ] ) {
		await picture( `h-${ part }.jpg`, ( file ) => visit( 1280, 900, 1.5, async ( page ) => {
			await show( page, '/' );
			await page.locator( part ).last().screenshot( file );
		} ) );
	}
	await picture( 'h-menu.jpg', ( file ) => visit( 390, 844, 1.5, async ( page ) => {
		await show( page, '/' );
		await page.locator( 'header' ).getByRole( 'button', { name: /menu/i } ).click();
		await page.waitForTimeout( 700 );
		await page.screenshot( file );
	} ) );

	const shown = [ ...patterns.filter( ( { categories: [ first ] } ) => first.startsWith( 'gunnr' ) ).map( ( { slug } ) => [ 'p-' + slug, slug ] ), [ 'h-header-masthead', 'header-masthead' ], [ 'h-footer-simple', 'footer-simple' ] ];
	for ( const [ name, slug ] of shown ) {
		await picture( `${ name }.jpg`, ( file ) => visit( 1280, 900, 1.5, async ( page ) => {
			if ( slug === 'more-and-picks' ) {
				await show( page, '/' );
				const box = await page.locator( 'main .wp-block-columns', { hasText: 'Get the newsletter' } ).last().boundingBox();
				await page.screenshot( { ...file, fullPage: true, clip: { x: 0, y: box.y - 24, width: 1280, height: box.height + 48 } } );
				return;
			}
			await editor( page, '/wp-admin/post-new.php' );
			const content = `<!-- wp:group {"anchor":"shot","align":"full","layout":{"type":"constrained"}} --><div class="wp-block-group alignfull" id="shot"><!-- wp:pattern {"slug":"gunnr/${ slug }"} /--></div><!-- /wp:group -->`;
			const { id, link } = await api( page, '/wp/v2/pages', 'POST', { title: 'Pattern', status: 'private', template: 'page-no-title', content } );
			await show( page, new URL( link ).pathname );
			await page.locator( '#shot' ).screenshot( file );
			await editor( page, '/wp-admin/post-new.php' );
			await api( page, `/wp/v2/pages/${ id }?force=true`, 'DELETE' );
		} ) );
	}

	const edit = `/wp-admin/post.php?post=${ facts.post }&action=edit`;
	await picture( 'e-styles.png', ( file ) => visit( 1280, 820, 2, async ( page ) => {
		await editor( page, '/wp-admin/site-editor.php?p=/styles' );
		await page.getByRole( 'button', { name: 'Browse styles' } ).click();
		await page.waitForTimeout( 4000 );
		await page.screenshot( file );
	} ) );
	await picture( 'e-sticky.png', ( file ) => visit( 1280, 860, 2, async ( page ) => {
		await editor( page, edit );
		const side = await sidebar( page );
		await side.getByRole( 'tab', { name: 'Post' } ).click();
		await side.getByRole( 'button', { name: 'Edit Status' } ).click();
		await page.waitForTimeout( 700 );
		await page.screenshot( { ...file, clip: { x: 640, y: 28, width: 640, height: 660 } } );
	} ) );
	await picture( 'e-template.png', ( file ) => visit( 1280, 860, 2, async ( page ) => {
		await editor( page, edit );
		const side = await sidebar( page );
		await side.getByRole( 'tab', { name: 'Post' } ).click();
		await side.getByRole( 'button', { name: 'Edit Template' } ).click();
		await page.waitForTimeout( 700 );
		await page.locator( '.components-popover' ).getByRole( 'combobox' ).click();
		await page.waitForTimeout( 500 );
		await page.getByRole( 'option', { name: 'Long Read' } ).hover();
		await page.waitForTimeout( 300 );
		await page.screenshot( { ...file, clip: { x: 640, y: 380, width: 640, height: 480 } } );
	} ) );
	await picture( 'e-parts.png', ( file ) => visit( 1280, 790, 2, async ( page ) => {
		await editor( page, edit );
		await page.getByRole( 'button', { name: 'Block Inserter', exact: true } ).click();
		await page.getByRole( 'tab', { name: 'Patterns' } ).click();
		await page.getByRole( 'tab', { name: 'Gunnr Story Parts' } ).or( page.getByRole( 'button', { name: 'Gunnr Story Parts' } ) ).first().click();
		const settings = page.getByRole( 'button', { name: 'Settings', exact: true } );
		if ( await settings.getAttribute( 'aria-pressed' ) === 'true' ) {
			await settings.click();
		}
		await page.waitForTimeout( 5000 );
		await page.screenshot( file );
	} ) );
	await picture( 'e-header.png', ( file ) => visit( 1280, 720, 2, async ( page ) => {
		await editor( page, '/wp-admin/site-editor.php?p=/wp_template_part/gunnr//header&canvas=edit' );
		await sidebar( page );
		await page.waitForTimeout( 3000 );
		await page.screenshot( file );
	} ) );
	await picture( 'e-category.png', ( file ) => visit( 1280, 790, 2, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		const { id } = await api( page, '/wp/v2/blocks', 'POST', { title: 'Section Row', status: 'publish', content: '<!-- wp:pattern {"slug":"gunnr/section-row"} /-->' } );
		await editor( page, `/wp-admin/site-editor.php?p=/wp_block/${ id }&canvas=edit` );
		const side = await sidebar( page );
		await select( page, 'core/query' );
		await page.waitForTimeout( 1000 );
		await side.getByText( 'Exclude: Categories' ).scrollIntoViewIfNeeded();
		await page.waitForTimeout( 600 );
		await page.screenshot( file );
		await api( page, `/wp/v2/blocks/${ id }?force=true`, 'DELETE' );
	} ) );
}

const magazines = [
	[ 'ellery-post', [ 'shot-signal' ], () => styles( 'signal', 'signal-night' ) ],
	[ 'doors-at-eight', [ 'shot-velvet', 'shot-concrete' ], () => styles( 'velvet', 'velvet-day', 'concrete', 'concrete-night' ) ],
	[ 'two-blocks-over', [ 'shot-citrus', 'shot-gazette', 'shot-fern', 'full-', 't-', 'h-', 'p-', 'e-' ], async () => {
		await styles( 'citrus', 'citrus-night', 'gazette', 'gazette-day', 'fern', 'fern-day' );
		await picture( 'full-two-blocks-over.jpg', ( file ) => visit( 1280, 900, 1.5, async ( page ) => {
			await show( page, '/' );
			await page.screenshot( { ...file, fullPage: true } );
		} ) );
		await documentation();
	} ],
];
for ( const [ slug, names, rest ] of magazines ) {
	const isNeeded = ! only.length || only.some( ( word ) => [ ...names, 'demo-' + slug ].some( ( name ) => name.startsWith( word ) || word.startsWith( name ) ) );
	if ( ! isNeeded ) {
		continue;
	}
	await seed( slug );
	await front( slug );
	await rest();
	await close();
}
finish( failed );
