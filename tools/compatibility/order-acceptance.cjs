const assert = require( 'node:assert/strict' );

const combinations = [
	{ woocommerce: '11.0.2', stripe: '11.2.0' },
	{ woocommerce: '11.3.2', stripe: '11.3.0' },
];
const widths = [ 1280, 390 ];
const shoppers = [ 'guest', 'customer' ];
const scenarios = [ 'card', 'authentication', 'decline-retry', 'cancel-retry' ];
const checks = [
	'keyboard',
	'focus',
	'layout',
	'confirmation',
	'reload',
	'accessDenied',
	'accountHistory',
	'accountDetails',
];

function keys( object, expected ) {
	assert.ok(
		object && typeof object === 'object' && ! Array.isArray( object )
	);
	assert.deepEqual( Object.keys( object ).sort(), [ ...expected ].sort() );
}

function inventory() {
	return widths.flatMap( ( width ) =>
		shoppers.flatMap( ( shopper ) =>
			scenarios.map( ( scenario ) => ( { width, shopper, scenario } ) )
		)
	);
}

function assessOrderAcceptance( evidence, version ) {
	keys( evidence, [
		'commit',
		'platform',
		'success',
		'journeys',
		'diagnosticsClean',
	] );
	assert.match( evidence.commit, /^[a-f0-9]{40}$/ );
	keys( evidence.platform, [
		'woocommerce',
		'stripe',
		'wordpress',
		'php',
		'permalink',
	] );
	const combination = combinations.find(
		( entry ) => entry.woocommerce === version
	);
	assert.ok( combination );
	assert.equal( evidence.platform.woocommerce, version );
	assert.equal( evidence.platform.stripe, combination.stripe );
	assert.equal( evidence.platform.wordpress, '7.1.5' );
	assert.match( evidence.platform.php, /^8\.3\.\d+$/ );
	assert.equal( evidence.platform.permalink, '' );
	assert.equal( evidence.success, true );
	assert.equal( evidence.diagnosticsClean, true );
	assert.deepEqual(
		evidence.journeys.map( ( { width, shopper, scenario } ) => ( {
			width,
			shopper,
			scenario,
		} ) ),
		inventory()
	);
	const payments = new Set();
	const events = new Set();
	const orders = new Set();
	for ( const entry of evidence.journeys ) {
		keys( entry, [
			'width',
			'shopper',
			'scenario',
			'payment',
			'order',
			'checks',
			'unsuccessful',
		] );
		keys( entry.payment, [
			'id',
			'event',
			'livemode',
			'status',
			'amount',
			'currency',
			'captured',
			'successfulCharges',
			'signedWebhook',
		] );
		assert.match( entry.payment.id, /^pi_[a-zA-Z0-9]+$/ );
		assert.match( entry.payment.event, /^evt_[a-zA-Z0-9]+$/ );
		assert.equal( entry.payment.livemode, false );
		assert.equal( entry.payment.status, 'succeeded' );
		assert.equal( entry.payment.amount, 23000 );
		assert.equal( entry.payment.currency, 'usd' );
		assert.equal( entry.payment.captured, true );
		assert.equal( entry.payment.successfulCharges, 1 );
		assert.equal( entry.payment.signedWebhook, true );
		assert.ok( ! payments.has( entry.payment.id ) );
		assert.ok( ! events.has( entry.payment.event ) );
		payments.add( entry.payment.id );
		events.add( entry.payment.event );
		keys( entry.order, [
			'id',
			'customer',
			'paid',
			'status',
			'currency',
			'subtotal',
			'shipping',
			'tax',
			'total',
			'quantity',
			'stockBefore',
			'stockAfter',
			'reloadUnchanged',
		] );
		assert.ok(
			Number.isSafeInteger( entry.order.id ) && entry.order.id > 0
		);
		assert.ok( ! orders.has( entry.order.id ) );
		orders.add( entry.order.id );
		assert.equal( entry.order.customer, entry.shopper );
		assert.equal( entry.order.paid, true );
		assert.equal( entry.order.status, 'processing' );
		assert.equal( entry.order.currency, 'USD' );
		assert.equal( entry.order.subtotal, 20000 );
		assert.equal( entry.order.shipping, 1000 );
		assert.equal( entry.order.tax, 2000 );
		assert.equal( entry.order.total, 23000 );
		assert.equal( entry.order.quantity, 2 );
		assert.ok(
			Number.isSafeInteger( entry.order.stockBefore ) &&
				entry.order.stockBefore >= 2
		);
		assert.equal( entry.order.stockAfter, entry.order.stockBefore - 2 );
		assert.equal( entry.order.reloadUnchanged, true );
		keys( entry.checks, checks );
		for ( const check of checks ) {
			const notApplicable =
				entry.shopper === 'guest' &&
				[ 'accountHistory', 'accountDetails' ].includes( check );
			assert.equal(
				entry.checks[ check ],
				notApplicable ? 'not applicable' : true
			);
		}
		if ( [ 'decline-retry', 'cancel-retry' ].includes( entry.scenario ) ) {
			keys( entry.unsuccessful, [
				'kind',
				'unpaid',
				'errorVisible',
				'noSuccess',
				'basketPreserved',
				'detailsPreserved',
				'providerStatus',
				'intent',
				'order',
			] );
			assert.match( entry.unsuccessful.intent, /^pi_[a-zA-Z0-9]+$/ );
			assert.ok(
				Number.isSafeInteger( entry.unsuccessful.order ) &&
					entry.unsuccessful.order > 0
			);
			assert.equal(
				entry.unsuccessful.kind,
				entry.scenario === 'decline-retry'
					? 'declined'
					: 'shopper-cancelled'
			);
			assert.ok(
				[
					'requires_payment_method',
					'requires_action',
					'canceled',
				].includes( entry.unsuccessful.providerStatus )
			);
			for ( const check of [
				'unpaid',
				'errorVisible',
				'noSuccess',
				'basketPreserved',
				'detailsPreserved',
			] ) {
				assert.equal( entry.unsuccessful[ check ], true );
			}
		} else {
			assert.equal( entry.unsuccessful, null );
		}
	}
	return {
		success: true,
		status: 'automated pass; manual acceptance pending',
		checks: evidence.journeys.length,
		woocommerce: version,
	};
}

module.exports = {
	combinations,
	widths,
	shoppers,
	scenarios,
	checks,
	inventory,
	assessOrderAcceptance,
};
