const assert = require( 'node:assert/strict' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { layoutInventory } = require( './editor-layouts.cjs' );

function assessEditorEvidence( result, inventory, woocommerce ) {
	assert.equal( result.success, true, 'Editor audit did not complete' );
	assert.equal(
		result.woocommerce,
		woocommerce,
		'Editor evidence plugin version mismatch'
	);
	assert.deepEqual(
		result.layouts.map( ( { type, slug } ) => ( { type, slug } ) ),
		inventory,
		'Missing, duplicated, or unexpected layout evidence'
	);
	for ( const layout of result.layouts ) {
		if ( layout.stage === 'dependency-unavailable' ) {
			assert.equal(
				woocommerce,
				false,
				'Unavailable classification requires plugin absence'
			);
			assert.equal(
				layout.success,
				false,
				'Unavailable layouts must not claim a round-trip pass'
			);
			assert.equal(
				layout.edit,
				undefined,
				'Unavailable layouts must not be edited'
			);
			assert.ok(
				layout.dependencies?.length,
				'Missing dependency attribution'
			);
			assert.ok(
				layout.dependencies.every( ( name ) =>
					/^woocommerce\/[a-z0-9-]+$/.test( name )
				),
				'Unattributed dependency'
			);
			continue;
		}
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
		layoutInventory( join( __dirname, '../..' ) ),
		JSON.parse(
			readFileSync(
				join( process.env.SCREEN_OUTPUT, 'fixtures.json' ),
				'utf8'
			)
		).woocommerce
	);
	process.stdout.write( 'Complete editor round-trip evidence verified.\n' );
}
