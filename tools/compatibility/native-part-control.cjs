const assert = require( 'node:assert/strict' );
const { writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal( process.env.WP_VERSION, '6.7' );
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	const browser = await chromium.launch();
	const context = await browser.newContext( {
		baseURL: process.env.SCREEN_BASE_URL,
	} );
	const page = await context.newPage();
	const result = {
		theme: 'twentytwentyfive',
		themeVersion: '1.0',
		wordpress: process.env.WP_VERSION,
		requests: [],
		errors: [],
	};
	page.on( 'response', ( response ) => {
		if (
			response.url().includes( '/autosaves' ) ||
			response.status() >= 400
		) {
			const url = new URL( response.url() );
			result.requests.push( {
				status: response.status(),
				method: response.request().method(),
				path: url.pathname,
				route: url.searchParams.get( 'rest_route' ),
			} );
		}
	} );
	page.on( 'pageerror', ( error ) => result.errors.push( error.message ) );
	try {
		await page.goto( '/wp-login.php' );
		await page.locator( '#user_login' ).fill( 'screen-admin' );
		await page
			.locator( '#user_pass' )
			.fill( process.env.SCREEN_ADMIN_PASSWORD );
		await page.locator( '#wp-submit' ).click();
		await page.waitForURL( '**/wp-admin/**' );
		await page.goto(
			'/wp-admin/site-editor.php?postId=twentytwentyfive%2F%2Fpage&postType=wp_template&canvas=edit'
		);
		await expect
			.poll(
				() =>
					page.evaluate( () =>
						globalThis.wp?.data
							?.select( 'core/block-editor' )
							?.getBlocks()
							.some(
								( block ) =>
									block.name === 'core/template-part' &&
									block.attributes.slug === 'footer'
							)
					),
				{ timeout: 60000 }
			)
			.toBe( true );
		const welcome = page.getByRole( 'button', {
			name: 'Get started',
			exact: true,
		} );
		if ( await welcome.isVisible() ) {
			await welcome.click();
		}
		await page.evaluate( () => {
			const { wp } = globalThis;
			const part = wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.find(
					( block ) =>
						block.name === 'core/template-part' &&
						block.attributes.slug === 'footer'
				);
			wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( part.clientId );
		} );
		const autosave = page.waitForResponse(
			( response ) => {
				const url = new URL( response.url() );
				return (
					url.searchParams.get( 'rest_route' ) || url.pathname
				).endsWith(
					'/template-parts/twentytwentyfive//footer/autosaves'
				);
			},
			{ timeout: 30000 }
		);
		await page
			.getByRole( 'button', { name: /^(Edit|Edit original)$/ } )
			.click();
		await expect
			.poll( () =>
				page.evaluate( () =>
					globalThis.wp.data
						.select( 'core/editor' )
						.getCurrentPostId()
				)
			)
			.toBe( 'twentytwentyfive//footer' );
		result.url = page.url();
		const response = await autosave;
		result.autosaveStatus = response.status();
		result.nativeNavigationCompleted = true;
	} catch ( error ) {
		result.error = error.message;
		throw error;
	} finally {
		writeFileSync(
			join( process.env.SCREEN_OUTPUT, 'default-theme-control.json' ),
			JSON.stringify( result, null, 2 ) + '\n'
		);
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( `${ error.stack }\n` );
	process.exitCode = 1;
} );
