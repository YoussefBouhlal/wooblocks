const assert = require( 'node:assert/strict' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { layoutInventory } = require( './editor-layouts.cjs' );

function assessEditorEvidence( result, inventory ) {
	assert.equal( result.success, true, 'Editor audit did not complete' );
	assert.deepEqual(
		result.layouts.map( ( { type, slug } ) => ( { type, slug } ) ),
		inventory,
		'Missing, duplicated, or unexpected layout evidence'
	);
	for ( const layout of result.layouts ) {
		assert.equal(
			layout.success,
			true,
			`${ layout.slug }: round trip failed`
		);
		assert.equal(
			layout.stage,
			'complete',
			`${ layout.slug }: incomplete round trip`
		);
		assert.ok(
			[ 'content', 'style' ].includes( layout.edit?.attribute ),
			`${ layout.slug }: missing existing-block edit`
		);
	}
}

module.exports = { assessEditorEvidence };
if ( require.main === module ) {
	assessEditorEvidence(
		JSON.parse(
			readFileSync(
				join( process.env.SCREEN_OUTPUT, 'editor-results.json' ),
				'utf8'
			)
		),
		layoutInventory( join( __dirname, '../..' ) )
	);
	process.stdout.write( 'Complete editor round-trip evidence verified.\n' );
}
