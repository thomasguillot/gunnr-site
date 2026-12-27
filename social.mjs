/** What images/social.png shows: the title, beside the front page of the demo called Gunnr. */
import { readFileSync } from 'node:fs';

const front = 'data:image/jpeg;base64,' + readFileSync( new URL( './images/demo-gunnr.jpg', import.meta.url ) ).toString( 'base64' );
export const html = `<main style="display:grid;grid-template-columns:500px 1fr;height:630px;overflow:hidden;background:#17110f;color:#fff">
	<div style="display:flex;flex-direction:column;justify-content:space-between;padding:52px 0 48px 52px">
		<h1 style="margin:0;font-family:var(--display-font);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:var(--display-leading);text-transform:var(--display-case);max-width:none;font-size:92px"><span class="highlight">The front<br>page that<br>fills itself</span></h1>
		<p style="font:600 28px/1.25 var(--font-ui);margin:0"><b style="font:var(--wordmark-weight) 40px/1 var(--wordmark-font);text-transform:var(--wordmark-case)">Gunnr</b><br>A theme for WordPress.<br>Free and open source.</p>
	</div>
	<div style="padding:52px 0 0 24px;overflow:hidden"><img src="${ front }" style="display:block;width:820px;max-width:none;height:auto"></div></main>`;
