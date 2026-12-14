const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const {
	combinations,
	inventory,
	checks,
	assessOrderAcceptance,
} = require( './order-acceptance.cjs' );

function fixture( combination = combinations[ 0 ] ) {
	return {
		commit: 'a'.repeat( 40 ),
		platform: {
			...combination,
			wordpress: '7.1.5',
			php: '8.3.37',
			permalink: '',
		},
		success: true,
		diagnosticsClean: true,
		journeys: inventory().map( ( entry, index ) => ( {
			...entry,
			payment: {
				id: `pi_test${ index }`,
				event: `evt_test${ index }`,
				livemode: false,
				status: 'succeeded',
				amount: 23000,
				currency: 'usd',
				captured: true,
				successfulCharges: 1,
				signedWebhook: true,
			},
			order: {
				id: index + 1,
				customer: entry.shopper,
				paid: true,
				status: 'processing',
				currency: 'USD',
				subtotal: 20000,
				shipping: 1000,
				tax: 2000,
				total: 23000,
				quantity: 2,
				stockBefore: 100,
				stockAfter: 98,
				reloadUnchanged: true,
			},
			checks: Object.fromEntries(
				checks.map( ( check ) => [
					check,
					entry.shopper === 'guest' &&
					[ 'accountHistory', 'accountDetails' ].includes( check )
						? 'not applicable'
						: true,
				] )
			),
			unsuccessful: entry.scenario.endsWith( '-retry' )
				? {
						kind:
							entry.scenario === 'decline-retry'
								? 'declined'
								: 'shopper-cancelled',
						unpaid: true,
						errorVisible: true,
						noSuccess: true,
						basketPreserved: true,
						detailsPreserved: true,
						providerStatus: 'requires_payment_method',
						intent: `pi_failed${ index }`,
						order: index + 1,
					}
				: null,
		} ) ),
	};
}

for ( const combination of combinations ) {
	test( `accepts complete synthetic evidence for ${ combination.woocommerce } only as an automated pass`, () => {
		assert.deepEqual(
			assessOrderAcceptance(
				fixture( combination ),
				combination.woocommerce
			),
			{
				success: true,
				status: 'automated pass; manual acceptance pending',
				checks: 16,
				woocommerce: combination.woocommerce,
			}
		);
	} );
}

