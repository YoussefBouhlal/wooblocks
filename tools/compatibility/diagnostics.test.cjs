const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { classify, notice, cronMessage } = require( './diagnostics.cjs' );

const site = '/disposable/site';
const entry = `[03-Dec-2026 12:09:49 UTC] ${ notice } in ${ site }/wp-includes/functions.php on line 6260\n`;

function lifecycleFixture( order = 'theme-first' ) {
	const configuration = { woocommerce: '11.3.1', order, permalink: 'custom' };
	const states = [ 'defaults', 'saved' ].flatMap( ( layout ) =>
		[ 'active', 'inactive', 'reactivated' ].map( ( phase ) => {
			const state = {
				active: phase !== 'inactive',
				wordpress: '7.1.5',
				php: '8.3.37',
				woocommerce: phase === 'inactive' ? false : '11.3.1',
				persistent: {
					posts: Object.fromEntries(
						Array.from(
							{ length: layout === 'saved' ? 7 : 4 },
							( unused, index ) => [ index, {} ]
						)
					),
					options: { permalink_structure: '/journal/%postname%/' },
				},
			};
			return { layout, phase, state, after: structuredClone( state ) };
		} )
	);
	const lifecycle = {
		configuration,
		success: true,
		errors: [],
		states,
		passed: [ 'defaults', 'saved' ].flatMap( ( layout ) =>
			[ 'active', 'inactive', 'reactivated' ].flatMap( ( phase ) =>
				[ 1280, 390 ].map( ( width ) => ( { layout, phase, width } ) )
			)
		),
	};
	const bootstrapLine = order === 'theme-first' ? entry : '';
	const cronLine = `[03-Dec-2026 12:11:00 UTC] ${ cronMessage }\n`;
	const phases = {
		configuration,
		bootstrap: {
			before: '',
			after: bootstrapLine,
			start: Date.parse( '2026-12-03T12:09:48Z' ),
			end: Date.parse( '2026-12-03T12:09:50Z' ),
		},
		inactive: [
			{
				layout: 'defaults',
				before: bootstrapLine,
				after: bootstrapLine + cronLine,
				start: Date.parse( '2026-12-03T12:10:59Z' ),
				end: Date.parse( '2026-12-03T12:11:01Z' ),
			},
			{
				layout: 'saved',
				before: bootstrapLine + cronLine,
				after: bootstrapLine + cronLine,
				start: Date.parse( '2026-12-03T12:12:00Z' ),
				end: Date.parse( '2026-12-03T12:12:01Z' ),
			},
		],
	};
	return {
		before: '',
		after: '',
		full: bootstrapLine + cronLine,
		site,
		woocommerce: '11.3.1',
		wordpress: '7.1.5',
		php: '8.3.37',
		configuration,
		phases,
		lifecycle,
	};
}

test( 'accepts bounded lifecycle issues with complete preserved evidence and original log text', () => {
	const input = lifecycleFixture();
	const result = classify( input );
	assert.equal( result.status, 'pass with known issue' );
	assert.deepEqual( result.knownIssues, [
		'wc-11.3.1-theme-first-bootstrap-i18n',
		'wc-11.3.1-inactive-action-scheduler-cron',
	] );
	assert.deepEqual( result.accepted, input.full.trimEnd().split( '\n' ) );
	assert.deepEqual( result.unexpected, [] );
} );

function rewriteLogs( input, transform ) {
	for ( const key of [ 'before', 'after', 'full' ] ) {
		input[ key ] = transform( input[ key ] );
	}
	for ( const window of [
		input.phases.bootstrap,
		...input.phases.inactive,
	] ) {
		window.before = transform( window.before );
		window.after = transform( window.after );
	}
}

test( 'bounds are valid for both approved versions and activation orders', () => {
	for ( const woocommerce of [ '11.0.0', '11.3.1' ] ) {
		for ( const order of [ 'commerce-first', 'theme-first' ] ) {
			const input = lifecycleFixture( order );
			input.woocommerce = woocommerce;
			input.configuration.woocommerce = woocommerce;
			for ( const entryState of input.lifecycle.states ) {
				entryState.state.woocommerce = entryState.state.active
					? woocommerce
					: false;
				entryState.after = structuredClone( entryState.state );
			}
			assert.equal( classify( input ).status, 'pass with known issue' );
		}
	}
} );

test( 'clean lifecycle logs do not claim a known issue', () => {
	const input = lifecycleFixture();
	rewriteLogs( input, () => '' );
	const result = classify( input );
	assert.equal( result.status, 'pass' );
	assert.deepEqual( result.knownIssues, [] );
} );

