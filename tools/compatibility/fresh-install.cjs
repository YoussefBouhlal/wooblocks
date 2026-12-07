const assert = require( 'node:assert/strict' );
const { execFileSync } = require( 'node:child_process' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { layoutInventory } = require( './editor-layouts.cjs' );

function freshRouteEntries( routes ) {
	return [ 'home', 'search', '404', 'post', 'page' ].map( ( route ) => [
		route,
		routes[ route ],
	] );
}

function assessInventory( state, inventory, versions, baseURL ) {
	assert.equal( state.wordpress, versions.wordpress );
	assert.ok( state.php.startsWith( `${ versions.php }.` ) );
	assert.equal( state.woocommerce, versions.woocommerce );
	assert.equal( state.stylesheet, 'wooblocks' );
	assert.deepEqual( state.saved, [], 'Saved layout overrides exist' );
	assert.deepEqual( state.products, [], 'Catalog was seeded' );
	assert.equal( state.front, 'posts' );
	assert.equal( state.front_id, 0 );
	assert.equal( state.blog_id, 0 );
	assert.equal( state.logo, 0 );
	assert.deepEqual(
		state.layouts,
		inventory
			.filter( ( layout ) => layout.type !== 'pattern' )
			.map( ( layout ) => ( { ...layout, source: 'theme' } ) ),
		'Incomplete or overridden shipped layouts'
	);
	assert.deepEqual( Object.keys( state.routes ).sort(), [
		'404',
		'home',
		'page',
		'post',
		'search',
	] );
	for ( const route of Object.values( state.routes ) ) {
		assert.equal( new URL( route ).origin, baseURL );
	}
}

function assessFreshEvidence( result, inventory, versions, baseURL ) {
	assert.equal( result.success, true, 'Fresh-install check did not finish' );
	assessInventory( result.before, inventory, versions, baseURL );
	assessInventory( result.after, inventory, versions, baseURL );
	assert.deepEqual( result.after, result.before, 'Fresh state changed' );
	assert.deepEqual(
		result.errors,
		[],
		'Unexpected fresh-install browser errors'
	);
	assert.deepEqual(
		result.passed,
		[ 1280, 390 ].flatMap( ( width ) =>
			[ 'home', 'search', '404', 'post', 'page' ].map( ( route ) => ( {
				width,
				route,
			} ) )
		),
		'Incomplete fresh-install browser journeys'
	);
}

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.ok(
		[ 'publishing-screen', 'woocommerce-screen' ].some(
			( directory ) =>
				process.env.SCREEN_SITE ===
				join( process.env.GITHUB_WORKSPACE, '.cache', directory )
		)
	);
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	const versions = {
		wordpress: process.env.WP_VERSION,
		php: process.env.SCREEN_PHP_SERIES,
		woocommerce: process.env.WC_VERSION || false,
	};
	const inventory = layoutInventory( join( __dirname, '../..' ) );
	const output = process.env.SCREEN_OUTPUT;
	let firstSnapshot = true;
	const snapshot = () => {
		const capture =
			firstSnapshot && process.env.SCREEN_LIFECYCLE === 'true';
		firstSnapshot = false;
		const logPath = join( process.env.SCREEN_SITE, 'wp-content/debug.log' );
		const bootstrap = capture
			? { before: readFileSync( logPath, 'utf8' ), start: Date.now() }
			: null;
		const state = JSON.parse(
			execFileSync(
				'wp',
				[
					'eval-file',
					join( __dirname, 'fresh-install.php' ),
					`--path=${ process.env.SCREEN_SITE }`,
				],
				{ encoding: 'utf8' }
			)
		);
		if ( capture ) {
			bootstrap.after = readFileSync( logPath, 'utf8' );
			bootstrap.end = Date.now();
			writeFileSync(
				join( output, 'php-bootstrap.json' ),
				JSON.stringify(
					{
						configuration: {
							woocommerce: process.env.WC_VERSION,
							order: process.env.SCREEN_ACTIVATION_ORDER,
							permalink: process.env.SCREEN_PERMALINK,
						},
						bootstrap,
					},
					null,
					2
				) + '\n'
			);
		}
		return state;
	};
	const result = { success: false, errors: [], passed: [] };
	let browser;
	let context;
	try {
		result.before = snapshot();
		assessInventory(
			result.before,
			inventory,
			versions,
			process.env.SCREEN_BASE_URL
		);
		const { chromium, expect } = require( '@playwright/test' );
		browser = await chromium.launch();
		context = await browser.newContext();
		await context.tracing.start( { screenshots: true, snapshots: true } );
		const page = await context.newPage();
		page.on( 'pageerror', ( error ) =>
			result.errors.push( error.message )
		);
		page.on( 'console', ( message ) => {
			if ( message.type() !== 'error' ) {
				return;
			}
			if (
				message.location().url === result.before.routes[ '404' ] &&
				message.text() ===
					'Failed to load resource: the server responded with a status of 404 (Not Found)'
			) {
				return;
			}
			result.errors.push( message.text() );
		} );
		await expect
			.poll(
				async () => {
					try {
						return (
							await context.request.get(
								process.env.SCREEN_BASE_URL
							)
						).status();
					} catch {
						return 0;
					}
				},
				{ timeout: 30000 }
			)
			.toBe( 200 );
		for ( const width of [ 1280, 390 ] ) {
			await page.setViewportSize( { width, height: 900 } );
			for ( const [ route, url ] of freshRouteEntries(
				result.before.routes
			) ) {
				const response = await page.goto( url );
				assert.equal(
					response.status(),
					route === '404' ? 404 : 200,
					route
				);
				await expect( page.locator( 'main' ) ).toHaveCount( 1 );
				await expect( page.locator( 'main' ) ).toBeVisible();
				assert.ok(
					( await page.locator( 'main' ).innerText() ).trim(),
					route
				);
				await expect(
					page.locator( 'header .wp-block-site-title' ).first()
				).toBeVisible();
				if ( versions.woocommerce === false ) {
					await expect(
						page.locator( '[class*="wp-block-woocommerce-"]' )
					).toHaveCount( 0 );
				}
				if ( route === 'home' ) {
					if ( versions.woocommerce === false ) {
						await expect(
							page.locator( 'main .wp-block-post-title' ).first()
						).toBeVisible();
					} else {
						await expect( page.locator( 'main' ) ).toContainText(
							'New pieces are on their way.'
						);
					}
				}
				if ( route === 'search' ) {
					await expect( page.locator( 'main' ) ).toContainText(
						/No results/i
					);
				}
				if ( route === '404' ) {
					await expect(
						page.locator( 'main input[type="search"]' )
					).toBeVisible();
				}
				await page.screenshot( {
					path: join( output, `fresh-${ route }-${ width }.png` ),
					fullPage: true,
				} );
				result.passed.push( { width, route } );
			}
		}
		result.after = snapshot();
		result.success = true;
		assessFreshEvidence(
			result,
			inventory,
			versions,
			process.env.SCREEN_BASE_URL
		);
	} catch ( error ) {
		result.success = false;
		result.error = error.message;
		throw error;
	} finally {
		writeFileSync(
			join( output, 'fresh-install-results.json' ),
			JSON.stringify( result, null, 2 ) + '\n'
		);
		if ( context ) {
			await context.tracing.stop( {
				path: join( output, 'fresh-install-trace.zip' ),
			} );
		}
		if ( browser ) {
			await browser.close();
		}
	}
}

module.exports = { freshRouteEntries, assessInventory, assessFreshEvidence };
if ( require.main === module ) {
	if ( process.argv.includes( '--verify' ) ) {
		assessFreshEvidence(
			JSON.parse(
				readFileSync(
					join(
						process.env.SCREEN_OUTPUT,
						'fresh-install-results.json'
					),
					'utf8'
				)
			),
			layoutInventory( join( __dirname, '../..' ) ),
			{
				wordpress: process.env.WP_VERSION,
				php: process.env.SCREEN_PHP_SERIES,
				woocommerce: process.env.WC_VERSION || false,
			},
			process.env.SCREEN_BASE_URL
		);
	} else {
		main().catch( ( error ) => {
			process.stderr.write( `${ error.stack }\n` );
			process.exitCode = 1;
		} );
	}
}
