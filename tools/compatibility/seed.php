<?php
/**
 * Fixtures for a disposable compatibility installation only.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}

if ( ! class_exists( 'WooCommerce' ) ) {
	throw new RuntimeException( 'WooCommerce did not load.' );
}

if ( ! defined( 'WC_VERSION' ) || WC_VERSION !== getenv( 'WC_VERSION' ) ) {
	throw new RuntimeException( 'Loaded WooCommerce version does not match the requested release.' );
}

$wooblocks_registry = WP_Block_Type_Registry::get_instance();
$wooblocks_required = array();
foreach ( glob( get_stylesheet_directory() . '/patterns/*.php' ) as $wooblocks_pattern ) {
	ob_start();
	include $wooblocks_pattern;
	$wooblocks_markup = ob_get_clean();
	preg_match_all( '/<!-- wp:(woocommerce\/[a-z0-9-]+)/', $wooblocks_markup, $wooblocks_matches );
	$wooblocks_required = array_merge( $wooblocks_required, $wooblocks_matches[1] );
}
foreach ( get_block_templates( array(), 'wp_template' ) as $wooblocks_template ) {
	if ( 'wooblocks' !== $wooblocks_template->theme ) {
		continue;
	}
	$wooblocks_blocks = parse_blocks( $wooblocks_template->content );
	$wooblocks_visit  = function ( $blocks ) use ( &$wooblocks_visit, &$wooblocks_required ) {
		foreach ( $blocks as $block ) {
			if ( 0 === strpos( (string) $block['blockName'], 'woocommerce/' ) ) {
				$wooblocks_required[] = $block['blockName'];
			}
			$wooblocks_visit( $block['innerBlocks'] );
		}
	};
	$wooblocks_visit( $wooblocks_blocks );
}
foreach ( array_unique( $wooblocks_required ) as $wooblocks_name ) {
	if ( ! $wooblocks_registry->is_registered( $wooblocks_name ) ) {
		throw new RuntimeException( 'Required block missing: ' . esc_html( $wooblocks_name ) );
	}
}

WC_Install::create_pages();
update_option( 'woocommerce_store_address', '1 Test Street' );
update_option( 'woocommerce_store_city', 'New York' );
update_option( 'woocommerce_default_country', 'US:NY' );
update_option( 'woocommerce_store_postcode', '10001' );
update_option( 'woocommerce_currency', 'USD' );
update_option(
	'woocommerce_cod_settings',
	array(
		'enabled' => 'yes',
		'title'   => 'Cash on delivery',
	)
);
update_option( 'woocommerce_allow_tracking', 'no' );
update_option( 'woocommerce_coming_soon', 'no' );
update_option( 'woocommerce_onboarding_profile', array( 'completed' => true ) );

foreach ( array( 'cart', 'checkout' ) as $wooblocks_page ) {
	if ( ! has_block( 'woocommerce/' . $wooblocks_page, get_post_field( 'post_content', wc_get_page_id( $wooblocks_page ) ) ) ) {
		throw new RuntimeException( 'WooCommerce did not create its block-based store pages.' );
	}
	update_post_meta( wc_get_page_id( $wooblocks_page ), '_wp_page_template', 'commerce' );
}

$wooblocks_simple = new WC_Product_Simple();
$wooblocks_simple->set_name( 'Screening shirt' );
$wooblocks_simple->set_slug( 'screening-shirt' );
$wooblocks_simple->set_status( 'publish' );
$wooblocks_simple->set_regular_price( '25' );
$wooblocks_simple->set_virtual( true );
$wooblocks_simple->save();

$wooblocks_attribute = new WC_Product_Attribute();
$wooblocks_attribute->set_name( 'Size' );
$wooblocks_attribute->set_options( array( 'Small', 'Large' ) );
$wooblocks_attribute->set_visible( true );
$wooblocks_attribute->set_variation( true );
$wooblocks_variable = new WC_Product_Variable();
$wooblocks_variable->set_name( 'Screening jacket' );
$wooblocks_variable->set_status( 'publish' );
$wooblocks_variable->set_attributes( array( $wooblocks_attribute ) );
$wooblocks_variable->save();
foreach ( array( 'Small', 'Large' ) as $wooblocks_size ) {
	$wooblocks_variation = new WC_Product_Variation();
	$wooblocks_variation->set_parent_id( $wooblocks_variable->get_id() );
	$wooblocks_variation->set_attributes( array( 'size' => $wooblocks_size ) );
	$wooblocks_variation->set_regular_price( '50' );
	$wooblocks_variation->set_virtual( true );
	$wooblocks_variation->save();
}
WC_Product_Variable::sync( $wooblocks_variable->get_id() );
$wooblocks_customer = wc_create_new_customer( 'customer@example.test', 'screen-customer', getenv( 'SCREEN_CUSTOMER_PASSWORD' ) );
if ( is_wp_error( $wooblocks_customer ) ) {
	throw new RuntimeException( esc_html( $wooblocks_customer->get_error_message() ) );
}
WP_CLI::line(
	wp_json_encode(
		array(
			'woocommerce' => WC_VERSION,
			'simple'      => get_permalink( $wooblocks_simple->get_id() ),
			'variable'    => get_permalink( $wooblocks_variable->get_id() ),
			'shop'        => wc_get_page_permalink( 'shop' ),
			'cart'        => wc_get_cart_url(),
			'checkout'    => wc_get_checkout_url(),
			'account'     => wc_get_page_permalink( 'myaccount' ),
			'blocks'      => array_values( array_unique( $wooblocks_required ) ),
		)
	)
);
