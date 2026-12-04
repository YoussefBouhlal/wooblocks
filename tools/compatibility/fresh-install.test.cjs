const assert = require( 'node:assert/strict' );
const { spawnSync } = require( 'node:child_process' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const { test } = require( 'node:test' );
const {
	freshRouteEntries,
	assessFreshEvidence,
} = require( './fresh-install.cjs' );

const inventory = [
	{ type: 'wp_template', slug: 'index' },
	{ type: 'wp_template_part', slug: 'header' },
	{ type: 'pattern', slug: 'header' },
];
const baseURL = 'http://127.0.0.1:8088';
const versions = { wordpress: '6.8', php: '7.4', woocommerce: false };
function fixture() {
	const state = {
		wordpress: '6.8',
		php: '7.4.33',
		woocommerce: false,
		stylesheet: 'wooblocks',
		saved: [],
		products: [],
		front: 'posts',
		front_id: 0,
		blog_id: 0,
		logo: 0,
		layouts: inventory
			.slice( 0, 2 )
			.map( ( layout ) => ( { ...layout, source: 'theme' } ) ),
		routes: Object.fromEntries(
			[ 'home', 'search', '404', 'post', 'page' ].map( ( route ) => [
				route,
				`${ baseURL }/?route=${ route }`,
			] )
		),
	};
	return {
		success: true,
		errors: [],
		before: state,
		after: JSON.parse( JSON.stringify( state ) ),
		passed: [ 1280, 390 ].flatMap( ( width ) =>
			[ 'home', 'search', '404', 'post', 'page' ].map( ( route ) => ( {
				width,
				route,
			} ) )
		),
	};
}
test( 'browser traversal keeps journey order despite the numeric 404 object key', () => {
	const result = fixture();
	result.passed = [ 1280, 390 ].flatMap( ( width ) =>
		freshRouteEntries( result.before.routes ).map( ( [ route ] ) => ( {
			width,
			route,
		} ) )
	);
	assessFreshEvidence( result, inventory, versions, baseURL );
} );

test( 'accepts complete untouched publishing and commerce evidence', () => {
	assessFreshEvidence( fixture(), inventory, versions, baseURL );
	for ( const woocommerce of [ '11.0.0', '11.3.1' ] ) {
		const evidence = fixture();
		evidence.before.woocommerce = woocommerce;
		evidence.after.woocommerce = woocommerce;
		assessFreshEvidence(
			evidence,
			inventory,
			{ ...versions, woocommerce },
			baseURL
		);
	}
} );
for ( const [ name, change ] of Object.entries( {
	'incomplete run': ( result ) => {
		result.success = false;
	},
	'saved template': ( result ) => {
		result.before.saved.push( 12 );
	},
	'seeded product': ( result ) => {
		result.before.products.push( 15 );
	},
	'custom front page': ( result ) => {
		result.before.front = 'page';
	},
	'assigned homepage': ( result ) => {
		result.before.front_id = 2;
	},
	'assigned blog': ( result ) => {
		result.before.blog_id = 2;
	},
	'custom logo': ( result ) => {
		result.before.logo = 2;
	},
	'missing layout': ( result ) => {
		result.before.layouts.pop();
	},
	'overridden layout': ( result ) => {
		result.before.layouts[ 0 ].source = 'custom';
	},
	'wrong WordPress': ( result ) => {
		result.before.wordpress = '6.7';
	},
	'wrong PHP': ( result ) => {
		result.before.php = '8.3.37';
	},
	'wrong WooCommerce': ( result ) => {
		result.before.woocommerce = '11.0.0';
	},
	'wrong theme': ( result ) => {
		result.before.stylesheet = 'other';
	},
	'external route': ( result ) => {
		result.before.routes.home = 'https://example.com/';
	},
	'missing route': ( result ) => {
		delete result.before.routes.post;
	},
	'post-browser mutation': ( result ) => {
		result.after.routes.page += '&changed=1';
	},
	'browser error': ( result ) => {
		result.errors.push( 'Failed resource' );
	},
	'missing viewport': ( result ) => {
		result.passed = result.passed.slice( 0, 5 );
	},
	'duplicate route': ( result ) => {
		result.passed[ 1 ] = result.passed[ 0 ];
	},
} ) ) {
	test( `rejects ${ name }`, () => {
		const result = fixture();
		change( result );
		assert.throws( () =>
			assessFreshEvidence( result, inventory, versions, baseURL )
		);
	} );
}

test( 'PHP inventory refuses execution outside disposable CI before touching WordPress', () => {
	const result = spawnSync(
		'php',
		[ join( __dirname, 'fresh-install.php' ) ],
		{
			encoding: 'utf8',
			env: { ...process.env, GITHUB_ACTIONS: 'false' },
		}
	);
	assert.equal( result.status, 255 );
	assert.match(
		result.stdout + result.stderr,
		/Only run in the disposable screening installation/
	);
	assert.doesNotMatch( result.stdout + result.stderr, /undefined function/i );
} );

for ( const name of [ 'publishing', 'woocommerce' ] ) {
	test( `${ name } workflow gates all fixture writes on untouched browser evidence`, () => {
		const workflow = readFileSync(
			join(
				__dirname,
				`../../.github/workflows/${ name }-compatibility.yml`
			),
			'utf8'
		);
		const checkpoint = workflow.indexOf(
			'node tools/compatibility/fresh-install.cjs\n'
		);
		assert.ok(
			checkpoint > workflow.indexOf( 'wp theme activate wooblocks' )
		);
		assert.ok(
			checkpoint >
				workflow.indexOf( 'playwright" install --with-deps chromium' )
		);
		assert.ok( checkpoint > workflow.indexOf( "trap 'kill" ) );
		for ( const seed of [
			name === 'publishing' ? 'publishing-seed.php' : 'seed.php',
			'editor-seed.php',
		] ) {
			const command = `wp eval-file tools/compatibility/${ seed }`;
			assert.ok( workflow.indexOf( command ) > checkpoint );
			assert.equal(
				workflow.indexOf( command ),
				workflow.lastIndexOf( command )
			);
		}
		assert.match(
			workflow,
			/if: always\(\)[\s\S]*node tools\/compatibility\/fresh-install.cjs --verify/
		);
		assert.ok(
			workflow.includes( '> "$SCREEN_OUTPUT/editor-fixtures.json"' )
		);
		assert.ok( workflow.includes( 'SCREEN_PHP_SERIES:' ) );
	} );
}
