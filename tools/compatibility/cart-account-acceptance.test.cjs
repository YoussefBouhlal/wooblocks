const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { join } = require( 'node:path' );
const { test } = require( 'node:test' );
const {
	widths,
	scenarios,
	assessCartAccountAcceptance,
} = require( './cart-account-acceptance.cjs' );

function fixture( version = '11.0.0' ) {
	return {
		woocommerce: version,
		success: true,
		errors: [],
		passed: widths.flatMap( ( width ) =>
			scenarios.map( ( scenario ) => ( { width, scenario } ) )
		),
		persistedAccounts: [ ...widths ],
		ordersCreated: 0,
	};
}

test( 'fixture guards reject unsafe environments, versions, phases and initialization before mutations', () => {
	const environment = {
		...process.env,
		GITHUB_ACTIONS: 'true',
		SCREEN_SITE: join( __dirname, 'not-an-installation' ),
		WC_VERSION: '11.0.0',
		SCREEN_CART_ACCOUNT_PHASE: 'prepare',
		SCREEN_CART_ACCOUNT_WIDTH: '999',
	};
	const bootstrap = `
		define( 'WP_CLI', true );
		define( 'ABSPATH', getenv( 'SCREEN_SITE' ) . '/' );
		define( 'WC_VERSION', getenv( 'LOADED_VERSION' ) ?: '11.0.0' );
		function untrailingslashit( $path ) { return rtrim( $path, '/' ); }
		function get_option( $name ) {
			return 'blogname' === $name ? 'Screening' : ( getenv( 'SEEDED' ) ? array( 'seeded' => true ) : false );
		}
	`;
	for ( const entry of [
		{
			prefix: '',
			env: {},
			expected: 'Only run in the disposable screening installation.',
		},
		{
			prefix: bootstrap,
			env: { GITHUB_ACTIONS: 'false' },
			expected: 'Only run in the disposable screening installation.',
		},
		{
			prefix: bootstrap,
			env: { WC_VERSION: '10.0.0', LOADED_VERSION: '10.0.0' },
			expected: 'An approved loaded WooCommerce version is required.',
		},
		{
			prefix: bootstrap,
			env: { LOADED_VERSION: '11.3.1' },
			expected: 'An approved loaded WooCommerce version is required.',
		},
		{
			prefix: bootstrap,
			env: { SCREEN_CART_ACCOUNT_PHASE: 'unknown' },
			expected: 'Unknown cart/account phase.',
		},
		{
			prefix: bootstrap,
			env: { SCREEN_CART_ACCOUNT_PHASE: 'verify' },
			expected: 'Invalid fixture initialization state.',
		},
		{
			prefix: bootstrap,
			env: { SEEDED: 'true' },
			expected: 'Invalid fixture initialization state.',
		},
		{
			prefix: bootstrap,
			env: {
				SEEDED: 'true',
				SCREEN_CART_ACCOUNT_PHASE: 'verify-account',
			},
			expected: 'Unknown account viewport.',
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
				join( __dirname, 'cart-account-seed.php' ),
			],
			{
				encoding: 'utf8',
				env: {
					...environment,
					SEEDED: '',
					LOADED_VERSION: '',
					...entry.env,
				},
			}
		);
		assert.equal( result.status, 0, result.stdout + result.stderr );
		assert.equal( result.stdout, entry.expected );
	}
} );

test( 'accepts complete cart/account evidence for each approved version', () => {
	for ( const version of [ '11.0.0', '11.3.1' ] ) {
		assert.equal(
			assessCartAccountAcceptance( fixture( version ), version ).checks,
			30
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
				assessCartAccountAcceptance( evidence, '11.0.0' )
			);
		}
	} );
}

test( 'rejects failed, noisy, duplicate, mismatched or unpersisted results and orders', () => {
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
			evidence.persistedAccounts.pop();
		},
		( evidence ) => {
			evidence.persistedAccounts.reverse();
		},
		( evidence ) => {
			delete evidence.ordersCreated;
		},
		( evidence ) => {
			evidence.ordersCreated = 1;
		},
	] ) {
		const evidence = fixture();
		mutate( evidence );
		assert.throws( () =>
			assessCartAccountAcceptance( evidence, '11.0.0' )
		);
	}
	assert.throws( () =>
		assessCartAccountAcceptance( fixture( '10.0.0' ), '10.0.0' )
	);
} );
