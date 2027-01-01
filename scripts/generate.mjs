// Reads the theme and writes what the site states as fact about it, and the design that the site takes from it.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { files, json, themeFacts } from 'documentation-site/wordpress';
import look from '../look.mjs';
import { choicesOf, designOf, kitsOf } from './design.mjs';

needFiles( { gunnr: [ 'theme.json', 'style.css', 'readme.txt' ], gaffr: [ 'src' ] } );
const [ folder, gaffr ] = [ 'gunnr', 'gaffr' ].map( folderOf );
const { save, saveFont, write } = collect();
const kits = kitsOf( folder );
const styles = kits.map( ( { slug, title } ) => ( { slug, title } ) );
// The lettering of theme.json has no file of its own, and WordPress lists it as Default.
const typesets = [ { slug: 'matchday', title: 'Matchday' }, ...files( join( folder, 'styles/typography' ), '.json' ).map( ( file ) => ( { slug: file.replace( /^\d+-|-type\.json$/g, '' ), title: json( folder, 'styles/typography', file ).title, file } ) ) ];

save( 'styles/look.css', designOf( { folder, look, wears: 'home', band: { slug: 'gaffr', wears: 'goalkeeper', spine: [ 'base', 'ink' ] }, saveFont } ) );
save( 'styles/choices.css', choicesOf( kits ) );
save( 'data/choices.json', { styles, palettes: [] } );
save( 'data/product.json', { ...themeFacts( folder ), styles, typesets } );
// The names of the blocks in the live examples.
save( 'data/blocks.json', readdirSync( join( gaffr, 'src' ) ).filter( ( name ) => existsSync( join( gaffr, 'src', name, 'block.json' ) ) && json( gaffr, 'src', name, 'block.json' ).supports?.inserter !== false ).map( ( slug ) => ( { slug, title: json( gaffr, 'src', slug, 'block.json' ).title } ) ) );
write( [ 'gunnr', 'gaffr' ] );
