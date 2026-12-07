const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const {
	appendFileSync,
	readFileSync,
	realpathSync,
	writeFileSync,
} = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );

const layouts = [ 'defaults', 'saved' ];
const phases = [ 'active', 'inactive', 'reactivated' ];
const widths = [ 1280, 390 ];
const structures = {
	plain: '',
	'post-name': '/%postname%/',
	custom: '/journal/%postname%/',
};

function assessLifecycleEvidence( evidence, configuration ) {
	assert.equal( evidence.success, true, 'Incomplete lifecycle run' );
	assert.deepEqual( evidence.errors, [], 'Unexpected browser errors' );
	assert.deepEqual( evidence.configuration, configuration );
	assert.ok( [ '11.0.0', '11.3.1' ].includes( configuration.woocommerce ) );
	assert.ok(
		[ 'commerce-first', 'theme-first' ].includes( configuration.order )
	);
	assert.ok( Object.hasOwn( structures, configuration.permalink ) );
	assert.equal( evidence.states.length, 6 );
	for ( const [ layoutIndex, layout ] of layouts.entries() ) {
		const baseline = evidence.states[ layoutIndex * 3 ].state.persistent;
		assert.equal(
			Object.keys( baseline.posts ).length,
			layout === 'saved' ? 7 : 4,
			'Missing preservation fixture records'
		);
		for ( const [ phaseIndex, phase ] of phases.entries() ) {
			const entry = evidence.states[ layoutIndex * 3 + phaseIndex ];
			assert.equal( entry.layout, layout );
			assert.equal( entry.phase, phase );
			assert.equal( entry.state.active, phase !== 'inactive' );
			assert.equal( entry.state.wordpress, '7.1.5' );
			assert.match( entry.state.php, /^8\.3\.\d+$/ );
			assert.equal(
				entry.state.woocommerce,
				phase === 'inactive' ? false : configuration.woocommerce
			);
			assert.equal(
				entry.state.persistent.options.permalink_structure,
				structures[ configuration.permalink ]
			);
			assert.deepEqual(
				entry.state.persistent,
				baseline,
				'Merchant state changed across lifecycle phases'
			);
			assert.deepEqual(
				entry.after,
				entry.state,
				'Browser journey changed persistent state or routes'
			);
		}
	}
	assert.deepEqual(
		evidence.passed,
		layouts.flatMap( ( layout ) =>
			phases.flatMap( ( phase ) =>
				widths.map( ( width ) => ( { layout, phase, width } ) )
			)
		)
	);
}

