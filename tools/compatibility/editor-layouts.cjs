const { readdirSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

function layoutInventory( root ) {
	return [
		[ 'templates', '.html', 'wp_template' ],
		[ 'parts', '.html', 'wp_template_part' ],
		[ 'patterns', '.php', 'pattern' ],
	].flatMap( ( [ directory, extension, type ] ) =>
		readdirSync( join( root, directory ) )
			.filter( ( filename ) => filename.endsWith( extension ) )
			.sort()
			.map( ( filename ) => ( {
				type,
				slug: filename.slice( 0, -extension.length ),
			} ) )
	);
}

function invalidBlocks( blocks, registered ) {
	return blocks.flatMap( ( block ) => [
		...( block.isValid === false ||
		! registered.includes( block.name ) ||
		[ 'core/missing', 'core/pattern' ].includes( block.name )
			? [ block.name ]
			: [] ),
		...invalidBlocks( block.innerBlocks || [], registered ),
	] );
}

function existingBlockEdit( blocks, marker ) {
	function flatten( children, parent = [] ) {
		return children.flatMap( ( block, index ) => {
			const path = [ ...parent, index ];
			return [
				{ ...block, path },
				...flatten( block.innerBlocks || [], path ),
			];
		} );
	}
	const flattened = flatten( blocks );
	const textBlock = flattened.find(
		( block ) =>
			[ 'core/heading', 'core/paragraph', 'core/button' ].includes(
				block.name
			) && typeof block.attributes.content === 'string'
	);
	if ( textBlock ) {
		return {
			clientId: textBlock.clientId,
			path: textBlock.path,
			name: textBlock.name,
			attribute: 'content',
			value: `${ textBlock.attributes.content } ${ marker }`,
		};
	}
	const container = flattened.find(
		( block ) => block.name === 'core/group'
	);
	if ( ! container ) {
		throw new Error(
			'No existing editable text or containing Group block.'
		);
	}
	const style = container.attributes.style || {};
	return {
		clientId: container.clientId,
		path: container.path,
		name: container.name,
		attribute: 'style',
		value: {
			...style,
			spacing: {
				...style.spacing,
				padding: {
					...style.spacing?.padding,
					top:
						style.spacing?.padding?.top === '13px'
							? '17px'
							: '13px',
				},
			},
		},
	};
}

function unavailableCommerceBlocks( state, woocommerce ) {
	if ( woocommerce !== false ) {
		return [];
	}
	const dependencies = [];
	for ( const blocks of [ state.blocks, state.serialized ] ) {
		const flattened = blocks.flatMap( function flatten( block ) {
			return [ block, ...( block.innerBlocks || [] ).flatMap( flatten ) ];
		} );
		const missing = flattened.filter(
			( block ) => block.name === 'core/missing'
		);
		if (
			! missing.length ||
			invalidBlocks( blocks, state.registered ).length !==
				missing.length ||
			missing.some(
				( block ) =>
					! /^woocommerce\/[a-z0-9-]+$/.test(
						block.attributes?.originalName || ''
					)
			)
		) {
			return [];
		}
		dependencies.push(
			...missing.map( ( block ) => block.attributes.originalName )
		);
	}
	return [ ...new Set( dependencies ) ];
}

function blockAtPath( blocks, path ) {
	let block;
	for ( const index of path ) {
		block = blocks[ index ];
		if ( ! block ) {
			throw new Error( 'The edited block is missing after reload.' );
		}
		blocks = block.innerBlocks || [];
	}
	return block;
}

module.exports = {
	layoutInventory,
	invalidBlocks,
	existingBlockEdit,
	unavailableCommerceBlocks,
	blockAtPath,
};
