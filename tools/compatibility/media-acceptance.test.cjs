const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const {
	expectedVisits,
	assessMediaAcceptance,
	layoutShiftScore,
	imageSelection,
	imageSelections,
	assessScreenshot,
} = require( './media-acceptance.cjs' );
const { spawnSync } = require( 'node:child_process' );
const { join } = require( 'node:path' );
const { assessMediaDiagnostics } = require( './media-diagnostics.cjs' );
const {
	measureResource,
	galleryImageSource,
	galleryIsAligned,
	imageGeometry,
	installObserver,
} = require( './media-screen.cjs' );

test( 'gallery replacement and reset preserve the original product frame', () => {
	const handlers = {};
	const document = { addEventListener() {} };
	const jQuery = () => ( {
		on( events, selector, callback ) {
			for ( const event of events.split( ' ' ) ) {
				handlers[ event.split( '.' )[ 0 ] ] = callback;
			}
		},
	} );
	require( 'node:vm' ).runInNewContext(
		require( 'node:fs' ).readFileSync(
			join( __dirname, '../../assets/js/gallery-motion.js' ),
			'utf8'
		),
		{
			document,
			window: { jQuery, matchMedia: () => ( { matches: false } ) },
		}
	);
	assert.equal(
		typeof handlers[ 'wc-product-gallery-before-destroy' ],
		'function'
	);
	assert.equal(
		typeof handlers[ 'wc-product-gallery-before-init' ],
		'function'
	);
	const root = ( product, marked = false, video = false ) => {
		const classes = new Set( marked ? [ 'wooblocks-gallery-layout' ] : [] );
		const values = new Map(
			marked
				? [
						[ '--wooblocks-gallery-ratio', '1' ],
						[ '--wooblocks-gallery-columns', '4' ],
						[ '--wooblocks-gallery-rows', '1' ],
					]
				: []
		);
		return {
			closest: () => product,
			classList: {
				contains: ( name ) => classes.has( name ),
				add: ( name ) => classes.add( name ),
			},
			style: {
				getPropertyValue: ( name ) => values.get( name ) || '',
				setProperty: ( name, value ) => values.set( name, value ),
			},
			querySelector: () => ( video ? {} : null ),
		};
	};
	const destroy = ( gallery ) =>
		handlers[ 'wc-product-gallery-before-destroy' ](
			{ type: 'wc-product-gallery-before-destroy' },
			gallery
		);
	const initialize = ( gallery ) =>
		handlers[ 'wc-product-gallery-before-init' ](
			{ type: 'wc-product-gallery-before-init' },
			gallery
		);
	const product = {};
	destroy( root( product, true ) );
	for ( let cycle = 0; cycle < 3; cycle++ ) {
		const replacement = root( product );
		initialize( replacement );
		assert.equal(
			replacement.classList.contains( 'wooblocks-gallery-layout' ),
			true
		);
		assert.equal(
			replacement.style.getPropertyValue( '--wooblocks-gallery-rows' ),
			'1'
		);
		assert.equal(
			replacement.style.getPropertyValue( '--wooblocks-gallery-ratio' ),
			'1'
		);
		destroy( replacement );
	}
	for ( const unchanged of [ root( {} ), root( product, false, true ) ] ) {
		initialize( unchanged );
		assert.equal(
			unchanged.classList.contains( 'wooblocks-gallery-layout' ),
			false
		);
	}
	for ( const value of [ '', '0', '-1', 'Infinity', 'invalid' ] ) {
		const isolated = {};
		const invalid = root( isolated, true );
		invalid.style.getPropertyValue = () => value;
		destroy( invalid );
		const replacement = root( isolated );
		initialize( replacement );
		assert.equal(
			replacement.classList.contains( 'wooblocks-gallery-layout' ),
			false
		);
	}
	initialize( root( null ) );
} );

test( 'framed thumbnail buttons forward deliberate clicks but not touchend to FlexSlider', () => {
	const handlers = new Map();
	const activations = [];
	const document = {
		addEventListener() {},
		createElement( tag ) {
			return {
				tag,
				attributes: {},
				listeners: {},
				setAttribute( name, value ) {
					this.attributes[ name ] = value;
				},
				append( child ) {
					this.child = child;
				},
				addEventListener( type, listener ) {
					this.listeners[ type ] = listener;
				},
			};
		},
	};
	const jQuery = ( target ) => ( {
		on: ( events, selector, callback ) =>
			handlers.set( events, { selector, callback } ),
		trigger: ( event ) => activations.push( [ target, event ] ),
	} );
	require( 'node:vm' ).runInNewContext(
		require( 'node:fs' ).readFileSync(
			join( __dirname, '../../assets/js/gallery-motion.js' ),
			'utf8'
		),
		{
			document,
			window: { jQuery, matchMedia: () => ( { matches: false } ) },
		}
	);
	const binding = handlers.get(
		'wc-product-gallery-after-init.wooblocksThumbnails'
	);
	assert.equal(
		binding?.selector,
		'.woocommerce-product-gallery.wooblocks-gallery-layout'
	);
	binding.callback( {}, { querySelector: () => null } );
	for ( const count of [ 6, 11, 6 ] ) {
		const images = Array.from( { length: count }, ( _, index ) => ( {
			alt: index ? '' : 'Product detail',
			before( button ) {
				this.button = button;
			},
		} ) );
		binding.callback(
			{},
			{ querySelector: () => ( { querySelectorAll: () => images } ) }
		);
		const last = images.at( -1 );
		assert.equal( last.button.tag, 'button' );
		assert.equal( last.button.type, 'button' );
		assert.equal( last.button.child, last );
		assert.equal( last.button.attributes[ 'aria-label' ], String( count ) );
		assert.equal( images[ 0 ].alt, 'Product detail' );
		const stopEvent = { stopPropagation: () => stops++ };
		let stops = 0;
		last.button.listeners.touchend( stopEvent );
		assert.equal( activations.length, 0 );
		last.button.listeners.click( stopEvent );
		assert.equal( stops, 2 );
		assert.deepEqual( activations.pop(), [ last, 'flexslider-click' ] );
	}
} );

test( 'comment text controls inherit the explicit line-height without fixed sizing', () => {
	const css = require( 'node:fs' ).readFileSync(
		join( __dirname, '../../assets/css/storefront.css' ),
		'utf8'
	);
	assert.match(
		css,
		/\.wp-block-post-comments-form :where\(input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\):not\(\[type="submit"\]\), textarea\)\s*\{\s*line-height:\s*inherit;\s*\}/
	);
} );

