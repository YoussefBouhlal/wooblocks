const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { assess } = require( './publishing-diagnostics.cjs' );

function clean() {
	return {
		before: '',
		after: '',
		final: '',
		stderr: '',
		server: '[server] GET / 200',
		browser: {
			success: true,
			errors: [],
			passed: [ 'desktop', 'mobile', 'static', 'editor' ],
		},
		versions: {
			requestedWordPress: '6.7',
			wordpress: '6.7',
			requestedPHP: '7.4',
			php: '7.4.33',
			woocommerce: false,
		},
	};
}

test( 'accept complete clean publishing evidence', () => {
	assert.equal( assess( clean() ).status, 'pass' );
} );
for ( const name of [
	'before',
	'after',
	'final',
	'stderr',
	'server',
	'browser',
	'versions',
] ) {
	test( `reject missing ${ name } evidence`, () => {
		const evidence = clean();
		delete evidence[ name ];
		assert.throws( () => assess( evidence ) );
	} );
}
for ( const name of [ 'before', 'after', 'final', 'stderr' ] ) {
	test( `reject any ${ name } diagnostic without commerce exceptions`, () => {
		const evidence = clean();
		evidence[ name ] = 'Notice: early WooCommerce translation loading';
		assert.throws( () => assess( evidence ) );
	} );
}
for ( const diagnostic of [
	'PHP Warning: example',
	'PHP Deprecated: example',
	'PHP Fatal error: example',
	'Parse error: example',
	'Uncaught Error: example',
] ) {
	test( `reject server ${ diagnostic }`, () => {
		const evidence = clean();
		evidence.server += diagnostic;
		assert.throws( () => assess( evidence ) );
	} );
}
test( 'reject incomplete or erroneous browser results', () => {
	for ( const browser of [
		{ success: false, errors: [], passed: [ 1, 2, 3, 4 ] },
		{ success: true, errors: [ 'error' ], passed: [ 1, 2, 3, 4 ] },
		{ success: true, errors: [], passed: [ 1 ] },
	] ) {
		assert.throws( () => assess( { ...clean(), browser } ) );
	}
} );
test( 'reject mismatched versions and installed commerce', () => {
	for ( const change of [
		{ wordpress: '7.1.5' },
		{ php: '8.3.37' },
		{ woocommerce: true },
		{ requestedWordPress: '' },
		{ requestedPHP: '' },
	] ) {
		const evidence = clean();
		Object.assign( evidence.versions, change );
		assert.throws( () => assess( evidence ) );
	}
} );
