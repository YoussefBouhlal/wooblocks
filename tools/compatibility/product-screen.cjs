const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync, realpathSync, writeFileSync } = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );
const {
	widths,
	expectedCatalog,
	assessProductAcceptance,
} = require( './product-acceptance.cjs' );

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
		readFileSync( join( output, 'product-fixtures.json' ), 'utf8' )
	);
	const perPage = fixtures.perPage;
	assert.ok( Number.isInteger( perPage ) && perPage > 0 );
	assert.ok( fixtures.products.length > perPage );
	const evidence = {
		woocommerce: fixtures.woocommerce,
		success: false,
		errors: [],
		passed: [],
		persistedReviews: [],
	};
	const browser = await chromium.launch();
	let lastReview = 0;
	function phase( name ) {
		const result = spawnSync(
			'wp',
			[
				'eval-file',
				join( __dirname, 'product-seed.php' ),
				`--path=${ process.env.SCREEN_SITE }`,
			],
			{
				encoding: 'utf8',
				env: { ...process.env, SCREEN_PRODUCT_PHASE: name },
			}
		);
		assert.equal( result.status, 0, result.stdout + result.stderr );
		return JSON.parse( result.stdout );
	}
	try {
		for ( const width of widths ) {
			const context = await browser.newContext( {
				baseURL: process.env.SCREEN_BASE_URL,
				viewport: { width, height: 900 },
			} );
			await context.tracing.start( {
				screenshots: true,
				snapshots: true,
			} );
			const page = await context.newPage();
			page.on( 'pageerror', ( error ) =>
				evidence.errors.push( `${ width }: ${ error.message }` )
			);
			page.on( 'console', ( message ) => {
				if ( message.type() === 'error' ) {
					evidence.errors.push( `${ width }: ${ message.text() }` );
				}
			} );
			function passed( scenario ) {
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
			const titles = page.locator(
				'.wp-block-woocommerce-product-template .wp-block-post-title a'
			);
			async function catalog( sorting, search = '' ) {
				const url = new URL( search ? fixtures.home : fixtures.shop );
				if ( search ) {
					url.searchParams.set( 's', search );
					url.searchParams.set( 'post_type', 'product' );
				}
				await visit( url.href );
				const control = page.locator( 'select.orderby' );
				if ( sorting !== 'menu_order' || search ) {
					await control.selectOption( sorting );
					await expect
						.poll( () =>
							new URL( page.url() ).searchParams.get( 'orderby' )
						)
						.toBe( sorting );
				}
				const expected = expectedCatalog(
					fixtures.products,
					sorting,
					search
				).map( ( product ) => product.name );
				for (
					let offset = 0;
					offset < expected.length;
					offset += perPage
				) {
					await expect( titles ).toHaveText(
						expected.slice( offset, offset + perPage )
					);
					await expect( control ).toHaveValue( sorting );
					if ( search ) {
						assert.equal(
							new URL( page.url() ).searchParams.get( 's' ),
							search
						);
						assert.equal(
							new URL( page.url() ).searchParams.get(
								'post_type'
							),
							'product'
						);
					}
					const next = page.locator(
						'.wp-block-query-pagination-next'
					);
					if ( offset + perPage < expected.length ) {
						await next.click();
					} else {
						await expect( next ).toHaveCount( 0 );
					}
				}
				await page
					.locator( '.wp-block-query-pagination-previous' )
					.click();
				const previousOffset =
					( Math.ceil( expected.length / perPage ) - 2 ) * perPage;
				await expect( titles ).toHaveText(
					expected.slice( previousOffset, previousOffset + perPage )
				);
				const numberedPage = previousOffset === 0 ? 2 : 1;
				await page
					.locator( '.wp-block-query-pagination-numbers a' )
					.filter( { hasText: new RegExp( `^${ numberedPage }$` ) } )
					.click();
				const numberedOffset = ( numberedPage - 1 ) * perPage;
				await expect( titles ).toHaveText(
					expected.slice( numberedOffset, numberedOffset + perPage )
				);
				await expect( control ).toHaveValue( sorting );
				if ( search ) {
					assert.equal(
						new URL( page.url() ).searchParams.get( 's' ),
						search
					);
					assert.equal(
						new URL( page.url() ).searchParams.get( 'post_type' ),
						'product'
					);
				}
			}
			const purchase = page.locator( 'main .single_add_to_cart_button' );
			const successNotice = page.locator(
				'.woocommerce-message, .wc-block-components-notice-banner.is-success'
			);
			const errorNotice = page.locator(
				'.woocommerce-error, .wc-block-components-notice-banner.is-error'
			);
			async function reviews( url ) {
				await visit( url );
				await page.locator( '.reviews_tab a' ).click();
				await expect( page.locator( '#reviews' ) ).toBeVisible();
			}
			async function login() {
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
			}
			async function submitReview( actor ) {
				await expect
					.poll( () => Date.now() - lastReview, {
						timeout: 65000,
						intervals: [ 1000 ],
					} )
					.toBeGreaterThan( 61000 );
				const marker = `Acceptance ${ actor } ${ width }`;
				await page.locator( '#comment' ).fill( marker );
				await page.locator( '.stars .star-5' ).click();
				if ( actor === 'guest' ) {
					await page
						.locator( '#author' )
						.fill( `Acceptance guest ${ width }` );
					await page
						.locator( '#email' )
						.fill( `guest-${ width }@example.test` );
				}
				await page.locator( '#submit' ).click();
				await expect( page.locator( '#reviews' ) ).toContainText(
					marker
				);
				await expect(
					page
						.locator(
							'#reviews .woocommerce-review__awaiting-approval, #reviews .comment-awaiting-moderation'
						)
						.last()
				).toContainText( /awaiting (?:approval|moderation)/i );
				lastReview = Date.now();
			}
			try {
				phase( 'open' );
				await visit( fixtures.shop );
				const options = await page
					.locator( 'select.orderby option' )
					.evaluateAll( ( entries ) =>
						entries.map( ( entry ) => entry.value )
					);
				assert.deepEqual( options, [
					'menu_order',
					'popularity',
					'rating',
					'date',
					'price',
					'price-desc',
				] );
				for ( const sorting of options ) {
					await catalog( sorting );
				}
				passed( 'catalog-sorting' );
				passed( 'catalog-pagination' );
				await catalog( 'price-desc', 'Acceptance' );
				const empty = new URL( fixtures.home );
				empty.searchParams.set( 's', 'NoAcceptanceMatch98765' );
				empty.searchParams.set( 'post_type', 'product' );
				await visit( empty.href );
				await expect( titles ).toHaveCount( 0 );
				await expect( page.locator( 'main' ) ).toContainText(
					'No products found'
				);
				passed( 'product-search' );
				await visit( fixtures.simple );
				await expect( purchase ).toBeEnabled();
				await visit( fixtures.cases.unavailable );
				await expect(
					page.locator( 'main .stock.out-of-stock' )
				).toContainText( /out of stock/i );
				await expect( purchase ).toHaveCount( 0 );
				passed( 'simple-stock' );
				await visit( fixtures.variable );
				const variation = page.locator(
					'select[name="attribute_availability"]'
				);
				await variation.selectOption( 'Available' );
				await expect(
					page.locator( 'input[name="variation_id"]' )
				).not.toHaveValue( '0' );
				await expect( purchase ).toBeEnabled();
				await expect(
					page.locator( '.woocommerce-variation-availability' )
				).toContainText( '3 in stock' );
				await expect(
					page.locator( 'main input.qty' )
				).toHaveAttribute( 'max', '3' );
				await expect( purchase ).not.toHaveClass( /disabled/ );
				const variationQuantity = page.locator( 'main input.qty' );
				await variationQuantity.fill( '4' );
				await purchase.click();
				assert.equal(
					await variationQuantity.evaluate(
						( input ) => input.validity.rangeOverflow
					),
					true
				);
				await variationQuantity.fill( '3' );
				await purchase.click();
				await expect( successNotice ).toContainText(
					/added to your cart/i
				);
				await variation.selectOption( 'Available' );
				await expect( purchase ).not.toHaveClass( /disabled/ );
				await variationQuantity.fill( '1' );
				await purchase.click();
				await expect( errorNotice ).toContainText(
					/stock|cannot add/i
				);
				await variation.selectOption( 'Sold out' );
				await expect( purchase ).toHaveClass(
					/wc-variation-is-unavailable/
				);
				await expect(
					page.locator( '.woocommerce-variation-availability' )
				).toContainText( /out of stock/i );
				passed( 'variable-stock' );
				await visit( fixtures.cases.managed );
				const quantity = page.locator( 'main input.qty' );
				await expect( quantity ).toHaveAttribute( 'max', '3' );
				await quantity.fill( '4' );
				await purchase.click();
				assert.equal(
					await quantity.evaluate(
						( input ) => input.validity.rangeOverflow
					),
					true
				);
				await quantity.fill( '3' );
				await purchase.click();
				await expect( successNotice ).toContainText(
					/added to your cart/i
				);
				await quantity.fill( '1' );
				await purchase.click();
				await expect( errorNotice ).toContainText(
					/stock|cannot add/i
				);
				passed( 'quantity-limits' );
				await visit( fixtures.cases.backorder );
				await expect(
					page.locator( 'main .stock.available-on-backorder' )
				).toContainText( /backorder/i );
				await expect( purchase ).toBeEnabled();
				await purchase.click();
				await expect( successNotice ).toContainText(
					/added to your cart/i
				);
				await visit( fixtures.variable );
				await variation.selectOption( 'Backorder' );
				await expect( purchase ).toBeEnabled();
				await expect( purchase ).not.toHaveClass( /disabled/ );
				await expect(
					page.locator( '.woocommerce-variation-availability' )
				).toContainText( /backorder/i );
				await purchase.click();
				await expect( successNotice ).toContainText(
					/added to your cart/i
				);
				passed( 'backorders' );
				await reviews( fixtures.simple );
				await expect(
					page.locator( '#reviews .commentlist > li' )
				).toHaveCount( 25 );
				await expect(
					page.locator( '#reviews .star-rating' ).first()
				).toHaveAttribute( 'aria-label', /Rated 1 out of 5/ );
				await expect( page.locator( '#reviews' ) ).toContainText(
					'Seeded product review 0'
				);
				passed( 'review-display' );
				await page.locator( '.stars .star-5' ).click();
				await page.locator( '#submit' ).click();
				assert.equal(
					await page
						.locator( '#comment' )
						.evaluate( ( input ) => input.validity.valueMissing ),
					true
				);
				await page
					.locator( '#comment' )
					.fill( 'Required field validation' );
				await page.locator( '#submit' ).click();
				await expect( page.locator( '#author' ) ).toBeFocused();
				await page.locator( '#author' ).fill( 'Validation guest' );
				await page.locator( '#email' ).fill( 'invalid' );
				await page.locator( '#submit' ).click();
				assert.equal(
					await page
						.locator( '#email' )
						.evaluate( ( input ) => input.validity.typeMismatch ),
					true
				);
				const missingRating = await context.request.post(
					'/wp-comments-post.php',
					{
						form: {
							comment_post_ID: fixtures.simpleId,
							comment: `Rejected rating ${ width }`,
							author: 'Rating guest',
							email: `rating-${ width }@example.test`,
							rating: '',
						},
					}
				);
				assert.ok( missingRating.status() >= 400 );
				assert.match(
					await missingRating.text(),
					/Please rate the product/
				);
				passed( 'review-validation' );
				await submitReview( 'guest' );
				passed( 'guest-review' );
				await login();
				await reviews( fixtures.nonOwner );
				await submitReview( 'customer' );
				passed( 'customer-review' );
				phase( 'verified' );
				await reviews( fixtures.nonOwner );
				await expect( page.locator( '#review_form' ) ).toHaveCount( 0 );
				await expect(
					page.locator( '.woocommerce-verification-required' )
				).toContainText( /purchased this product/i );
				const rejected = await context.request.post(
					'/wp-comments-post.php',
					{
						form: {
							comment_post_ID: fixtures.nonOwnerId,
							comment: `Rejected owner ${ width }`,
							rating: '5',
						},
					}
				);
				assert.ok( rejected.status() >= 400 );
				assert.match(
					await rejected.text(),
					/purchased this product/i
				);
				await reviews( fixtures.simple );
				await submitReview( 'owner' );
				await context.clearCookies();
				await reviews( fixtures.simple );
				await expect( page.locator( '#review_form' ) ).toHaveCount( 0 );
				await expect(
					page.locator( '.woocommerce-verification-required' )
				).toBeVisible();
				passed( 'verified-owner-review' );
			} catch ( error ) {
				await page.screenshot( {
					path: join( output, `product-failure-${ width }.png` ),
					fullPage: true,
				} );
				throw error;
			} finally {
				await context.tracing.stop( {
					path: join( output, `product-trace-${ width }.zip` ),
				} );
				await context.close();
			}
		}
		evidence.persistedReviews = phase( 'verify' ).persistedReviews;
		evidence.success = true;
		assessProductAcceptance( evidence, process.env.WC_VERSION );
	} catch ( error ) {
		evidence.success = false;
		evidence.failure = error.stack;
		throw error;
	} finally {
		writeFileSync(
			join( output, 'product-results.json' ),
			JSON.stringify( evidence, null, 2 ) + '\n'
		);
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( `${ error.stack }\n` );
	process.exitCode = 1;
} );
