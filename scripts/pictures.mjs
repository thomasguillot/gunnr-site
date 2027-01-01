// Takes the pictures of the documentation from the demo magazines of the theme in sources/, on throwaway sites. All come from the magazine
// Home in the style Home, which a new site has: the templates (t-*), patterns (p-*), headers (h-*) and editor (e-*). shot-* is its front
// page in every style, and type-* in every typeset but the default. Only demo-away and demo-third show the other two magazines. The patterns
// of the shop (p-shop-*) are taken on a second site of Home, with WooCommerce and its shop.
// Needs a browser once: npx playwright-core install chromium. A name or two limits it, such as "t- e-sticky".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { folderOf } from 'documentation-site/files';
import { api, close, editor, finish, open, origin, show, visit } from 'documentation-site/playground';

const theme = folderOf( 'gunnr' );
const { styles, typesets, patterns } = JSON.parse( readFileSync( join( root, 'generated/data/product.json' ), 'utf8' ) );
const only = process.argv.slice( 2 );
const images = join( root, 'images' );
const wanted = ( name ) => ! only.length || only.some( ( word ) => name.startsWith( word ) );
const failed = [];

const install = ( slug ) => ( { step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug }, options: { activate: true } } );
const run = ( command ) => ( { step: 'wp-cli', command: 'wp eval-file /wordpress/wp-content/themes/gunnr/demo/' + command } );
const seed = ( magazine, shop = [] ) => open( [
	{ step: 'activateTheme', themeFolderName: 'gunnr' },
	install( 'simple-local-avatars' ),
	run( 'seed.php ' + magazine ),
	...shop,
], [ [ theme, 'themes/gunnr' ], [ theme + '/demo/static-export-switch.php', 'mu-plugins/static-export-switch.php' ] ] );

/** Playground signs in every visitor who comes without its cookie. */
async function signOut( context ) {
	await context.clearCookies();
	await context.addCookies( [ { name: 'playground_auto_login_already_happened', value: '1', url: origin } ] );
}
const read = ( width, height, task ) => visit( width, height, 2, async ( page, context ) => {
	await signOut( context );
	return task( page, context );
} );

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

const front = ( slug ) => picture( `demo-${ slug }.jpg`, ( file ) => read( 1280, 900, async ( page ) => {
	await show( page, '/' );
	await page.screenshot( file );
} ) );

async function shots( names ) {
	for ( const name of names ) {
		await picture( `shot-${ name }.jpg`, ( file ) => read( 1280, 900, async ( page, context ) => {
			await context.addCookies( [ { name: 'wp_static_export', value: name + '.nolive', url: origin } ] );
			await show( page, '/' );
			await page.screenshot( file );
		} ) );
	}
}

