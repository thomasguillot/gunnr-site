// The design of Gunnr for a website: its styles, and what a site that wears one needs. The site of Gunnr and the site of Gaffr have this same file.
import { basename, join } from 'node:path';
import { completeLook, rules, tokenRules } from 'documentation-site/look';
import { colorVars, customVars, designVars, files, json, notice, paletteVars, themeFonts } from 'documentation-site/wordpress';

/** A site has one side, so its own colors keep only one half of light-dark(). */
function oneSide( value, scheme ) {
	const start = value.indexOf( 'light-dark(' );
	if ( start === -1 ) {
		return value;
	}
	let depth = 0;
	let comma = 0;
	let end = start + 'light-dark('.length;
	for ( ; depth || value[ end ] !== ')'; end++ ) {
		depth += { '(': 1, ')': -1 }[ value[ end ] ] ?? 0;
		if ( ! depth && value[ end ] === ',' ) {
			comma = end;
		}
	}
	const half = scheme === 'dark' ? value.slice( comma + 1, end ) : value.slice( start + 'light-dark('.length, comma );
	return oneSide( value.slice( 0, start ) + half.trim() + value.slice( end + 1 ), scheme );
}

/** The styles of the theme, named like the kits of a team. The first one is what a new site has. */
export const kitsOf = ( folder ) => [
	{ slug: 'home', title: 'Home', data: json( folder, 'theme.json' ) },
	...files( join( folder, 'styles' ), '.json' ).map( ( file ) => ( { slug: basename( file, '.json' ).replace( /^\d+-/, '' ), data: json( folder, 'styles', file ) } ) ),
].map( ( { slug, title, data } ) => ( { slug, title: title ?? data.title, data, scheme: data.settings.custom.colorScheme, hasPrint: Boolean( data.styles?.blocks?.[ 'core/post-featured-image' ]?.filter ) } ) );

/** The rules that dress the site in a style, for a visitor who tries one. */
export const choicesOf = ( kits ) => notice( 'the theme' ) + kits.map( ( { slug, scheme, hasPrint, data: { settings: { custom, color } } } ) =>
	rules( `:root[data-style="${ slug }"], [data-swatch="${ slug }"]`, [ [ 'color-scheme', scheme ], ...customVars( custom ).filter( ( [ name ] ) => ! name.includes( 'color-scheme' ) ), ...paletteVars( color.palette ) ] )
		+ ( hasPrint ? rules( `:root[data-style="${ slug }"] .print`, [ [ 'filter', `url(#print-${ slug })` ] ] ) : '' ) ).join( '' );

/** The colors that a style prints pictures in. */
export const duotonesOf = ( kits ) => kits.filter( ( { hasPrint } ) => hasPrint ).map( ( { slug, data } ) => ( { id: slug, colors: data.settings.color.duotone[ 0 ].colors } ) );

/**
 * The stylesheet of a site that wears one style.
 *
 * @param {object} options
 * @param {string} options.folder The theme.
 * @param {object} options.look
 * @param {string} options.wears The style of the site.
 * @param {{ slug: string, wears: string, spine: string[] }} options.band The other site and its style, for the band about it, and the two
 * colors of that style for its spine.
 * @param {Function} options.saveFont
 */
export function designOf( { folder, look, wears, band, saveFont } ) {
	const { settings } = json( folder, 'theme.json' );
	const { colors, design } = completeLook( look );
	const kits = kitsOf( folder );
	const kitOf = ( name ) => kits.find( ( { slug } ) => slug === name );
	const varsOf = ( name ) => colorVars( json( folder, 'styles/colors', files( join( folder, 'styles/colors' ), '.json' ).find( ( file ) => file.endsWith( `-${ name }.json` ) ) ).settings ).map( ( [ key, value ] ) => [ key, oneSide( value, kitOf( name ).scheme ) ] );
	const { scheme, hasPrint } = kitOf( wears );
	const other = new Map( varsOf( band.wears ) );
	const colorOf = ( slug ) => other.get( '--wp--preset--color--' + slug );
	return notice( 'look.mjs and Gunnr' )
		+ themeFonts( folder, settings, saveFont )
		+ rules( ':root', designVars( settings ) )
		+ tokenRules( design, ':root, .band' )
		+ rules( '.band--' + band.slug, [ [ 'background', 'base' ], [ 'foreground', 'ink' ], [ 'primary', 'accent' ], [ 'primary-foreground', 'accent-ink' ], [ 'border', 'line' ], [ 'card', 'surface' ] ].map( ( [ token, slug ] ) => [ '--' + token, colorOf( slug ) ] ) )
		+ rules( ':root', [ [ '--spine-background', colorOf( band.spine[ 0 ] ) ], [ '--spine-foreground', colorOf( band.spine[ 1 ] ) ] ] )
		+ rules( ':root', [ [ 'color-scheme', scheme ], ...varsOf( wears ) ] )
		+ ( hasPrint ? rules( '.print', [ [ 'filter', `url(#print-${ wears })` ] ] ) : '' )
		+ tokenRules( colors );
}
