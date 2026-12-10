const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { join } = require( 'node:path' );
const { test } = require( 'node:test' );
const {
	widths,
	scenarios,
	endpoints,
	dashboardIssue,
	assessAccountNavigation,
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
		platform: {
			woocommerce: version,
			wordpress: '7.1.5',
			php: '8.3.37',
			permalink: '',
			account: 'http://127.0.0.1:8088/?page_id=8',
		},
		navigation: widths.flatMap( ( width ) =>
			endpoints.map( ( endpoint ) => ( {
				width,
				endpoint,
				url:
					'http://127.0.0.1:8088/?page_id=8' +
					( endpoint === 'dashboard' ? '' : `&${ endpoint }` ),
				link:
					'http://127.0.0.1:8088/?page_id=8' +
					( endpoint === 'dashboard' ? '' : `&${ endpoint }` ),
				menuClass: `woocommerce-MyAccount-navigation-link woocommerce-MyAccount-navigation-link--${ endpoint }${ endpoint === 'dashboard' ? '' : ' is-active' }`,
			} ) )
		),
		knownIssues: widths.map( ( width ) => ( {
			id: dashboardIssue,
			width,
		} ) ),
		status: 'pass with known issue',
	};
}

test( 'dashboard issue accepts only the exact approved platform and observation', () => {
	const baseline = fixture();
	const entry = baseline.navigation[ 0 ];
	assert.deepEqual( assessAccountNavigation( baseline.platform, entry ), {
		id: dashboardIssue,
		width: 1280,
	} );
	for ( const change of [
		{ woocommerce: '10.0.0' },
		{ wordpress: '7.1.6' },
		{ php: '8.4.0' },
		{ php: '8.3' },
		{ permalink: '/%postname%/' },
		{ account: 'https://example.test/?page_id=8' },
	] ) {
		assert.throws( () =>
			assessAccountNavigation(
				{ ...baseline.platform, ...change },
				entry
			)
		);
	}
	for ( const change of [
		{ width: 800 },
		{ endpoint: 'unknown' },
		{ url: baseline.platform.account + '&orders' },
		{ link: '/wrong' },
		{ menuClass: '' },
		{ menuClass: entry.menuClass + ' unexpected' },
	] ) {
		assert.throws( () =>
			assessAccountNavigation( baseline.platform, {
				...entry,
				...change,
			} )
		);
	}
	for ( const endpoint of endpoints.filter(
		( value ) => value !== 'dashboard'
	) ) {
		const observation = baseline.navigation.find(
			( value ) => value.endpoint === endpoint
		);
		assert.throws( () =>
			assessAccountNavigation( baseline.platform, {
				...observation,
				menuClass: observation.menuClass.replace( ' is-active', '' ),
			} )
		);
	}
} );

test( 'gate rejects missing, duplicate, altered or falsely clean navigation evidence', () => {
	for ( const mutate of [
		( evidence ) => {
			evidence.navigation.pop();
		},
		( evidence ) => {
			evidence.navigation.push( evidence.navigation[ 0 ] );
		},
		( evidence ) => {
			evidence.navigation[ 0 ].url = 'http://127.0.0.1:8088/?page_id=9';
		},
		( evidence ) => {
			evidence.platform.woocommerce = '11.3.1';
		},
		( evidence ) => {
			evidence.knownIssues.pop();
		},
		( evidence ) => {
			evidence.knownIssues.push( evidence.knownIssues[ 0 ] );
		},
		( evidence ) => {
			evidence.knownIssues[ 0 ].id = 'unapproved';
		},
		( evidence ) => {
			evidence.status = 'pass';
		},
	] ) {
		const evidence = fixture();
		mutate( evidence );
		assert.throws( () =>
			assessCartAccountAcceptance( evidence, '11.0.0' )
		);
	}
} );

test( 'a fixed dashboard requires clean reporting rather than a stale known issue', () => {
	const evidence = fixture();
	for ( const entry of evidence.navigation.filter(
		( value ) => value.endpoint === 'dashboard'
	) ) {
		entry.menuClass += ' is-active';
	}
	assert.throws( () => assessCartAccountAcceptance( evidence, '11.0.0' ) );
	evidence.knownIssues = [];
	evidence.status = 'pass';
	assert.equal(
		assessCartAccountAcceptance( evidence, '11.0.0' ).status,
		'pass'
	);
} );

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
