<?php
/**
 * Guarded fixtures and private order snapshots for disposable sandbox acceptance.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) || 'http://127.0.0.1:8088' !== home_url() || 'wooblocks' !== get_stylesheet() ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}
$wooblocks_pairs = array(
	'11.0.2' => '11.2.0',
	'11.3.2' => '11.3.0',
);
if ( ! defined( 'WC_VERSION' ) || ! defined( 'WC_STRIPE_VERSION' ) || ! isset( $wooblocks_pairs[ WC_VERSION ] ) || WC_VERSION !== getenv( 'WC_VERSION' ) || WC_STRIPE_VERSION !== $wooblocks_pairs[ WC_VERSION ] || '7.1.5' !== get_bloginfo( 'version' ) || ! preg_match( '/^8\.3\.\d+$/', PHP_VERSION ) || '' !== get_option( 'permalink_structure' ) ) {
	throw new RuntimeException( 'Unexpected sandbox platform.' );
}
$wooblocks_phase = getenv( 'SCREEN_ORDER_PHASE' );
$wooblocks_state = get_option( 'wooblocks_order_fixture' );
if ( 'prepare' === $wooblocks_phase ) {
	if ( $wooblocks_state || wc_get_orders( array( 'limit' => 1 ) ) || get_posts(
		array(
			'post_type'      => array( 'wp_template', 'wp_template_part', 'wp_global_styles' ),
			'posts_per_page' => 1,
		)
	) ) {
		throw new RuntimeException( 'A clean installation is required.' );
	}
	foreach ( array(
		'STRIPE_TEST_SECRET_KEY'      => '/^sk_test_[a-zA-Z0-9]+$/',
		'STRIPE_TEST_PUBLISHABLE_KEY' => '/^pk_test_[a-zA-Z0-9]+$/',
		'STRIPE_WEBHOOK_SECRET'       => '/^whsec_[a-zA-Z0-9]+$/',
	) as $wooblocks_variable => $wooblocks_pattern ) {
		if ( ! preg_match( $wooblocks_pattern, (string) getenv( $wooblocks_variable ) ) ) {
			throw new RuntimeException( 'Missing test-only sandbox credentials.' );
		}
	}
	WC_Install::create_pages();
	foreach ( array( 'cart', 'checkout' ) as $wooblocks_page ) {
		update_post_meta( wc_get_page_id( $wooblocks_page ), '_wp_page_template', 'commerce' );
	}
	foreach ( array(
		'woocommerce_currency'                       => 'USD',
		'woocommerce_default_country'                => 'US:NY',
		'woocommerce_store_postcode'                 => '10001',
		'woocommerce_calc_taxes'                     => 'yes',
		'woocommerce_prices_include_tax'             => 'no',
		'woocommerce_tax_based_on'                   => 'shipping',
		'woocommerce_tax_display_cart'               => 'excl',
		'woocommerce_tax_round_at_subtotal'          => 'no',
		'woocommerce_manage_stock'                   => 'yes',
		'woocommerce_enable_guest_checkout'          => 'yes',
		'woocommerce_enable_checkout_login_reminder' => 'yes',
		'woocommerce_coming_soon'                    => 'no',
	) as $wooblocks_option => $wooblocks_value ) {
		update_option( $wooblocks_option, $wooblocks_value );
	}
	update_option(
		'woocommerce_stripe_settings',
		array(
			'enabled'                                   => 'yes',
			'testmode'                                  => 'yes',
			'capture'                                   => 'yes',
			'saved_cards'                               => 'no',
			'express_checkout'                          => 'no',
			'payment_request'                           => 'no',
			'upe_checkout_experience_enabled'           => 'yes',
			'upe_checkout_experience_accepted_payments' => array( 'card' ),
			'test_secret_key'                           => getenv( 'STRIPE_TEST_SECRET_KEY' ),
			'test_publishable_key'                      => getenv( 'STRIPE_TEST_PUBLISHABLE_KEY' ),
			'test_webhook_secret'                       => getenv( 'STRIPE_WEBHOOK_SECRET' ),
			'logging'                                   => 'no',
		)
	);
	WC_Tax::_insert_tax_rate(
		array(
			'tax_rate_country'  => 'US',
			'tax_rate_state'    => 'NY',
			'tax_rate'          => '10',
			'tax_rate_name'     => 'Sandbox tax',
			'tax_rate_priority' => 1,
			'tax_rate_compound' => 0,
			'tax_rate_shipping' => 0,
			'tax_rate_order'    => 0,
			'tax_rate_class'    => '',
		)
	);
	$wooblocks_zone = new WC_Shipping_Zone();
	$wooblocks_zone->set_zone_name( 'Sandbox shipping' );
	$wooblocks_zone->add_location( 'US:NY', 'state' );
	$wooblocks_zone->save();
	$wooblocks_flat = $wooblocks_zone->add_shipping_method( 'flat_rate' );
	update_option(
		'woocommerce_flat_rate_' . $wooblocks_flat . '_settings',
		array(
			'title'      => 'Sandbox shipping',
			'cost'       => '10',
			'tax_status' => 'none',
		)
	);
	$wooblocks_product = new WC_Product_Simple();
	$wooblocks_product->set_name( 'Sandbox physical item' );
	$wooblocks_product->set_status( 'publish' );
	$wooblocks_product->set_regular_price( '100' );
	$wooblocks_product->set_manage_stock( true );
	$wooblocks_product->set_stock_quantity( 100 );
	$wooblocks_product->set_backorders( 'no' );
	$wooblocks_product->save();
	$wooblocks_accounts = array();
	foreach ( array( 'buyer', 'unrelated' ) as $wooblocks_role ) {
		$wooblocks_customer = wc_create_new_customer( $wooblocks_role . '@example.test', 'sandbox-' . $wooblocks_role, getenv( 'SCREEN_CUSTOMER_PASSWORD' ) );
		if ( is_wp_error( $wooblocks_customer ) ) {
			throw new RuntimeException( 'Cannot create disposable customer.' );
		}
		$wooblocks_accounts[ $wooblocks_role ] = $wooblocks_customer;
	}
	$wooblocks_state = array(
		'product'  => $wooblocks_product->get_id(),
		'accounts' => $wooblocks_accounts,
	);
	update_option( 'wooblocks_order_fixture', $wooblocks_state, false );
	WP_CLI::line(
		wp_json_encode(
			array(
				'platform' => array(
					'woocommerce' => WC_VERSION,
					'stripe'      => WC_STRIPE_VERSION,
					'wordpress'   => get_bloginfo( 'version' ),
					'php'         => PHP_VERSION,
					'permalink'   => get_option( 'permalink_structure' ),
				),
				'product'  => $wooblocks_state['product'],
				'checkout' => wc_get_checkout_url(),
				'account'  => wc_get_page_permalink( 'myaccount' ),
			)
		)
	);
	return;
}
$wooblocks_settings = get_option( 'woocommerce_stripe_settings' );
if ( 'snapshot' !== $wooblocks_phase || ! is_array( $wooblocks_state ) || ! is_array( $wooblocks_settings ) || 'yes' !== ( $wooblocks_settings['testmode'] ?? null ) ) {
	throw new RuntimeException( 'Invalid sandbox snapshot.' );
}
$wooblocks_orders = array();
foreach ( wc_get_orders(
	array(
		'limit'   => -1,
		'orderby' => 'ID',
		'order'   => 'ASC',
	)
) as $wooblocks_order ) {
	$wooblocks_items = array();
	foreach ( $wooblocks_order->get_items() as $wooblocks_item ) {
		$wooblocks_items[] = array(
			'product'  => $wooblocks_item->get_product_id(),
			'quantity' => $wooblocks_item->get_quantity(),
		);
	}
	$wooblocks_orders[] = array(
		'id'       => $wooblocks_order->get_id(),
		'customer' => $wooblocks_order->get_customer_id(),
		'paid'     => $wooblocks_order->is_paid(),
		'status'   => $wooblocks_order->get_status(),
		'method'   => $wooblocks_order->get_payment_method(),
		'currency' => $wooblocks_order->get_currency(),
		'subtotal' => (int) round( 100 * $wooblocks_order->get_subtotal() ),
		'shipping' => (int) round( 100 * $wooblocks_order->get_shipping_total() ),
		'tax'      => (int) round( 100 * $wooblocks_order->get_total_tax() ),
		'total'    => (int) round( 100 * $wooblocks_order->get_total() ),
		'items'    => $wooblocks_items,
		'intent'   => $wooblocks_order->get_meta( '_stripe_intent_id' ),
		'event'    => get_option( 'wooblocks_order_event_' . $wooblocks_order->get_meta( '_stripe_intent_id' ), '' ),
	);
}
WP_CLI::line(
	wp_json_encode(
		array(
			'orders'   => $wooblocks_orders,
			'stock'    => wc_get_product( $wooblocks_state['product'] )->get_stock_quantity(),
			'accounts' => $wooblocks_state['accounts'],
		)
	)
);
