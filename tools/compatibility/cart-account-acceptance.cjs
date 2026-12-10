const assert = require( 'node:assert/strict' );

const widths = [ 1280, 390 ];
const endpoints = [
	'dashboard',
	'orders',
	'downloads',
	'edit-address',
	'edit-account',
];
const dashboardIssue = 'wc-plain-dashboard-active-state';

function assessAccountNavigation( platform, entry ) {
	assert.ok( [ '11.0.0', '11.3.1' ].includes( platform.woocommerce ) );
	assert.equal( platform.wordpress, '7.1.5' );
	assert.match( platform.php, /^8\.3\.\d+$/ );
	assert.equal( platform.permalink, '' );
	assert.match(
		platform.account,
		/^http:\/\/127\.0\.0\.1:8088\/\?page_id=[1-9]\d*$/
	);
	assert.ok( widths.includes( entry.width ) );
	assert.ok( endpoints.includes( entry.endpoint ) );
	const expectedUrl =
		platform.account +
		( entry.endpoint === 'dashboard' ? '' : `&${ entry.endpoint }` );
	assert.equal( entry.url, expectedUrl );
	assert.equal( entry.link, expectedUrl );
	const baseClass = `woocommerce-MyAccount-navigation-link woocommerce-MyAccount-navigation-link--${ entry.endpoint }`;
	if ( entry.endpoint === 'dashboard' && entry.menuClass === baseClass ) {
		return { id: dashboardIssue, width: entry.width };
	}
	assert.equal( entry.menuClass, `${ baseClass } is-active` );
	return null;
}
const scenarios = [
	'cart-updates',
	'empty-cart',
	'coupons',
	'coupon-errors',
	'flat-shipping',
	'free-shipping',
	'no-shipping',
	'exclusive-tax',
	'inclusive-tax',
	'address-recalculation',
	'stock-recovery',
	'account-endpoints',
	'account-saves',
	'account-validation',
	'account-access',
];

function assessCartAccountAcceptance( evidence, version ) {
	assert.ok( [ '11.0.0', '11.3.1' ].includes( version ) );
	assert.equal( evidence.woocommerce, version );
	assert.equal( evidence.success, true );
	assert.deepEqual( evidence.errors, [] );
	assert.deepEqual(
		evidence.passed,
		widths.flatMap( ( width ) =>
			scenarios.map( ( scenario ) => ( { width, scenario } ) )
		)
	);
	assert.deepEqual( evidence.persistedAccounts, widths );
	assert.equal( evidence.ordersCreated, 0 );
	assert.equal( evidence.platform.woocommerce, version );
	assert.deepEqual(
		evidence.navigation.map( ( entry ) => ( {
			width: entry.width,
			endpoint: entry.endpoint,
		} ) ),
		widths.flatMap( ( width ) =>
			endpoints.map( ( endpoint ) => ( { width, endpoint } ) )
		)
	);
	const knownIssues = evidence.navigation
		.map( ( entry ) => assessAccountNavigation( evidence.platform, entry ) )
		.filter( Boolean );
	assert.deepEqual( evidence.knownIssues, knownIssues );
	const status = knownIssues.length ? 'pass with known issue' : 'pass';
	assert.equal( evidence.status, status );
	return {
		success: true,
		status,
		knownIssues,
		woocommerce: version,
		checks: widths.length * scenarios.length,
	};
}

module.exports = {
	widths,
	scenarios,
	endpoints,
	dashboardIssue,
	assessAccountNavigation,
	assessCartAccountAcceptance,
};

if ( require.main === module ) {
	const { readFileSync } = require( 'node:fs' );
	const { join } = require( 'node:path' );
	const evidence = JSON.parse(
		readFileSync(
			join( process.env.SCREEN_OUTPUT, 'cart-account-results.json' ),
			'utf8'
		)
	);
	process.stdout.write(
		JSON.stringify(
			assessCartAccountAcceptance( evidence, process.env.WC_VERSION )
		) + '\n'
	);
}
