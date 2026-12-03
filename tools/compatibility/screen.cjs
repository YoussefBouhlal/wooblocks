const assert = require( 'node:assert/strict' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );

async function main() {
	const baseURL = process.env.SCREEN_BASE_URL;
	assert.equal( baseURL, 'http://127.0.0.1:8088' );
	const output = process.env.SCREEN_OUTPUT;
	const fixtures = JSON.parse(
		readFileSync( join( output, 'fixtures.json' ), 'utf8' )
	);
	const browser = await chromium.launch();
	const context = await browser.newContext( { baseURL } );
	await context.tracing.start( { screenshots: true, snapshots: true } );
	const page = await context.newPage();
	const errors = [];
	const passed = [];
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );
	page.on( 'console', ( message ) => {
		if ( message.type() === 'error' ) {
			errors.push( message.text() );
		}
	} );
	async function visit( url ) {
		const response = await page.goto( url );
		assert.ok( response.ok(), `${ url }: ${ response.status() }` );
		await expect( page.locator( 'main' ).first() ).toBeVisible();
	}
	try {
		await expect
			.poll(
				async () => {
					try {
						return ( await context.request.get( '/' ) ).status();
					} catch {
						return 0;
					}
				},
				{ timeout: 30000 }
			)
			.toBe( 200 );
		await visit( '/' );
		await visit( fixtures.shop );
		await expect(
			page
				.getByRole( 'link', { name: 'Screening shirt', exact: true } )
				.first()
		).toBeVisible();
		const sorting = page.locator( 'select.orderby' );
		await sorting.selectOption( 'price-desc' );
		await expect( sorting ).toHaveValue( 'price-desc' );
		passed.push( 'Homepage, seeded catalog, sorting selection' );
		await visit( fixtures.variable );
		await page
			.locator( 'select[name="attribute_size"]' )
			.selectOption( 'Small' );
		await expect(
			page.locator( 'input[name="variation_id"]' )
		).not.toHaveValue( '0' );
		await expect(
			page
				.getByRole( 'button', { name: 'Add to cart', exact: true } )
				.last()
		).toBeEnabled();
		passed.push( 'Variable product resolves selected variation' );
		await visit( fixtures.simple );
		await page
			.getByRole( 'button', { name: 'Add to cart', exact: true } )
			.last()
			.click();
		const controls = [];
		for ( const mode of [
			'unchanged',
			'without-cart-focus',
			'without-theme-static',
		] ) {
			const control = await context.newPage();
			await control.route(
				'**/wp-content/themes/wooblocks/**',
				( route ) => {
					const url = route.request().url().split( '?' )[ 0 ];
					const disable =
						( mode === 'without-cart-focus' &&
							url.endsWith( '/cart-focus.js' ) ) ||
						( mode === 'without-theme-static' &&
							/\.(js|css)$/.test( url ) );
					return disable
						? route.fulfill( {
								body: '',
								contentType: url.endsWith( '.js' )
									? 'application/javascript'
									: 'text/css',
							} )
						: route.continue();
				}
			);
			await control.goto( '/' );
			await control.locator( '.wc-block-mini-cart__button' ).click();
			const dialog = control.getByRole( 'dialog' );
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
			await control.keyboard.press( 'Escape' );
			let dismissed = true;
			try {
				await expect( dialog ).toBeHidden();
			} catch {
				dismissed = false;
			}
			controls.push( { mode, focused, dismissed } );
			await control.close();
		}
		writeFileSync(
			join( output, 'drawer-controls.json' ),
			JSON.stringify( controls, null, 2 )
		);
		await visit( '/' );
		await page.locator( '.wc-block-mini-cart__button' ).click();
		const drawer = page
			.getByRole( 'dialog' )
			.and( page.locator( '.wc-block-mini-cart__drawer' ) );
		await expect( drawer ).toBeVisible();
		await expect( drawer ).toContainText( 'Screening shirt' );
		await expect
			.poll( () =>
				drawer.evaluate( ( root ) =>
					root.contains( root.ownerDocument.activeElement )
				)
			)
			.toBe( true );
		await page.keyboard.press( 'Escape' );
		await expect( drawer ).toBeHidden();
		await expect(
			page.locator( '.wc-block-mini-cart__button' )
		).toBeFocused();
		passed.push( 'Add-to-cart, populated mini-cart, Escape dismissal' );
		await visit( fixtures.cart );
		const quantity = page
			.locator(
				'.wc-block-cart-items__row input.wc-block-components-quantity-selector__input'
			)
			.first();
		await expect( quantity ).toHaveValue( '1' );
		await quantity.fill( '2' );
		await quantity.press( 'Tab' );
		await expect
			.poll( async () => {
				const response = await context.request.get(
					'/?rest_route=/wc/store/v1/cart'
				);
				const cart = await response.json();
				return cart.items?.[ 0 ]?.quantity;
			} )
			.toBe( 2 );
		await page.reload();
		await expect( quantity ).toHaveValue( '2' );
		passed.push( 'Cart quantity update persists' );
		await visit( fixtures.checkout );
		await expect(
			page.locator( '.wp-block-woocommerce-checkout' )
		).toBeVisible();
		await expect(
			page.getByRole( 'button', { name: /Place order/i } )
		).toBeVisible();
		passed.push(
			'Checkout block hydrates with populated cart; no order submitted'
		);
		await visit( fixtures.account );
		await page.locator( '#username' ).fill( 'screen-customer' );
		await page
			.locator( '#password' )
			.fill( process.env.SCREEN_CUSTOMER_PASSWORD );
		await page
			.getByRole( 'button', { name: 'Log in', exact: true } )
			.click();
		await expect(
			page.locator( '.woocommerce-MyAccount-navigation' )
		).toBeVisible();
		passed.push( 'Customer account sign-in' );
		await context.clearCookies();
		await page.goto( '/wp-login.php' );
		await page.locator( '#user_login' ).fill( 'screen-admin' );
		await page
			.locator( '#user_pass' )
			.fill( process.env.SCREEN_ADMIN_PASSWORD );
		await page.locator( '#wp-submit' ).click();
		await page.waitForURL( '**/wp-admin/**' );
		await page.goto(
			'/wp-admin/site-editor.php?postId=wooblocks%2F%2Ffront-page&postType=wp_template&canvas=edit'
		);
		await expect
			.poll(
				() =>
					page.evaluate( () =>
						globalThis.wp?.data
							?.select( 'core/editor' )
							?.getCurrentPostId()
					),
				{ timeout: 60000 }
			)
			.toBe( 'wooblocks//front-page' );
		const marker = 'Compatibility screening saved';
		await page.evaluate( ( text ) => {
			const { wp } = globalThis;
			wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks(
					wp.blocks.createBlock( 'core/paragraph', { content: text } )
				);
		}, marker );
		await page.evaluate( async () =>
			globalThis.wp.data.dispatch( 'core/editor' ).savePost()
		);
		await page.reload();
		await expect
			.poll(
				() =>
					page.evaluate(
						() =>
							globalThis.wp?.data
								?.select( 'core/editor' )
								?.getEditedPostContent() || ''
					),
				{ timeout: 60000 }
			)
			.toContain( marker );
		const invalid = await page.evaluate( () => {
			const { wp } = globalThis;
			function check( blocks ) {
				return blocks.flatMap( ( block ) => [
					...( block.isValid === false ||
					! wp.blocks.getBlockType( block.name )
						? [ block.name ]
						: [] ),
					...check( block.innerBlocks ),
				] );
			}
			return check( wp.data.select( 'core/block-editor' ).getBlocks() );
		} );
		assert.deepEqual(
			invalid,
			[],
			'Invalid or unregistered editor blocks'
		);
		passed.push(
			'Front-page editor insert, save, reload, top-level block validation'
		);
		assert.deepEqual( errors, [], 'Unexpected browser errors' );
	} catch ( error ) {
		await page.screenshot( {
			path: join( output, 'failure.png' ),
			fullPage: true,
		} );
		throw error;
	} finally {
		writeFileSync(
			join( output, 'browser-results.json' ),
			JSON.stringify( { passed, errors }, null, 2 ) + '\n'
		);
		await context.tracing.stop( { path: join( output, 'trace.zip' ) } );
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( `${ error.stack }\n` );
	process.exitCode = 1;
} );
