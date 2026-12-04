const assert = require( 'node:assert/strict' );
const { test } = require( 'node:test' );
const { join } = require( 'node:path' );
const {
	layoutInventory,
	invalidBlocks,
	existingBlockEdit,
	unavailableCommerceBlocks,
	blockAtPath,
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
			path: [ 0, 0 ],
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

test( 'unavailable classification requires plugin absence and attributed placeholders in both trees', () => {
	const blocks = [
		{
			name: 'core/missing',
			attributes: { originalName: 'woocommerce/product-collection' },
		},
	];
	const state = {
		blocks,
		serialized: blocks,
		registered: [ 'core/missing', 'core/group' ],
	};
	assert.deepEqual( unavailableCommerceBlocks( state, false ), [
		'woocommerce/product-collection',
	] );
	for ( const version of [ '11.0.0', '11.3.1', undefined, null, true ] ) {
		assert.deepEqual( unavailableCommerceBlocks( state, version ), [] );
	}
	for ( const changed of [
		{ ...state, serialized: [] },
		{
			...state,
			blocks: [ ...blocks, { name: 'core/group', isValid: false } ],
		},
		{ ...state, serialized: [ ...blocks, { name: 'unknown/block' } ] },
		{
			...state,
			blocks: [
				{
					name: 'core/missing',
					attributes: { originalName: 'another-plugin/block' },
				},
			],
		},
		{ ...state, blocks: [ { name: 'core/missing', attributes: {} } ] },
	] ) {
		assert.deepEqual( unavailableCommerceBlocks( changed, false ), [] );
	}
} );

test( 'dependency evidence never counts as a commerce round-trip pass', () => {
	const inventory = [ { type: 'pattern', slug: 'catalog' } ];
	const layout = {
		...inventory[ 0 ],
		stage: 'dependency-unavailable',
		success: false,
		dependencies: [ 'woocommerce/product-collection' ],
	};
	const result = { success: true, woocommerce: false, layouts: [ layout ] };
	assert.doesNotThrow( () =>
		assessEditorEvidence( result, inventory, false )
	);
	for ( const version of [ '11.0.0', '11.3.1', undefined ] ) {
		assert.throws( () =>
			assessEditorEvidence( result, inventory, version )
		);
	}
	for ( const changed of [
		{ ...layout, success: true },
		{ ...layout, edit: { attribute: 'style' } },
		{ ...layout, dependencies: [] },
		{ ...layout, dependencies: [ 'unknown/block' ] },
	] ) {
		assert.throws( () =>
			assessEditorEvidence(
				{ ...result, layouts: [ changed ] },
				inventory,
				false
			)
		);
	}
} );

test( 'persisted edit lookup uses the exact selected block, not another matching block', () => {
	const blocks = [
		{
			name: 'core/group',
			innerBlocks: [
				{ name: 'core/heading', attributes: { content: 'Original' } },
				{
					name: 'core/heading',
					attributes: { content: 'Original Audit' },
				},
			],
		},
	];
	assert.equal(
		blockAtPath( blocks, [ 0, 0 ] ).attributes.content,
		'Original'
	);
	assert.equal(
		blockAtPath( blocks, [ 0, 1 ] ).attributes.content,
		'Original Audit'
	);
	assert.throws( () => blockAtPath( blocks, [ 0, 2 ] ) );
} );
