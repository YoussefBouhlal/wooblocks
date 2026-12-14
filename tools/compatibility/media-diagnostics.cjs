const assert = require( 'node:assert/strict' );
const { createHash } = require( 'node:crypto' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join, resolve } = require( 'node:path' );
const { assessMediaAcceptance } = require( './media-acceptance.cjs' );

function assessMediaDiagnostics( logs ) {
	const summaries = {};
	for ( const name of [
		'before',
		'after',
		'final',
		'setup',
		'screen',
		'server',
	] ) {
		assert.equal(
			typeof logs[ name ],
			'string',
			`Missing ${ name } diagnostics`
		);
		summaries[ name ] = {
			bytes: Buffer.byteLength( logs[ name ] ),
			sha256: createHash( 'sha256' )
				.update( logs[ name ] )
				.digest( 'hex' ),
		};
	}
	assert.ok(
		logs.after.startsWith( logs.before ) &&
			logs.final.startsWith( logs.after ),
		'Diagnostic snapshots are not append-only'
	);
	for ( const name of [ 'before', 'after', 'final', 'setup', 'screen' ] ) {
		assert.equal(
			logs[ name ].trim().length,
			0,
			`Unexpected ${ name } diagnostics; no exception applies`
		);
	}
	assert.equal(
		/(?:PHP (?:Warning|Notice|Deprecated|Fatal|Parse)|Fatal error|Parse error|Uncaught (?:Error|Exception))\b/i.test(
			logs.server
		),
		false,
		'Unexpected PHP diagnostics in server output'
	);
	return { success: true, summaries };
}

module.exports = { assessMediaDiagnostics };

if ( require.main === module ) {
	const output = process.env.SCREEN_OUTPUT;
	let result;
	try {
		const privatePath = resolve( '.cache/media-private' );
		const names = {
			before: 'php-before-activation.log',
			after: 'php-after-activation.log',
			final: 'php-final.log',
			setup: 'setup-stderr.log',
			screen: 'screen-stderr.log',
			server: 'server.log',
		};
		const logs = Object.fromEntries(
			Object.entries( names ).map( ( [ key, name ] ) => [
				key,
				readFileSync( join( privatePath, name ), 'utf8' ),
			] )
		);
		const expected = JSON.parse(
			readFileSync( join( output, 'platform.json' ), 'utf8' )
		);
		assert.equal( expected.revision, process.env.GITHUB_SHA );
		const evidence = JSON.parse(
			readFileSync( join( output, 'media-results.json' ), 'utf8' )
		);
		assessMediaAcceptance( evidence, expected );
		result = assessMediaDiagnostics( logs );
	} catch ( error ) {
		result = { success: false, error: error.message };
		process.exitCode = 1;
	}
	writeFileSync(
		join( output, 'diagnostics.json' ),
		JSON.stringify( result, null, 2 ) + '\n'
	);
	process.stdout.write( JSON.stringify( result ) + '\n' );
}
