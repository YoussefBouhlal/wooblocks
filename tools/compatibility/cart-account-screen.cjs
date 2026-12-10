const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync, realpathSync, writeFileSync } = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );
const {
	widths,
	scenarios,
	assessCartAccountAcceptance,
} = require( './cart-account-acceptance.cjs' );

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	assert.equal(
		realpathSync( process.env.SCREEN_SITE ),
		resolve( '.cache/woocommerce-screen' )
	);
	const output = process.env.SCREEN_OUTPUT;
	assert.equal( realpathSync( output ), resolve( '.cache/screen-results' ) );
	const fixtures = JSON.parse(
		readFileSync( join( output, 'cart-account-fixtures.json' ), 'utf8' )
	);
	const evidence = {
		woocommerce: fixtures.woocommerce,
		success: false,
		errors: [],
		passed: [],
		persistedAccounts: [],
	};
	function phase( name, width = '' ) {
		const result = spawnSync(
			'wp',
			[
				'eval-file',
				join( __dirname, 'cart-account-seed.php' ),
				`--path=${ process.env.SCREEN_SITE }`,
			],
			{
				encoding: 'utf8',
				env: {
					...process.env,
					SCREEN_CART_ACCOUNT_PHASE: name,
					SCREEN_CART_ACCOUNT_WIDTH: String( width ),
				},
			}
		);
		assert.equal( result.status, 0, result.stdout + result.stderr );
		return JSON.parse( result.stdout );
	}
	const browser = await chromium.launch();
	try {
		for ( const width of widths ) {
			phase( 'exclusive' );
			phase( 'stock-reset' );
			const context = await browser.newContext( {
				baseURL: process.env.SCREEN_BASE_URL,
				viewport: { width, height: 900 },
			} );
			await context.tracing.start( {
				screenshots: true,
				snapshots: true,
			} );
			const page = await context.newPage();
			let expectedFailureRoute = '';
			page.on( 'pageerror', ( error ) =>
				evidence.errors.push( `${ width }: ${ error.message }` )
			);
			page.on( 'console', ( message ) => {
				if ( message.type() !== 'error' ) {
					return;
				}
				const url = new URL(
					message.location().url || process.env.SCREEN_BASE_URL
				);
				const route =
					url.searchParams.get( 'rest_route' ) ||
					url.pathname.replace( /^\/wp-json/, '' );
				if (
					expectedFailureRoute &&
					route === expectedFailureRoute &&
					/^Failed to load resource: the server responded with a status of (400|409)\b/.test(
						message.text()
					)
				) {
					return;
				}
				evidence.errors.push( `${ width }: ${ message.text() }` );
			} );
			function passed( scenario ) {
				assert.equal(
					scenario,
					scenarios[
						evidence.passed.filter(
							( entry ) => entry.width === width
						).length
					]
				);
				evidence.passed.push( { width, scenario } );
			}
			async function visit( url ) {
				const response = await page.goto( url );
				assert.ok( response.ok(), `${ url }: ${ response.status() }` );
				await expect( page.locator( 'main' ).first() ).toBeVisible();
				assert.equal(
					await page.evaluate( () => globalThis.innerWidth ),
					width
				);
			}
			async function cart() {
				const response = await context.request.get(
					'/?rest_route=/wc/store/v1/cart'
				);
				assert.ok( response.ok() );
				return response.json();
			}
			async function setupCart( endpoint, method, data ) {
				const nonce = await context.request.get(
					'/?rest_route=/wc/store/v1/cart'
				);
				assert.ok( nonce.ok() );
				const response = await context.request.fetch(
					`/?rest_route=/wc/store/v1/cart${ endpoint }`,
					{
						method,
						data,
						headers: { Nonce: nonce.headers().nonce },
					}
				);
				assert.ok( response.ok(), await response.text() );
				return response.json();
			}
			async function quantity( value ) {
				const input = page.locator(
					'.wc-block-cart-items__row .wc-block-components-quantity-selector__input'
				);
				await expect( input ).toBeEnabled();
				await input.fill( String( value ) );
				await input.press( 'Tab' );
				await expect
					.poll( async () => ( await cart() ).items[ 0 ]?.quantity )
					.toBe( value );
			}
			async function totals( total, tax, shipping, discount = 0 ) {
				await expect
					.poll( async () => {
						const state = await cart();
						assert.equal( state.totals.currency_code, 'USD' );
						assert.equal( state.totals.currency_minor_unit, 2 );
						return [
							state.totals.total_price,
							state.totals.total_tax,
							state.totals.total_shipping,
							state.totals.total_discount,
						];
					} )
					.toEqual(
						[ total, tax, shipping, discount ].map( String )
					);
				const summaryToggle = page.getByRole( 'button', {
					name: /Order summary/i,
				} );
				if (
					( await summaryToggle.count() ) === 1 &&
					( await summaryToggle.getAttribute( 'aria-expanded' ) ) ===
						'false'
				) {
					await summaryToggle.click();
				}
				await expect(
					page
						.locator(
							'main .wc-block-components-totals-footer-item .wc-block-components-totals-item__value'
						)
						.first()
				).toContainText( `$${ ( total / 100 ).toFixed( 2 ) }` );
			}
			async function coupon( code ) {
				const input = page.locator(
					'input[id^="wc-block-components-totals-coupon__input"]'
				);
				if ( ! ( await input.isVisible() ) ) {
					await page
						.locator(
							'.wc-block-components-totals-coupon .wc-block-components-panel__button'
						)
						.click();
				}
				await input.fill( code );
				await page
					.locator( '.wc-block-components-totals-coupon__form' )
					.getByRole( 'button', { name: 'Apply', exact: true } )
					.click();
			}
			async function choice( id, value, label ) {
				const field = page.locator( `#${ id }` );
				if (
					( await field.evaluate(
						( element ) => element.tagName
					) ) === 'SELECT'
				) {
					await field.selectOption( value );
				} else {
					await field.fill( label );
					await page
						.getByRole( 'option', { name: label, exact: true } )
						.click();
				}
			}
			async function shippingAddress( state, city, postcode ) {
				await visit( fixtures.checkout );
				const firstName = page.locator( '#shipping-first_name' );
				const editAddress = page.getByRole( 'button', {
					name: 'Edit shipping address',
					exact: true,
				} );
				await expect
					.poll(
						async () =>
							( await firstName.isVisible() ) ||
							( await editAddress.isVisible() )
					)
					.toBe( true );
				if ( await editAddress.isVisible() ) {
					await editAddress.click();
				}
				await expect(
					page.locator( '#shipping-first_name' )
				).toBeVisible();
				await page
					.locator( '#email' )
					.fill( `guest-${ width }@example.test` );
				await page
					.locator( '#shipping-first_name' )
					.fill( 'Acceptance' );
				await page.locator( '#shipping-last_name' ).fill( 'Guest' );
				await page
					.locator( '#shipping-address_1' )
					.fill( '10 Acceptance Street' );
				await page.locator( '#shipping-city' ).fill( city );
				await choice(
					'shipping-state',
					state,
					{ NY: 'New York', CA: 'California', AK: 'Alaska' }[ state ]
				);
				await page.locator( '#shipping-postcode' ).fill( postcode );
				await page.locator( '#shipping-postcode' ).press( 'Tab' );
				await expect
					.poll( async () => {
						const address = ( await cart() ).shipping_address;
						return [ address.state, address.postcode ];
					} )
					.toEqual( [ state, postcode ] );
			}
			const successNotice = page.locator(
				'.woocommerce-message, .wc-block-components-notice-banner.is-success'
			);
			const errorNotice = page.locator(
				'.woocommerce-error, .wc-block-components-notice-banner.is-error'
			);
			function fieldError( id ) {
				const target = `[data-id="${ id }"]`;
				return errorNotice
					.and( page.locator( target ) )
					.or(
						errorNotice.locator( `${ target }, a[href="#${ id }"]` )
					);
			}
			async function savedAddress( kind ) {
				await visit( fixtures.addresses[ kind ] );
				for ( const [ field, value ] of Object.entries( {
					first_name: 'Acceptance',
					last_name: String( width ),
					address_1: '10 Acceptance Street',
					city: 'New York',
					postcode: '10001',
				} ) ) {
					await page.locator( `#${ kind }_${ field }` ).fill( value );
				}
				await page.locator( `#${ kind }_country` ).selectOption( 'US' );
				await page.locator( `#${ kind }_state` ).selectOption( 'NY' );
				if ( kind === 'billing' ) {
					await page.locator( '#billing_phone' ).fill( '2125550100' );
					await page
						.locator( '#billing_email' )
						.fill( `acceptance-${ width }@example.test` );
				}
				await page
					.getByRole( 'button', {
						name: 'Save address',
						exact: true,
					} )
					.click();
				await expect( successNotice ).toContainText(
					/Address changed successfully/i
				);
				await visit( fixtures.addresses[ kind ] );
				await expect(
					page.locator( `#${ kind }_address_1` )
				).toHaveValue( '10 Acceptance Street' );
				await expect(
					page.locator( `#${ kind }_postcode` )
				).toHaveValue( '10001' );
			}
			try {
				await setupCart( '/update-customer', 'POST', {
					shipping_address: {
						country: 'US',
						state: 'NY',
						city: 'New York',
						postcode: '10001',
					},
				} );
				await visit( fixtures.product );
				await page.locator( 'main .single_add_to_cart_button' ).click();
				await visit( fixtures.cart );
				await quantity( 2 );
				await page.reload();
				await expect(
					page.locator(
						'.wc-block-cart-items__row .wc-block-components-quantity-selector__input'
					)
				).toHaveValue( '2' );
				await quantity( 1 );
				passed( 'cart-updates' );
				await page
					.locator( '.wc-block-cart-item__remove-link' )
					.click();
				await expect
					.poll( async () => ( await cart() ).items )
					.toEqual( [] );
				await expect(
					page.locator( '.wp-block-woocommerce-empty-cart-block' )
				).toBeVisible();
				await page.reload();
				await expect(
					page.locator( '.wp-block-woocommerce-empty-cart-block' )
				).toBeVisible();
				await visit( fixtures.checkout );
				await expect(
					page.getByRole( 'button', { name: /Place order/i } )
				).toHaveCount( 0 );
				await visit( fixtures.product );
				await page.locator( 'main .single_add_to_cart_button' ).click();
				await visit( fixtures.cart );
				await expect(
					page.locator( '.wc-block-cart-items__row' )
				).toHaveCount( 1 );
				await expect(
					page.locator( '.wc-block-cart-items__row' )
				).toContainText( 'Acceptance physical item' );
				passed( 'empty-cart' );
				await totals( 12000, 1000, 1000 );
				for ( const [ code, total, tax, discount ] of [
					[ 'fixed', 11450, 950, 500 ],
					[ 'percent', 10900, 900, 1000 ],
				] ) {
					await coupon( `acceptance-${ code }` );
					await expect
						.poll( async () =>
							( await cart() ).coupons.map(
								( entry ) => entry.code
							)
						)
						.toEqual( [ `acceptance-${ code }` ] );
					await totals( total, tax, 1000, discount );
					await page.reload();
					await totals( total, tax, 1000, discount );
					await page
						.locator(
							'.wc-block-components-totals-discount .wc-block-components-chip__remove'
						)
						.click();
					await expect
						.poll( async () => ( await cart() ).coupons )
						.toEqual( [] );
					await totals( 12000, 1000, 1000 );
				}
				passed( 'coupons' );
				for ( const [ code, message ] of [
					[ 'unknown', /does not exist|invalid/i ],
					[ 'expired', /expired/i ],
					[ 'minimum', /minimum (?:spend|amount)/i ],
				] ) {
					expectedFailureRoute = '/wc/store/v1/cart/apply-coupon';
					await coupon( `acceptance-${ code }` );
					await expect(
						page.locator( '.wc-block-components-validation-error' )
					).toContainText( message );
					await expect
						.poll( async () => ( await cart() ).coupons )
						.toEqual( [] );
					await totals( 12000, 1000, 1000 );
					expectedFailureRoute = '';
				}
				passed( 'coupon-errors' );
				await shippingAddress( 'NY', 'New York', '10001' );
				await expect(
					page.getByRole( 'radio', {
						name: /Acceptance flat shipping/i,
					} )
				).toBeEnabled();
				await totals( 12000, 1000, 1000 );
				passed( 'flat-shipping' );
				await visit( fixtures.cart );
				await quantity( 2 );
				await visit( fixtures.checkout );
				await page
					.getByRole( 'radio', { name: /Acceptance free shipping/i } )
					.check();
				await totals( 22000, 2000, 0 );
				await visit( fixtures.cart );
				await page.reload();
				await totals( 22000, 2000, 0 );
				passed( 'free-shipping' );
				await shippingAddress( 'AK', 'Anchorage', '99501' );
				await expect(
					page.locator(
						'.wc-block-components-shipping-rates-control'
					)
				).toContainText(
					/no shipping|no available|cannot be shipped|can't be shipped/i
				);
				assert.equal(
					( await cart() ).shipping_rates.flatMap(
						( entry ) => entry.shipping_rates
					).length,
					0
				);
				await shippingAddress( 'NY', 'New York', '10001' );
				await expect(
					page.getByRole( 'radio', {
						name: /Acceptance flat shipping/i,
					} )
				).toBeEnabled();
				passed( 'no-shipping' );
				await visit( fixtures.cart );
				await quantity( 1 );
				await totals( 12000, 1000, 1000 );
				await visit( fixtures.checkout );
				await totals( 12000, 1000, 1000 );
				passed( 'exclusive-tax' );
				phase( 'inclusive' );
				await visit( fixtures.cart );
				await totals( 12000, 1000, 1000 );
				await visit( fixtures.checkout );
				await totals( 12000, 1000, 1000 );
				passed( 'inclusive-tax' );
				await shippingAddress( 'CA', 'Los Angeles', '90001' );
				await totals( 13000, 2000, 1000 );
				await visit( fixtures.cart );
				await totals( 13000, 2000, 1000 );
				await shippingAddress( 'NY', 'New York', '10001' );
				await totals( 12000, 1000, 1000 );
				passed( 'address-recalculation' );
				phase( 'stock-out' );
				expectedFailureRoute = '/wc/store/v1/cart';
				await visit( fixtures.cart );
				await expect( errorNotice ).toContainText(
					/stock|no longer available/i
				);
				await page
					.locator( '.wc-block-cart-item__remove-link' )
					.click();
				await expect
					.poll( async () => ( await cart() ).items )
					.toEqual( [] );
				phase( 'stock-reset' );
				expectedFailureRoute = '';
				await visit( fixtures.product );
				await page.locator( 'main .single_add_to_cart_button' ).click();
				await visit( fixtures.cart );
				await expect(
					page.locator( '.wc-block-cart-items__row' )
				).toHaveCount( 1 );
				await expect(
					page.locator( '.wc-block-cart-items__row' )
				).toContainText( 'Acceptance physical item' );
				await totals( 12000, 1000, 1000 );
				passed( 'stock-recovery' );
				await visit( fixtures.account );
				await page
					.locator( '#username' )
					.fill( `acceptance-${ width }` );
				await page
					.locator( '#password' )
					.fill( process.env.SCREEN_CUSTOMER_PASSWORD );
				await page
					.getByRole( 'button', { name: 'Log in', exact: true } )
					.click();
				if ( width === 1280 ) {
					const controls = [];
					function activate( theme ) {
						const result = spawnSync(
							'wp',
							[
								'theme',
								'activate',
								theme,
								`--path=${ process.env.SCREEN_SITE }`,
							],
							{ encoding: 'utf8' }
						);
						assert.equal(
							result.status,
							0,
							result.stdout + result.stderr
						);
					}
					try {
						for ( const theme of [
							'wooblocks',
							'twentytwentyfive',
						] ) {
							activate( theme );
							await visit( fixtures.account );
							const link = page.locator(
								'.woocommerce-MyAccount-navigation-link--dashboard a'
							);
							await link.click();
							await expect( page ).toHaveURL(
								fixtures.endpoints.dashboard
							);
							const state = JSON.parse(
								await page
									.locator( '#wooblocks-dashboard-probe' )
									.textContent()
							);
							assert.equal( state.theme, theme );
							controls.push( {
								...state,
								url: page.url(),
								link: await link.getAttribute( 'href' ),
								menuClass: await page
									.locator(
										'.woocommerce-MyAccount-navigation-link--dashboard'
									)
									.getAttribute( 'class' ),
							} );
						}
					} finally {
						writeFileSync(
							join( output, 'dashboard-ownership.json' ),
							JSON.stringify( controls, null, 2 ) + '\n'
						);
						activate( 'wooblocks' );
						await visit( fixtures.account );
					}
				}
				for ( const endpoint of [
					'dashboard',
					'orders',
					'downloads',
					'edit-address',
					'edit-account',
				] ) {
					await page
						.locator(
							`.woocommerce-MyAccount-navigation-link--${ endpoint } a`
						)
						.click();
					await expect( page ).toHaveURL(
						fixtures.endpoints[ endpoint ]
					);
					await expect(
						page.locator(
							`.woocommerce-MyAccount-navigation-link--${ endpoint }`
						)
					).toHaveClass( /is-active/ );
					const content = page.locator(
						'.woocommerce-MyAccount-content'
					);
					await expect( content ).toBeVisible();
					if ( endpoint === 'orders' || endpoint === 'downloads' ) {
						await expect( content ).toContainText(
							endpoint === 'orders'
								? /no order has been made/i
								: /no downloads available/i
						);
					}
				}
				passed( 'account-endpoints' );
				await page
					.locator( '#account_first_name' )
					.fill( 'Acceptance' );
				await page
					.locator( '#account_last_name' )
					.fill( String( width ) );
				await page
					.locator( '#account_display_name' )
					.fill( `Acceptance ${ width }` );
				await page
					.getByRole( 'button', {
						name: 'Save changes',
						exact: true,
					} )
					.click();
				await expect( successNotice ).toContainText(
					/Account details changed successfully/i
				);
				await visit( fixtures.endpoints[ 'edit-account' ] );
				await expect(
					page.locator( '#account_display_name' )
				).toHaveValue( `Acceptance ${ width }` );
				await savedAddress( 'billing' );
				await savedAddress( 'shipping' );
				passed( 'account-saves' );
				await visit( fixtures.endpoints[ 'edit-account' ] );
				await page.locator( '#account_first_name' ).fill( '' );
				await page
					.locator( '#account_display_name' )
					.fill( 'Rejected profile' );
				await page
					.getByRole( 'button', {
						name: 'Save changes',
						exact: true,
					} )
					.click();
				await expect( errorNotice ).toContainText(
					/First name.*required/i
				);
				await expect( fieldError( 'account_first_name' ) ).toHaveCount(
					1
				);
				await visit( fixtures.endpoints[ 'edit-account' ] );
				await expect(
					page.locator( '#account_first_name' )
				).toHaveValue( 'Acceptance' );
				await expect(
					page.locator( '#account_display_name' )
				).toHaveValue( `Acceptance ${ width }` );
				for ( const kind of [ 'billing', 'shipping' ] ) {
					await visit( fixtures.addresses[ kind ] );
					await page.locator( `#${ kind }_postcode` ).fill( '' );
					await page
						.locator( `#${ kind }_city` )
						.fill( 'Rejected city' );
					await page
						.getByRole( 'button', {
							name: 'Save address',
							exact: true,
						} )
						.click();
					await expect( errorNotice ).toContainText(
						/postcode.*required|zip.*required/i
					);
					await expect(
						fieldError( `${ kind }_postcode` )
					).toHaveCount( 1 );
					await visit( fixtures.addresses[ kind ] );
					await expect(
						page.locator( `#${ kind }_postcode` )
					).toHaveValue( '10001' );
					await expect(
						page.locator( `#${ kind }_city` )
					).toHaveValue( 'New York' );
				}
				assert.equal( phase( 'verify-account', width ).width, width );
				passed( 'account-validation' );
				await page
					.locator(
						'.woocommerce-MyAccount-navigation-link--customer-logout a'
					)
					.click();
				await expect( page.locator( '#username' ) ).toBeVisible();
				for ( const endpoint of [
					'orders',
					'downloads',
					'edit-address',
					'edit-account',
				] ) {
					await visit( fixtures.endpoints[ endpoint ] );
					await expect( page.locator( '#username' ) ).toBeVisible();
					await expect(
						page.locator(
							'.woocommerce-MyAccount-navigation, .woocommerce-EditAccountForm, .woocommerce-address-fields'
						)
					).toHaveCount( 0 );
				}
				passed( 'account-access' );
			} catch ( error ) {
				await page.screenshot( {
					path: join( output, `cart-account-failure-${ width }.png` ),
					fullPage: true,
				} );
				throw error;
			} finally {
				await context.tracing.stop( {
					path: join( output, `cart-account-trace-${ width }.zip` ),
				} );
				await context.close();
			}
		}
		Object.assign( evidence, phase( 'verify' ) );
		phase( 'exclusive' );
		evidence.success = true;
		assessCartAccountAcceptance( evidence, process.env.WC_VERSION );
	} catch ( error ) {
		evidence.success = false;
		evidence.failure = error.stack;
		throw error;
	} finally {
		writeFileSync(
			join( output, 'cart-account-results.json' ),
			JSON.stringify( evidence, null, 2 ) + '\n'
		);
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( `${ error.stack }\n` );
	process.exitCode = 1;
} );
