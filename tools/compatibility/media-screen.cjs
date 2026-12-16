const assert = require( 'node:assert/strict' );
const { readFileSync, writeFileSync, realpathSync } = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );
const {
	expectedVisits,
	assessMediaAcceptance,
	layoutShiftScore,
	imageSelections,
	assessScreenshot,
} = require( './media-acceptance.cjs' );

async function measureResource( request, response, fault ) {
	const protocol = new URL( request.url() ).protocol;
	const local = [ 'blob:', 'data:' ].includes( protocol );
	assert.ok( local || [ 'http:', 'https:' ].includes( protocol ) );
	let bytes = 0;
	if ( ! local ) {
		const sizes = await request.sizes();
		for ( const size of [
			sizes.responseBodySize,
			sizes.responseHeadersSize,
		] ) {
			assert.ok( Number.isFinite( size ) && size >= 0 );
			bytes += size;
		}
	}
	const type =
		{
			image: 'image',
			script: 'script',
			stylesheet: 'stylesheet',
			font: 'font',
			fetch: 'data',
			xhr: 'data',
		}[ request.resourceType() ] || 'other';
	return {
		url: request.url(),
		type,
		bytes,
		local,
		failed: ! response.ok() && ! fault && response.status() !== 304,
		status: response.status(),
	};
}

function galleryImageSource( slides ) {
	const active = slides.find( ( slide ) =>
		slide.classList.contains( 'flex-active-slide' )
	);
	const selected = active || ( slides.length === 1 ? slides[ 0 ] : null );
	return selected?.querySelector( 'img' )?.currentSrc || '';
}

function galleryIsAligned( gallery ) {
	const viewport = gallery.querySelector( '.flex-viewport' );
	const active = gallery.querySelector(
		'.woocommerce-product-gallery__wrapper > .flex-active-slide'
	);
	if ( ! viewport || ! active ) {
		return false;
	}
	const frame = viewport.getBoundingClientRect();
	const slide = active.getBoundingClientRect();
	return (
		frame.width > 0 &&
		slide.width > 0 &&
		Math.abs( frame.left - slide.left ) <= 1 &&
		Math.abs( frame.width - slide.width ) <= 1
	);
}

function imageGeometry( images ) {
	return images
		.filter(
			( image ) =>
				image.currentSrc &&
				image.getBoundingClientRect().width > 0 &&
				! image.hasAttribute( 'data-screen-unreachable' )
		)
		.map( ( image ) => {
			const box = image.getBoundingClientRect();
			const slide = image.closest(
				'.woocommerce-product-gallery__image'
			);
			let role = 'content';
			if ( image.classList.contains( 'zoomImg' ) ) {
				role = 'zoom';
			} else if ( image.closest( '.flex-control-thumbs' ) ) {
				role = 'gallery-thumbnail';
			} else if ( slide ) {
				role = 'gallery-slide';
			}
			return {
				url: image.currentSrc,
				renderedWidth: box.width,
				context: {
					role,
					activeSlide: slide
						? slide.classList.contains( 'flex-active-slide' )
						: null,
					sizes: image.getAttribute( 'sizes' ),
					srcset: image.getAttribute( 'srcset' ),
					naturalWidth: image.naturalWidth,
					naturalHeight: image.naturalHeight,
					complete: image.complete,
					height: box.height,
					top: box.top,
					left: box.left,
				},
			};
		} );
}