async function main() {
	const { chromium, expect } = require( '@playwright/test' );
	const baseURL = process.env.SCREEN_BASE_URL;
	assert.equal( baseURL, 'http://127.0.0.1:8088' );
	const site = process.env.SCREEN_SITE;
	assert.equal(
		realpathSync( site ),
		resolve( '.cache/woocommerce-screen' )
	);
	const output = process.env.SCREEN_OUTPUT;
	const configuration = {
		woocommerce: process.env.WC_VERSION,
		order: process.env.SCREEN_ACTIVATION_ORDER,
		permalink: process.env.SCREEN_PERMALINK,
	};
	const evidence = {
		configuration,
		states: [],
		passed: [],
		errors: [],
		success: false,
	};
	const phaseEvidence = {
		...JSON.parse(
			readFileSync( join( output, 'php-bootstrap.json' ), 'utf8' )
		),
		inactive: [],
	};
	assert.deepEqual( phaseEvidence.configuration, configuration );
	const phpLog = () =>
		readFileSync( join( site, 'wp-content/debug.log' ), 'utf8' );
	function wp( ...args ) {
		const result = spawnSync( 'wp', [ ...args, `--path=${ site }` ], {
			encoding: 'utf8',
			cwd: process.cwd(),
		} );
		appendFileSync(
			join( output, 'lifecycle-cli.log' ),
			JSON.stringify( {
				args,
				status: result.status,
				stdout: result.stdout,
				stderr: result.stderr,
			} ) + '\n'
		);
		if ( result.error ) {
			throw result.error;
		}
		assert.equal( result.status, 0, result.stderr );
		return result.stdout;
	}
	const fixture = ( action ) =>
		JSON.parse(
			wp( 'eval-file', 'tools/compatibility/lifecycle.php', action )
		);
	const browser = await chromium.launch();
	let currentContext;
	let currentPage;
	async function screen( state, layout, phase, width ) {
		currentContext = await browser.newContext( {
			baseURL,
			viewport: { width, height: 900 },
		} );
		await currentContext.tracing.start( {
			screenshots: true,
			snapshots: true,
		} );
		currentPage = await currentContext.newPage();
		const page = currentPage;
		page.on( 'pageerror', ( error ) =>
			evidence.errors.push( error.message )
		);
		page.on( 'console', ( message ) => {
			if ( message.type() === 'error' ) {
				evidence.errors.push( message.text() );
			}
		} );
		async function visit( url ) {
			const response = await page.goto( url );
			assert.ok( response.ok(), `${ url }: ${ response.status() }` );
			await expect( page.locator( 'main' ).first() ).toBeVisible();
			await expect( page ).toHaveURL( url );
		}
		await visit( `${ baseURL }/` );
		if ( layout === 'saved' ) {
			await expect(
				page.getByText( 'Lifecycle merchant text', { exact: true } )
			).toBeVisible();
			for ( const [ label, href ] of Object.entries( {
				'Merchant content': `${ baseURL }/?p=1`,
				'Merchant shop': state.routes.shop,
				'Merchant cart': state.routes.cart,
				'Authored commerce URL': `${ baseURL }/merchant-offer/`,
			} ) ) {
				await expect(
					page.getByRole( 'link', { name: label, exact: true } )
				).toHaveAttribute( 'href', href );
			}
			await page
				.getByRole( 'link', { name: 'Merchant content', exact: true } )
				.click();
			await expect( page.locator( 'main' ).first() ).toContainText(
				'Hello world!'
			);
			await visit( `${ baseURL }/` );
		}
		if ( ! state.active ) {
			await expect(
				page.locator( '.wc-block-mini-cart__button' )
			).toHaveCount( 0 );
			if ( layout === 'defaults' ) {
				await expect(
					page
						.getByRole( 'link', {
							name: 'Hello world!',
							exact: true,
						} )
						.first()
				).toBeVisible();
			} else {
				await expect(
					page.locator( '.wooblocks-shopping-unavailable' )
				).toBeVisible();
			}
			for ( const url of Object.values( state.routes ) ) {
				await visit( url );
				await expect(
					page.locator( '.wooblocks-shopping-unavailable' ).first()
				).toBeVisible();
				await expect(
					page.locator( 'main' ).first()
				).not.toContainText(
					/\[woocommerce_(?:cart|checkout|my_account)\]/
				);
				await expect(
					page.locator(
						'.wp-block-woocommerce-cart, .wp-block-woocommerce-checkout, .wc-block-mini-cart__button'
					)
				).toHaveCount( 0 );
			}
		} else {
			await expect(
				page.locator( '.wc-block-mini-cart__button' ).first()
			).toBeVisible();
			const shopLink = page
				.getByRole( 'link' )
				.and( page.locator( `a[href="${ state.routes.shop }"]` ) )
				.first();
			await expect( shopLink ).toBeVisible();
			await shopLink.click();
			await expect( page ).toHaveURL( state.catalog );
			await expect(
				page
					.getByRole( 'link', {
						name: 'Screening shirt',
						exact: true,
					} )
					.first()
			).toBeVisible();
			await visit( state.simple );
			await page
				.getByRole( 'button', { name: 'Add to cart', exact: true } )
				.last()
				.click();
			await visit( state.routes.cart );
			await expect(
				page.locator( '.wc-block-cart-items__row' ).first()
			).toContainText( 'Screening shirt' );
			const checkout = page.locator( '.wc-block-cart__submit-button' );
			await expect( checkout ).toHaveAttribute(
				'href',
				state.routes.checkout
			);
			await checkout.click();
			await expect( page ).toHaveURL( state.routes.checkout );
			await expect(
				page.locator( '.wp-block-woocommerce-checkout' ).first()
			).toBeVisible();
			await expect(
				page.getByRole( 'button', { name: /Place order/i } )
			).toBeVisible();
			await expect(
				page.locator( '.wc-block-components-order-summary' ).first()
			).toContainText( 'Screening shirt' );
			await visit( state.routes.myaccount );
			await page.locator( '#username' ).fill( 'screen-customer' );
			await page
				.locator( '#password' )
				.fill( process.env.SCREEN_CUSTOMER_PASSWORD );
			await page
				.getByRole( 'button', { name: 'Log in', exact: true } )
				.click();
			for ( const [ endpoint, url ] of Object.entries(
				state.endpoints
			) ) {
				const link = page.locator(
					`.woocommerce-MyAccount-navigation-link--${ endpoint } a`
				);
				await expect( link ).toHaveAttribute( 'href', url );
				await link.click();
				await expect( page ).toHaveURL( url );
				await expect(
					page.locator(
						`.woocommerce-MyAccount-navigation-link--${ endpoint }`
					)
				).toHaveClass( /is-active/ );
				await expect(
					page.locator( '.woocommerce-MyAccount-content' )
				).toBeVisible();
				if ( endpoint === 'edit-account' ) {
					await expect(
						page.locator( '#account_first_name' )
					).toBeVisible();
				}
			}
		}
		evidence.passed.push( { layout, phase, width } );
		await currentContext.tracing.stop( {
			path: join(
				output,
				`lifecycle-${ layout }-${ phase }-${ width }.zip`
			),
		} );
		await currentContext.close();
		currentContext = null;
		currentPage = null;
	}
	try {
		fixture( 'configure' );
		for ( const layout of layouts ) {
			if ( layout === 'saved' ) {
				fixture( 'save' );
			}
			let baseline;
			for ( const phase of phases ) {
				if ( phase === 'inactive' ) {
					wp( 'plugin', 'deactivate', 'woocommerce' );
				} else if ( phase === 'reactivated' ) {
					wp( 'plugin', 'activate', 'woocommerce' );
				}
				const state = fixture( 'inspect' );
				evidence.states.push( { layout, phase, state } );
				baseline ??= state.persistent;
				assert.deepEqual(
					state.persistent,
					baseline,
					'Merchant state changed across lifecycle phases'
				);
				assert.equal( state.active, phase !== 'inactive' );
				const interval =
					phase === 'inactive'
						? { layout, before: phpLog(), start: Date.now() }
						: null;
				for ( const width of widths ) {
					await screen( state, layout, phase, width );
				}
				const after = fixture( 'inspect' );
				evidence.states[ evidence.states.length - 1 ].after = after;
				assert.deepEqual(
					after,
					state,
					'Browser journey changed fixture state'
				);
				if ( interval ) {
					interval.after = phpLog();
					interval.end = Date.now();
					phaseEvidence.inactive.push( interval );
				}
			}
		}
		const restored = fixture( 'inspect' );
		const fixturesPath = join( output, 'fixtures.json' );
		const existing = JSON.parse( readFileSync( fixturesPath, 'utf8' ) );
		writeFileSync(
			fixturesPath,
			JSON.stringify(
				{
					...existing,
					shop: restored.routes.shop,
					cart: restored.routes.cart,
					checkout: restored.routes.checkout,
					account: restored.routes.myaccount,
					simple: restored.simple,
					variable: restored.variable,
				},
				null,
				2
			) + '\n'
		);
		wp( 'eval-file', 'tools/compatibility/lifecycle.php', 'restore' );
		evidence.success = true;
		assessLifecycleEvidence( evidence, configuration );
	} catch ( error ) {
		evidence.success = false;
		evidence.failure = error.stack;
		if ( currentPage ) {
			await currentPage.screenshot( {
				path: join( output, 'lifecycle-failure.png' ),
				fullPage: true,
			} );
		}
		throw error;
	} finally {
		writeFileSync(
			join( output, 'php-phase-evidence.json' ),
			JSON.stringify( phaseEvidence, null, 2 ) + '\n'
		);
		writeFileSync(
			join( output, 'lifecycle-results.json' ),
			JSON.stringify( evidence, null, 2 ) + '\n'
		);
		if ( currentContext ) {
			await currentContext.tracing.stop( {
				path: join( output, 'lifecycle-failure.zip' ),
			} );
		}
		await browser.close();
	}
}

module.exports = { assessLifecycleEvidence };
if ( require.main === module ) {
	main().catch( ( error ) => {
		process.stderr.write( `${ error.stack }\n` );
		process.exitCode = 1;
	} );
}
