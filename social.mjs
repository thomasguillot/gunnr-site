/** What images/social.png shows: the front pages of the three magazines, behind the title. */
import { readFileSync } from 'node:fs';

const fronts = [ 'two-blocks-over', 'doors-at-eight', 'ellery-post' ].map( ( slug ) => 'data:image/jpeg;base64,' + readFileSync( new URL( `./images/demo-${ slug }.jpg`, import.meta.url ) ).toString( 'base64' ) );
export const html = `<main style="display:block;height:630px;position:relative;overflow:hidden;background:#17110f;color:#fff">
	<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding:36px 36px 0">${ fronts.map( ( src ) => `<img src="${ src }" style="width:100%;height:auto">` ).join( '' ) }</div>
	<div style="position:absolute;inset:auto 0 0;padding:0 36px 36px;display:flex;align-items:flex-end;justify-content:space-between;gap:30px">
		<h1 style="margin:0;font-family:var(--display-font);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:var(--display-leading);text-transform:var(--display-case);max-width:none;font-size:92px"><span class="highlight">The front page<br>that fills itself</span></h1>
		<p style="font:600 28px/1.25 var(--font-ui);text-align:right;margin:0 0 10px"><b style="font:var(--wordmark-weight) 40px/1 var(--wordmark-font);text-transform:var(--wordmark-case)">Gunnr</b><br>A theme for WordPress.<br>Free and open source.</p>
	</div></main>`;