test( 'navigation and settling timeouts retain response progress before cleanup', async () => {
	for ( const [ receivedHeaders, finished, phase ] of [
		[ false, false, 'navigation' ],
		[ true, false, 'navigation' ],
		[ true, true, 'navigation' ],
		[ true, true, 'initial-settling' ],
	] ) {
		const handlers = {};
		const url = 'http://127.0.0.1:8088/?page_id=12';
		const timeout = new Error( `${ phase }: Timeout 30000ms exceeded` );
		const font = {
			url: () => 'http://127.0.0.1:8088/font.woff2',
			resourceType: () => 'font',
			failure: () => ( { errorText: 'net::ERR_ABORTED' } ),
		};
		const response = {
			request: () => request,
			url: () => url,
			status: () => 200,
			ok: () => true,
		};
		const request = {
			url: () => url,
			resourceType: () => 'document',
			failure: () => ( { errorText: 'net::ERR_ABORTED' } ),
			response: async () => response,
			sizes: async () => ( {
				responseBodySize: 100,
				responseHeadersSize: 20,
			} ),
		};
		let written;
		let contextClosed = false;
		let browserClosed = false;
		const context = {
			addInitScript: async () => {},
			newPage: async () => ( {
				on: ( event, handler ) => {
					handlers[ event ] = handler;
				},
				goto: async () => {
					handlers.request( request );
					if ( receivedHeaders ) {
						handlers.response?.( response );
					}
					if ( finished ) {
						handlers.requestfinished( request );
						await new Promise( setImmediate );
					}
					if ( phase === 'initial-settling' ) {
						handlers.domcontentloaded();
						handlers.request( font );
						return response;
					}
					throw timeout;
				},
				locator: () => ( { first: () => ( {} ) } ),
				waitForFunction: async ( predicate, argument, options ) => {
					assert.equal( options.timeout, 30000 );
					throw timeout;
				},
			} ),
			close: async () => {
				contextClosed = true;
				if ( ! finished ) {
					handlers.requestfailed( request );
				}
				if ( phase === 'initial-settling' ) {
					handlers.requestfailed( font );
				}
			},
		};
		const source = require( 'node:fs' ).readFileSync(
			join( __dirname, 'media-screen.cjs' ),
			'utf8'
		);
		const scope = {
			URL,
			module: { exports: {} },
			process: { env: { GITHUB_SHA: 'a'.repeat( 40 ) } },
			require: ( name ) => {
				if ( name === 'node:fs' ) {
					return {
						readFileSync: () =>
							JSON.stringify( {
								count: 0,
								platform: {
									revision: 'a'.repeat( 40 ),
									woocommerce: null,
								},
								routes: { index: url },
							} ),
						writeFileSync: ( path, content ) => {
							written = JSON.parse( content );
						},
					};
				}
				if ( name === '@playwright/test' ) {
					return {
						expect: () => ( { toBeVisible: async () => {} } ),
						chromium: {
							launch: async () => ( {
								newContext: async () => context,
								close: async () => {
									browserClosed = true;
								},
							} ),
						},
					};
				}
				return require( name );
			},
		};
		require( 'node:vm' ).runInNewContext(
			source + '\nmodule.exports.runProfile = runProfile;',
			scope
		);
		await assert.rejects(
			scope.module.exports.runProfile( '.', 0 ),
			( error ) => error === timeout
		);
		assert.equal( contextClosed, true );
		assert.equal( browserClosed, true );
		assert.equal( written.success, false );
		assert.deepEqual( written.visits, [] );
		assert.equal( written.failedVisit.route, 'index' );
		assert.equal( written.failedVisit.phase, phase );
		assert.equal(
			written.failedVisit.domContentLoaded,
			phase === 'initial-settling'
		);
		assert.deepEqual(
			written.failedVisit.documentResponses,
			receivedHeaders ? [ { url, status: 200 } ] : []
		);
		const expectedPending = finished ? [] : [ { url, type: 'document' } ];
		if ( phase === 'initial-settling' ) {
			expectedPending.push( { url: font.url(), type: 'font' } );
		}
		assert.deepEqual( written.failedVisit.inFlight, expectedPending );
		assert.deepEqual( written.failedVisit.unexpectedFailures, [] );
		assert.equal(
			written.failedVisit.resources.length,
			Number( finished )
		);
		assert.ok( written.failedVisit.elapsedMs >= 0 );
	}
} );

test( 'anchor evidence records peak timing without resetting its initial baseline', () => {
	let top = 100;
	let now = 0;
	let frame;
	let ready;
	const scope = {
		performance: { now: () => now },
		innerWidth: 1280,
		scrollY: 0,
		requestAnimationFrame: ( callback ) => {
			frame = callback;
		},
		PerformanceObserver: class {
			observe() {}
		},
		document: {
			documentElement: { scrollWidth: 1280 },
			fonts: { status: 'loading' },
			readyState: 'interactive',
			images: [ { complete: false } ],
			querySelector: ( selector ) =>
				selector === 'footer'
					? { getBoundingClientRect: () => ( { top } ) }
					: null,
			addEventListener: ( event, callback ) => {
				ready = callback;
			},
		},
	};
	require( 'node:vm' ).runInNewContext(
		`(${ installObserver.toString() })()`,
		scope
	);
	ready();
	top = 111;
	now = 250;
	frame();
	const anchor = scope.__mediaScreen.anchors[ 0 ];
	assert.equal( anchor.top, 100 );
	assert.equal( anchor.delta, 11 );
	assert.equal( anchor.peak.elapsedMs, 250 );
	assert.equal( anchor.peak.fontStatus, 'loading' );
	assert.equal( anchor.peak.pendingImages, 1 );
	assert.equal( anchor.peak.galleryReady, false );
	top = 105;
	now = 500;
	frame();
	assert.equal( anchor.delta, 11 );
	assert.equal( anchor.peak.elapsedMs, 250 );
} );

test( 'image geometry retains attribution without excluding inactive gallery images', () => {
	const image = ( role, active = false ) => ( {
		currentSrc: 'http://screen.test/gallery.jpg',
		naturalWidth: 1800,
		naturalHeight: 1200,
		complete: true,
		classList: { contains: ( name ) => role === name },
		getAttribute: ( name ) =>
			( { sizes: '100vw', srcset: 'gallery.jpg 1800w' } )[ name ] || null,
		hasAttribute: () => false,
		getBoundingClientRect: () => ( {
			width: 595,
			height: 397,
			top: 100,
			left: active ? 20 : -600,
		} ),
		closest: ( selector ) => {
			if ( selector === '.flex-control-thumbs' ) {
				return role === 'thumbnail' ? {} : null;
			}
			return role === 'slide'
				? { classList: { contains: () => active } }
				: null;
		},
	} );
	const measurements = imageGeometry( [
		image( 'slide' ),
		image( 'slide', true ),
		image( 'thumbnail' ),
		image( 'zoomImg' ),
		image( 'content' ),
	] );
	assert.equal( measurements.length, 5 );
	assert.deepEqual(
		measurements.map( ( entry ) => entry.context.role ),
		[
			'gallery-slide',
			'gallery-slide',
			'gallery-thumbnail',
			'zoom',
			'content',
		]
	);
	assert.equal( measurements[ 0 ].context.activeSlide, false );
	assert.equal( measurements[ 1 ].context.activeSlide, true );
	assert.equal( measurements[ 0 ].renderedWidth, 595 );
	assert.equal( measurements[ 0 ].context.naturalWidth, 1800 );
	assert.equal( measurements[ 0 ].context.sizes, '100vw' );
	assert.equal( measurements[ 0 ].context.srcset, 'gallery.jpg 1800w' );
	assert.equal( measurements[ 0 ].context.left, -600 );
	assert.equal(
		imageGeometry( [ { ...image( 'content' ), hasAttribute: () => true } ] )
			.length,
		0
	);
} );

