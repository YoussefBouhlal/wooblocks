const assert = require( 'node:assert/strict' );

const widths = [ 1280, 390 ];
const scenarios = [
	'catalog-sorting',
	'catalog-pagination',
	'product-search',
	'simple-stock',
	'variable-stock',
	'quantity-limits',
	'backorders',
	'review-display',
	'review-validation',
	'guest-review',
	'customer-review',
	'verified-owner-review',
];

function expectedCatalog( products, sorting, search = '' ) {
	const fields = {
		menu_order: [ 'menuOrder', 1 ],
		popularity: [ 'sales', -1 ],
		rating: [ 'rating', -1 ],
		date: [ 'menuOrder', -1 ],
		price: [ 'price', 1 ],
		'price-desc': [ 'price', -1 ],
	};
	assert.ok( Object.hasOwn( fields, sorting ), 'Unexpected sorting option' );
	const [ field, direction ] = fields[ sorting ];
	const matches = products.filter( ( product ) =>
		product.name.includes( search )
	);
	assert.equal(
		new Set( matches.map( ( product ) => product[ field ] ) ).size,
		matches.length,
		'Fixture sorting values must not tie'
	);
	return matches.sort(
		( first, second ) => direction * ( first[ field ] - second[ field ] )
	);
}

function assessProductAcceptance( evidence, version ) {
	assert.ok( [ '11.0.0', '11.3.1' ].includes( version ) );
	assert.equal( evidence.woocommerce, version );
	assert.equal( evidence.success, true );
	assert.deepEqual( evidence.errors, [] );
	assert.deepEqual(
		evidence.persistedReviews,
		widths.flatMap( ( width ) =>
			[ 'guest', 'customer', 'owner' ].map(
				( actor ) => `Acceptance ${ actor } ${ width }`
			)
		)
	);
	const expected = widths.flatMap( ( width ) =>
		scenarios.map( ( scenario ) => ( { width, scenario } ) )
	);
	assert.deepEqual( evidence.passed, expected );
	return { success: true, woocommerce: version, checks: expected.length };
}

module.exports = {
	widths,
	scenarios,
	expectedCatalog,
	assessProductAcceptance,
};

if ( require.main === module ) {
	const { readFileSync } = require( 'node:fs' );
	const { join } = require( 'node:path' );
	const evidence = JSON.parse(
		readFileSync(
			join( process.env.SCREEN_OUTPUT, 'product-results.json' ),
			'utf8'
		)
	);
	process.stdout.write(
		JSON.stringify(
			assessProductAcceptance( evidence, process.env.WC_VERSION )
		) + '\n'
	);
}
