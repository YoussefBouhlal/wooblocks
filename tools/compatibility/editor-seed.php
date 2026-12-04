<?php
/**
 * Editor inventory for disposable compatibility installations only.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'wooblocks' !== get_stylesheet() || ! in_array( get_option( 'blogname' ), array( 'Screening', 'Publishing Screening' ), true ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}

$wooblocks_layouts = array();
foreach ( array(
	'templates' => 'wp_template',
	'parts'     => 'wp_template_part',
) as $wooblocks_directory => $wooblocks_type ) {
	foreach ( glob( get_stylesheet_directory() . '/' . $wooblocks_directory . '/*.html' ) as $wooblocks_file ) {
		$wooblocks_slug     = basename( $wooblocks_file, '.html' );
		$wooblocks_id       = 'wooblocks//' . $wooblocks_slug;
		$wooblocks_template = get_block_template( $wooblocks_id, $wooblocks_type );
		if ( ! $wooblocks_template || empty( $wooblocks_template->content ) || 'theme' !== $wooblocks_template->source ) {
			throw new RuntimeException( 'Missing shipped editor layout: ' . esc_html( $wooblocks_id ) );
		}
		$wooblocks_layouts[] = array(
			'type'    => $wooblocks_type,
			'slug'    => $wooblocks_slug,
			'id'      => $wooblocks_id,
			'host'    => $wooblocks_type,
			'source'  => $wooblocks_template->source,
			'content' => serialize_blocks( resolve_pattern_blocks( parse_blocks( $wooblocks_template->content ) ) ),
		);
	}
}

$wooblocks_registry = WP_Block_Patterns_Registry::get_instance();
foreach ( glob( get_stylesheet_directory() . '/patterns/*.php' ) as $wooblocks_file ) {
	$wooblocks_headers = get_file_data( $wooblocks_file, array( 'slug' => 'Slug' ) );
	$wooblocks_name    = $wooblocks_headers['slug'];
	$wooblocks_pattern = $wooblocks_registry->get_registered( $wooblocks_name );
	if ( ! $wooblocks_pattern || empty( $wooblocks_pattern['content'] ) ) {
		throw new RuntimeException( 'Missing registered pattern: ' . esc_html( $wooblocks_name ) );
	}
	$wooblocks_slug    = basename( $wooblocks_file, '.php' );
	$wooblocks_content = serialize_blocks( resolve_pattern_blocks( parse_blocks( $wooblocks_pattern['content'] ) ) );
	$wooblocks_content = get_comment_delimited_block_content( 'core/group', array(), '<div class="wp-block-group">' . $wooblocks_content . '</div>' );
	$wooblocks_post    = wp_insert_post(
		array(
			'post_type'    => 'wp_template',
			'post_status'  => 'publish',
			'post_name'    => 'audit-pattern-' . $wooblocks_slug,
			'post_title'   => 'Pattern audit: ' . $wooblocks_slug,
			'post_content' => wp_slash( $wooblocks_content ),
		),
		true
	);
	if ( is_wp_error( $wooblocks_post ) ) {
		throw new RuntimeException( esc_html( $wooblocks_post->get_error_message() ) );
	}
	$wooblocks_terms = wp_set_object_terms( $wooblocks_post, 'wooblocks', 'wp_theme' );
	if ( is_wp_error( $wooblocks_terms ) ) {
		throw new RuntimeException( esc_html( $wooblocks_terms->get_error_message() ) );
	}
	$wooblocks_layouts[] = array(
		'type'     => 'pattern',
		'slug'     => $wooblocks_slug,
		'id'       => 'wooblocks//audit-pattern-' . $wooblocks_slug,
		'host'     => 'wp_template',
		'pattern'  => $wooblocks_name,
		'inserter' => $wooblocks_pattern['inserter'] ?? true,
		'content'  => $wooblocks_content,
	);
}

WP_CLI::line( wp_json_encode( $wooblocks_layouts ) );
