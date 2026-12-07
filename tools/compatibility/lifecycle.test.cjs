const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { test } = require( 'node:test' );
const { assessLifecycleEvidence } = require( './lifecycle.cjs' );

test( 'real WordPress parser recovers only the public assigned shop from an empty stale product query', () => {
	const core = process.env.SCREEN_SITE || join( __dirname, '../../../../..' );
	const result = spawnSync(
		'php',
		[
			'-d',
			'display_errors=1',
			'-r',
			`
		define( 'ABSPATH', getenv( 'WB_TEST_CORE' ) . '/' );
		require ABSPATH . 'wp-includes/plugin.php';
		require ABSPATH . 'wp-includes/class-wp.php';
		require ABSPATH . 'wp-includes/class-wp-matchesmapregex.php';
		function home_url() { return 'http://example.test/'; }
		function get_post_types() { return array(); }
		function get_taxonomies() { return array(); }
		function is_admin() { return false; }
		function wp_resolve_numeric_slug_conflicts( $query ) { return $query; }
		function get_option( $name ) { return 'woocommerce_shop_page_id' === $name ? 5 : false; }
		function absint( $value ) { return abs( (int) $value ); }
		function get_post( $id ) { return $GLOBALS['shop']; }
		function is_post_publicly_viewable( $post ) { return 'publish' === $post->post_status; }
		function get_page_uri( $post ) { return $GLOBALS['shop_path']; }
		$GLOBALS['shop'] = (object) array( 'ID' => 5, 'post_type' => 'page', 'post_status' => 'publish' );
		$GLOBALS['shop_path'] = 'merchant-shop';
		require getenv( 'WB_TEST_THEME' ) . '/functions.php';
		$wp_rewrite = new class {
			public $index = 'index.php';
			public $use_verbose_page_rules = false;
			public function wp_rewrite_rules() { return array( '(.+?)/?$' => 'index.php?post_type=product' ); }
		};
		$_SERVER['PHP_SELF'] = '/index.php';
		$check = static function ( $path, $get, $expected ) {
			$_SERVER['REQUEST_URI'] = '/' . $path . '/';
			$_GET = $get;
			$_POST = array();
			$request = new WP();
			$request->parse_request();
			if ( $request->query_vars !== $expected ) { throw new RuntimeException( 'Wrong route: ' . json_encode( $request->query_vars ) ); }
		};
		$check( 'merchant-shop', array(), array( 'page_id' => 5 ) );
		$check( 'unrelated', array(), array() );
		$check( 'merchant-shop', array( 's' => 'shirt' ), array( 's' => 'shirt' ) );
		$GLOBALS['shop']->post_status = 'private';
		$check( 'merchant-shop', array(), array() );
		$GLOBALS['shop']->post_status = 'publish';
		$GLOBALS['shop_path'] = 'parent/merchant-shop';
		$check( 'parent/merchant-shop', array(), array( 'page_id' => 5 ) );
		$GLOBALS['shop']->post_type = 'post';
		$check( 'parent/merchant-shop', array(), array() );
		eval( 'class WooCommerce {}' );
		$GLOBALS['shop']->post_type = 'page';
		$check( 'parent/merchant-shop', array(), array() );
		echo 'REAL_PARSER_RECOVERY_PASS';
	`,
		],
		{
			encoding: 'utf8',
			env: {
				...process.env,
				WB_TEST_CORE: core,
				WB_TEST_THEME: join( __dirname, '../..' ),
			},
		}
	);
	assert.equal( result.status, 0, result.stdout + result.stderr );
	assert.equal( result.stdout, 'REAL_PARSER_RECOVERY_PASS' );
} );

function fixture() {
	const configuration = {
		woocommerce: '11.0.0',
		order: 'commerce-first',
		permalink: 'plain',
	};
	const evidence = {
		configuration,
		success: true,
		errors: [],
		states: [ 'defaults', 'saved' ].flatMap( ( layout ) =>
			[ 'active', 'inactive', 'reactivated' ].map( ( phase ) => ( {
				layout,
				phase,
				state: {
					active: phase !== 'inactive',
					wordpress: '7.1.5',
					php: '8.3.37',
					woocommerce:
						phase === 'inactive'
							? false
							: configuration.woocommerce,
					persistent: {
						posts: Object.fromEntries(
							Array.from(
								{ length: layout === 'saved' ? 7 : 4 },
								( unused, index ) => [
									index + 12,
									{ post_content: layout },
								]
							)
						),
						options: { permalink_structure: '' },
					},
				},
			} ) )
		),
		passed: [ 'defaults', 'saved' ].flatMap( ( layout ) =>
			[ 'active', 'inactive', 'reactivated' ].flatMap( ( phase ) =>
				[ 1280, 390 ].map( ( width ) => ( { layout, phase, width } ) )
			)
		),
	};
	for ( const entry of evidence.states ) {
		entry.after = structuredClone( entry.state );
	}
	return evidence;
}

