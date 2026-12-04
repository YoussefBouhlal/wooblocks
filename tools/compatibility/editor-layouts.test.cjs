const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { join } = require( 'node:path' );
const {
	layoutInventory,
	invalidBlocks,
	existingBlockEdit,
} = require( './editor-layouts.cjs' );
const { assessEditorEvidence } = require( './editor-evidence.cjs' );

test( 'inventory includes every shipped layout, including hidden patterns', () => {
	const inventory = layoutInventory( join( __dirname, '../..' ) );
	for ( const [ type, count ] of [
		[ 'wp_template', 15 ],
		[ 'wp_template_part', 2 ],
		[ 'pattern', 17 ],
	] ) {
		assert.equal(
			inventory.filter( ( item ) => item.type === type ).length,
			count
		);
	}
	assert.equal(
		new Set( inventory.map( ( item ) => `${ item.type }/${ item.slug }` ) )
			.size,
		34
	);
} );

test( 'recursive validation rejects invalid and unregistered descendants', () => {
	assert.deepEqual(
		invalidBlocks(
			[
				{
					name: 'core/group',
					innerBlocks: [
						{ name: 'core/paragraph', isValid: false },
						{ name: 'missing/block' },
					],
				},
			],
			[ 'core/group', 'core/paragraph' ]
		),
		[ 'core/paragraph', 'missing/block' ]
	);
} );

test( 'recursive validation accepts registered valid dynamic blocks', () => {
	assert.deepEqual(
		invalidBlocks( [ { name: 'core/post-title' } ], [ 'core/post-title' ] ),
		[]
	);
} );

test( 'unsupported and unexpanded patterns are not accepted as valid layouts', () => {
	for ( const name of [ 'core/missing', 'core/pattern' ] ) {
		assert.deepEqual( invalidBlocks( [ { name } ], [ name ] ), [ name ] );
	}
} );

test( 'edit changes existing nested text without replacing its content', () => {
	assert.deepEqual(
		existingBlockEdit(
			[
				{
					name: 'core/group',
					attributes: {},
					innerBlocks: [
						{
							name: 'core/heading',
							clientId: 'heading',
							attributes: { content: 'Original' },
						},
					],
				},
			],
			'Audit'
		),
		{
			clientId: 'heading',
			name: 'core/heading',
			attribute: 'content',
			value: 'Original Audit',
		}
	);
} );

test( 'native dynamic content uses a real spacing edit on its containing group', () => {
	const original = {
		name: 'core/group',
		clientId: 'group',
		attributes: {
			style: {
				color: { text: '#123456' },
				spacing: { padding: { bottom: '20px' } },
			},
		},
		innerBlocks: [
			{ name: 'woocommerce/legacy-template', attributes: {} },
		],
	};
	const edit = existingBlockEdit( [ original ], 'Audit' );
	assert.equal( edit.attribute, 'style' );
	assert.equal( edit.value.spacing.padding.top, '13px' );
	assert.equal( edit.value.spacing.padding.bottom, '20px' );
	assert.deepEqual( edit.value.color, original.attributes.style.color );
	assert.equal( original.attributes.style.spacing.padding.top, undefined );
} );

test( 'missing editable content fails rather than appending a synthetic marker', () => {
	assert.throws( () =>
		existingBlockEdit(
			[ { name: 'core/post-title', attributes: {} } ],
			'Audit'
		)
	);
} );

test( 'evidence requires an exact inventory and completed meaningful edits', () => {
	const inventory = [ { type: 'pattern', slug: 'hidden' } ];
	const layout = {
		...inventory[ 0 ],
		success: true,
		stage: 'complete',
		edit: { attribute: 'content' },
	};
	assert.doesNotThrow( () =>
		assessEditorEvidence(
			{ success: true, layouts: [ layout ] },
			inventory
		)
	);
	for ( const result of [
		{ success: false, layouts: [ layout ] },
		{ success: true, layouts: [] },
		{ success: true, layouts: [ layout, layout ] },
		{ success: true, layouts: [ { ...layout, slug: 'unexpected' } ] },
		{ success: true, layouts: [ { ...layout, success: false } ] },
		{ success: true, layouts: [ { ...layout, stage: 'reload' } ] },
		{ success: true, layouts: [ { ...layout, edit: undefined } ] },
	] ) {
		assert.throws( () => assessEditorEvidence( result, inventory ) );
	}
} );
