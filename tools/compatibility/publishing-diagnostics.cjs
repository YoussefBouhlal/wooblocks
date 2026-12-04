const assert = require( 'node:assert/strict' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

function assess( evidence ) {
	for ( const name of [ 'before', 'after', 'final', 'stderr', 'server' ] ) {
		assert.equal(
			typeof evidence[ name ],
			'string',
			`Missing ${ name } log`
		);
	}
	assert.equal(
		evidence.before.trim(),
		'',
		'PHP diagnostics before theme activation'
	);
	assert.equal(
		evidence.after.trim(),
		'',
		'PHP diagnostics during theme activation'
	);
	assert.equal(
		evidence.final.trim(),
		'',
		'PHP diagnostics during publishing screening'
	);
	assert.equal( evidence.stderr.trim(), '', 'Unexpected setup stderr' );
	assert.doesNotMatch(
		evidence.server,
		/(?:PHP (?:Warning|Notice|Deprecated|Fatal|Parse)|Fatal error|Parse error|Uncaught (?:Error|Exception))\b/i,
		'PHP diagnostics in server output'
	);
	assert.equal(
		evidence.browser?.success,
		true,
		'Browser screening did not finish successfully'
	);
	assert.deepEqual(
		evidence.browser.errors,
		[],
		'Unexpected browser errors'
	);
	assert.equal(
		evidence.browser.passed?.length,
		4,
		'Incomplete publishing journeys'
	);
	assert.match(
		evidence.versions?.requestedWordPress || '',
		/^\d+\.\d+(?:\.\d+)?$/
	);
	assert.equal(
		evidence.versions.wordpress,
		evidence.versions.requestedWordPress,
		'Loaded WordPress release mismatch'
	);
	assert.match( evidence.versions?.requestedPHP || '', /^\d+\.\d+$/ );
	assert.ok(
		evidence.versions.php?.startsWith(
			`${ evidence.versions.requestedPHP }.`
		),
		'Loaded PHP release mismatch'
	);
	assert.equal( evidence.versions.woocommerce, false );
	return {
		status: 'pass',
		unexpectedDiagnostics: 0,
		versions: evidence.versions,
	};
}

function main() {
	const output = process.env.SCREEN_OUTPUT;
	const read = ( name ) => readFileSync( join( output, name ), 'utf8' );
	let result;
	try {
		const fixtures = JSON.parse( read( 'fixtures.json' ) );
		result = assess( {
			before: read( 'php-before-activation.log' ),
			after: read( 'php-after-activation.log' ),
			final: read( 'php-debug.log' ),
			stderr: read( 'setup-stderr.log' ),
			server: read( 'server.log' ),
			browser: JSON.parse( read( 'browser-results.json' ) ),
			versions: {
				requestedWordPress: process.env.WP_VERSION,
				requestedPHP: process.env.SCREEN_PHP_SERIES,
				wordpress: fixtures.wordpress,
				php: fixtures.php,
				woocommerce: fixtures.woocommerce,
			},
		} );
	} catch ( error ) {
		result = { status: 'fail', error: error.message };
		process.exitCode = 1;
	}
	writeFileSync(
		join( output, 'php-diagnostics.json' ),
		JSON.stringify( result, null, 2 ) + '\n'
	);
	process.stdout.write( JSON.stringify( result, null, 2 ) + '\n' );
}

module.exports = { assess };
if ( require.main === module ) {
	main();
}