test( 'catalog seed routes use the product archive and preserve page two', () => {
	const result = spawnSync(
		'php',
		[
			'-r',
			`
			function wc_get_page_permalink($page) { return 'http://screen.test/?page_id=5'; }
			function get_post_type_archive_link($type) { return 'http://screen.test/?post_type=' . $type; }
			function add_query_arg($key, $value, $url) {
				parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $query);
				$query[$key] = $value;
				return 'http://screen.test/?' . http_build_query($query);
			}
			$tokens = token_get_all(file_get_contents($argv[1]));
			$wooblocks_state = array('routes' => array());
			foreach ($tokens as $index => $token) {
				if (!is_array($token) || T_VARIABLE !== $token[0] || '$wooblocks_state' !== $token[1]) { continue; }
				$statement = '';
				for (; $index < count($tokens); ++$index) {
					$part = $tokens[$index];
					if (is_array($part) && in_array($part[0], array(T_WHITESPACE, T_COMMENT, T_DOC_COMMENT), true)) { continue; }
					$statement .= is_array($part) ? $part[1] : $part;
					if (';' === $part) { break; }
				}
				foreach (array('shop', 'catalog-page') as $route) {
					$prefix = '$wooblocks_state' . "['routes']['" . $route . "']=";
					if (0 === strpos($statement, $prefix)) { eval($statement); }
				}
			}
			echo json_encode($wooblocks_state['routes']);
			`,
			join( __dirname, 'media-seed.php' ),
		],
		{ encoding: 'utf8' }
	);
	assert.equal( result.status, 0, result.stdout + result.stderr );
	assert.equal( result.stderr, '' );
	assert.deepEqual( JSON.parse( result.stdout ), {
		shop: 'http://screen.test/?post_type=product',
		'catalog-page': 'http://screen.test/?post_type=product&paged=2',
	} );
} );

test( 'variation evidence reads the active gallery slide rather than the first image', () => {
	const slide = ( source, active ) => ( {
		classList: {
			contains: ( name ) => name === 'flex-active-slide' && active,
		},
		querySelector: () => ( { currentSrc: source } ),
	} );
	const parent = 'http://screen.test/parent.jpg';
	const variation = 'http://screen.test/variation.jpg';
	assert.equal(
		galleryImageSource( [
			slide( parent, false ),
			slide( variation, true ),
		] ),
		variation
	);
	assert.equal(
		galleryImageSource( [
			slide( parent, true ),
			slide( variation, false ),
		] ),
		parent
	);
	assert.equal(
		galleryImageSource( [
			slide( parent, false ),
			slide( variation, false ),
		] ),
		''
	);
	assert.equal( galleryImageSource( [ slide( parent, false ) ] ), parent );
	assert.equal( galleryImageSource( [] ), '' );
} );

test( 'gallery alignment rejects an active slide still crossing its viewport', () => {
	const viewport = { left: 20, width: 595.1875 };
	let slide = { left: 1208.9438, width: 595.1875 };
	const gallery = {
		querySelector: ( selector ) => ( {
			getBoundingClientRect: () =>
				selector === '.flex-viewport' ? viewport : slide,
		} ),
	};
	assert.equal( galleryIsAligned( gallery ), false );
	slide = { left: 20, width: 595.1875 };
	assert.equal( galleryIsAligned( gallery ), true );
	slide = { left: 21.01, width: 595.1875 };
	assert.equal( galleryIsAligned( gallery ), false );
	slide = { left: 20, width: 590 };
	assert.equal( galleryIsAligned( gallery ), false );
	slide = { left: 20, width: 0 };
	assert.equal( galleryIsAligned( gallery ), false );
	assert.equal( galleryIsAligned( { querySelector: () => null } ), false );
} );

test( 'blob resources have no HTTP transfer bytes despite browser size sentinels', async () => {
	const resource = await measureResource(
		{
			url: () => 'blob:http://screen.test/generated-script',
			resourceType: () => 'script',
			sizes: async () => ( {
				responseBodySize: -1,
				responseHeadersSize: 0,
			} ),
		},
		{ status: () => 200, ok: () => true },
		false
	);
	assert.equal( resource.bytes, 0 );
	assert.equal( resource.local, true );
	assert.equal( resource.failed, false );
	const inline = await measureResource(
		{
			url: () => 'data:text/javascript,void(0)',
			resourceType: () => 'script',
			sizes: async () => {
				throw new Error(
					'Local resources must not request HTTP sizes'
				);
			},
		},
		{ status: () => 200, ok: () => true },
		false
	);
	assert.equal( inline.bytes, 0 );
	assert.equal( inline.local, true );
} );

test( 'HTTP size components remain mandatory and nonnegative', async () => {
	const response = { status: () => 200, ok: () => true };
	const request = {
		url: () => 'https://screen.test/script.js',
		resourceType: () => 'script',
		sizes: async () => ( {
			responseBodySize: 120,
			responseHeadersSize: 40,
		} ),
	};
	const resource = await measureResource( request, response, false );
	assert.equal( resource.bytes, 160 );
	assert.equal( resource.local, false );
	const unexpected = await measureResource(
		request,
		{ status: () => 404, ok: () => false },
		false
	);
	assert.equal( unexpected.failed, true );
	for ( const field of [ 'responseBodySize', 'responseHeadersSize' ] ) {
		for ( const value of [ -1, undefined, NaN, Infinity ] ) {
			await assert.rejects( () =>
				measureResource(
					{
						...request,
						sizes: async () => ( {
							responseBodySize: 120,
							responseHeadersSize: 40,
							[ field ]: value,
						} ),
					},
					response,
					false
				)
			);
		}
	}
	await assert.rejects( () =>
		measureResource(
			{ ...request, url: () => 'file:///not-an-http-resource' },
			response,
			false
		)
	);
} );

test( 'local transfer evidence cannot disguise HTTP resources or fabricated bytes', () => {
	const evidence = fixture( false );
	const visit = evidence.visits[ 0 ];
	const local = {
		url: 'blob:http://screen.test/generated-script',
		type: 'script',
		bytes: 0,
		local: true,
		failed: false,
	};
	visit.resources.push( local );
	assessMediaAcceptance( evidence, evidence.platform );
	for ( const update of [
		{ url: 'http://screen.test/script.js' },
		{ local: false },
		{ bytes: 10 },
		{ bytes: -1 },
		{ bytes: undefined },
		{ failed: true },
	] ) {
		visit.resources[ visit.resources.length - 1 ] = { ...local, ...update };
		assert.throws( () =>
			assessMediaAcceptance( evidence, evidence.platform )
		);
	}
} );

function runFixtureHelper(
	name,
	script,
	phpArgs = [],
	source = 'media-seed.php'
) {
	const extract = `
		$screen_extract = static function ($path, $name) {
		$tokens = token_get_all(file_get_contents($path));
		$definition = ''; $record = false; $opened = false; $depth = 0;
		foreach ($tokens as $index => $token) {
			if (is_array($token) && T_FUNCTION === $token[0]) {
				$next = $index + 1;
				while (is_array($tokens[$next]) && T_WHITESPACE === $tokens[$next][0]) { ++$next; }
				$record = is_array($tokens[$next]) && $name === $tokens[$next][1];
			}
			if (!$record) { continue; }
			$definition .= is_array($token) ? $token[1] : $token;
			if ('{' === $token) { ++$depth; $opened = true; }
			if ('}' === $token) { --$depth; }
			if ($opened && 0 === $depth) { break; }
		}
		if (!$opened || 0 !== $depth) { throw new RuntimeException('Missing fixture helper'); }
		return $definition;
		};
		eval($screen_extract($argv[1], $argv[3]));
	`;
	const result = spawnSync(
		'php',
		[
			...phpArgs,
			'-r',
			extract + script,
			join( __dirname, source ),
			process.env.SCREEN_SITE || join( __dirname, '../../../../..' ),
			name,
		],
		{ encoding: 'utf8' }
	);
	assert.equal( result.status, 0, result.stdout + result.stderr );
	assert.equal( result.stderr, '' );
	assert.equal( result.stdout, 'PASS' );
}