function installObserver() {
	const state = {
		shifts: [],
		anchors: [],
		start: 0,
		initial: null,
		maxOverflow: 0,
	};
	globalThis.__mediaScreen = state;
	new PerformanceObserver( ( list ) => {
		for ( const entry of list.getEntries() ) {
			if ( ! entry.hadRecentInput ) {
				state.shifts.push( {
					time: entry.startTime,
					value: entry.value,
				} );
			}
		}
	} ).observe( { type: 'layout-shift', buffered: true } );
	function frame() {
		state.maxOverflow = Math.max(
			state.maxOverflow,
			document.documentElement.scrollWidth - globalThis.innerWidth
		);
		for ( const anchor of state.anchors ) {
			const node = document.querySelector( anchor.selector );
			if ( node ) {
				const delta = Math.abs(
					node.getBoundingClientRect().top +
						globalThis.scrollY -
						anchor.top
				);
				if ( delta > anchor.delta ) {
					anchor.delta = delta;
					anchor.peak = {
						elapsedMs: performance.now() - state.start,
						fontStatus: document.fonts.status,
						readyState: document.readyState,
						pendingImages: Array.from( document.images ).filter(
							( image ) => ! image.complete
						).length,
						galleryReady: Boolean(
							document.querySelector( '.flex-viewport' )
						),
					};
				}
			}
		}
		globalThis.requestAnimationFrame( frame );
	}
	document.addEventListener( 'DOMContentLoaded', () => {
		state.start = performance.now();
		for ( const selector of [
			'footer',
			'.woocommerce-tabs',
			'.summary',
		] ) {
			const node = document.querySelector( selector );
			if ( node ) {
				state.anchors.push( {
					name: selector,
					selector,
					top: node.getBoundingClientRect().top + globalThis.scrollY,
					delta: 0,
				} );
			}
		}
		globalThis.requestAnimationFrame( frame );
	} );
}

