<?php
/**
 * Read-only inventory before disposable installation fixtures or editor writes.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'GITHUB_WORKSPACE' ) || ! in_array( getenv( 'SCREEN_SITE' ), array( getenv( 'GITHUB_WORKSPACE' ) . '/.cache/publishing-screen', getenv( 'GITHUB_WORKSPACE' ) . '/.cache/woocommerce-screen' ), true ) || realpath( ABSPATH ) !== realpath( getenv( 'SCREEN_SITE' ) ) || 'wooblocks' !== get_stylesheet() || ! in_array( get_option( 'blogname' ), array( 'Screening', 'Publishing Screening' ), true ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}

$wooblocks_saved = get_posts(
	array(
		'post_type'   => array( 'wp_template', 'wp_template_part' ),
		'post_status' => 'any',
		'numberposts' => -1,
		'fields'      => 'ids',
	)
);
if ( $wooblocks_saved ) {
	throw new RuntimeException( 'Saved layouts exist before the fresh-install check.' );
}

$wooblocks_products = get_posts(
	array(
		'post_type'   => array( 'product', 'product_variation' ),
		'post_status' => 'any',
		'numberposts' => 1,
		'fields'      => 'ids',
	)
);
if ( $wooblocks_products ) {
	throw new RuntimeException( 'Products exist before the fresh-install check.' );
}

$wooblocks_layouts = array();
foreach ( array(
	'templates' => 'wp_template',
	'parts'     => 'wp_template_part',
) as $wooblocks_directory => $wooblocks_type ) {
	foreach ( glob( get_stylesheet_directory() . '/' . $wooblocks_directory . '/*.html' ) as $wooblocks_file ) {
		$wooblocks_slug     = basename( $wooblocks_file, '.html' );
		$wooblocks_template = get_block_template( 'wooblocks//' . $wooblocks_slug, $wooblocks_type );
		if ( ! $wooblocks_template || empty( $wooblocks_template->content ) || 'theme' !== $wooblocks_template->source ) {
			throw new RuntimeException( 'Missing shipped fresh-install layout: ' . esc_html( $wooblocks_slug ) );
		}
		$wooblocks_layouts[] = array(
			'type'   => $wooblocks_type,
			'slug'   => $wooblocks_slug,
			'source' => $wooblocks_template->source,
		);
	}
}

$wooblocks_routes = array(
	'home'   => home_url( '/' ),
	'search' => add_query_arg( 's', 'fresh-install-no-matching-content-123456', home_url( '/' ) ),
	'404'    => add_query_arg( 'p', 2147483647, home_url( '/' ) ),
);
foreach ( array( 'post', 'page' ) as $wooblocks_type ) {
	$wooblocks_posts = get_posts(
		array(
			'post_type'   => $wooblocks_type,
			'numberposts' => 1,
		)
	);
	if ( ! $wooblocks_posts ) {
		throw new RuntimeException( 'Missing WordPress starter content.' );
	}
	$wooblocks_routes[ $wooblocks_type ] = get_permalink( $wooblocks_posts[0] );
}

WP_CLI::line(
	wp_json_encode(
		array(
			'wordpress'   => get_bloginfo( 'version' ),
			'php'         => PHP_VERSION,
			'woocommerce' => defined( 'WC_VERSION' ) ? WC_VERSION : false,
			'stylesheet'  => get_stylesheet(),
			'saved'       => $wooblocks_saved,
			'products'    => $wooblocks_products,
			'front'       => get_option( 'show_on_front' ),
			'front_id'    => (int) get_option( 'page_on_front' ),
			'blog_id'     => (int) get_option( 'page_for_posts' ),
			'logo'        => (int) get_theme_mod( 'custom_logo', 0 ),
			'layouts'     => $wooblocks_layouts,
			'routes'      => $wooblocks_routes,
		)
	)
);