test(
	'theme gallery thumbnails cover native desktop cells and retain WooCommerce filters',
	{
		skip: ! require( 'node:fs' ).existsSync(
			join(
				process.env.SCREEN_SITE || join( __dirname, '../../../../..' ),
				'wp-content/plugins/woocommerce/includes/wc-core-functions.php'
			)
		),
	},
	() => {
		runFixtureHelper(
			'wooblocks_setup',
			`
		define('ABSPATH', $argv[2] . '/');
		require ABSPATH . 'wp-includes/plugin.php';
		function get_template_directory() { return ''; }
		function load_theme_textdomain() {}
		function add_editor_style() {}
		function remove_theme_support() {}
		function add_theme_support($name, $args = true) { $GLOBALS['screen_support'][$name] = array($args); }
		function get_theme_support($name) { return $GLOBALS['screen_support'][$name] ?? false; }
		function is_customize_preview() { return false; }
		function wp_cache_get() { return false; }
		function wp_cache_set() { return true; }
		function absint($value) { return abs((int) $value); }
		foreach (array('wc_get_theme_support', 'wc_get_image_size') as $name) {
			eval($screen_extract(ABSPATH . 'wp-content/plugins/woocommerce/includes/wc-core-functions.php', $name));
		}
		wooblocks_setup();
		$size = wc_get_image_size('gallery_thumbnail');
		if (array('width' => 150, 'height' => 150, 'crop' => 1) !== $size) { throw new RuntimeException('Native gallery thumbnail does not cover the 148.8px desktop cell'); }
		add_filter('woocommerce_get_image_size_gallery_thumbnail', function($size) { $size['width'] = 180; return $size; });
		if (180 !== wc_get_image_size('gallery_thumbnail')['width']) { throw new RuntimeException('WooCommerce size filter was bypassed'); }
		echo 'PASS';
	`,
			[],
			'../../functions.php'
		);
		for ( const renderedWidth of [ 148.796875, 87.5 ] ) {
			assert.equal(
				imageSelection( {
					url: 'thumbnail',
					original: 'full',
					renderedWidth,
					candidates: [
						{ url: 'thumbnail', width: 150, height: 150 },
						{ url: 'full', width: 1600, height: 1600 },
					],
				} ).suitable,
				true
			);
		}
	}
);

