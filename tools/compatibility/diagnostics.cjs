const fs = require( 'node:fs' );
const path = require( 'node:path' );
const assert = require( 'node:assert/strict' );
const { assessLifecycleEvidence } = require( './lifecycle.cjs' );

const notice =
	'PHP Notice:  Function _load_textdomain_just_in_time was called <strong>incorrectly</strong>. Translation loading for the <code>woocommerce</code> domain was triggered too early. This is usually an indicator for some code in the plugin or theme running too early. Translations should be loaded at the <code>init</code> action or later. Please see <a href="https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/">Debugging in WordPress</a> for more information. (This message was added in version 6.7.0.)';

const cronMessage =
	'Cron reschedule event error for hook: action_scheduler_run_queue, Error code: invalid_schedule, Error message: Event schedule does not exist., Data: {"schedule":"every_minute","args":["WP Cron"],"interval":60}';

function boundedLine( line, message, window ) {
	const match =
		/^\[(\d{2})-([A-Z][a-z]{2})-(\d{4}) (\d{2}:\d{2}:\d{2}) UTC\] (.*)$/.exec(
			line
		);
	if ( ! match || match[ 5 ] !== message ) {
		return false;
	}
	const time = Date.parse(
		`${ match[ 1 ] } ${ match[ 2 ] } ${ match[ 3 ] } ${ match[ 4 ] } GMT`
	);
	if ( ! Number.isFinite( time ) ) {
		return false;
	}
	const date = new Date( time );
	const canonical = `[${ String( date.getUTCDate() ).padStart( 2, '0' ) }-${ date.toUTCString().slice( 8, 11 ) }-${ date.getUTCFullYear() } ${ date.toUTCString().slice( 17, 25 ) } UTC] ${ message }`;
	return (
		canonical === line &&
		time >= Math.floor( window.start / 1000 ) * 1000 &&
		time <= Math.floor( window.end / 1000 ) * 1000
	);
}

function classify( {
	before,
	after,
	full,
	site,
	woocommerce,
	wordpress,
	php,
	configuration,
	phases,
	lifecycle,
} ) {
	if ( ! after.startsWith( before ) || ! full.startsWith( after ) ) {
		throw new Error( 'PHP log phase snapshots are not append-only.' );
	}
	const lines = ( text ) => text.split( /\r?\n/ ).filter( Boolean );
	const activation = lines( after.slice( before.length ) );
	const expected = `${ notice } in ${ site }/wp-includes/functions.php on line 6260`;
	const timestamp = /^\[\d{2}-[A-Z][a-z]{2}-\d{4} \d{2}:\d{2}:\d{2} UTC\] /;
	const known =
		[ '11.3.1', '11.0.0' ].includes( woocommerce ) &&
		wordpress === '7.1.5' &&
		/^8\.3\.[0-9]+$/.test( php ) &&
		activation.length === 1 &&
		timestamp.test( activation[ 0 ] ) &&
		activation[ 0 ].replace( timestamp, '' ) === expected;
	const unexpected = [
		...lines( before ),
		...( known ? [] : activation ),
		...lines( full.slice( after.length ) ),
	];
	let status = known ? 'pass with known issue' : 'pass';
	if ( unexpected.length ) {
		status = 'fail';
	}
	const result = {
		status,
		knownIssue: known ? `wc-${ woocommerce }-jetpack-setup-i18n` : null,
		accepted: known ? activation : [],
		unexpected,
	};
	if ( configuration || phases || lifecycle ) {
		assert.ok(
			configuration && phases && lifecycle,
			'Lifecycle phase evidence is incomplete.'
		);
		assert.deepEqual( phases.configuration, configuration );
		assert.equal( configuration.woocommerce, woocommerce );
		assert.equal( wordpress, '7.1.5' );
		assert.match( php, /^8\.3\.\d+$/ );
		if ( known ) {
			assert.equal(
				configuration.order,
				'commerce-first',
				'Original activation exception requires commerce-first lifecycle setup.'
			);
		}
		assessLifecycleEvidence( lifecycle, configuration );
		assert.ok(
			phases.bootstrap &&
				Array.isArray( phases.inactive ) &&
				phases.inactive.length === 2,
			'Missing lifecycle log intervals.'
		);
		const issues = [];
		let previous = after;
		let previousEnd = 0;
		for ( const [ index, window ] of [
			phases.bootstrap,
			...phases.inactive,
		].entries() ) {
			assert.equal( typeof window.before, 'string' );
			assert.equal( typeof window.after, 'string' );
			assert.ok(
				window.before.startsWith( previous ) &&
					window.after.startsWith( window.before ) &&
					full.startsWith( window.after ),
				'Lifecycle phase logs are not append-only.'
			);
			assert.ok(
				Number.isFinite( window.start ) &&
					Number.isFinite( window.end ) &&
					window.start >= previousEnd &&
					window.end >= window.start,
				'Invalid lifecycle phase clocks.'
			);
			if ( index > 0 ) {
				assert.equal(
					window.layout,
					[ 'defaults', 'saved' ][ index - 1 ]
				);
			}
			const delta = lines( window.after.slice( window.before.length ) );
			const message = index === 0 ? expected : cronMessage;
			if (
				delta.length === 1 &&
				boundedLine( delta[ 0 ], message, window ) &&
				( index > 0 || configuration.order === 'theme-first' )
			) {
				const id = `wc-${ woocommerce }-${ index === 0 ? 'theme-first-bootstrap-i18n' : 'inactive-action-scheduler-cron' }`;
				issues.push( {
					id,
					phase:
						index === 0
							? 'first-bootstrap'
							: `${ window.layout }-inactive`,
					entries: delta,
				} );
			}
			previous = window.after;
			previousEnd = window.end;
		}
		const remaining = [ ...result.unexpected ];
		for ( const issue of issues ) {
			for ( const line of issue.entries ) {
				const index = remaining.indexOf( line );
				assert.notEqual(
					index,
					-1,
					'Accepted lifecycle entry is missing from the original log.'
				);
				remaining.splice( index, 1 );
				result.accepted.push( line );
			}
		}
		result.unexpected = remaining;
		result.acceptedIssues = issues;
		result.knownIssues = [
			...new Set( [
				...( result.knownIssue ? [ result.knownIssue ] : [] ),
				...issues.map( ( issue ) => issue.id ),
			] ),
		];
		result.knownIssue = result.knownIssues[ 0 ] || null;
		result.status = 'pass';
		if ( remaining.length ) {
			result.status = 'fail';
		} else if ( result.accepted.length ) {
			result.status = 'pass with known issue';
		}
	}
	return result;
}