const mutations = {
	'missing commit': ( evidence ) => {
		delete evidence.commit;
	},
	'missing retry provenance': ( evidence ) => {
		delete evidence.journeys[ 2 ].unsuccessful.intent;
	},
	'false guest account coverage': ( evidence ) => {
		evidence.journeys[ 0 ].checks.accountHistory = true;
	},
	'customer account not checked': ( evidence ) => {
		evidence.journeys[ 4 ].checks.accountHistory = 'not applicable';
	},
	'missing journey': ( evidence ) => evidence.journeys.pop(),
	'duplicate journey': ( evidence ) => {
		evidence.journeys[ 1 ] = evidence.journeys[ 0 ];
	},
	'wrong gateway': ( evidence ) => {
		evidence.platform.stripe = '11.3.0';
	},
	'wrong WordPress': ( evidence ) => {
		evidence.platform.wordpress = '7.1.4';
	},
	'wrong PHP': ( evidence ) => {
		evidence.platform.php = '8.2.0';
	},
	'pretty permalinks': ( evidence ) => {
		evidence.platform.permalink = '/%postname%/';
	},
	'failed run': ( evidence ) => {
		evidence.success = false;
	},
	'unclean diagnostics': ( evidence ) => {
		evidence.diagnosticsClean = false;
	},
	'live payment': ( evidence ) => {
		evidence.journeys[ 0 ].payment.livemode = true;
	},
	'uncaptured payment': ( evidence ) => {
		evidence.journeys[ 0 ].payment.captured = false;
	},
	'duplicate charge': ( evidence ) => {
		evidence.journeys[ 0 ].payment.successfulCharges = 2;
	},
	'missing webhook': ( evidence ) => {
		evidence.journeys[ 0 ].payment.signedWebhook = false;
	},
	'wrong amount': ( evidence ) => {
		evidence.journeys[ 0 ].payment.amount = 23001;
	},
	'duplicate payment': ( evidence ) => {
		evidence.journeys[ 1 ].payment.id = evidence.journeys[ 0 ].payment.id;
	},
	'duplicate event': ( evidence ) => {
		evidence.journeys[ 1 ].payment.event =
			evidence.journeys[ 0 ].payment.event;
	},
	'duplicate order': ( evidence ) => {
		evidence.journeys[ 1 ].order.id = evidence.journeys[ 0 ].order.id;
	},
	'unpaid order': ( evidence ) => {
		evidence.journeys[ 0 ].order.paid = false;
	},
	'wrong customer': ( evidence ) => {
		evidence.journeys[ 0 ].order.customer = 'customer';
	},
	'wrong stock': ( evidence ) => {
		evidence.journeys[ 0 ].order.stockAfter--;
	},
	'unsafe reload': ( evidence ) => {
		evidence.journeys[ 0 ].order.reloadUnchanged = false;
	},
	'unknown secret field': ( evidence ) => {
		evidence.journeys[ 0 ].payment.client_secret = 'not-for-evidence';
	},
	'raw provider payload': ( evidence ) => {
		evidence.raw = {};
	},
	'missing unpaid checkpoint': ( evidence ) => {
		evidence.journeys[ 2 ].unsuccessful = null;
	},
	'paid failed attempt': ( evidence ) => {
		evidence.journeys[ 2 ].unsuccessful.unpaid = false;
	},
	'false cancellation': ( evidence ) => {
		evidence.journeys[ 3 ].unsuccessful.kind = 'declined';
	},
	'unknown provider state': ( evidence ) => {
		evidence.journeys[ 2 ].unsuccessful.providerStatus = 'succeeded';
	},
};
for ( const check of checks ) {
	mutations[ `missing ${ check }` ] = ( evidence ) => {
		evidence.journeys[ 0 ].checks[ check ] = false;
	};
}
for ( const [ name, mutate ] of Object.entries( mutations ) ) {
	test( `rejects ${ name }`, () => {
		const evidence = fixture();
		mutate( evidence );
		assert.throws( () => assessOrderAcceptance( evidence, '11.0.2' ) );
	} );
}