test( 'native gallery images retain fallback sizes during slider initialization', () => {
	runFixtureHelper(
		'wooblocks_gallery_image_sizes',
		`
		define('ABSPATH', $argv[2] . '/');
		require ABSPATH . 'wp-includes/compat.php';
		require ABSPATH . 'wp-includes/plugin.php';
		require ABSPATH . 'wp-includes/formatting.php';
		require ABSPATH . 'wp-includes/kses.php';
		function get_option($name) { return 'UTF-8'; }
		eval($screen_extract(ABSPATH . 'wp-includes/functions.php', 'is_utf8_charset'));
		foreach (array('class-wp-token-map.php', 'utf8.php', 'html-api/html5-named-character-references.php', 'html-api/class-wp-html-attribute-token.php', 'html-api/class-wp-html-text-replacement.php', 'html-api/class-wp-html-span.php', 'html-api/class-wp-html-decoder.php', 'html-api/class-wp-html-tag-processor.php') as $file) {
			if (is_file(ABSPATH . 'wp-includes/' . $file)) { require_once ABSPATH . 'wp-includes/' . $file; }
		}
		$source = file_get_contents($argv[1]);
		eval($screen_extract($argv[1], 'wooblocks_gallery_image_attributes'));
		foreach (array('woocommerce_gallery_image_html_attachment_image_params' => 'wooblocks_gallery_image_attributes', 'woocommerce_single_product_image_thumbnail_html' => 'wooblocks_gallery_image_sizes', 'wp_content_img_tag' => 'wooblocks_gallery_image_sizes') as $hook => $callback) {
			if (!preg_match("/^add_filter\\\\( '$hook', '$callback'[^\\\\n]+/m", $source, $registration)) { throw new RuntimeException('Gallery hook missing: ' . $hook); }
			eval($registration[0]);
		}
		$attributes = apply_filters('woocommerce_gallery_image_html_attachment_image_params', array('class' => 'wp-post-image', 'data-src' => 'full.png'));
		if ('wp-post-image wooblocks-gallery-image' !== $attributes['class'] || 'full.png' !== $attributes['data-src']) { throw new RuntimeException('Gallery attributes were not preserved'); }
		$html = '<div class="woocommerce-product-gallery__image" data-thumb-srcset="thumb.png 150w" data-thumb-sizes="150px"><a href="full.png"><img loading="lazy" width="600" height="400" src="single.png" srcset="single.png 600w, full.png 1800w" sizes="auto, (max-width: 600px) 100vw, 600px" data-large_image="full.png" alt="Landscape"></a></div>';
		$html = str_replace('<img ', '<img class="' . $attributes['class'] . '" ', $html);
		$filtered = apply_filters('woocommerce_single_product_image_thumbnail_html', $html, 12);
		$processor = new WP_HTML_Tag_Processor($filtered);
		$processor->next_tag('IMG');
		if ('(max-width: 600px) 100vw, 600px' !== $processor->get_attribute('sizes')) { throw new RuntimeException('Transient automatic gallery sizing remains'); }
		foreach (array('loading' => 'lazy', 'width' => '600', 'height' => '400', 'src' => 'single.png', 'srcset' => 'single.png 600w, full.png 1800w', 'data-large_image' => 'full.png', 'alt' => 'Landscape') as $attribute => $value) {
			if ($value !== $processor->get_attribute($attribute)) { throw new RuntimeException('Gallery attribute changed: ' . $attribute); }
		}
		$processor = new WP_HTML_Tag_Processor($filtered);
		$processor->next_tag('DIV');
		if ('thumb.png 150w' !== $processor->get_attribute('data-thumb-srcset') || '150px' !== $processor->get_attribute('data-thumb-sizes')) { throw new RuntimeException('Thumbnail metadata changed'); }
		if ($filtered !== apply_filters('woocommerce_single_product_image_thumbnail_html', $filtered, 12)) { throw new RuntimeException('Gallery filtering is not idempotent'); }
		foreach (array('wp_sizes_attribute_includes_valid_auto', 'wp_img_tag_add_auto_sizes') as $name) {
			eval($screen_extract(ABSPATH . 'wp-includes/media.php', $name));
		}
		$final = apply_filters('wp_content_img_tag', wp_img_tag_add_auto_sizes($filtered), 'template', 12);
		$processor = new WP_HTML_Tag_Processor($final);
		$processor->next_tag('IMG');
		if ('(max-width: 600px) 100vw, 600px' !== $processor->get_attribute('sizes')) { throw new RuntimeException('Final template image processing restored automatic gallery sizing'); }
		$editorial = str_replace('wooblocks-gallery-image', 'editorial-image', $html);
		if ($editorial !== apply_filters('wp_content_img_tag', $editorial, 'template', 12)) { throw new RuntimeException('Final image filter changed editorial sizing'); }
		foreach (array($editorial, str_replace('auto, ', '', $html), str_replace('auto, (max-width: 600px) 100vw, 600px', 'auto', $html), str_replace('loading="lazy"', 'loading="eager"', $html), '<div class="woocommerce-product-gallery__image"></div>') as $unchanged) {
			if ($unchanged !== apply_filters('woocommerce_single_product_image_thumbnail_html', $unchanged, 12)) { throw new RuntimeException('Unrelated or unsupported markup changed'); }
		}
		$custom = str_replace('auto, (max-width: 600px) 100vw, 600px', 'AUTO , (max-width: 450px) 100vw, 450px', $html);
		$processor = new WP_HTML_Tag_Processor(apply_filters('woocommerce_single_product_image_thumbnail_html', $custom, 12));
		$processor->next_tag('IMG');
		if ('(max-width: 450px) 100vw, 450px' !== $processor->get_attribute('sizes')) { throw new RuntimeException('Custom fallback sizes were not preserved'); }
		eval($screen_extract($argv[1], 'wooblocks_gallery_layout'));
		function get_theme_support($name) { return true; }
		if (!preg_match("/^add_filter\\\\( 'render_block_woocommerce\\/legacy-template', 'wooblocks_gallery_layout'[^\\\\n]+/m", $source, $registration)) { throw new RuntimeException('Gallery layout hook missing'); }
		eval($registration[0]);
		$block = array('attrs' => array('template' => 'single-product'));
		$gallery = '<div class="woocommerce-product-gallery woocommerce-product-gallery--columns-4" style="opacity: 0;">' . str_repeat($html, 6) . '</div>';
		$layout = apply_filters('render_block_woocommerce/legacy-template', $gallery, $block);
		$processor = new WP_HTML_Tag_Processor($layout);
		$processor->next_tag('DIV');
		if (!$processor->has_class('wooblocks-gallery-layout')) { throw new RuntimeException('Gallery layout marker missing'); }
		$style = $processor->get_attribute('style');
		foreach (array('opacity: 0;', '--wooblocks-gallery-ratio: 1.500000', '--wooblocks-gallery-columns: 4', '--wooblocks-gallery-rows: 1;') as $expected) {
			if (false === strpos($style, $expected)) { throw new RuntimeException('Gallery layout metadata missing: ' . $expected); }
		}
		if (6 !== substr_count($layout, 'data-thumb-srcset="thumb.png 150w"') || $layout !== apply_filters('render_block_woocommerce/legacy-template', $layout, $block)) { throw new RuntimeException('Gallery markup changed or layout is not idempotent'); }
		foreach (array(str_replace('columns-4', 'columns-0', $gallery), str_replace('width="600"', 'width="0"', $gallery), str_replace(str_repeat($html, 6), $html, $gallery), str_replace('class="woocommerce-product-gallery__image"', 'class="woocommerce-product-gallery__image woocommerce-product-gallery__video"', $gallery), $gallery . $gallery) as $unchanged) {
			if ($unchanged !== apply_filters('render_block_woocommerce/legacy-template', $unchanged, $block)) { throw new RuntimeException('Unsupported gallery layout changed'); }
		}
		if ($gallery !== apply_filters('render_block_woocommerce/legacy-template', $gallery, array('attrs' => array('template' => 'archive-product')))) { throw new RuntimeException('Non-product template changed'); }
		$disable = static function() { return false; };
		add_filter('woocommerce_single_product_flexslider_enabled', $disable);
		if ($gallery !== apply_filters('render_block_woocommerce/legacy-template', $gallery, $block)) { throw new RuntimeException('Disabled native slider received layout changes'); }
		remove_filter('woocommerce_single_product_flexslider_enabled', $disable);
		$custom_options = static function($options) { return $options; };
		add_filter('woocommerce_single_product_carousel_options', $custom_options);
		if ($gallery !== apply_filters('render_block_woocommerce/legacy-template', $gallery, $block)) { throw new RuntimeException('Customized native carousel received layout changes'); }
		remove_filter('woocommerce_single_product_carousel_options', $custom_options);
		$seven = str_replace('columns-4', 'columns-3', str_replace(str_repeat($html, 6), str_repeat($html, 7), $gallery));
		$processor = new WP_HTML_Tag_Processor(apply_filters('render_block_woocommerce/legacy-template', $seven, $block));
		$processor->next_tag('DIV');
		if (false === strpos($processor->get_attribute('style'), '--wooblocks-gallery-rows: 1;')) { throw new RuntimeException('Thumbnail reservation exceeds one row'); }
		echo 'PASS';
	`,
		[],
		'../../functions.php'
	);
} );

test( 'fixture Cover assignment round trips through the real WordPress parser', () => {
	runFixtureHelper(
		'wooblocks_media_populate_covers',
		`
		require $argv[2] . '/wp-includes/compat.php';
		require $argv[2] . '/wp-includes/plugin.php';
		require $argv[2] . '/wp-includes/class-wp-block-parser.php';
		require $argv[2] . '/wp-includes/blocks.php';
		function wp_json_encode($value, $flags = 0, $depth = 512) { return json_encode($value, $flags, $depth); }
		function wp_get_attachment_url($id) { return 'http://screen.test/editorial.jpg'; }
		function wp_get_attachment_image($id, $size, $icon, $attributes) { return '<img class="wp-block-cover__image-background" src="http://screen.test/editorial.jpg" width="1800" height="1200" alt="" />'; }
		$source = '<!-- wp:group --><div class="wp-block-group"><!-- wp:cover {"minHeight":320} --><div class="wp-block-cover" style="min-height:320px"><span class="wp-block-cover__background"></span><div class="wp-block-cover__inner-container"><!-- wp:paragraph --><p>Preserved copy</p><!-- /wp:paragraph --></div></div><!-- /wp:cover --></div><!-- /wp:group -->';
		$blocks = wooblocks_media_populate_covers(parse_blocks($source), array('id' => 7));
		$result = serialize_blocks($blocks);
		$parsed = parse_blocks($result);
		$cover = $parsed[0]['innerBlocks'][0];
		if (7 !== $cover['attrs']['id'] || 320 !== $cover['attrs']['minHeight'] || false === strpos($result, 'Preserved copy') || 1 !== substr_count($result, '<img') || false === strpos($result, 'min-height:320px')) { throw new RuntimeException('Cover layout or serialization changed'); }
		if ($result !== serialize_blocks(wooblocks_media_populate_covers($parsed, array('id' => 9)))) { throw new RuntimeException('Existing merchant image overwritten'); }
		echo 'PASS';
	`,
		[ '-d', 'disable_functions=str_starts_with' ]
	);
} );