test( 'allows at most one exact cron entry in each verified inactive interval', () => {
	const input = lifecycleFixture();
	const second = `[03-Dec-2026 12:12:00 UTC] ${ cronMessage }\n`;
	input.phases.inactive[ 1 ].after += second;
	input.full += second;
	const result = classify( input );
	assert.equal( result.status, 'pass with known issue' );
	assert.equal( result.accepted.length, 3 );
	assert.deepEqual(
		result.acceptedIssues.map( ( issue ) => issue.phase ),
		[ 'first-bootstrap', 'defaults-inactive', 'saved-inactive' ]
	);
} );

for ( const [ name, change ] of Object.entries( {
	'missing phase evidence': ( input ) => {
		delete input.phases;
	},
	'missing lifecycle evidence': ( input ) => {
		delete input.lifecycle;
	},
	'incomplete lifecycle': ( input ) => {
		input.lifecycle.success = false;
	},
	'active plugin in inactive state': ( input ) => {
		input.lifecycle.states[ 1 ].state.active = true;
	},
	'missing inactive interval': ( input ) => {
		input.phases.inactive.pop();
	},
	'mismatched activation order': ( input ) => {
		input.configuration = {
			...input.configuration,
			order: 'commerce-first',
		};
	},
	'truncated interval': ( input ) => {
		input.phases.inactive[ 0 ].after = '';
	},
	'overlapping interval clocks': ( input ) => {
		input.phases.inactive[ 0 ].start = input.phases.bootstrap.start;
	},
	'out of phase timestamp': ( input ) => {
		input.phases.inactive[ 0 ].end = input.phases.inactive[ 0 ].start;
	},
	'missing timestamp': ( input ) => {
		input.full = input.full.replace( '[03-Dec-2026 12:11:00 UTC] ', '' );
	},
	'duplicate cron event': ( input ) => {
		input.full += input.full.split( '\n' )[ 1 ] + '\n';
	},
	'notice during runtime': ( input ) => {
		input.full += entry;
	},
	'unknown warning': ( input ) => {
		input.full += 'PHP Warning: unexpected\n';
	},
	'changed cron signature': ( input ) => {
		input.full = input.full.replace( 'every_minute', 'hourly' );
	},
	'wrong WooCommerce': ( input ) => {
		input.woocommerce = '11.3.2';
	},
	'wrong WordPress': ( input ) => {
		input.wordpress = '7.1.4';
	},
	'wrong PHP': ( input ) => {
		input.php = '8.4.1';
	},
	'consistently changed cron signature': ( input ) => {
		rewriteLogs( input, ( log ) =>
			log.replaceAll( 'every_minute', 'hourly' )
		);
	},
	'consistently missing UTC': ( input ) => {
		rewriteLogs( input, ( log ) => log.replaceAll( ' UTC]', ']' ) );
	},
	'consistently invalid calendar date': ( input ) => {
		rewriteLogs( input, ( log ) =>
			log.replaceAll( '03-Dec-2026', '32-Dec-2026' )
		);
	},
	'duplicate inside inactive interval': ( input ) => {
		rewriteLogs( input, ( log ) =>
			log.replace(
				`[03-Dec-2026 12:11:00 UTC] ${ cronMessage }\n`,
				`[03-Dec-2026 12:11:00 UTC] ${ cronMessage }\n`.repeat( 2 )
			)
		);
	},
	'duplicate inside bootstrap': ( input ) => {
		rewriteLogs( input, ( log ) =>
			log.replace( entry, entry.repeat( 2 ) )
		);
	},
	'cron after inactive browser interval': ( input ) => {
		const cronLine = input.full.split( '\n' )[ 1 ] + '\n';
		input.phases.inactive[ 0 ].after = entry;
		input.phases.inactive[ 1 ].before = entry;
		input.phases.inactive[ 1 ].after = entry;
		input.full = entry + cronLine;
	},
	'notice outside bootstrap': ( input ) => {
		input.phases.bootstrap.after = '';
	},
	'changed bootstrap source': ( input ) => {
		rewriteLogs( input, ( log ) =>
			log.replaceAll( 'line 6260', 'line 6261' )
		);
	},
	'wrong interval layout': ( input ) => {
		input.phases.inactive[ 0 ].layout = 'saved';
	},
	'missing mobile journey': ( input ) => {
		input.lifecycle.passed.pop();
	},
	'changed merchant data': ( input ) => {
		input.lifecycle.states[ 1 ].state.persistent.options.cart = 999;
	},
} ) ) {
	test( `lifecycle rejects ${ name }`, () => {
		const input = lifecycleFixture();
		change( input );
		let failed = false;
		try {
			failed = classify( input ).status === 'fail';
		} catch {
			failed = true;
		}
		assert.equal( failed, true );
	} );
}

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