/** A typeset is saved for the whole site, as the Site Editor does it, and taken back after the pictures. */
async function lettering() {
	const added = typesets.filter( ( { slug, file } ) => file && wanted( `type-${ slug }.jpg` ) );
	if ( ! added.length ) {
		return;
	}
	const save = ( change ) => visit( 1280, 900, 1, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		const [ { _links: links } ] = await api( page, '/wp/v2/themes?status=active' );
		const path = '/wp/v2/global-styles/' + links[ 'wp:user-global-styles' ][ 0 ].href.split( '/' ).pop();
		const { settings, styles: rules } = await api( page, path + '?context=edit' );
		await api( page, path, 'POST', change );
		return { settings, styles: rules };
	} );
	let before;
	for ( const { slug, file } of added ) {
		await picture( `type-${ slug }.jpg`, async ( shot ) => {
			const { settings } = JSON.parse( readFileSync( join( theme, 'styles/typography', file ), 'utf8' ) );
			const old = await save( { settings, styles: {} } );
			before ??= old;
			await read( 1280, 900, async ( page, context ) => {
				await context.addCookies( [ { name: 'wp_static_export', value: 'nolive', url: origin } ] );
				await show( page, '/' );
				await page.screenshot( shot );
			} );
		} );
	}
	if ( before ) {
		await save( before );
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

/** A pattern on an empty page, as a visitor sees it. */
const pattern = ( name, slug, { width = 1280, shoot = ( page, file ) => page.locator( '#shot' ).screenshot( file ) } = {} ) => picture( `${ name }.jpg`, ( file ) => visit( width, 900, 2, async ( page, context ) => {
	await editor( page, '/wp-admin/post-new.php' );
	const content = `<!-- wp:group {"anchor":"shot","align":"full","layout":{"type":"constrained"}} --><div class="wp-block-group alignfull" id="shot"><!-- wp:pattern {"slug":"gunnr/${ slug }"} /--></div><!-- /wp:group -->`;
	// A footer lists every published page, also the one that it is on.
	const isPart = name.startsWith( 'h-' );
	const { id, link } = await api( page, '/wp/v2/pages', 'POST', { title: 'Pattern', status: isPart ? 'private' : 'publish', template: 'page-no-title', content } );
	const signedIn = await context.cookies();
	if ( ! isPart ) {
		await signOut( context );
	}
	await show( page, new URL( link ).pathname );
	await shoot( page, file );
	// The next pictures show the pages of the site, so this one goes.
	await context.clearCookies();
	await context.addCookies( signedIn );
	await editor( page, '/wp-admin/post-new.php' );
	await api( page, `/wp/v2/pages/${ id }?force=true`, 'DELETE' );
} ) );

/** The top of a pattern in the shape of a card on the home page, which would cut a wider picture through its words. */
const card = ( width, height, end ) => async ( page, file ) => {
	const { y } = await page.locator( '#shot' ).boundingBox();
	const limit = end ? ( await end( page ).boundingBox() ).y - y : Infinity;
	await page.screenshot( { ...file, fullPage: true, clip: { x: 0, y, width, height: Math.floor( Math.min( height, limit ) ) } } );
};

async function documentation() {
	const story = '/champions-three-points-clear/';
	const facts = await visit( 1280, 900, 1, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		const [ post ] = await api( page, '/wp/v2/posts?slug=' + story.replaceAll( '/', '' ) );
		const [ long ] = await api( page, '/wp/v2/posts?slug=the-day-the-title-came-home' );
		const [ author ] = await api( page, '/wp/v2/users?search=Quint' );
		return { post: post.id, long: new URL( long.link ).pathname, author: new URL( author.link ).pathname };
	} );

	for ( const [ name, path ] of [ [ 'front', '/' ], [ 'latest', '/latest/' ], [ 'section', '/category/news/' ], [ 'author', facts.author ], [ 'search', '/?s=goal' ], [ '404', '/nothing-here/' ], [ 'article', story ], [ 'long', facts.long ], [ 'page', '/about/' ] ] ) {
		await picture( `t-${ name }.jpg`, ( file ) => read( 1280, 900, async ( page ) => {
			await show( page, path );
			await page.screenshot( file );
		} ) );
	}
	for ( const part of [ 'header', 'footer' ] ) {
		await picture( `h-${ part }.jpg`, ( file ) => read( 1280, 900, async ( page ) => {
			await show( page, '/' );
			await page.locator( part ).last().screenshot( file );
		} ) );
	}
	await picture( 'h-menu.jpg', ( file ) => read( 390, 844, async ( page ) => {
		await show( page, '/' );
		await page.locator( 'header' ).getByRole( 'button', { name: /menu/i } ).click();
		await page.waitForTimeout( 700 );
		await page.screenshot( file );
	} ) );

	const shown = [ ...patterns.filter( ( { categories: [ first ] } ) => first.startsWith( 'gunnr' ) && first !== 'gunnr-shop' ).map( ( { slug } ) => [ 'p-' + slug, slug ] ), [ 'h-header-masthead', 'header-masthead' ], [ 'h-footer-simple', 'footer-simple' ] ];
	for ( const [ name, slug ] of shown ) {
		if ( slug === 'more-and-picks' ) {
			await picture( `${ name }.jpg`, ( file ) => read( 1280, 900, async ( page ) => {
				await show( page, '/' );
				const box = await page.locator( 'main .wp-block-columns', { hasText: 'Get the newsletter' } ).last().boundingBox();
				await page.screenshot( { ...file, fullPage: true, clip: { x: 0, y: box.y - 24, width: 1280, height: box.height + 48 } } );
			} ) );
			continue;
		}
		await pattern( name, slug );
	}
	// The card trims a little at its foot, so the list ends early and leaves room below.
	const three = async ( page, file ) => {
		await page.addStyleTag( { content: '#shot tbody tr:nth-child(n+4){display:none}#shot{padding-bottom:10rem!important}' } );
		await card( 460, 307 )( page, file );
	};
	await pattern( 'p-listings-narrow', 'listings', { width: 460, shoot: three } );

	const edit = `/wp-admin/post.php?post=${ facts.post }&action=edit`;
	await picture( 'e-styles.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
		await editor( page, '/wp-admin/site-editor.php?p=/styles' );
		await page.getByRole( 'button', { name: 'Browse styles' } ).click();
		// The preview draws its frame first, and the drawing and the portrait much later.
		for ( const block of [ 'post-featured-image', 'avatar' ] ) {
			await page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( `.wp-block-${ block } img[src*="/uploads/"]` ).first().waitFor( { timeout: 60000 } );
		}
		await page.waitForTimeout( 4000 );
		await page.screenshot( file );
	} ) );
	await picture( 'e-sticky.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
		await editor( page, edit );
		const side = await sidebar( page );
		await side.getByRole( 'tab', { name: 'Post' } ).click();
		await side.getByRole( 'button', { name: 'Edit Status' } ).click();
		await page.waitForTimeout( 700 );
		await page.screenshot( { ...file, clip: { x: 640, y: 58, width: 640, height: 640 } } );
	} ) );
	await picture( 'e-template.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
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
	await picture( 'e-parts.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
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
	await picture( 'e-header.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
		await editor( page, '/wp-admin/site-editor.php?p=/wp_template_part/gunnr//header&canvas=edit' );
		await sidebar( page );
		await page.waitForTimeout( 3000 );
		await page.screenshot( file );
	} ) );
	await picture( 'e-category.png', ( file ) => visit( 1280, 900, 2, async ( page ) => {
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
	[ 'away', [], () => {} ],
	[ 'third', [], () => {} ],
	[ 'home', [ 'shot-', 'type-', 'full-', 't-', 'h-', 'p-', 'e-' ], async () => {
		await shots( styles.map( ( { slug } ) => slug ) );
		await picture( 'full-home.jpg', ( file ) => read( 1280, 900, async ( page ) => {
			await show( page, '/' );
			await page.screenshot( { ...file, fullPage: true } );
		} ) );
		await documentation();
		// Last, because every typeset adds a revision, and the Site Editor counts them.
		await lettering();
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
const sold = patterns.filter( ( { categories: [ first ] } ) => first === 'gunnr-shop' ).map( ( { slug } ) => slug );
if ( [ ...sold, 'shop-front-card' ].some( ( slug ) => wanted( `p-${ slug }.jpg` ) ) ) {
	await seed( 'home', [ install( 'woocommerce' ), run( 'seed-shop.php' ) ] );
	for ( const slug of sold ) {
		await pattern( 'p-' + slug, slug );
	}
	const newest = ( page ) => page.locator( '#shot .is-style-section-color', { hasText: 'New in the shop' } );
	await pattern( 'p-shop-front-card', 'shop-front', { width: 880, shoot: card( 880, 660, newest ) } );
	await close();
}
finish( failed );