test( 'unreachable image fixture selects a core 404 with plain permalinks', () => {
	const result = spawnSync(
		'php',
		[
			'-r',
			`
			require $argv[2] . '/wp-includes/compat.php';
			require $argv[2] . '/wp-includes/plugin.php';
			require $argv[2] . '/wp-includes/class-wp.php';
			require $argv[2] . '/wp-includes/class-wp-query.php';
			require $argv[2] . '/wp-includes/class-wp-tax-query.php';
			require $argv[2] . '/wp-includes/query.php';
			function wp_upload_dir() { return array('baseurl' => 'http://screen.test/wp-content/uploads'); }
			function trailingslashit($value) { return rtrim($value, '/') . '/'; }
			function esc_url($value) { return $value; }
			function wp_get_attachment_image($id, $size) { return ''; }
			function get_post_types() { return array(); }
			function get_taxonomies() { return array(); }
			function is_admin() { return false; }
			function wp_is_serving_rest_request() { return false; }
			function wp_resolve_numeric_slug_conflicts($vars) { return $vars; }
			function absint($value) { return abs((int) $value); }
			function wp_parse_args($args) { return $args; }
			function get_option($name) { return array('show_on_front' => 'page', 'page_on_front' => 14, 'page_for_posts' => 13)[$name] ?? 0; }
			$tokens = array_values(array_filter(token_get_all(file_get_contents($argv[1])), function($token) {
				return !is_array($token) || !in_array($token[0], array(T_WHITESPACE, T_COMMENT, T_DOC_COMMENT), true);
			}));
			$assignment = '';
			foreach ($tokens as $index => $token) {
				if (is_array($token) && T_VARIABLE === $token[0] && '$wooblocks_fault_url' === $token[1] && '=' === $tokens[$index + 1]) {
					for (; $index < count($tokens); ++$index) {
						$assignment .= is_array($tokens[$index]) ? $tokens[$index][1] : $tokens[$index];
						if (';' === $tokens[$index]) { break; }
					}
					break;
				}
			}
			if ('' === $assignment) { throw new RuntimeException('Missing fixture URL assignment'); }
			eval($assignment);
			$wooblocks_missing_id = 7;
			$markup_assignment = '';
			foreach ($tokens as $index => $token) {
				if (is_array($token) && T_VARIABLE === $token[0] && '$wooblocks_fault_html' === $token[1] && '=' === $tokens[$index + 1]) {
					for (; $index < count($tokens); ++$index) {
						$markup_assignment .= is_array($tokens[$index]) ? $tokens[$index][1] : $tokens[$index];
						if (';' === $tokens[$index]) { break; }
					}
					break;
				}
			}
			if ('' === $markup_assignment) { throw new RuntimeException('Missing fault markup assignment'); }
			eval($markup_assignment);
			foreach (array('width="1600"', 'height="1200"', 'display:block', 'width:100%', 'max-width:1600px', 'height:auto', 'aspect-ratio:4/3') as $required) {
				if (false === strpos($wooblocks_fault_html, $required)) { throw new RuntimeException('Fault image does not reserve responsive geometry: ' . $required); }
			}
			$wp_rewrite = new class { function wp_rewrite_rules() { return array(); } };
			$_GET = array();
			$_POST = array();
			parse_str(parse_url($wooblocks_fault_url, PHP_URL_QUERY) ?? '', $_GET);
			$_SERVER['REQUEST_URI'] = parse_url($wooblocks_fault_url, PHP_URL_PATH) . '?' . (parse_url($wooblocks_fault_url, PHP_URL_QUERY) ?? '');
			$wp = new WP();
			$wp->parse_request();
			$wp_query = new WP_Query();
			$wp_query->query = $wp->query_vars;
			$wp_query->query_vars = $wp->query_vars;
			$wp_query->parse_query();
			if (!$wp_query->is_404() || $wp_query->is_page()) { throw new RuntimeException('Unreachable image selected the front page instead of a 404'); }
			echo 'PASS';
			`,
			join( __dirname, 'media-seed.php' ),
			process.env.SCREEN_SITE || join( __dirname, '../../../../..' ),
		],
		{ encoding: 'utf8' }
	);
	assert.equal( result.status, 0, result.stdout + result.stderr );
	assert.equal( result.stderr, '' );
	assert.equal( result.stdout, 'PASS' );
} );

test( 'fixture rasters have exact dimensions, formats, and real transparency in memory', () => {
	runFixtureHelper(
		'wooblocks_media_attachment',
		`
		function wp_upload_bits($name, $deprecated, $bytes) { $GLOBALS['fixture_bytes'] = $bytes; return array('file' => '/memory/' . $name, 'error' => false); }
		function wp_insert_attachment($post, $file, $parent, $error) { return 7; }
		function is_wp_error($value) { return false; }
		function wp_generate_attachment_metadata($id, $file) { $size = getimagesizefromstring($GLOBALS['fixture_bytes']); return array('width' => $size[0], 'height' => $size[1], 'sizes' => array()); }
		function wp_update_attachment_metadata($id, $meta) {}
		function update_post_meta($id, $name, $value) {}
		function trailingslashit($value) { return rtrim($value, '/') . '/'; }
		function wp_get_attachment_url($id) { return 'http://screen.test/fixture.jpg'; }
		function wp_get_original_image_url($id) { return wp_get_attachment_url($id); }
		function get_attached_file($id) { return '/memory/fixture.jpg'; }
		function wp_filesize($file) { return strlen($GLOBALS['fixture_bytes']); }
		foreach (array(array(1600,1600), array(1200,1800), array(1800,1200), array(320,240), array(3200,2400), array(900,1200)) as $variant => $expected) {
			$entry = wooblocks_media_attachment('fixture-' . $variant, $variant);
			$size = getimagesizefromstring($GLOBALS['fixture_bytes']);
			if ($size[0] !== $expected[0] || $size[1] !== $expected[1] || $size[2] !== (5 === $variant ? IMAGETYPE_PNG : IMAGETYPE_JPEG) || $entry['originalBytes'] <= 0) { throw new RuntimeException('Wrong raster geometry or format'); }
			if (5 === $variant) {
				$image = imagecreatefromstring($GLOBALS['fixture_bytes']);
				if (((imagecolorat($image, 0, 0) >> 24) & 127) < 90) { throw new RuntimeException('Transparency lost'); }
			}
		}
		echo 'PASS';
	`
	);
} );

test( 'requires all diagnostic phases and never inherits older commerce exceptions', () => {
	const clean = {
		before: '',
		after: '',
		final: '',
		setup: '',
		screen: '',
		server: 'Server started',
	};
	assert.equal( assessMediaDiagnostics( clean ).success, true );
	for ( const phase of Object.keys( clean ) ) {
		assert.throws( () =>
			assessMediaDiagnostics( { ...clean, [ phase ]: undefined } )
		);
		assert.throws( () =>
			assessMediaDiagnostics( {
				...clean,
				[ phase ]:
					phase === 'server'
						? 'PHP Deprecated: unexpected notice'
						: 'Unexpected notice',
			} )
		);
	}
} );

