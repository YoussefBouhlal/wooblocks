const assert = require( 'node:assert/strict' );
const { execFileSync } = require( 'node:child_process' );
const { readFileSync, writeFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { chromium, expect } = require( '@playwright/test' );
const { auditEditorLayouts } = require( './editor-screen.cjs' );

async function main() {
	assert.equal( process.env.GITHUB_ACTIONS, 'true' );
	assert.equal(
		process.env.SCREEN_SITE,
		join( process.env.GITHUB_WORKSPACE, '.cache/publishing-screen' )
	);
	assert.equal( process.env.SCREEN_BASE_URL, 'http://127.0.0.1:8088' );
	const output = process.env.SCREEN_OUTPUT;
	const fixtures = JSON.parse(
		readFileSync( join( output, 'fixtures.json' ), 'utf8' )
	);
	assert.equal( fixtures.wordpress, process.env.WP_VERSION );
	assert.equal( fixtures.woocommerce, false );
	const browser = await chromium.launch();
	const context = await browser.newContext( {
		baseURL: process.env.SCREEN_BASE_URL,
	} );
	await context.tracing.start( { screenshots: true, snapshots: true } );
	const page = await context.newPage();
	const errors = [];
	const expectedErrors = [];
	const passed = [];
	const missingURL = `${ process.env.SCREEN_BASE_URL }/?p=2147483647`;
	let success = false;
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );
	page.on( 'console', ( message ) => {
		if ( message.type() !== 'error' ) {
			return;
		}
		if (
			message.location().url === missingURL &&
			message.text() ===
				'Failed to load resource: the server responded with a status of 404 (Not Found)'
		) {
			expectedErrors.push( message.text() );
		} else {
			errors.push( message.text() );
		}
	} );
	async function visit( url, status = 200 ) {
		const response = await page.goto( url );
		assert.equal( response.status(), status, url );
		await expect( page.locator( 'main' ) ).toHaveCount( 1 );
		await expect( page.locator( 'main' ) ).toBeVisible();
		await expect(
			page.locator( '[class*="wp-block-woocommerce-"]' )
		).toHaveCount( 0 );
	}
	function option( name, value ) {
		execFileSync(
			'wp',
			[
				'option',
				'update',
				name,
				String( value ),
				`--path=${ process.env.SCREEN_SITE }`,
			],
			{ stdio: 'inherit' }
		);
	}
	try {
		await expect
			.poll(
				async () => {
					try {
						return ( await context.request.get( '/' ) ).status();
					} catch {
						return 0;
					}
				},
				{ timeout: 30000 }
			)
			.toBe( 200 );
		for ( const width of [ 1280, 390 ] ) {
			await page.setViewportSize( { width, height: 900 } );
			await visit( '/' );
			await expect(
				page.locator( 'main .wp-block-post-title' ).first()
			).toBeVisible();
			const pagination = page.locator(
				'main .wp-block-query-pagination-next'
			);
			await expect( pagination ).toBeVisible();
			const firstPage = await page.locator( 'main' ).innerText();
			await pagination.click();
			await expect( page.locator( 'main' ) ).not.toHaveText( firstPage );
			await expect(
				page.locator( 'main .wp-block-post-title' ).first()
			).toBeVisible();
			await visit( fixtures.post );
			await expect( page.locator( 'main' ) ).toContainText(
				'Publishing body 1'
			);
			await expect(
				page.locator( '.wp-block-comment-content' )
			).toHaveCount( 2 );
			await page.locator( '.wp-block-comments-pagination-next' ).click();
			await expect(
				page.locator( '.wp-block-comment-content' )
			).toHaveCount( 1 );
			await expect(
				page.locator( '.wp-block-comment-content' )
			).toContainText( 'Publishing comment 3' );
			await visit( fixtures.page );
			await expect( page.locator( 'main' ) ).toContainText(
				'Ordinary page body'
			);
			await visit( fixtures.archive );
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 2 );
			await page
				.locator( 'main .wp-block-query-pagination-next' )
				.click();
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 2 );
			await visit( '/?s=Publishing+sample' );
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 2 );
			await visit( '/?s=publishing-no-matching-content-123456' );
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 0 );
			await expect( page.locator( 'main' ) ).toContainText(
				/No results/i
			);
			await visit( missingURL, 404 );
			await expect(
				page.locator( 'main input[type="search"]' )
			).toBeVisible();
			await page
				.locator( 'main input[type="search"]' )
				.fill( 'Publishing sample' );
			await page.locator( 'main input[type="search"]' ).press( 'Enter' );
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 2 );
			await visit( fixtures.paginated );
			await expect( page.locator( 'main' ) ).toContainText(
				'Content section one'
			);
			await page.locator( '.post-nav-links a' ).last().click();
			await expect( page.locator( 'main' ) ).toContainText(
				'Content section two'
			);
			await expect( page.locator( 'main' ) ).not.toContainText(
				'Content section one'
			);
			await context.clearCookies();
			await visit( fixtures.protected );
			await expect( page.locator( 'main' ) ).not.toContainText(
				'Protected publishing body'
			);
			await page
				.locator( 'input[name="post_password"]' )
				.fill( 'wrong-password' );
			await page
				.locator( 'input[name="post_password"]' )
				.press( 'Enter' );
			await expect(
				page.locator( 'input[name="post_password"]' )
			).toBeVisible();
			await expect( page.locator( 'main' ) ).not.toContainText(
				'Protected publishing body'
			);
			await page
				.locator( 'input[name="post_password"]' )
				.fill( 'publishing-password' );
			await page
				.locator( 'input[name="post_password"]' )
				.press( 'Enter' );
			await expect( page.locator( 'main' ) ).toContainText(
				'Protected publishing body'
			);
			await visit( fixtures.page );
			const navigation = page.locator( 'header nav' );
			if ( width === 390 ) {
				const opener = navigation.locator(
					'.wp-block-navigation__responsive-container-open'
				);
				await opener.focus();
				await page.keyboard.press( 'Enter' );
				await expect( navigation.getByRole( 'dialog' ) ).toBeVisible();
				await page.keyboard.press( 'Escape' );
				await expect( navigation.getByRole( 'dialog' ) ).toHaveCount(
					0
				);
				await expect( opener ).toBeFocused();
			}
			const homeLink = navigation.getByRole( 'link', {
				name: 'Home',
				exact: true,
			} );
			if ( width === 390 ) {
				await navigation
					.locator(
						'.wp-block-navigation__responsive-container-open'
					)
					.click();
			}
			await homeLink.focus();
			await page.keyboard.press( 'Enter' );
			await expect( page ).toHaveURL(
				`${ process.env.SCREEN_BASE_URL }/`
			);
			await expect(
				page.locator( 'main .wp-block-post-title' ).first()
			).toBeVisible();
			await page.screenshot( {
				path: join( output, `publishing-${ width }.png` ),
				fullPage: true,
			} );
			passed.push(
				`${ width }px: recent posts, pagination, post, comments, page, archive, search, 404 recovery, protected content, content pagination, keyboard navigation`
			);
		}
		option( 'page_on_front', fixtures.front_id );
		option( 'page_for_posts', fixtures.blog_id );
		option( 'show_on_front', 'page' );
		for ( const width of [ 1280, 390 ] ) {
			await page.setViewportSize( { width, height: 900 } );
			await visit( '/' );
			await expect( page.locator( 'main' ) ).toContainText(
				'Static publishing homepage'
			);
			await visit( fixtures.blog );
			await expect(
				page.locator( 'main .wp-block-post-title' )
			).toHaveCount( 2 );
		}
		passed.push(
			'Static homepage and separate posts index at both widths'
		);
		await context.clearCookies();
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( '/wp-login.php' );
		await page.locator( '#user_login' ).fill( 'screen-admin' );
		await page
			.locator( '#user_pass' )
			.fill( process.env.SCREEN_ADMIN_PASSWORD );
		await page.locator( '#wp-submit' ).click();
		await page.waitForURL( '**/wp-admin/**' );
		await auditEditorLayouts( page, output );
		await page.goto(
			'/wp-admin/site-editor.php?postId=wooblocks%2F%2Fpage&postType=wp_template&canvas=edit'
		);
		await expect
			.poll(
				() =>
					page.evaluate( () =>
						globalThis.wp?.data
							?.select( 'core/editor' )
							?.getCurrentPostId()
					),
				{ timeout: 60000 }
			)
			.toBe( 'wooblocks//page' );
		const marker = 'Publishing compatibility saved';
		await page.evaluate( ( text ) => {
			const { wp } = globalThis;
			const mainBlock = wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.find( ( block ) => block.attributes.tagName === 'main' );
			if ( ! mainBlock ) {
				throw new Error( 'The page template main block did not load.' );
			}
			wp.data.dispatch( 'core/block-editor' ).insertBlocks(
				wp.blocks.createBlock( 'core/paragraph', {
					content: text,
				} ),
				undefined,
				mainBlock.clientId
			);
		}, marker );
		await page.evaluate( async () =>
			globalThis.wp.data.dispatch( 'core/editor' ).savePost()
		);
		await page.reload();
		await expect
			.poll(
				() =>
					page.evaluate(
						() =>
							globalThis.wp?.data
								?.select( 'core/editor' )
								?.getEditedPostContent() || ''
					),
				{ timeout: 60000 }
			)
			.toContain( marker );
		const invalid = await page.evaluate( () => {
			const { wp } = globalThis;
			function check( blocks ) {
				return blocks.flatMap( ( block ) => [
					...( block.isValid === false ||
					! wp.blocks.getBlockType( block.name )
						? [ block.name ]
						: [] ),
					...check( block.innerBlocks ),
				] );
			}
			return check( wp.data.select( 'core/block-editor' ).getBlocks() );
		} );
		assert.deepEqual(
			invalid,
			[],
			'Invalid or unregistered publishing editor blocks'
		);
		await visit( fixtures.page );
		await expect( page.locator( 'main' ) ).toContainText( marker );
		passed.push(
			'Page template editor insert, save, reload, recursive block validation, frontend persistence'
		);
		assert.deepEqual( errors, [], 'Unexpected browser errors' );
		success = true;
	} catch ( error ) {
		await page
			.screenshot( {
				path: join( output, 'failure.png' ),
				fullPage: true,
			} )
			.catch( () => {} );
		throw error;
	} finally {
		writeFileSync(
			join( output, 'browser-results.json' ),
			JSON.stringify(
				{ success, passed, errors, expectedErrors },
				null,
				2
			) + '\n'
		);
		await context.tracing.stop( { path: join( output, 'trace.zip' ) } );
		await browser.close();
	}
}

main().catch( ( error ) => {
	process.stderr.write( `${ error.stack }\n` );
	process.exitCode = 1;
} );
