// Reads the theme and writes what the site states as fact about it, and the design that the site takes from it.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { json, themeFacts } from 'documentation-site/wordpress';
import look from '../look.mjs';
import { choicesOf, designOf, duotonesOf, kitsOf } from './design.mjs';

needFiles( { gunnr: [ 'theme.json', 'style.css', 'readme.txt' ], gaffr: [ 'src' ] } );
const [ folder, gaffr ] = [ 'gunnr', 'gaffr' ].map( folderOf );
// The theme says "light", which a browser that forces dark mode overrides.
const onlyLight = ( css ) => css.replace( /(color-scheme[\w-]*: )light\b/g, '$1only light' );
const { save, saveFont, write } = collect();
const kits = kitsOf( folder );
const styles = kits.map( ( { slug, title } ) => ( { slug, title } ) );

save( 'styles/look.css', designOf( { folder, look, wears: 'home', band: { slug: 'gaffr', wears: 'goalkeeper', spine: [ 'base', 'ink' ] }, saveFont } ) );
save( 'styles/choices.css', choicesOf( kits ) );
save( 'data/choices.json', { styles, palettes: [] } );
save( 'data/duotones.json', duotonesOf( kits ) );
save( 'data/product.json', { ...themeFacts( folder ), styles } );
// The names of the blocks in the live examples.
save( 'data/blocks.json', readdirSync( join( gaffr, 'src' ) ).filter( ( name ) => existsSync( join( gaffr, 'src', name, 'block.json' ) ) && json( gaffr, 'src', name, 'block.json' ).supports?.inserter !== false ).map( ( slug ) => ( { slug, title: json( gaffr, 'src', slug, 'block.json' ).title } ) ) );
write( [ 'gunnr', 'gaffr' ] );
