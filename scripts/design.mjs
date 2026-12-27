// The design of Gunnr for a website: its styles, by day and by night. The site of Gunnr and the site of Gaffr have this same file.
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

/** The six styles, each with a day and a night. */
export function familiesOf( folder ) {
	const variations = [
		{ slug: 'signal', title: 'Signal', data: json( folder, 'theme.json' ) },
		...files( join( folder, 'styles' ), '.json' ).map( ( file ) => ( { slug: basename( file, '.json' ).replace( /^\d+-/, '' ), data: json( folder, 'styles', file ) } ) ),
	].map( ( item ) => ( { ...item, title: item.title ?? item.data.title } ) );
	const families = new Map();
	for ( const { slug, title, data } of variations ) {
		const family = slug.replace( /-(day|night)$/, '' );
		const side = data.settings.custom.colorScheme === 'dark' ? 'night' : 'day';
		if ( ! families.has( family ) ) {
			families.set( family, { slug: family, title: title.split( ',' )[ 0 ], natural: side, sides: {} } );
		}
		families.get( family ).sides[ side ] = { slug, title, print: data.settings.color.duotone[ 0 ].colors, hasPrint: Boolean( data.styles?.blocks?.[ 'core/post-featured-image' ]?.filter ) };
	}
	return { families: [ ...families.values() ], variations };
}

/** The rules that dress the site in a style, for a visitor who tries one. */
export function choicesOf( { families, variations } ) {
	const allVars = ( { settings: { custom, color } } ) => [ ...customVars( custom ).filter( ( [ name ] ) => ! name.includes( 'color-scheme' ) ), ...paletteVars( color.palette ) ];
	return notice( 'the theme' ) + variations.map( ( { slug, data } ) => {
		const family = families.find( ( { sides } ) => Object.values( sides ).some( ( item ) => item.slug === slug ) );
		const [ side, { hasPrint } ] = Object.entries( family.sides ).find( ( [ , item ] ) => item.slug === slug );
		return ( slug === family.slug ? rules( `:root[data-style|="${ slug }"], [data-swatch="${ slug }"]`, allVars( data ) ) : '' )
			+ rules( `:root[data-style="${ slug }"]`, [ [ 'color-scheme', side === 'night' ? 'dark' : 'light' ] ] )
			+ ( hasPrint ? rules( `:root[data-style="${ slug }"] .print`, [ [ 'filter', `url(#print-${ family.slug }-${ side })` ] ] ) : '' );
	} ).join( '' );
}

/** The colors that a style prints pictures in. */
export const duotonesOf = ( families ) => families.flatMap( ( { slug, sides } ) => Object.entries( sides ).filter( ( [ , { hasPrint } ] ) => hasPrint ).map( ( [ side, { print } ] ) => ( { id: `${ slug }-${ side }`, colors: print } ) ) );

/**
 * The stylesheet of a site that wears one style.
 *
 * @param {object} options
 * @param {string} options.folder The theme.
 * @param {object} options.look
 * @param {{ colors: string, scheme: 'light' | 'dark' }} options.wears
 * @param {{ slug: string, colors: string, scheme: 'light' | 'dark' }} options.band The other site, for the band about it.
 * @param {Function} options.saveFont
 */
export function designOf( { folder, look, wears, band, saveFont } ) {
	const { settings } = json( folder, 'theme.json' );
	const { colors, design } = completeLook( look );
	const varsOf = ( { colors: name, scheme } ) => colorVars( json( folder, 'styles/colors', files( join( folder, 'styles/colors' ), '.json' ).find( ( file ) => file.endsWith( `-${ name }.json` ) ) ).settings ).map( ( [ key, value ] ) => [ key, oneSide( value, scheme ) ] );
	const id = `${ wears.colors }-${ wears.scheme === 'dark' ? 'night' : 'day' }`;
	const isPrinted = duotonesOf( familiesOf( folder ).families ).some( ( item ) => item.id === id );
	const other = new Map( varsOf( band ) );
	return notice( 'look.mjs and Gunnr' )
		+ themeFonts( folder, settings, saveFont )
		+ rules( ':root', designVars( settings ) )
		+ tokenRules( design, ':root, .band' )
		+ rules( '.band--' + band.slug, [ [ 'background', 'base' ], [ 'foreground', 'ink' ], [ 'primary', 'accent' ], [ 'primary-foreground', 'accent-ink' ], [ 'border', 'line' ], [ 'card', 'surface' ] ].map( ( [ token, slug ] ) => [ '--' + token, other.get( '--wp--preset--color--' + slug ) ] ) )
		+ rules( ':root', [ [ 'color-scheme', wears.scheme ], ...varsOf( wears ) ] )
		+ ( isPrinted ? rules( '.print', [ [ 'filter', `url(#print-${ id })` ] ] ) : '' )
		+ tokenRules( colors );
}
