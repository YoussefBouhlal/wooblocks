const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { join } = require( 'node:path' );
const { test } = require( 'node:test' );
const {
	widths,
	scenarios,
	expectedCatalog,
	assessProductAcceptance,
} = require( './product-acceptance.cjs' );

function fixture( version = '11.0.0' ) {
	return {
		woocommerce: version,
		success: true,
		errors: [],
		persistedReviews: widths.flatMap( ( width ) =>
			[ 'guest', 'customer', 'owner' ].map(
				( actor ) => `Acceptance ${ actor } ${ width }`
			)
		),
		passed: widths.flatMap( ( width ) =>
			scenarios.map( ( scenario ) => ( { width, scenario } ) )
		),
	};
}

test( 'PHP fixture rejects ordinary execution and unapproved versions before mutations', () => {
	const environment = {
		...process.env,
		SCREEN_SITE: join( __dirname, 'not-an-installation' ),
		GITHUB_ACTIONS: 'false',
		WC_VERSION: '11.0.0',
	};
	const bootstrap = `
		define( 'WP_CLI', true );
		define( 'ABSPATH', getenv( 'SCREEN_SITE' ) . '/' );
		function untrailingslashit( $path ) { return rtrim( $path, '/' ); }
		function get_option( $name ) { return 'Screening'; }
	`;
	for ( const entry of [
		{
			prefix: '',
			env: environment,
			expected: 'Only run in the disposable screening installation.',
		},
		{
			prefix: bootstrap,
			env: environment,
			expected: 'Only run in the disposable screening installation.',
		},
		{
			prefix: bootstrap + "define( 'WC_VERSION', '10.0.0' );",
			env: {
				...environment,
				GITHUB_ACTIONS: 'true',
				WC_VERSION: '10.0.0',
			},
			expected: 'An approved loaded WooCommerce version is required.',
		},
		{
			prefix: bootstrap + "define( 'WC_VERSION', '11.3.1' );",
			env: { ...environment, GITHUB_ACTIONS: 'true' },
			expected: 'An approved loaded WooCommerce version is required.',
		},
	] ) {
		const result = spawnSync(
			'php',
			[
				'-r',
				entry.prefix +
					`
			try { require $argv[1]; exit( 9 ); }
			catch ( RuntimeException $error ) { echo $error->getMessage(); }
		`,
				join( __dirname, 'product-seed.php' ),
			],
			{ encoding: 'utf8', env: entry.env }
		);
		assert.equal( result.status, 0, result.stdout + result.stderr );
		assert.equal( result.stdout, entry.expected );
	}
} );

test( 'accepts complete evidence separately for both approved versions', () => {
	for ( const version of [ '11.0.0', '11.3.1' ] ) {
		assert.equal(
			assessProductAcceptance( fixture( version ), version ).checks,
			24
		);
	}
} );

for ( const scenario of scenarios ) {
	test( `rejects missing ${ scenario } at either width`, () => {
		for ( const width of widths ) {
			const evidence = fixture();
			evidence.passed = evidence.passed.filter(
				( entry ) =>
					entry.width !== width || entry.scenario !== scenario
			);
			assert.throws( () =>
				assessProductAcceptance( evidence, '11.0.0' )
			);
		}
	} );
}

test( 'rejects failed, noisy, duplicate, unsupported, and mismatched evidence', () => {
	for ( const mutate of [
		( evidence ) => {
			evidence.success = false;
		},
		( evidence ) => {
			evidence.errors.push( 'Browser error' );
		},
		( evidence ) => {
			evidence.passed.push( evidence.passed[ 0 ] );
		},
		( evidence ) => {
			evidence.woocommerce = '11.3.1';
		},
		( evidence ) => {
			evidence.persistedReviews.pop();
		},
	] ) {
		const evidence = fixture();
		mutate( evidence );
		assert.throws( () => assessProductAcceptance( evidence, '11.0.0' ) );
	}
	assert.throws( () =>
		assessProductAcceptance( fixture( '10.0.0' ), '10.0.0' )
	);
} );

test( 'catalog expectations independently sort fixture values without changing input', () => {
	const products = [
		{
			name: 'Acceptance second',
			menuOrder: 1,
			sales: 3,
			rating: 4,
			price: 10,
		},
		{ name: 'Other', menuOrder: 0, sales: 2, rating: 5, price: 30 },
		{
			name: 'Acceptance first',
			menuOrder: 2,
			sales: 1,
			rating: 3,
			price: 20,
		},
	];
	for ( const [ sorting, order ] of Object.entries( {
		menu_order: [ 'Other', 'Acceptance second', 'Acceptance first' ],
		popularity: [ 'Acceptance second', 'Other', 'Acceptance first' ],
		rating: [ 'Other', 'Acceptance second', 'Acceptance first' ],
		date: [ 'Acceptance first', 'Acceptance second', 'Other' ],
		price: [ 'Acceptance second', 'Acceptance first', 'Other' ],
		'price-desc': [ 'Other', 'Acceptance first', 'Acceptance second' ],
	} ) ) {
		assert.deepEqual(
			expectedCatalog( products, sorting ).map(
				( product ) => product.name
			),
			order
		);
	}
	assert.equal( products[ 0 ].name, 'Acceptance second' );
	assert.equal(
		expectedCatalog( products, 'price', 'Acceptance' ).length,
		2
	);
	assert.deepEqual( expectedCatalog( products, 'price', 'Missing' ), [] );
	assert.throws( () => expectedCatalog( products, 'unexpected' ) );
	assert.throws( () =>
		expectedCatalog( [ ...products, products[ 0 ] ], 'price' )
	);
} );
