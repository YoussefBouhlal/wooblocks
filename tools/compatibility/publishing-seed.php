<?php
/**
 * Publishing fixtures for a disposable compatibility installation only.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Publishing Screening' !== get_option( 'blogname' ) ) {
	throw new RuntimeException( 'Only run in the disposable publishing installation.' );
}

if ( class_exists( 'WooCommerce' ) || get_option( 'active_plugins' ) || get_stylesheet() !== 'wooblocks' || get_bloginfo( 'version' ) !== getenv( 'WP_VERSION' ) ) {
	throw new RuntimeException( 'Expected the requested WordPress release, WooBlocks, and no active plugins.' );
}

$wooblocks_insert = static function ( $title, $content, $extra = array() ) {
	$result = wp_insert_post(
		array_merge(
			array(
				'post_title'     => $title,
				'post_content'   => $content,
				'post_status'    => 'publish',
				'post_type'      => 'post',
				'comment_status' => 'open',
			),
			$extra
		),
		true
	);
	if ( is_wp_error( $result ) ) {
		throw new RuntimeException( esc_html( $result->get_error_message() ) );
	}
	return $result;
};

update_option( 'posts_per_page', 2 );
update_option( 'show_on_front', 'posts' );
update_option( 'page_comments', 1 );
update_option( 'comments_per_page', 2 );
update_option( 'default_comments_page', 'oldest' );
$wooblocks_category = wp_insert_term( 'Publishing category', 'category' );
if ( is_wp_error( $wooblocks_category ) ) {
	throw new RuntimeException( esc_html( $wooblocks_category->get_error_message() ) );
}
$wooblocks_posts = array();
for ( $wooblocks_index = 1; $wooblocks_index <= 5; ++$wooblocks_index ) {
	$wooblocks_posts[] = $wooblocks_insert(
		'Publishing sample ' . $wooblocks_index,
		'<!-- wp:paragraph --><p>Publishing body ' . $wooblocks_index . '</p><!-- /wp:paragraph -->',
		array( 'post_category' => array( $wooblocks_category['term_id'] ) )
	);
}
$wooblocks_page      = $wooblocks_insert( 'Publishing page', '<!-- wp:paragraph --><p>Ordinary page body</p><!-- /wp:paragraph -->', array( 'post_type' => 'page' ) );
$wooblocks_front     = $wooblocks_insert( 'Publishing home', '<!-- wp:paragraph --><p>Static publishing homepage</p><!-- /wp:paragraph -->', array( 'post_type' => 'page' ) );
$wooblocks_blog      = $wooblocks_insert( 'Publishing blog', '', array( 'post_type' => 'page' ) );
$wooblocks_protected = $wooblocks_insert( 'Protected publishing sample', '<!-- wp:paragraph --><p>Protected publishing body</p><!-- /wp:paragraph -->', array( 'post_password' => 'publishing-password' ) );
$wooblocks_paginated = $wooblocks_insert( 'Paginated publishing sample', '<!-- wp:paragraph --><p>Content section one</p><!-- /wp:paragraph --><!-- wp:nextpage --><!--nextpage--><!-- /wp:nextpage --><!-- wp:paragraph --><p>Content section two</p><!-- /wp:paragraph -->' );
for ( $wooblocks_index = 1; $wooblocks_index <= 3; ++$wooblocks_index ) {
	$wooblocks_comment = wp_insert_comment(
		array(
			'comment_post_ID'  => $wooblocks_posts[0],
			'comment_author'   => 'Publishing reader',
			'comment_content'  => 'Publishing comment ' . $wooblocks_index,
			'comment_approved' => 1,
		)
	);
	if ( ! $wooblocks_comment ) {
		throw new RuntimeException( 'Could not create a publishing comment.' );
	}
}
$wooblocks_archive = get_term_link( $wooblocks_category['term_id'], 'category' );
if ( is_wp_error( $wooblocks_archive ) ) {
	throw new RuntimeException( esc_html( $wooblocks_archive->get_error_message() ) );
}
echo wp_json_encode(
	array(
		'post'        => get_permalink( $wooblocks_posts[0] ),
		'page'        => get_permalink( $wooblocks_page ),
		'front_id'    => $wooblocks_front,
		'blog_id'     => $wooblocks_blog,
		'blog'        => get_permalink( $wooblocks_blog ),
		'archive'     => $wooblocks_archive,
		'protected'   => get_permalink( $wooblocks_protected ),
		'paginated'   => get_permalink( $wooblocks_paginated ),
		'wordpress'   => get_bloginfo( 'version' ),
		'php'         => PHP_VERSION,
		'woocommerce' => false,
	)
) . PHP_EOL;