test( 'sandbox fixture guards reject unsafe inputs before any mutation', () => {
	const source = readFileSync( join( __dirname, 'order-seed.php' ), 'utf8' );
	assert.equal( source.split( 'PHP_VERSION' ).length - 1, 2 );
	const fixtureSource = source
		.replace( /^<\?php/, '' )
		.replaceAll( 'PHP_VERSION', 'WOOBLOCKS_TEST_PHP_VERSION' );
	const bootstrap = `
		set_error_handler(function () { throw new RuntimeException('Unexpected PHP warning'); });
		define('WP_CLI', getenv('TEST_CLI') !== 'false');
		define('ABSPATH', getenv('SCREEN_SITE') . '/');
		define('WC_VERSION', getenv('TEST_WC') ?: '11.0.2');
		define('WC_STRIPE_VERSION', getenv('TEST_STRIPE') ?: '11.2.0');
		define('WOOBLOCKS_TEST_PHP_VERSION', getenv('TEST_PHP') ?: '8.3.37');
		function untrailingslashit($path) { return rtrim($path, '/'); }
		function home_url() { return getenv('TEST_HOME') ?: 'http://127.0.0.1:8088'; }
		function get_stylesheet() { return getenv('TEST_THEME') ?: 'wooblocks'; }
		function get_bloginfo($name) { return getenv('TEST_WP') ?: '7.1.5'; }
		function get_option($name) {
			if ($name === 'blogname') { return getenv('TEST_TITLE') ?: 'Screening'; }
			if ($name === 'permalink_structure') { return getenv('TEST_PERMALINK') ?: ''; }
			if ($name === 'wooblocks_order_fixture') { return getenv('TEST_SEEDED') ? array('product' => 1) : false; }
			if ($name === 'woocommerce_stripe_settings') { return json_decode(getenv('TEST_SETTINGS') ?: 'false', true); }
			throw new RuntimeException('Unexpected option read');
		}
		function wc_get_orders($args) { return getenv('TEST_ORDERS') ? array(1) : array(); }
		function get_posts($args) { return getenv('TEST_OVERRIDES') ? array(1) : array(); }
		class WC_Install { public static function create_pages() { throw new RuntimeException('MUTATION REACHED'); } }
	`;
	const boundary = 'Only run in the disposable screening installation.';
	const platform = 'Unexpected sandbox platform.';
	const clean = 'A clean installation is required.';
	const credentials = 'Missing test-only sandbox credentials.';
	const snapshot = 'Invalid sandbox snapshot.';
	const cases = [
		[ { TEST_CLI: 'false' }, boundary ],
		[ { GITHUB_ACTIONS: 'false' }, boundary ],
		[ { TEST_TITLE: 'Merchant store' }, boundary ],
		[ { TEST_HOME: 'https://merchant.example' }, boundary ],
		[ { TEST_THEME: 'another-theme' }, boundary ],
		[ { TEST_WC: '11.0.0' }, platform ],
		[ { WC_VERSION: '11.3.2' }, platform ],
		[ { TEST_STRIPE: '11.3.0' }, platform ],
		[ { TEST_WP: '7.1.4' }, platform ],
		[ { TEST_PHP: '8.2.0' }, platform ],
		[ { TEST_PERMALINK: '/%postname%/' }, platform ],
		[ { TEST_SEEDED: 'true' }, clean ],
		[ { TEST_ORDERS: 'true' }, clean ],
		[ { TEST_OVERRIDES: 'true' }, clean ],
		[ { STRIPE_TEST_SECRET_KEY: '' }, credentials ],
		[ { STRIPE_TEST_SECRET_KEY: 'sk_live_fake' }, credentials ],
		[ { STRIPE_TEST_PUBLISHABLE_KEY: 'pk_live_fake' }, credentials ],
		[ { STRIPE_WEBHOOK_SECRET: '' }, credentials ],
		[ { SCREEN_ORDER_PHASE: 'unknown' }, snapshot ],
		[ { SCREEN_ORDER_PHASE: 'snapshot' }, snapshot ],
		...[ 'false', 'null', '"invalid"', '{}', '{"testmode":"no"}' ].map(
			( settings ) => [
				{
					SCREEN_ORDER_PHASE: 'snapshot',
					TEST_SEEDED: 'true',
					TEST_SETTINGS: settings,
				},
				snapshot,
			]
		),
	];
	for ( const [ overrides, expected ] of cases ) {
		const result = spawnSync(
			'php',
			[
				'-r',
				bootstrap +
					`try { eval(stream_get_contents(STDIN)); exit(9); } catch (RuntimeException $error) { echo $error->getMessage(); }`,
			],
			{
				input: fixtureSource,
				encoding: 'utf8',
				env: {
					PATH: process.env.PATH,
					GITHUB_ACTIONS: 'true',
					SCREEN_SITE: join( __dirname, 'not-an-installation' ),
					WC_VERSION: '11.0.2',
					SCREEN_ORDER_PHASE: 'prepare',
					STRIPE_TEST_SECRET_KEY: 'sk_test_fake',
					STRIPE_TEST_PUBLISHABLE_KEY: 'pk_test_fake',
					STRIPE_WEBHOOK_SECRET: 'whsec_fake',
					...overrides,
				},
			}
		);
		assert.equal( result.status, 0, result.stdout + result.stderr );
		assert.equal( result.stdout, expected, JSON.stringify( overrides ) );
		assert.equal( result.stderr, '' );
	}
} );
