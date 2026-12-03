const fs = require( 'node:fs' );
const path = require( 'node:path' );

const notice =
	'PHP Notice:  Function _load_textdomain_just_in_time was called <strong>incorrectly</strong>. Translation loading for the <code>woocommerce</code> domain was triggered too early. This is usually an indicator for some code in the plugin or theme running too early. Translations should be loaded at the <code>init</code> action or later. Please see <a href="https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/">Debugging in WordPress</a> for more information. (This message was added in version 6.7.0.)';

function classify( {
	before,
	after,
	full,
	site,
	woocommerce,
	wordpress,
	php,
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
	return {
		status,
		knownIssue: known ? `wc-${ woocommerce }-jetpack-setup-i18n` : null,
		accepted: known ? activation : [],
		unexpected,
	};
}

module.exports = { classify, notice };

if ( require.main === module ) {
	const output = process.env.SCREEN_OUTPUT;
	try {
		const read = ( name ) =>
			fs.readFileSync( path.join( output, name ), 'utf8' );
		const result = classify( {
			before: read( 'php-before-activation.log' ),
			after: read( 'php-after-activation.log' ),
			full: read( 'php-debug.log' ),
			site: process.env.SCREEN_SITE,
			woocommerce: process.env.WC_VERSION,
			wordpress: process.env.WP_VERSION,
			php: process.env.SCREEN_PHP_VERSION,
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
		if ( result.knownIssue ) {
			process.stdout.write(
				`::warning::Known upstream setup issue: ${ result.knownIssue }. Original logs retained; this is not a clean pass.\n`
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
