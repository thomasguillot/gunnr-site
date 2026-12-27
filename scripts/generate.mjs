// Reads the theme and writes what the site states as fact about it, and the design that the site takes from it.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { json, themeFacts } from 'documentation-site/wordpress';
import look from '../look.mjs';
import { choicesOf, designOf, duotonesOf, familiesOf } from './design.mjs';

needFiles( { gunnr: [ 'theme.json', 'style.css', 'readme.txt' ], gaffr: [ 'src' ] } );
const [ folder, gaffr ] = [ 'gunnr', 'gaffr' ].map( folderOf );
const { save, saveFont, write } = collect();
const { families, variations } = familiesOf( folder );

save( 'styles/look.css', designOf( { folder, look, wears: { colors: 'signal', scheme: 'light' }, band: { slug: 'gaffr', colors: 'fern', scheme: 'dark' }, saveFont } ) );
save( 'styles/choices.css', choicesOf( { families, variations } ) );
save( 'data/choices.json', { styles: families.flatMap( ( { sides } ) => Object.values( sides ) ).map( ( { slug, title } ) => ( { slug, title } ) ), palettes: [] } );
save( 'data/duotones.json', duotonesOf( families ) );
save( 'data/product.json', { ...themeFacts( folder ), families } );
// The names of the blocks in the live examples.
save( 'data/blocks.json', readdirSync( join( gaffr, 'src' ) ).filter( ( name ) => existsSync( join( gaffr, 'src', name, 'block.json' ) ) ).map( ( slug ) => ( { slug, title: json( gaffr, 'src', slug, 'block.json' ).title } ) ) );
write( [ 'gunnr', 'gaffr' ] );