test( 'accepts complete lifecycle evidence for every approved matrix combination', () => {
	for ( const woocommerce of [ '11.0.0', '11.3.1' ] ) {
		for ( const order of [ 'commerce-first', 'theme-first' ] ) {
			for ( const [ permalink, structure ] of Object.entries( {
				plain: '',
				'post-name': '/%postname%/',
				custom: '/journal/%postname%/',
			} ) ) {
				const evidence = fixture();
				evidence.configuration = { woocommerce, order, permalink };
				for ( const entry of evidence.states ) {
					entry.state.woocommerce = entry.state.active
						? woocommerce
						: false;
					entry.state.persistent.options.permalink_structure =
						structure;
					entry.after = structuredClone( entry.state );
				}
				assessLifecycleEvidence( evidence, evidence.configuration );
			}
		}
	}
} );

for ( const [ name, change ] of Object.entries( {
	'incomplete execution': ( evidence ) => {
		evidence.success = false;
	},
	'browser error': ( evidence ) => {
		evidence.errors.push( 'Unexpected error' );
	},
	'missing phase': ( evidence ) => {
		evidence.states.pop();
	},
	'failed deactivation': ( evidence ) => {
		evidence.states[ 1 ].state.active = true;
	},
	'changed merchant content': ( evidence ) => {
		evidence.states[ 1 ].state.persistent.posts[ 12 ].post_content =
			'rewritten';
	},
	'changed assignment': ( evidence ) => {
		evidence.states[ 2 ].state.persistent.options.cart = 99;
	},
	'empty preservation inventory': ( evidence ) => {
		for ( const entry of evidence.states ) {
			entry.state.persistent.posts = {};
			entry.after = structuredClone( entry.state );
		}
	},
	'post-browser mutation': ( evidence ) => {
		evidence.states[ 5 ].after.persistent.posts[ 12 ].post_content =
			'changed';
	},
	'wrong permalink': ( evidence ) => {
		evidence.states[ 0 ].state.persistent.options.permalink_structure =
			'/wrong/';
	},
	'wrong WooCommerce': ( evidence ) => {
		evidence.states[ 0 ].state.woocommerce = '10.0.0';
	},
	'wrong WordPress': ( evidence ) => {
		evidence.states[ 0 ].state.wordpress = '6.8';
	},
	'wrong PHP': ( evidence ) => {
		evidence.states[ 0 ].state.php = '7.4.33';
	},
	'missing mobile journey': ( evidence ) => {
		evidence.passed.pop();
	},
	'duplicate journey': ( evidence ) => {
		evidence.passed[ 1 ] = evidence.passed[ 0 ];
	},
} ) ) {
	test( `rejects ${ name }`, () => {
		const evidence = fixture();
		change( evidence );
		assert.throws( () =>
			assessLifecycleEvidence( evidence, evidence.configuration )
		);
	} );
}

test( 'fixture refuses execution outside a disposable installation before loading WordPress', () => {
	const result = spawnSync( 'php', [ join( __dirname, 'lifecycle.php' ) ], {
		encoding: 'utf8',
	} );
	assert.equal( result.status, 255 );
	assert.match(
		result.stdout + result.stderr,
		/Only run in the disposable screening installation/
	);
	assert.doesNotMatch( result.stdout + result.stderr, /undefined function/i );
} );

test( 'workflow keeps lifecycle opt-in, after seeding, and before editor overrides', () => {
	const workflow = readFileSync(
		join(
			__dirname,
			'../../.github/workflows/woocommerce-compatibility.yml'
		),
		'utf8'
	);
	assert.match(
		workflow,
		/lifecycle:\n\s+description:[^\n]+\n\s+default: false\n\s+type: boolean/
	);
	const checkpoint = workflow.indexOf(
		'node tools/compatibility/fresh-install.cjs\n'
	);
	const seed = workflow.indexOf(
		'wp eval-file tools/compatibility/seed.php'
	);
	const lifecycle = workflow.indexOf(
		'node tools/compatibility/lifecycle.cjs\n'
	);
	const editor = workflow.indexOf(
		'wp eval-file tools/compatibility/editor-seed.php'
	);
	assert.ok(
		checkpoint > 0 &&
			seed > checkpoint &&
			lifecycle > seed &&
			editor > lifecycle
	);
	assert.match(
		workflow.slice( seed, lifecycle ),
		/if \[\[ "\$SCREEN_LIFECYCLE" == true \]\]; then/
	);
	assert.ok(
		workflow.includes( 'matrix.woocommerce' ) &&
			workflow.includes( 'matrix.activation' ) &&
			workflow.includes( 'matrix.permalink' )
	);
	const afterSnapshot = workflow.indexOf(
		'"$SCREEN_OUTPUT/php-after-activation.log"'
	);
	assert.ok(
		workflow.indexOf(
			'if [[ "$SCREEN_ACTIVATION_ORDER" == theme-first ]]'
		) > afterSnapshot
	);
} );
