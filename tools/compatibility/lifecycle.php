<?php
/**
 * Lifecycle fixtures for the disposable compatibility installation.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! class_exists( 'WP_CLI' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}

$wooblocks_mode  = $args[0] ?? '';
$wooblocks_state = get_option( 'wooblocks_lifecycle_fixture', array() );
if ( 'configure' === $wooblocks_mode ) {
	if ( $wooblocks_state || ! class_exists( 'WooCommerce' ) || ! defined( 'WC_VERSION' ) || WC_VERSION !== getenv( 'WC_VERSION' ) ) {
		throw new RuntimeException( 'Lifecycle setup requires a fresh seeded commerce installation.' );
	}
	foreach ( array(
		'wp_template'      => 'front-page',
		'wp_template_part' => 'header',
	) as $wooblocks_type => $wooblocks_slug ) {
		$wooblocks_template = get_block_template( 'wooblocks//' . $wooblocks_slug, $wooblocks_type );
		if ( ! $wooblocks_template || 'theme' !== $wooblocks_template->source ) {
			throw new RuntimeException( 'Lifecycle setup must precede saved editor overrides.' );
		}
	}
	$wooblocks_structures = array(
		'plain'     => '',
		'post-name' => '/%postname%/',
		'custom'    => '/journal/%postname%/',
	);
	$wooblocks_structure  = getenv( 'SCREEN_PERMALINK' );
	if ( ! array_key_exists( $wooblocks_structure, $wooblocks_structures ) ) {
		throw new RuntimeException( 'Unknown lifecycle permalink configuration.' );
	}
	global $wp_rewrite;
	$wp_rewrite->set_permalink_structure( $wooblocks_structures[ $wooblocks_structure ] );
	foreach ( array( 'shop', 'cart', 'checkout', 'myaccount' ) as $wooblocks_role ) {
		$wooblocks_id = wc_get_page_id( $wooblocks_role );
		if ( 0 >= $wooblocks_id ) {
			throw new RuntimeException( 'Missing assigned store page.' );
		}
		$wooblocks_result = wp_update_post(
			array(
				'ID'        => $wooblocks_id,
				'post_name' => 'merchant-' . $wooblocks_role,
			),
			true
		);
		if ( is_wp_error( $wooblocks_result ) ) {
			throw new RuntimeException( esc_html( $wooblocks_result->get_error_message() ) );
		}
		$wooblocks_state['pages'][ $wooblocks_role ] = $wooblocks_id;
	}
	flush_rewrite_rules( false );
	update_option( 'wooblocks_lifecycle_fixture', $wooblocks_state );
} elseif ( 'save' === $wooblocks_mode ) {
	if ( empty( $wooblocks_state['pages'] ) || ! empty( $wooblocks_state['saved'] ) || ! class_exists( 'WooCommerce' ) ) {
		throw new RuntimeException( 'Saved fixtures require restored commerce and no existing fixture.' );
	}
	$wooblocks_insert = static function ( $type, $slug, $content ) {
		$result = wp_insert_post(
			array(
				'post_type'    => $type,
				'post_name'    => $slug,
				'post_title'   => 'Lifecycle ' . $slug,
				'post_status'  => 'publish',
				'post_content' => $content,
			),
			true
		);
		if ( is_wp_error( $result ) ) {
			throw new RuntimeException( esc_html( $result->get_error_message() ) );
		}
		if ( in_array( $type, array( 'wp_template', 'wp_template_part' ), true ) ) {
			$terms = wp_set_object_terms( $result, 'wooblocks', 'wp_theme' );
			if ( is_wp_error( $terms ) ) {
				throw new RuntimeException( esc_html( $terms->get_error_message() ) );
			}
		}
		return $result;
	};
	$wooblocks_markup = '';
	foreach ( array(
		'Merchant content'      => home_url( '/?p=1' ),
		'Merchant shop'         => get_permalink( $wooblocks_state['pages']['shop'] ),
		'Merchant cart'         => get_permalink( $wooblocks_state['pages']['cart'] ),
		'Authored commerce URL' => home_url( '/merchant-offer/' ),
	) as $wooblocks_label => $wooblocks_url ) {
		$wooblocks_attributes = array(
			'label' => $wooblocks_label,
			'url'   => $wooblocks_url,
			'kind'  => 'custom',
		);
		if ( 'Merchant shop' === $wooblocks_label || 'Merchant cart' === $wooblocks_label ) {
			$wooblocks_attributes['kind'] = 'post-type';
			$wooblocks_attributes['type'] = 'page';
			$wooblocks_attributes['id']   = $wooblocks_state['pages'][ 'Merchant shop' === $wooblocks_label ? 'shop' : 'cart' ];
		}
		$wooblocks_markup .= '<!-- wp:navigation-link ' . serialize_block_attributes( $wooblocks_attributes ) . ' /-->';
	}
	$wooblocks_state['saved']['navigation'] = $wooblocks_insert( 'wp_navigation', 'lifecycle-navigation', $wooblocks_markup );
	$wooblocks_header                       = '<!-- wp:group {"tagName":"header"} --><header class="wp-block-group"><!-- wp:site-title /--><!-- wp:navigation ' . serialize_block_attributes(
		array(
			'ref'         => $wooblocks_state['saved']['navigation'],
			'overlayMenu' => 'never',
		)
	) . ' /--></header><!-- /wp:group -->';
	$wooblocks_state['saved']['header']     = $wooblocks_insert( 'wp_template_part', 'header', $wooblocks_header );
	$wooblocks_cart                         = get_post_field( 'post_content', $wooblocks_state['pages']['cart'] );
	$wooblocks_front                        = '<!-- wp:template-part {"slug":"header","theme":"wooblocks"} /--><!-- wp:group {"tagName":"main"} --><main class="wp-block-group"><!-- wp:paragraph --><p>Lifecycle merchant text</p><!-- /wp:paragraph --><!-- wp:woocommerce/mini-cart /-->' . $wooblocks_cart . '</main><!-- /wp:group -->';
	$wooblocks_state['saved']['front']      = $wooblocks_insert( 'wp_template', 'front-page', $wooblocks_front );
	update_option( 'wooblocks_lifecycle_fixture', $wooblocks_state );
} elseif ( 'restore' === $wooblocks_mode ) {
	foreach ( $wooblocks_state['saved'] ?? array() as $wooblocks_id ) {
		wp_delete_post( $wooblocks_id, true );
	}
	delete_option( 'wooblocks_lifecycle_fixture' );
	WP_CLI::success( 'Lifecycle-only saved fixtures removed; renamed store pages retained.' );
	return;
} elseif ( 'inspect' !== $wooblocks_mode ) {
	throw new RuntimeException( 'Unknown lifecycle fixture action.' );
}

if ( empty( $wooblocks_state['pages'] ) ) {
	throw new RuntimeException( 'Missing lifecycle fixture state.' );
}
$wooblocks_report = array(
	'active'      => class_exists( 'WooCommerce' ),
	'wordpress'   => get_bloginfo( 'version' ),
	'php'         => PHP_VERSION,
	'woocommerce' => defined( 'WC_VERSION' ) ? WC_VERSION : false,
	'routes'      => array(),
	'persistent'  => array(
		'posts'   => array(),
		'options' => array(),
	),
);
foreach ( $wooblocks_state['pages'] as $wooblocks_role => $wooblocks_id ) {
	$wooblocks_report['routes'][ $wooblocks_role ]                = get_permalink( $wooblocks_id );
	$wooblocks_report['persistent']['options'][ $wooblocks_role ] = get_option( 'woocommerce_' . $wooblocks_role . '_page_id' );
	if ( class_exists( 'WooCommerce' ) && wooblocks_store_page_url( $wooblocks_role ) !== get_permalink( $wooblocks_id ) ) {
		throw new RuntimeException( 'Theme-generated store URL differs from the assigned page permalink.' );
	}
}
foreach ( array_merge( array_values( $wooblocks_state['pages'] ), array_values( $wooblocks_state['saved'] ?? array() ) ) as $wooblocks_id ) {
	$wooblocks_post = get_object_vars( get_post( $wooblocks_id ) );
	$wooblocks_report['persistent']['posts'][ $wooblocks_id ] = array(
		'post'  => $wooblocks_post,
		'meta'  => get_post_meta( $wooblocks_id ),
		'theme' => wp_get_object_terms( $wooblocks_id, 'wp_theme', array( 'fields' => 'slugs' ) ),
	);
}
foreach ( array( 'permalink_structure', 'show_on_front', 'page_on_front', 'page_for_posts' ) as $wooblocks_option ) {
	$wooblocks_report['persistent']['options'][ $wooblocks_option ] = get_option( $wooblocks_option );
}
if ( class_exists( 'WooCommerce' ) ) {
	$wooblocks_report['catalog'] = get_post_type_archive_link( 'product' );
	foreach ( array(
		'simple'   => 'screening-shirt',
		'variable' => 'screening-jacket',
	) as $wooblocks_key => $wooblocks_slug ) {
		$wooblocks_product = get_page_by_path( $wooblocks_slug, OBJECT, 'product' );
		if ( ! $wooblocks_product ) {
			throw new RuntimeException( 'Missing seeded lifecycle product.' );
		}
		$wooblocks_report[ $wooblocks_key ] = get_permalink( $wooblocks_product );
	}
	$wooblocks_report['endpoints'] = array();
	foreach ( array( 'orders', 'edit-address', 'edit-account' ) as $wooblocks_endpoint ) {
		$wooblocks_report['endpoints'][ $wooblocks_endpoint ] = wc_get_endpoint_url( $wooblocks_endpoint, '', $wooblocks_report['routes']['myaccount'] );
	}
}
WP_CLI::line( wp_json_encode( $wooblocks_report ) );