test( 'diagnostic failure messages never embed raw log contents', () => {
	const logs = {
		before: '',
		after: '',
		final: '',
		setup: '',
		screen: '',
		server: '',
	};
	for ( const phase of [ 'setup', 'server' ] ) {
		assert.throws(
			() =>
				assessMediaDiagnostics( {
					...logs,
					[ phase ]: 'PHP Warning: secret-value',
				} ),
			( error ) => ! error.message.includes( 'secret-value' )
		);
	}
} );

test( 'media fixture rejects ordinary execution before mutation', () => {
	const result = spawnSync(
		'php',
		[
			'-r',
			'try { require $argv[1]; exit(9); } catch (RuntimeException $error) { echo $error->getMessage(); }',
			join( __dirname, 'media-seed.php' ),
		],
		{ encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: 'false' } }
	);
	assert.equal( result.status, 0, result.stderr );
	assert.equal(
		result.stdout,
		'Only run in the disposable screening installation.'
	);
} );

test( 'screenshot evidence requires real PNG data with the correct dimensions', () => {
	const png = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=',
		'base64'
	);
	assessScreenshot( png, 1, 1 );
	assert.throws( () => assessScreenshot( png, 1280 ) );
	assert.throws( () => assessScreenshot( Buffer.alloc( 0 ), 1, 1 ) );
	assert.throws( () => assessScreenshot( png.subarray( 0, 30 ), 1, 1 ) );
} );

function fixture( commerce = true ) {
	const platform = {
		revision: 'a'.repeat( 40 ),
		wordpress: '7.1.5',
		php: '8.3.37',
		woocommerce: commerce ? '11.0.2' : null,
	};
	const fixtures = ( commerce ? [ 100, 1000 ] : [ 0 ] ).map( ( count ) => ( {
		platform,
		count,
		schema: 1,
		synthetic: true,
		products: Array.from( { length: count }, ( unused, index ) => ( {
			id: index + 1,
			image: index + 7,
			variable: index % 5 === 4,
			variations: index === 4 ? 20 : Number( index % 5 === 4 ) * 4,
		} ) ),
		media: Array.from( { length: count + 6 }, ( unused, index ) => ( {
			id: index + 1,
			original: `http://screen.test/${ index }.jpg`,
			originalWidth: 1600,
			originalHeight: 1200,
			originalBytes: 1000,
			candidates: [
				{
					url: `http://screen.test/${ index }.jpg`,
					width: 1600,
					height: 1200,
					bytes: 1000,
				},
			],
		} ) ),
	} ) );
	return {
		platform,
		success: true,
		errors: [],
		fixture: {
			schema: 1,
			synthetic: true,
			profiles: commerce ? [ 100, 1000 ] : [ 0 ],
		},
		fixtures,
		visits: expectedVisits( commerce ).map( ( visit ) => ( {
			...visit,
			status: 200,
			actualWidth: visit.width,
			deviceScaleFactor: 1,
			observedMs: 10000,
			settled: true,
			cls: 0.1,
			shifts: [ { time: 100, value: 0.1 } ],
			overflow: 1,
			anchors: [ { name: 'following content', delta: 2 } ],
			actions: [
				'scroll',
				...( [ 'simple', 'variable' ].includes( visit.route )
					? [ 'gallery' ]
					: [] ),
				...( visit.route === 'variable' ? [ 'variation' ] : [] ),
			],
			images: [
				{
					url: 'http://screen.test/fixture.jpg',
					original: 'http://screen.test/original.jpg',
					candidates: [
						{
							url: 'http://screen.test/fixture.jpg',
							width: 320,
							height: 240,
						},
					],
					unrelated: false,
					originalAvoidable: false,
					suitable: true,
					renderedWidth: 300,
					selectedWidth: 320,
				},
			],
			resources: [
				{
					url: 'http://screen.test/',
					type: 'other',
					bytes: 100000,
					failed: false,
				},
				{
					url: 'http://screen.test/fixture.jpg',
					type: 'image',
					bytes: 1000,
					failed: false,
				},
			],
			faults: [
				{ kind: 'missing', verified: true },
				{ kind: 'unreachable', verified: true },
			],
			content: [
				visit.route === 'catalog-page'
					? 'Media item 0016'
					: 'Media item 0000',
			],
			unexpectedFailures: [],
			unrelatedImages: [],
			screenshot: `media-${ visit.profile }-${ visit.width }-${ visit.route }.png`,
		} ) ),
	};
}

test( 'catalog page two cannot repeat products from the first page', () => {
	for ( const partial of [ false, true ] ) {
		const evidence = fixture();
		for ( const visit of evidence.visits ) {
			if ( visit.route === 'catalog-page' ) {
				visit.content = partial
					? [ 'Media item 0016', 'Media item 0000' ]
					: [ 'Media item 0000' ];
			}
		}
		assert.throws(
			() => assessMediaAcceptance( evidence, evidence.platform ),
			/Page two repeats first-page products/
		);
	}
} );

test( 'accepts complete commerce and publishing evidence at exact limits', () => {
	for ( const commerce of [ true, false ] ) {
		const evidence = fixture( commerce );
		assert.equal(
			assessMediaAcceptance( evidence, evidence.platform ).success,
			true
		);
	}
} );

for ( const [ name, mutate ] of Object.entries( {
	'missing visit': ( evidence ) => evidence.visits.pop(),
	'duplicate visit': ( evidence ) =>
		evidence.visits.push( evidence.visits[ 0 ] ),
	'nonfinite CLS': ( evidence ) => {
		evidence.visits[ 0 ].cls = NaN;
	},
	'absent bytes': ( evidence ) => {
		delete evidence.visits[ 0 ].resources[ 0 ].bytes;
	},
	'CLS excess': ( evidence ) => {
		evidence.visits[ 0 ].cls = 0.10001;
	},
	overflow: ( evidence ) => {
		evidence.visits[ 0 ].overflow = 1.01;
	},
	'anchor shift': ( evidence ) => {
		evidence.visits[ 0 ].anchors[ 0 ].delta = 2.01;
	},
	'short observation': ( evidence ) => {
		evidence.visits[ 0 ].observedMs = 9999;
	},
	'unsettled images': ( evidence ) => {
		evidence.visits[ 0 ].settled = false;
	},
	'wrong viewport': ( evidence ) => {
		evidence.visits[ 0 ].actualWidth = 800;
	},
	'mismatched listing content': ( evidence ) => {
		evidence.visits.find(
			( visit ) => visit.profile === 1000 && visit.route === 'shop'
		).content = [ 'A different product' ];
	},
	'missing stress-profile faults': ( evidence ) => {
		for ( const visit of evidence.visits.filter(
			( entry ) => entry.profile === 1000
		) ) {
			visit.faults = [];
		}
	},
	'no image evidence': ( evidence ) => {
		evidence.visits[ 0 ].images = [];
	},
	'fabricated CLS': ( evidence ) => {
		evidence.visits[ 0 ].shifts = [];
	},
	'fabricated selected width': ( evidence ) => {
		evidence.visits[ 0 ].images[ 0 ].selectedWidth = 1600;
	},
	'missing inventory': ( evidence ) => {
		evidence.fixtures.pop();
	},
	'duplicate parent image': ( evidence ) => {
		evidence.fixtures[ 0 ].products[ 1 ].image =
			evidence.fixtures[ 0 ].products[ 0 ].image;
	},
	'incorrect product ratio': ( evidence ) => {
		evidence.fixtures[ 0 ].products[ 0 ].variable = true;
	},
	'unrelated fetched image': ( evidence ) => {
		evidence.visits[ 0 ].unrelatedImages.push( 'unexpected.jpg' );
	},
	'unrelated image': ( evidence ) => {
		evidence.visits[ 0 ].images[ 0 ].unrelated = true;
	},
	'original download': ( evidence ) => {
		evidence.visits[ 0 ].images[ 0 ].originalAvoidable = true;
	},
	'missing gallery': ( evidence ) => {
		evidence.visits
			.find( ( visit ) => visit.route === 'simple' )
			.actions.pop();
	},
	'missing fault': ( evidence ) => {
		for ( const visit of evidence.visits ) {
			visit.faults = [];
		}
	},
	'failed request': ( evidence ) => {
		evidence.visits[ 0 ].resources[ 0 ].failed = true;
	},
	'browser error': ( evidence ) => evidence.errors.push( 'Unexpected error' ),
} ) ) {
	test( `rejects ${ name }`, () => {
		const evidence = fixture();
		mutate( evidence );
		assert.throws( () =>
			assessMediaAcceptance( evidence, evidence.platform )
		);
	} );
}