async function runProfile( output, profile ) {
	const { chromium, expect } = require( '@playwright/test' );
	const fixture = JSON.parse(
		readFileSync( join( output, `fixtures-${ profile }.json` ), 'utf8' )
	);
	assert.equal( fixture.count, profile );
	assert.equal( fixture.platform.revision, process.env.GITHUB_SHA );
	const evidence = {
		platform: fixture.platform,
		fixture,
		success: false,
		visits: [],
		errors: [],
	};
	const commerce = fixture.platform.woocommerce !== null;
	const browser = await chromium.launch();
	try {
		for ( const visit of expectedVisits( commerce ).filter(
			( entry ) => entry.profile === profile
		) ) {
			const context = await browser.newContext( {
				baseURL: process.env.SCREEN_BASE_URL,
				viewport: { width: visit.width, height: 900 },
				deviceScaleFactor: 1,
				serviceWorkers: 'block',
			} );
			try {
				if ( [ 'cart', 'checkout' ].includes( visit.route ) ) {
					const cart = await context.request.get(
						'/?rest_route=/wc/store/v1/cart'
					);
					assert.ok( cart.ok() );
					const added = await context.request.post(
						'/?rest_route=/wc/store/v1/cart/add-item',
						{
							headers: { Nonce: cart.headers().nonce },
							data: { id: fixture.products[ 0 ].id, quantity: 1 },
						}
					);
					assert.ok( added.ok(), await added.text() );
					assert.equal(
						( await added.json() ).items[ 0 ].id,
						fixture.products[ 0 ].id
					);
				}
				await context.addInitScript( installObserver );
				const page = await context.newPage();
				const requests = [];
				const failures = [];
				const expectedFailures = [];
				const pending = new Set();
				const inFlight = new Set();
				const documentResponses = [];
				let domContentLoaded = false;
				page.on( 'domcontentloaded', () => {
					domContentLoaded = true;
				} );
				page.on( 'response', ( response ) => {
					if ( response.request().resourceType() === 'document' ) {
						documentResponses.push( {
							url: response.url(),
							status: response.status(),
						} );
					}
				} );
				page.on( 'request', ( request ) => inFlight.add( request ) );
				function track( promise ) {
					pending.add( promise );
					promise.finally( () => pending.delete( promise ) );
				}
				page.on( 'pageerror', ( error ) =>
					evidence.errors.push(
						`${ visit.route }: ${ error.message }`
					)
				);
				page.on( 'console', ( message ) => {
					if (
						message.type() === 'error' &&
						! (
							message.location().url === fixture.faultUrl &&
							/^Failed to load resource: the server responded with a status of 404\b/.test(
								message.text()
							)
						)
					) {
						evidence.errors.push(
							`${ visit.route }: ${ message.text() }`
						);
					}
				} );
				page.on( 'requestfailed', ( request ) => {
					inFlight.delete( request );
					failures.push( {
						url: request.url(),
						error: request.failure()?.errorText,
					} );
				} );
				page.on( 'requestfinished', ( request ) =>
					track(
						( async () => {
							inFlight.delete( request );
							try {
								const response = await request.response();
								assert.ok( response );
								const fault =
									request.url() === fixture.faultUrl &&
									response.status() === 404;
								if ( fault ) {
									expectedFailures.push( {
										url: request.url(),
										status: 404,
									} );
								}
								requests.push(
									await measureResource(
										request,
										response,
										fault
									)
								);
							} catch ( error ) {
								failures.push( {
									url: request.url(),
									error: error.message,
								} );
							}
						} )()
					)
				);
				const navigationStarted = Date.now();
				let phase = 'navigation';
				let response;
				try {
					response = await page.goto( fixture.routes[ visit.route ], {
						waitUntil: 'domcontentloaded',
					} );
					assert.equal( response.status(), 200 );
					phase = 'initial-settling';
					await expect(
						page.locator( 'main' ).first()
					).toBeVisible();
					if ( [ 'cart', 'checkout' ].includes( visit.route ) ) {
						await expect(
							page
								.locator(
									visit.route === 'cart'
										? '.wc-block-cart-items__row'
										: '.wc-block-components-order-summary-item'
								)
								.first()
						).toBeVisible();
					}
					await page.waitForFunction(
						() => {
							const elapsed =
								performance.now() -
								globalThis.__mediaScreen.start;
							const visible = Array.from(
								document.images
							).filter( ( image ) => {
								const box = image.getBoundingClientRect();
								return (
									box.width > 0 &&
									box.top < globalThis.innerHeight &&
									box.bottom > 0
								);
							} );
							return (
								elapsed >= 10000 &&
								document.fonts.status === 'loaded' &&
								visible.every( ( image ) => image.complete )
							);
						},
						null,
						{ timeout: 30000 }
					);
				} catch ( error ) {
					evidence.failedVisit = {
						...visit,
						url: fixture.routes[ visit.route ],
						phase,
						elapsedMs: Date.now() - navigationStarted,
						domContentLoaded,
						documentResponses: [ ...documentResponses ],
						inFlight: [ ...inFlight ].map( ( request ) => ( {
							url: request.url(),
							type: request.resourceType(),
						} ) ),
						resources: [ ...requests ],
						unexpectedFailures: [ ...failures ],
					};
					throw error;
				}
				const initial = await page.evaluate( () => {
					const state = globalThis.__mediaScreen;
					return {
						observedMs: performance.now() - state.start,
						shifts: state.shifts,
						actualWidth: globalThis.innerWidth,
					};
				} );
				initial.cls = layoutShiftScore( initial.shifts );
				initial.initialImages = await page
					.locator( 'img' )
					.evaluateAll( imageGeometry );
				const actions = [ 'scroll' ];
				await page.evaluate( async () => {
					for (
						let position = 0;
						position < document.documentElement.scrollHeight;
						position += 600
					) {
						globalThis.scrollTo( 0, position );
						await new Promise( ( done ) =>
							setTimeout( done, 150 )
						);
					}
				} );
				await page.waitForFunction(
					() =>
						Array.from( document.images )
							.filter(
								( image ) =>
									image.getBoundingClientRect().width > 0
							)
							.every( ( image ) => image.complete ),
					null,
					{ timeout: 15000 }
				);
				if ( [ 'simple', 'variable' ].includes( visit.route ) ) {
					const thumbnails = page.locator(
						'.flex-control-thumbs img'
					);
					await expect( thumbnails ).toHaveCount( 6 );
					await thumbnails.nth( 1 ).click();
					await expect( thumbnails.nth( 1 ) ).toHaveClass(
						/flex-active/
					);
					await expect
						.poll(
							() =>
								page
									.locator( '.woocommerce-product-gallery' )
									.evaluate( galleryIsAligned ),
							{ timeout: 15000 }
						)
						.toBe( true );
					actions.push( 'gallery' );
				}
				if ( visit.route === 'variable' ) {
					await page
						.locator( 'select[name="attribute_style"]' )
						.selectOption( '2' );
					await expect(
						page.locator( 'input.variation_id' )
					).toHaveValue( /^[1-9]\d*$/ );
					await expect
						.poll( async () => {
							const source = await page
								.locator(
									'.woocommerce-product-gallery__wrapper > .woocommerce-product-gallery__image'
								)
								.evaluateAll( galleryImageSource );
							return fixture.media[ 2 ].candidates.some(
								( candidate ) => candidate.url === source
							);
						} )
						.toBe( true );
					await expect
						.poll(
							() =>
								page
									.locator( '.woocommerce-product-gallery' )
									.evaluate( galleryIsAligned ),
							{ timeout: 15000 }
						)
						.toBe( true );
					actions.push( 'variation' );
				}
				await page.evaluate( async () => {
					await Promise.all(
						Array.from( document.images )
							.filter(
								( image ) =>
									image.getBoundingClientRect().width > 0 &&
									! image.hasAttribute(
										'data-screen-unreachable'
									)
							)
							.map( ( image ) => image.decode() )
					);
					await new Promise( ( done ) =>
						globalThis.requestAnimationFrame( () =>
							globalThis.requestAnimationFrame( done )
						)
					);
				} );
				await expect
					.poll( () => inFlight.size, { timeout: 15000 } )
					.toBe( 0 );
				await Promise.all( [ ...pending ] );
				const geometry = await page.evaluate( () => ( {
					overflow: globalThis.__mediaScreen.maxOverflow,
					anchors: globalThis.__mediaScreen.anchors.map(
						( { name, delta, peak } ) => ( { name, delta, peak } )
					),
					references: Array.from( document.images )
						.flatMap( ( image ) => [
							image.currentSrc,
							image.src,
							image.getAttribute( 'data-large_image' ),
							...( image.srcset || '' )
								.split( ',' )
								.map(
									( entry ) =>
										entry.trim().split( /\s+/ )[ 0 ]
								),
						] )
						.filter( Boolean ),
				} ) );
				geometry.images = await page
					.locator( 'img' )
					.evaluateAll( imageGeometry );
				const content = await page
					.locator(
						'.wp-block-woocommerce-product-template .wp-block-post-title a, .products .woocommerce-loop-product__title'
					)
					.allTextContents();
				const faults = [];
				if ( await page.locator( '[data-screen-missing]' ).count() ) {
					await expect(
						page.locator( '[data-screen-missing] img' )
					).toHaveCount( 0 );
					faults.push( { kind: 'missing', verified: true } );
				}
				if (
					await page.locator( '[data-screen-unreachable]' ).count()
				) {
					await expect
						.poll( () => expectedFailures.length )
						.toBeGreaterThan( 0 );
					faults.push( {
						kind: 'unreachable',
						verified: true,
						url: fixture.faultUrl,
						responses: expectedFailures,
					} );
				}
				await Promise.all( [ ...pending ] );
				const inventory = fixture.media;
				const referenced = new Set(
					inventory
						.filter( ( media ) =>
							media.candidates.some( ( candidate ) =>
								geometry.references.includes( candidate.url )
							)
						)
						.map( ( media ) => media.id )
				);
				const unrelatedImages = requests
					.filter( ( request ) => request.type === 'image' )
					.filter( ( request ) => {
						const owner = inventory.find(
							( media ) =>
								media.original === request.url ||
								media.candidates.some(
									( candidate ) =>
										candidate.url === request.url
								)
						);
						return owner && ! referenced.has( owner.id );
					} )
					.map( ( request ) => request.url );
				const images = geometry.images
					.map( ( image ) => {
						const media = inventory.find( ( entry ) =>
							entry.candidates.some(
								( candidate ) => candidate.url === image.url
							)
						);
						if ( ! media ) {
							return null;
						}
						const measurement = {
							...image,
							candidates: media.candidates,
							original: media.original,
						};
						return {
							...measurement,
							unrelated: unrelatedImages.includes( image.url ),
						};
					} )
					.filter( Boolean );
				const imageDecisions = imageSelections( images );
				for ( const [ index, image ] of images.entries() ) {
					Object.assign( image, imageDecisions[ index ] );
				}
				await page.evaluate( () => globalThis.scrollTo( 0, 0 ) );
				const screenshot = `media-${ profile }-${ visit.width }-${ visit.route }.png`;
				await page.screenshot( {
					path: join( output, screenshot ),
					fullPage: true,
				} );
				await expect
					.poll( () => inFlight.size, { timeout: 15000 } )
					.toBe( 0 );
				await Promise.all( [ ...pending ] );
				evidence.visits.push( {
					...visit,
					...initial,
					status: response.status(),
					deviceScaleFactor: 1,
					settled: true,
					overflow: geometry.overflow,
					anchors: geometry.anchors,
					actions,
					images,
					unrelatedImages,
					content,
					resources: requests,
					faults,
					unexpectedFailures: failures,
					screenshot,
				} );
			} finally {
				await context.close();
			}
		}
		evidence.success = true;
	} catch ( error ) {
		evidence.errors.push( error.stack );
		throw error;
	} finally {
		writeFileSync(
			join( output, `results-${ profile }.json` ),
			JSON.stringify( evidence, null, 2 ) + '\n'
		);
		await browser.close();
	}
}

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	assert.equal(
		realpathSync( process.env.SCREEN_SITE ),
		resolve( '.cache/media-site' )
	);
	const output = process.env.SCREEN_OUTPUT;
	assert.equal( realpathSync( output ), resolve( '.cache/media-results' ) );
	if ( process.argv.includes( '--verify' ) ) {
		const commerce = process.env.WC_VERSION !== 'none';
		const results = ( commerce ? [ 100, 1000 ] : [ 0 ] ).map( ( profile ) =>
			JSON.parse(
				readFileSync(
					join( output, `results-${ profile }.json` ),
					'utf8'
				)
			)
		);
		const expected = JSON.parse(
			readFileSync( join( output, 'platform.json' ), 'utf8' )
		);
		for ( const result of results ) {
			assert.deepEqual( result.platform, expected );
			assert.equal( result.success, true );
		}
		const evidence = {
			...results[ 0 ],
			fixtures: results.map( ( result ) => result.fixture ),
			visits: results.flatMap( ( result ) => result.visits ),
			errors: results.flatMap( ( result ) => result.errors ),
		};
		const assessment = assessMediaAcceptance( evidence, expected );
		for ( const visit of evidence.visits ) {
			assessScreenshot(
				readFileSync( join( output, visit.screenshot ) ),
				visit.width
			);
		}
		writeFileSync(
			join( output, 'media-results.json' ),
			JSON.stringify( { ...evidence, assessment }, null, 2 ) + '\n'
		);
	} else {
		await runProfile( output, Number( process.env.SCREEN_MEDIA_PROFILE ) );
	}
}

module.exports = {
	measureResource,
	galleryImageSource,
	galleryIsAligned,
	imageGeometry,
	installObserver,
};

if ( require.main === module ) {
	main().catch( ( error ) => {
		process.stderr.write( error.stack + '\n' );
		process.exitCode = 1;
	} );
}
