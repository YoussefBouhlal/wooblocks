const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { classify, notice } = require( './diagnostics.cjs' );

const site = '/disposable/site';
const entry = `[03-Dec-2026 12:09:49 UTC] ${ notice } in ${ site }/wp-includes/functions.php on line 6260\n`;
for ( const woocommerce of [ '11.3.1', '11.0.0' ] ) {
	const baseline = {
		before: '',
		after: entry,
		full: entry,
		site,
		woocommerce,
		wordpress: '7.1.5',
		php: '8.3.30',
	};

	test( `${ woocommerce }: accepts only the attributed setup notice and preserves its text`, () => {
		const result = classify( baseline );
		assert.equal( result.status, 'pass with known issue' );
		assert.equal(
			result.knownIssue,
			`wc-${ woocommerce }-jetpack-setup-i18n`
		);
		assert.deepEqual( result.accepted, [ entry.trimEnd() ] );
		assert.equal( result.unexpected.length, 0 );
	} );

	test( `${ woocommerce }: clean logs pass without a known issue`, () => {
		const result = classify( { ...baseline, after: '', full: '' } );
		assert.equal( result.status, 'pass' );
		assert.equal( result.knownIssue, null );
	} );

	for ( const [ name, changes ] of Object.entries( {
		'older WooCommerce': { woocommerce: '11.3.0' },
		'unapproved attributed WooCommerce': { woocommerce: '10.0.0' },
		'adjacent WooCommerce patch': { woocommerce: '11.0.1' },
		'intermediate WooCommerce': { woocommerce: '11.1.0' },
		'other WordPress': { wordpress: '7.1.4' },
		'other PHP': { php: '8.4.1' },
		'before activation': { before: entry },
		'browser runtime': { after: '' },
		'missing timestamp': {
			after: entry.replace( /^\[.*?\] /, '' ),
			full: entry.replace( /^\[.*?\] /, '' ),
		},
		'duplicate notice': { after: entry + entry, full: entry + entry },
		'changed message': {
			after: entry.replace( 'woocommerce', 'wooblocks' ),
			full: entry.replace( 'woocommerce', 'wooblocks' ),
		},
		'changed source': {
			after: entry.replace( 'line 6260', 'line 6261' ),
			full: entry.replace( 'line 6260', 'line 6261' ),
		},
		'warning during setup': {
			after: entry + 'PHP Warning: unexpected\n',
			full: entry + 'PHP Warning: unexpected\n',
		},
		'fatal after setup': { full: entry + 'PHP Fatal error: unexpected\n' },
		'other runtime notice': { full: entry + 'PHP Notice: unexpected\n' },
		'deprecation after setup': {
			full: entry + 'PHP Deprecated: unexpected\n',
		},
	} ) ) {
		test( `${ woocommerce }: rejects ${ name }`, () => {
			assert.equal(
				classify( { ...baseline, ...changes } ).status,
				'fail'
			);
		} );
	}

	test( `${ woocommerce }: refuses truncated or inconsistent log snapshots`, () => {
		assert.throws(
			() => classify( { ...baseline, full: '' } ),
			/append-only/
		);
		assert.throws(
			() => classify( { ...baseline, before: 'missing prefix' } ),
			/append-only/
		);
	} );
}
