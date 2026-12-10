const assert = require( 'node:assert/strict' );

const widths = [ 1280, 390 ];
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
	return {
		success: true,
		woocommerce: version,
		checks: widths.length * scenarios.length,
	};
}

module.exports = { widths, scenarios, assessCartAccountAcceptance };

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