module.exports = { classify, notice, cronMessage };

if ( require.main === module ) {
	const output = process.env.SCREEN_OUTPUT;
	try {
		const read = ( name ) =>
			fs.readFileSync( path.join( output, name ), 'utf8' );
		const lifecycleInput =
			process.env.SCREEN_LIFECYCLE === 'true'
				? {
						configuration: {
							woocommerce: process.env.WC_VERSION,
							order: process.env.SCREEN_ACTIVATION_ORDER,
							permalink: process.env.SCREEN_PERMALINK,
						},
						phases: JSON.parse( read( 'php-phase-evidence.json' ) ),
						lifecycle: JSON.parse(
							read( 'lifecycle-results.json' )
						),
					}
				: {};
		const result = classify( {
			before: read( 'php-before-activation.log' ),
			after: read( 'php-after-activation.log' ),
			full: read( 'php-debug.log' ),
			site: process.env.SCREEN_SITE,
			woocommerce: process.env.WC_VERSION,
			wordpress: process.env.WP_VERSION,
			php: process.env.SCREEN_PHP_VERSION,
			...lifecycleInput,
		} );
		fs.writeFileSync(
			path.join( output, 'php-diagnostics.json' ),
			JSON.stringify( result, null, 2 ) + '\n'
		);
		const summary = `PHP diagnostics: ${ result.status }\n`;
		process.stdout.write( summary );
		if ( process.env.GITHUB_STEP_SUMMARY ) {
			fs.appendFileSync( process.env.GITHUB_STEP_SUMMARY, summary );
		}
		for ( const issue of result.knownIssues ||
			( result.knownIssue ? [ result.knownIssue ] : [] ) ) {
			process.stdout.write(
				`::warning::Known compatibility issue: ${ issue }. Original logs retained; this is not a clean pass.\n`
			);
		}
		if ( result.unexpected.length ) {
			process.stderr.write( result.unexpected.join( '\n' ) + '\n' );
			process.exitCode = 1;
		}
	} catch ( error ) {
		process.stderr.write(
			`PHP diagnostic evidence incomplete: ${ error.message }\n`
		);
		process.exitCode = 1;
	}
}
