const { chromium, expect } = require( '@playwright/test' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

async function main() {
	const output = process.env.SCREEN_OUTPUT;
	const fixtures = JSON.parse(
		readFileSync( join( output, 'fixtures.json' ) )
	);
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		await page.goto( fixtures.simple );
		await page
			.getByRole( 'button', { name: 'Add to cart', exact: true } )
			.last()
			.click();
		await expect
			.poll( async () => {
				const response = await page.request.get(
					`${ process.env.SCREEN_BASE_URL }/?rest_route=/wc/store/v1/cart`
				);
				const cart = await response.json();
				return cart.items?.some(
					( item ) => item.name === 'Screening shirt'
				);
			} )
			.toBe( true );
		await page.goto(
			`${ process.env.SCREEN_BASE_URL }/?page_id=${ process.env.SCREEN_CONTROL_PAGE }`
		);
		await page.locator( 'main .wc-block-mini-cart__button' ).click();
		const dialog = page.getByRole( 'dialog' );
		await expect( dialog ).toContainText( 'Screening shirt' );
		let focused = true;
		try {
			await expect
				.poll( () =>
					dialog.evaluate( ( root ) =>
						root.contains( root.ownerDocument.activeElement )
					)
				)
				.toBe( true );
		} catch {
			focused = false;
		}
		await page.keyboard.press( 'Escape' );
		let dismissed = true;
		try {
			await expect( dialog ).toBeHidden();
		} catch {
			dismissed = false;
		}
		writeFileSync(
			join( output, 'default-theme-control.json' ),
			JSON.stringify( {
				theme: 'twentytwentyfive-1.0',
				focused,
				dismissed,
			} )
		);
	} finally {
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( error.message + '\n' );
	process.exitCode = 1;
} );