test( 'requires independently supplied revision and exact platform', () => {
	const evidence = fixture();
	assert.throws( () =>
		assessMediaAcceptance( evidence, {
			...evidence.platform,
			revision: 'b'.repeat( 40 ),
		} )
	);
	assert.throws( () =>
		assessMediaAcceptance( evidence, {
			...evidence.platform,
			revision: '',
		} )
	);
} );

test( 'enforces byte and request growth boundaries', () => {
	for ( const [ bytes, extra, passes ] of [
		[ 132768, 2, true ],
		[ 132769, 0, false ],
		[ 100000, 3, false ],
	] ) {
		const evidence = fixture();
		const visit = evidence.visits.find(
			( entry ) => entry.profile === 1000
		);
		visit.resources[ 0 ].bytes = bytes;
		for ( let index = 0; index < extra; index++ ) {
			visit.resources.push( {
				url: `http://screen.test/${ index }`,
				type: 'data',
				bytes: 0,
				failed: false,
			} );
		}
		if ( passes ) {
			assert.equal(
				assessMediaAcceptance( evidence, evidence.platform ).success,
				true
			);
		} else {
			assert.throws( () =>
				assessMediaAcceptance( evidence, evidence.platform )
			);
		}
	}
} );

test( 'CLS uses the maximum session window, including exact boundaries', () => {
	assert.equal(
		layoutShiftScore( [
			{ time: 100, value: 0.05 },
			{ time: 500, value: 0.04 },
			{ time: 1500, value: 0.08 },
		] ),
		0.09
	);
	assert.equal(
		layoutShiftScore(
			Array.from( { length: 7 }, ( unused, index ) => ( {
				time: index * 900,
				value: 0.01,
			} ) )
		),
		0.060000000000000005
	);
	assert.throws( () =>
		layoutShiftScore( [
			{ time: 2, value: 0.1 },
			{ time: 1, value: 0.1 },
		] )
	);
} );

test( 'shared content sources require an independently suitable displayed use', () => {
	const candidates = [ 768, 1024, 1536, 1600 ].map( ( width ) => ( {
		url: `http://screen.test/shared-${ width }.jpg`,
		width,
		height: width,
	} ) );
	const body = {
		url: candidates[ 2 ].url,
		original: candidates[ 3 ].url,
		renderedWidth: 760,
		context: { role: 'content', height: 760 },
		candidates,
	};
	const featured = { ...body, renderedWidth: 1240 };
	assert.equal( imageSelection( body ).suitable, false );
	assert.deepEqual(
		imageSelections( [ featured, body ] ).map(
			( decision ) => decision.suitable
		),
		[ true, true ]
	);
	for ( const peer of [
		{ ...featured, url: candidates[ 1 ].url },
		{ ...featured, renderedWidth: 760 },
		{ ...featured, renderedWidth: 500 },
		{ ...featured, context: { role: 'zoom', height: 1240 } },
		{ ...featured, context: { role: 'gallery-slide', height: 1240 } },
		{ ...featured, context: { role: 'content', height: 0 } },
		{ ...featured, context: undefined },
		{ ...featured, candidates: [ { ...candidates[ 2 ], height: 1000 } ] },
	] ) {
		assert.equal( imageSelections( [ body, peer ] )[ 0 ].suitable, false );
	}
	assert.equal( imageSelections( [ body ] )[ 0 ].suitable, false );
	assert.equal(
		imageSelections( [
			{ ...body, context: { role: 'gallery-thumbnail', height: 760 } },
			featured,
		] )[ 0 ].suitable,
		false
	);
	const undersized = {
		...body,
		url: candidates[ 0 ].url,
		renderedWidth: 1240,
	};
	assert.equal(
		imageSelections( [
			undersized,
			{ ...undersized, renderedWidth: 760 },
		] )[ 0 ].suitable,
		false
	);
	const original = { ...body, url: body.original };
	const originalDecisions = imageSelections( [
		original,
		{ ...original, renderedWidth: 1240 },
	] );
	assert.equal( originalDecisions[ 0 ].suitable, false );
	assert.equal( originalDecisions[ 0 ].originalAvoidable, true );
	const evidence = fixture( false );
	const visit = evidence.visits[ 0 ];
	visit.images = [ featured, body ].map( ( image ) => ( {
		...image,
		...imageSelections( [ featured, body ] )[ image === featured ? 0 : 1 ],
		unrelated: false,
	} ) );
	visit.resources.push( {
		url: body.url,
		type: 'image',
		bytes: 41868,
		failed: false,
	} );
	assert.equal(
		assessMediaAcceptance( evidence, evidence.platform ).success,
		true
	);
	visit.resources.at( -1 ).failed = true;
	assert.throws(
		() => assessMediaAcceptance( evidence, evidence.platform ),
		/Unexpected resource failure/
	);
	visit.resources.at( -1 ).failed = false;
	const transfer = visit.resources.pop();
	assert.throws(
		() => assessMediaAcceptance( evidence, evidence.platform ),
		/Selected image has no request evidence/
	);
	visit.resources.push( transfer );
	visit.images.shift();
	assert.throws( () => assessMediaAcceptance( evidence, evidence.platform ) );
} );

test( 'image selection distinguishes undersized sources from avoidable originals', () => {
	const candidates = [
		{ url: 'small.jpg', width: 320, height: 240 },
		{ url: 'large.jpg', width: 1600, height: 1200 },
	];
	assert.equal(
		imageSelection( {
			url: 'small.jpg',
			original: 'small.jpg',
			renderedWidth: 600,
			candidates: candidates.slice( 0, 1 ),
		} ).suitable,
		true
	);
	assert.equal(
		imageSelection( {
			url: 'small.jpg',
			original: 'large.jpg',
			renderedWidth: 600,
			candidates,
		} ).suitable,
		false
	);
	assert.equal(
		imageSelection( {
			url: 'large.jpg',
			original: 'large.jpg',
			renderedWidth: 300,
			candidates,
		} ).originalAvoidable,
		true
	);
	assert.throws( () =>
		imageSelection( { url: 'absent.jpg', renderedWidth: 300, candidates } )
	);
} );
