const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync, writeFileSync, realpathSync } = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );
const {
	inventory,
	checks,
	assessOrderAcceptance,
} = require( './order-acceptance.cjs' );

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	assert.equal(
		realpathSync( process.env.SCREEN_SITE ),
		resolve( '.cache/order-site' )
	);
	assert.equal(
		realpathSync( process.env.SCREEN_OUTPUT ),
		resolve( '.cache/order-results' )
	);
	assert.match(
		process.env.STRIPE_TEST_SECRET_KEY,
		/^sk_test_[a-zA-Z0-9]+$/
	);
	const output = process.env.SCREEN_OUTPUT;
	const fixtures = JSON.parse(
		readFileSync( join( output, 'fixtures.json' ), 'utf8' )
	);
	const evidence = {
		commit: process.env.GITHUB_SHA,
		platform: fixtures.platform,
		success: false,
		diagnosticsClean: false,
		journeys: [],
	};
	function snapshot() {
		const result = spawnSync(
			'wp',
			[
				'eval-file',
				join( __dirname, 'order-seed.php' ),
				`--path=${ process.env.SCREEN_SITE }`,
			],
			{
				encoding: 'utf8',
				env: { ...process.env, SCREEN_ORDER_PHASE: 'snapshot' },
			}
		);
		assert.equal( result.status, 0, 'Private snapshot failed.' );
		return JSON.parse( result.stdout );
	}
	async function stripe( resource ) {
		assert.match(
			resource,
			/^(payment_intents\/pi_[a-zA-Z0-9]+|events\/evt_[a-zA-Z0-9]+|charges\?payment_intent=pi_[a-zA-Z0-9]+&limit=100)$/
		);
		const response = await fetch(
			`https://api.stripe.com/v1/${ resource }`,
			{
				headers: {
					Authorization: `Bearer ${ process.env.STRIPE_TEST_SECRET_KEY }`,
				},
				signal: AbortSignal.timeout( 30000 ),
			}
		);
		assert.equal(
			response.status,
			200,
			'Sandbox provider request failed.'
		);
		const body = await response.json();
		if ( Object.hasOwn( body, 'livemode' ) ) {
			assert.equal( body.livemode, false );
		}
		return body;
	}
	const browser = await chromium.launch();
	try {
		for ( const journey of inventory() ) {
			const { width, shopper, scenario } = journey;
			const before = snapshot();
			const oldIds = new Set(
				before.orders.map( ( order ) => order.id )
			);
			const context = await browser.newContext( {
				baseURL: process.env.SCREEN_BASE_URL,
				viewport: { width, height: 900 },
			} );
			try {
				const page = await context.newPage();
				let pageErrors = 0;
				page.on( 'pageerror', () => pageErrors++ );
				page.on( 'console', ( message ) => {
					if ( message.type() === 'error' ) {
						pageErrors++;
					}
				} );
				async function reflow() {
					assert.ok(
						await page
							.locator( 'main' )
							.evaluate(
								( element ) =>
									element.scrollWidth <= globalThis.innerWidth
							)
					);
				}
				async function visit( url ) {
					const response = await page.goto( url );
					assert.ok( response.ok() );
					assert.equal(
						await page.evaluate( () => globalThis.innerWidth ),
						width
					);
				}
				async function login( target, username ) {
					await target.goto( '/wp-login.php' );
					await target.locator( '#user_login' ).fill( username );
					await target
						.locator( '#user_pass' )
						.fill( process.env.SCREEN_CUSTOMER_PASSWORD );
					await target.locator( '#wp-submit' ).press( 'Enter' );
					await expect(
						target.locator( '#login_error' )
					).toHaveCount( 0 );
				}
				if ( shopper === 'customer' ) {
					await login( page, 'sandbox-buyer' );
				}
				const cartResponse = await context.request.get(
					'/?rest_route=/wc/store/v1/cart'
				);
				assert.ok( cartResponse.ok() );
				const added = await context.request.post(
					'/?rest_route=/wc/store/v1/cart/add-item',
					{
						headers: { Nonce: cartResponse.headers().nonce },
						data: { id: fixtures.product, quantity: 2 },
					}
				);
				assert.ok( added.ok() );
				await visit( fixtures.checkout );
				await page
					.locator( '#email' )
					.fill(
						shopper === 'customer'
							? 'buyer@example.test'
							: 'guest@example.test'
					);
				for ( const [ field, value ] of Object.entries( {
					first_name: 'Sandbox',
					last_name: 'Shopper',
					address_1: '10 Test Street',
					city: 'New York',
					postcode: '10001',
				} ) ) {
					await page.locator( `#shipping-${ field }` ).fill( value );
				}
				for ( const [ field, value ] of [
					[ 'country', 'US' ],
					[ 'state', 'NY' ],
				] ) {
					await page
						.locator( `#shipping-${ field }` )
						.selectOption( value );
				}
				const phone = page.locator( '#shipping-phone' );
				if ( await phone.count() ) {
					await phone.fill( '2125550100' );
				}
				const stripeChoice = page.locator( 'input[value="stripe"]' );
				if ( await stripeChoice.count() ) {
					await stripeChoice.check();
				}
				async function card( number ) {
					const frame = page.frameLocator(
						'.wc-block-checkout iframe[title="Secure payment input frame"]'
					);
					await frame
						.locator( 'input[name="number"]' )
						.fill( number );
					await frame
						.locator( 'input[name="expiry"]' )
						.fill( '12/30' );
					await frame.locator( 'input[name="cvc"]' ).fill( '123' );
				}
				async function place() {
					const submit = page.locator(
						'.wc-block-components-checkout-place-order-button'
					);
					await expect( submit ).toBeEnabled();
					await submit.focus();
					await expect( submit ).toBeFocused();
					assert.ok(
						await submit.evaluate( ( element ) => {
							const style =
								globalThis.getComputedStyle( element );
							return (
								( style.outlineStyle !== 'none' &&
									parseFloat( style.outlineWidth ) > 0 ) ||
								style.boxShadow !== 'none'
							);
						} )
					);
					await submit.press( 'Enter' );
				}
				async function challenge( cancel ) {
					const outer = page.frameLocator(
						'iframe[name="stripe-challenge-frame"]'
					);
					const button = outer
						.frameLocator( 'iframe' )
						.getByRole( 'button', {
							name: cancel ? /cancel/i : /complete/i,
						} );
					await expect( button ).toBeVisible();
					await button.press( 'Tab' );
					await button.focus();
					await button.press( 'Enter' );
				}
				const cards = {
					card: '4242424242424242',
					authentication: '4000002500003155',
					'decline-retry': '4000000000000002',
					'cancel-retry': '4000002500003155',
				};
				await card( cards[ scenario ] );
				await reflow();
				await place();
				if (
					[ 'authentication', 'cancel-retry' ].includes( scenario )
				) {
					await challenge( scenario === 'cancel-retry' );
				}
				let unsuccessful = null;
				if ( scenario.endsWith( '-retry' ) ) {
					const error = page
						.locator(
							'.wc-block-components-notice-banner.is-error'
						)
						.first();
					await expect( error ).toBeVisible();
					assert.ok( ( await error.innerText() ).trim().length > 0 );
					await reflow();
					const failed = snapshot().orders.filter(
						( order ) => ! oldIds.has( order.id )
					);
					assert.ok(
						failed.length > 0 &&
							failed.every( ( order ) => ! order.paid )
					);
					const failedIntent = await stripe(
						`payment_intents/${ failed.at( -1 ).intent }`
					);
					assert.notEqual( failedIntent.status, 'succeeded' );
					if ( scenario === 'decline-retry' ) {
						assert.equal(
							failedIntent.last_payment_error?.code,
							'card_declined'
						);
					}
					const basket = await context.request.get(
						'/?rest_route=/wc/store/v1/cart'
					);
					assert.deepEqual(
						( await basket.json() ).items.map( ( item ) => ( {
							id: item.id,
							quantity: item.quantity,
						} ) ),
						[ { id: fixtures.product, quantity: 2 } ]
					);
					await expect(
						page.locator( '#shipping-address_1' )
					).toHaveValue( '10 Test Street' );
					for ( const [ field, value ] of Object.entries( {
						first_name: 'Sandbox',
						last_name: 'Shopper',
						address_1: '10 Test Street',
						city: 'New York',
						postcode: '10001',
						country: 'US',
						state: 'NY',
					} ) ) {
						await expect(
							page.locator( `#shipping-${ field }` )
						).toHaveValue( value );
					}
					await expect( page.locator( '#email' ) ).toHaveValue(
						shopper === 'customer'
							? 'buyer@example.test'
							: 'guest@example.test'
					);
					assert.ok( ! page.url().includes( 'order-received' ) );
					assert.equal( snapshot().stock, before.stock );
					unsuccessful = {
						kind:
							scenario === 'decline-retry'
								? 'declined'
								: 'shopper-cancelled',
						unpaid: true,
						errorVisible: true,
						noSuccess: true,
						basketPreserved: true,
						detailsPreserved: true,
						providerStatus: failedIntent.status,
						intent: failedIntent.id,
						order: failed.at( -1 ).id,
					};
					await card( '4242424242424242' );
					await place();
				}
				await expect( page ).toHaveURL( /order-received/ );
				const confirmation = page.url();
				await expect
					.poll(
						() =>
							snapshot().orders.filter(
								( order ) =>
									! oldIds.has( order.id ) &&
									order.paid &&
									order.event
							).length,
						{ timeout: 240000 }
					)
					.toBe( 1 );
				const paid = snapshot();
				const newOrders = paid.orders.filter(
					( entry ) => ! oldIds.has( entry.id )
				);
				assert.equal(
					newOrders.filter( ( entry ) => entry.paid ).length,
					1
				);
				const intentIds = [
					...new Set(
						newOrders
							.map( ( entry ) => entry.intent )
							.filter( Boolean )
					),
				];
				const providerIntents = await Promise.all(
					intentIds.map( ( id ) =>
						stripe( `payment_intents/${ id }` )
					)
				);
				assert.equal(
					providerIntents.filter(
						( entry ) => entry.status === 'succeeded'
					).length,
					1
				);
				const order = paid.orders.find(
					( entry ) => ! oldIds.has( entry.id ) && entry.paid
				);
				assert.equal(
					order.customer,
					shopper === 'customer' ? paid.accounts.buyer : 0
				);
				assert.equal( order.method, 'stripe' );
				assert.deepEqual( order.items, [
					{ product: fixtures.product, quantity: 2 },
				] );
				const intent = await stripe(
					`payment_intents/${ order.intent }`
				);
				const event = await stripe( `events/${ order.event }` );
				assert.equal( event.type, 'payment_intent.succeeded' );
				assert.equal( event.data.object.id, intent.id );
				const charges = await stripe(
					`charges?payment_intent=${ order.intent }&limit=100`
				);
				assert.equal( charges.has_more, false );
				const succeeded = charges.data.filter(
					( charge ) => charge.paid && charge.captured
				);
				assert.equal( succeeded.length, 1 );
				assert.equal( succeeded[ 0 ].amount, 23000 );
				async function confirmationChecks() {
					await expect( page.locator( 'main' ) ).toContainText(
						'Sandbox physical item'
					);
					await expect( page.locator( 'main' ) ).toContainText(
						/230\.00/
					);
					await expect( page.locator( 'main' ) ).toContainText(
						String( order.id )
					);
					assert.ok(
						await page
							.locator( 'main' )
							.evaluate(
								( element ) =>
									element.scrollWidth <= globalThis.innerWidth
							)
					);
				}
				await confirmationChecks();
				await page.reload();
				await confirmationChecks();
				assert.deepEqual( snapshot(), paid );
				const reloadedCharges = await stripe(
					`charges?payment_intent=${ order.intent }&limit=100`
				);
				assert.deepEqual(
					reloadedCharges.data.map( ( charge ) => charge.id ),
					charges.data.map( ( charge ) => charge.id )
				);
				if ( shopper === 'customer' ) {
					await visit( `${ fixtures.account }&orders` );
					await page
						.getByRole( 'link', {
							name: `#${ order.id }`,
							exact: true,
						} )
						.click();
					await expect( page.locator( 'main' ) ).toContainText(
						'Sandbox physical item'
					);
				}
				const stranger = await browser.newContext( {
					baseURL: process.env.SCREEN_BASE_URL,
					viewport: { width, height: 900 },
				} );
				try {
					const target = await stranger.newPage();
					const withoutKey = new URL( confirmation );
					withoutKey.searchParams.delete( 'key' );
					await target.goto( withoutKey.href );
					await expect( target.locator( 'main' ) ).not.toContainText(
						'Sandbox physical item'
					);
					await login( target, 'sandbox-unrelated' );
					await target.goto(
						`${ fixtures.account }&view-order=${ order.id }`
					);
					await expect( target.locator( 'main' ) ).not.toContainText(
						'Sandbox physical item'
					);
				} finally {
					await stranger.close();
				}
				assert.equal( pageErrors, 0 );
				evidence.journeys.push( {
					...journey,
					payment: {
						id: intent.id,
						event: event.id,
						livemode: intent.livemode,
						status: intent.status,
						amount: intent.amount_received,
						currency: intent.currency,
						captured: succeeded[ 0 ].captured,
						successfulCharges: succeeded.length,
						signedWebhook: true,
					},
					order: {
						id: order.id,
						customer: shopper,
						paid: order.paid,
						status: order.status,
						currency: order.currency,
						subtotal: order.subtotal,
						shipping: order.shipping,
						tax: order.tax,
						total: order.total,
						quantity: 2,
						stockBefore: before.stock,
						stockAfter: paid.stock,
						reloadUnchanged: true,
					},
					checks: Object.fromEntries(
						checks.map( ( check ) => [
							check,
							shopper === 'guest' &&
							[ 'accountHistory', 'accountDetails' ].includes(
								check
							)
								? 'not applicable'
								: true,
						] )
					),
					unsuccessful,
				} );
			} finally {
				await context.close();
			}
		}
		assert.equal(
			readFileSync(
				join( process.env.SCREEN_SITE, 'wp-content/debug.log' ),
				'utf8'
			).trim(),
			''
		);
		evidence.diagnosticsClean = true;
		evidence.success = true;
		assessOrderAcceptance( evidence, process.env.WC_VERSION );
		writeFileSync(
			join( output, 'order-results.json' ),
			JSON.stringify( evidence, null, 2 ) + '\n'
		);
	} finally {
		await browser.close();
	}
}

main().catch( () => {
	process.stderr.write(
		'Sandbox order acceptance failed; raw payment details deliberately withheld.\n'
	);
	process.exitCode = 1;
} );
