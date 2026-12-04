const assert = require( 'node:assert/strict' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { expect } = require( '@playwright/test' );
const {
	layoutInventory,
	invalidBlocks,
	existingBlockEdit,
	unavailableCommerceBlocks,
	blockAtPath,
} = require( './editor-layouts.cjs' );

async function auditEditorLayouts( page, output ) {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal( new URL( page.url() ).origin, 'http://127.0.0.1:8088' );
	const woocommerce = JSON.parse(
		readFileSync( join( output, 'fixtures.json' ), 'utf8' )
	).woocommerce;
	const results = { success: false, woocommerce, layouts: [] };
	try {
		const layouts = JSON.parse(
			readFileSync( join( output, 'editor-fixtures.json' ), 'utf8' )
		);
		const inventory = layoutInventory( join( __dirname, '../..' ) );
		assert.deepEqual(
			layouts.map( ( { type, slug } ) => ( { type, slug } ) ),
			inventory,
			'Fixture inventory must match every shipped layout in sorted order'
		);
		if ( woocommerce === false ) {
			await page.goto(
				'/wp-admin/site-editor.php?postId=wooblocks%2F%2Fpage&postType=wp_template&canvas=edit'
			);
			await expect
				.poll(
					() =>
						page.evaluate(
							() =>
								globalThis.wp?.blocks?.getBlockTypes().length ||
								0
						),
					{ timeout: 60000 }
				)
				.toBeGreaterThan( 0 );
		}
		for ( const layout of layouts ) {
			const { content, ...identity } = layout;
			const record = { ...identity, success: false, stage: 'open' };
			results.layouts.push( record );
			if ( woocommerce === false ) {
				assert.equal(
					typeof content,
					'string',
					'Resolved fixture content is required'
				);
				const preflight = await page.evaluate( ( markup ) => {
					const blocks = globalThis.wp.blocks.parse( markup );
					return {
						blocks,
						serialized: blocks,
						registered: globalThis.wp.blocks
							.getBlockTypes()
							.map( ( block ) => block.name ),
					};
				}, content );
				const dependencies = unavailableCommerceBlocks(
					preflight,
					woocommerce
				);
				if ( dependencies.length ) {
					record.stage = 'dependency-unavailable';
					record.dependencies = dependencies;
					record.classification = 'resolved-content-preflight';
					continue;
				}
			}
			if (
				process.env.WP_VERSION === '6.7' &&
				layout.type === 'wp_template_part'
			) {
				await page.goto(
					'/wp-admin/site-editor.php?postId=wooblocks%2F%2Fpage&postType=wp_template&canvas=edit'
				);
				await expect
					.poll(
						() =>
							page.evaluate(
								( slug ) =>
									globalThis.wp?.data
										?.select( 'core/block-editor' )
										?.getBlocks()
										.some(
											( block ) =>
												block.name ===
													'core/template-part' &&
												block.attributes.slug === slug
										),
								layout.slug
							),
						{ timeout: 60000 }
					)
					.toBe( true );
				const welcome = page.getByRole( 'button', {
					name: 'Get started',
					exact: true,
				} );
				if ( await welcome.isVisible() ) {
					await welcome.click();
				}
				await page.evaluate( ( slug ) => {
					const { wp } = globalThis;
					const part = wp.data
						.select( 'core/block-editor' )
						.getBlocks()
						.find(
							( block ) =>
								block.name === 'core/template-part' &&
								block.attributes.slug === slug
						);
					wp.data
						.dispatch( 'core/block-editor' )
						.selectBlock( part.clientId );
				}, layout.slug );
				await page
					.frameLocator( 'iframe[name="editor-canvas"]' )
					.getByRole( 'button', { name: /^(Edit|Edit original)$/ } )
					.click();
				record.navigation = 'native-template-part-toolbar';
			} else {
				await page.goto(
					`/wp-admin/site-editor.php?postId=${ encodeURIComponent( layout.id ) }&postType=${ layout.host }&canvas=edit`
				);
			}
			await expect
				.poll(
					() =>
						page.evaluate( () => ( {
							id: globalThis.wp?.data
								?.select( 'core/editor' )
								?.getCurrentPostId(),
							loaded: Boolean(
								globalThis.wp?.data
									?.select( 'core/block-editor' )
									?.getBlocks().length
							),
						} ) ),
					{ timeout: 60000 }
				)
				.toEqual( { id: layout.id, loaded: true } );
			record.editorURL = page.url();
			record.stage = 'validate-before';
			const before = await snapshot( page );
			const unavailable = unavailableCommerceBlocks(
				before,
				woocommerce
			);
			if ( unavailable.length ) {
				record.stage = 'dependency-unavailable';
				record.dependencies = unavailable;
				process.stdout.write(
					`Editor layout requires inactive WooCommerce: ${ layout.type }/${ layout.slug }\n`
				);
				continue;
			}
			assertValid( before, layout.id );
			await noRecoveryPrompts( page );
			record.edit = existingBlockEdit(
				before.blocks,
				`Editor audit ${ layout.type } ${ layout.slug }`
			);
			record.stage = 'edit';
			await page.evaluate(
				( edit ) =>
					globalThis.wp.data
						.dispatch( 'core/block-editor' )
						.updateBlockAttributes( edit.clientId, {
							[ edit.attribute ]: edit.value,
						} ),
				record.edit
			);
			const edited = await snapshot( page );
			assertValid( edited, layout.id );
			assert.notEqual(
				edited.content,
				before.content,
				'Existing content must actually change'
			);
			record.stage = 'save';
			await page.evaluate( async () =>
				globalThis.wp.data.dispatch( 'core/editor' ).savePost()
			);
			await expect
				.poll( () =>
					page.evaluate( () => {
						const editor =
							globalThis.wp.data.select( 'core/editor' );
						return (
							! editor.isSavingPost() &&
							! editor.isEditedPostDirty() &&
							editor.didPostSaveRequestSucceed()
						);
					} )
				)
				.toBe( true );
			const saved = await savedContent( page, layout );
			const persistedEdit = blockAtPath( saved.blocks, record.edit.path );
			assert.equal( persistedEdit.name, record.edit.name );
			assert.deepEqual(
				persistedEdit.attributes[ record.edit.attribute ],
				record.edit.value,
				'Server record must contain the exact existing-block edit'
			);
			record.stage = 'reload';
			await page.reload();
			await expect
				.poll(
					() =>
						page.evaluate(
							() =>
								globalThis.wp?.data
									?.select( 'core/block-editor' )
									?.getBlocks().length > 0
						),
					{ timeout: 60000 }
				)
				.toBe( true );
			const reloaded = await savedContent( page, layout );
			assert.equal(
				reloaded.content,
				saved.content,
				'Saved content must survive reload byte-for-byte'
			);
			const after = await snapshot( page );
			assertValid( after, layout.id );
			assert.deepEqual(
				blockAtPath( after.blocks, record.edit.path ).attributes[
					record.edit.attribute
				],
				record.edit.value,
				'Reloaded editor must retain the exact edit'
			);
			await noRecoveryPrompts( page );
			assert.equal(
				after.dirty,
				false,
				'Reloaded content must be saved, not an unsaved local edit'
			);
			record.stage = 'complete';
			record.success = true;
			process.stdout.write(
				`Editor round trip passed: ${ layout.type }/${ layout.slug }\n`
			);
		}
		assert.equal( results.layouts.length, inventory.length );
		results.summary = {
			passed: results.layouts.filter( ( layout ) => layout.success )
				.length,
			requiresWooCommerce: results.layouts.filter(
				( layout ) => layout.stage === 'dependency-unavailable'
			).length,
		};
		results.success = true;
	} catch ( error ) {
		results.error = error.message;
		throw error;
	} finally {
		writeFileSync(
			join( output, 'editor-results.json' ),
			JSON.stringify( results, null, 2 ) + '\n'
		);
	}
}

async function savedContent( page, layout ) {
	return page.evaluate( async ( entity ) => {
		const base =
			entity.host === 'wp_template_part' ? 'template-parts' : 'templates';
		const record = await globalThis.wp.apiFetch( {
			path: `/wp/v2/${ base }/${ entity.id }?context=edit`,
		} );
		function plain( blocks ) {
			return blocks.map( ( block ) => ( {
				name: block.name,
				attributes: {
					...block.attributes,
					...( block.attributes.content !== undefined
						? { content: String( block.attributes.content ) }
						: {} ),
				},
				innerBlocks: plain( block.innerBlocks ),
			} ) );
		}
		return {
			content: record.content.raw,
			blocks: plain( globalThis.wp.blocks.parse( record.content.raw ) ),
		};
	}, layout );
}

async function snapshot( page ) {
	return page.evaluate( () => {
		const { wp } = globalThis;
		function plain( blocks ) {
			return blocks.map( ( block ) => ( {
				name: block.name,
				clientId: block.clientId,
				isValid: block.isValid,
				attributes: {
					...block.attributes,
					...( block.attributes.content !== undefined
						? { content: String( block.attributes.content ) }
						: {} ),
				},
				innerBlocks: plain( block.innerBlocks ),
			} ) );
		}
		const editor = wp.data.select( 'core/editor' );
		const content = editor.getEditedPostContent();
		return {
			content,
			dirty: editor.isEditedPostDirty(),
			blocks: plain( wp.data.select( 'core/block-editor' ).getBlocks() ),
			serialized: plain( wp.blocks.parse( content ) ),
			registered: wp.blocks
				.getBlockTypes()
				.map( ( block ) => block.name ),
		};
	} );
}

function assertValid( state, id ) {
	assert.ok( state.blocks.length, `${ id }: empty editor` );
	assert.deepEqual(
		invalidBlocks( state.blocks, state.registered ),
		[],
		`${ id }: invalid editor blocks`
	);
	assert.deepEqual(
		invalidBlocks( state.serialized, state.registered ),
		[],
		`${ id }: invalid serialized blocks`
	);
}

async function noRecoveryPrompts( page ) {
	await expect( page.locator( '.block-editor-warning' ) ).toHaveCount( 0 );
	for ( const frame of page
		.frames()
		.filter( ( candidate ) => candidate !== page.mainFrame() ) ) {
		await expect( frame.locator( '.block-editor-warning' ) ).toHaveCount(
			0
		);
	}
	await expect(
		page.getByRole( 'button', { name: /Attempt (?:block )?recovery/i } )
	).toHaveCount( 0 );
}

module.exports = { auditEditorLayouts };
