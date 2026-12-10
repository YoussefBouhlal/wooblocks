<?php
/**
 * Cart/account fixtures for the disposable CI installation only.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}
if ( ! defined( 'WC_VERSION' ) || WC_VERSION !== getenv( 'WC_VERSION' ) || ! in_array( WC_VERSION, array( '11.0.0', '11.3.1' ), true ) ) {
	throw new RuntimeException( 'An approved loaded WooCommerce version is required.' );
}

$wooblocks_phase = getenv( 'SCREEN_CART_ACCOUNT_PHASE' );
if ( ! in_array( $wooblocks_phase, array( 'prepare', 'exclusive', 'inclusive', 'stock-out', 'stock-reset', 'verify-account', 'verify' ), true ) ) {
	throw new RuntimeException( 'Unknown cart/account phase.' );
}
$wooblocks_state = get_option( 'wooblocks_cart_account_fixture' );
if ( ( 'prepare' === $wooblocks_phase ) === (bool) $wooblocks_state ) {
	throw new RuntimeException( 'Invalid fixture initialization state.' );
}

if ( 'prepare' === $wooblocks_phase ) {
	update_option( 'woocommerce_calc_taxes', 'yes' );
	update_option( 'woocommerce_prices_include_tax', 'no' );
	update_option( 'woocommerce_tax_based_on', 'shipping' );
	update_option( 'woocommerce_tax_display_shop', 'excl' );
	update_option( 'woocommerce_tax_display_cart', 'excl' );
	update_option( 'woocommerce_tax_round_at_subtotal', 'no' );
	update_option( 'woocommerce_currency_num_decimals', 2 );
	update_option( 'woocommerce_default_customer_address', 'base' );
	update_option( 'woocommerce_ship_to_countries', 'specific' );
	update_option( 'woocommerce_specific_ship_to_countries', array( 'US' ) );
	update_option( 'woocommerce_manage_stock', 'yes' );
	foreach ( array(
		'NY' => '10',
		'CA' => '20',
	) as $wooblocks_region => $wooblocks_rate ) {
		WC_Tax::_insert_tax_rate(
			array(
				'tax_rate_country'  => 'US',
				'tax_rate_state'    => $wooblocks_region,
				'tax_rate'          => $wooblocks_rate,
				'tax_rate_name'     => 'Acceptance tax',
				'tax_rate_priority' => 1,
				'tax_rate_compound' => 0,
				'tax_rate_shipping' => 0,
				'tax_rate_order'    => 0,
				'tax_rate_class'    => '',
			)
		);
	}
	$wooblocks_zone = new WC_Shipping_Zone();
	$wooblocks_zone->set_zone_name( 'Acceptance shipping' );
	$wooblocks_zone->add_location( 'US:NY', 'state' );
	$wooblocks_zone->add_location( 'US:CA', 'state' );
	$wooblocks_zone->save();
	$wooblocks_flat = $wooblocks_zone->add_shipping_method( 'flat_rate' );
	$wooblocks_free = $wooblocks_zone->add_shipping_method( 'free_shipping' );
	update_option(
		'woocommerce_flat_rate_' . $wooblocks_flat . '_settings',
		array(
			'title'      => 'Acceptance flat shipping',
			'cost'       => '10',
			'tax_status' => 'none',
		)
	);
	update_option(
		'woocommerce_free_shipping_' . $wooblocks_free . '_settings',
		array(
			'title'            => 'Acceptance free shipping',
			'requires'         => 'min_amount',
			'min_amount'       => '200',
			'ignore_discounts' => 'no',
		)
	);
	$wooblocks_product = new WC_Product_Simple();
	$wooblocks_product->set_name( 'Acceptance physical item' );
	$wooblocks_product->set_status( 'publish' );
	$wooblocks_product->set_regular_price( '100' );
	$wooblocks_product->set_virtual( false );
	$wooblocks_product->set_tax_status( 'taxable' );
	$wooblocks_product->set_manage_stock( true );
	$wooblocks_product->set_stock_quantity( 20 );
	$wooblocks_product->set_backorders( 'no' );
	$wooblocks_product->save();
	foreach ( array( 'fixed', 'percent', 'expired', 'minimum' ) as $wooblocks_kind ) {
		$wooblocks_coupon = new WC_Coupon();
		$wooblocks_coupon->set_code( 'acceptance-' . $wooblocks_kind );
		$wooblocks_coupon->set_discount_type( 'percent' === $wooblocks_kind ? 'percent' : 'fixed_cart' );
		$wooblocks_coupon->set_amount( 'percent' === $wooblocks_kind ? '10' : '5' );
		if ( 'expired' === $wooblocks_kind ) {
			$wooblocks_coupon->set_date_expires( time() - DAY_IN_SECONDS );
		}
		if ( 'minimum' === $wooblocks_kind ) {
			$wooblocks_coupon->set_minimum_amount( '500' );
		}
		$wooblocks_coupon->save();
	}
	$wooblocks_accounts = array();
	foreach ( array( 1280, 390 ) as $wooblocks_width ) {
		$wooblocks_customer = wc_create_new_customer( 'acceptance-' . $wooblocks_width . '@example.test', 'acceptance-' . $wooblocks_width, getenv( 'SCREEN_CUSTOMER_PASSWORD' ) );
		if ( is_wp_error( $wooblocks_customer ) ) {
			throw new RuntimeException( 'Cannot create disposable customer.' );
		}
		$wooblocks_accounts[ $wooblocks_width ] = $wooblocks_customer;
	}
	$wooblocks_state = array(
		'product'  => $wooblocks_product->get_id(),
		'accounts' => $wooblocks_accounts,
		'orders'   => wc_get_orders(
			array(
				'limit'  => -1,
				'return' => 'ids',
			)
		),
		'verified' => array(),
	);
	update_option( 'wooblocks_cart_account_fixture', $wooblocks_state );
	$wooblocks_endpoints = array();
	foreach ( array( 'dashboard', 'orders', 'downloads', 'edit-address', 'edit-account', 'customer-logout' ) as $wooblocks_endpoint ) {
		$wooblocks_endpoints[ $wooblocks_endpoint ] = wc_get_account_endpoint_url( $wooblocks_endpoint );
	}
	WP_CLI::line(
		wp_json_encode(
			array(
				'woocommerce' => WC_VERSION,
				'platform'    => array(
					'woocommerce' => WC_VERSION,
					'wordpress'   => get_bloginfo( 'version' ),
					'php'         => PHP_VERSION,
					'permalink'   => get_option( 'permalink_structure' ),
					'account'     => wc_get_page_permalink( 'myaccount' ),
				),
				'productId'   => $wooblocks_product->get_id(),
				'product'     => get_permalink( $wooblocks_product->get_id() ),
				'cart'        => wc_get_cart_url(),
				'checkout'    => wc_get_checkout_url(),
				'account'     => wc_get_page_permalink( 'myaccount' ),
				'endpoints'   => $wooblocks_endpoints,
				'addresses'   => array(
					'billing'  => wc_get_endpoint_url( 'edit-address', 'billing', wc_get_page_permalink( 'myaccount' ) ),
					'shipping' => wc_get_endpoint_url( 'edit-address', 'shipping', wc_get_page_permalink( 'myaccount' ) ),
				),
			)
		)
	);
	return;
}

if ( in_array( $wooblocks_phase, array( 'exclusive', 'inclusive', 'stock-out', 'stock-reset' ), true ) ) {
	$wooblocks_product = wc_get_product( $wooblocks_state['product'] );
	if ( in_array( $wooblocks_phase, array( 'exclusive', 'inclusive' ), true ) ) {
		$wooblocks_inclusive = 'inclusive' === $wooblocks_phase;
		update_option( 'woocommerce_prices_include_tax', $wooblocks_inclusive ? 'yes' : 'no' );
		update_option( 'woocommerce_tax_display_shop', $wooblocks_inclusive ? 'incl' : 'excl' );
		update_option( 'woocommerce_tax_display_cart', $wooblocks_inclusive ? 'incl' : 'excl' );
		$wooblocks_product->set_regular_price( $wooblocks_inclusive ? '110' : '100' );
	} else {
		$wooblocks_product->set_stock_quantity( 'stock-out' === $wooblocks_phase ? 0 : 20 );
	}
	$wooblocks_product->save();
	wc_delete_product_transients( $wooblocks_product->get_id() );
	WC_Cache_Helper::get_transient_version( 'shipping', true );
	WP_CLI::line( wp_json_encode( array( 'phase' => $wooblocks_phase ) ) );
	return;
}

if ( 'verify-account' === $wooblocks_phase ) {
	$wooblocks_width = (int) getenv( 'SCREEN_CART_ACCOUNT_WIDTH' );
	if ( ! in_array( $wooblocks_width, array( 1280, 390 ), true ) ) {
		throw new RuntimeException( 'Unknown account viewport.' );
	}
	$wooblocks_customer = new WC_Customer( $wooblocks_state['accounts'][ $wooblocks_width ] );
	if ( 'Acceptance' !== $wooblocks_customer->get_first_name() || (string) $wooblocks_width !== $wooblocks_customer->get_last_name() || 'Acceptance ' . $wooblocks_width !== $wooblocks_customer->get_display_name() || 'acceptance-' . $wooblocks_width . '@example.test' !== $wooblocks_customer->get_email() ) {
		throw new RuntimeException( 'Account details were not persisted or a rejected submission changed them.' );
	}
	foreach ( array( 'billing', 'shipping' ) as $wooblocks_address ) {
		$wooblocks_expected = array(
			'first_name' => 'Acceptance',
			'last_name'  => (string) $wooblocks_width,
			'address_1'  => '10 Acceptance Street',
			'city'       => 'New York',
			'state'      => 'NY',
			'postcode'   => '10001',
			'country'    => 'US',
		);
		foreach ( $wooblocks_expected as $wooblocks_field => $wooblocks_value ) {
			$wooblocks_getter = 'get_' . $wooblocks_address . '_' . $wooblocks_field;
			if ( $wooblocks_value !== $wooblocks_customer->$wooblocks_getter() ) {
				throw new RuntimeException( 'Address was not persisted or a rejected submission changed it.' );
			}
		}
	}
	if ( in_array( $wooblocks_width, $wooblocks_state['verified'], true ) ) {
		throw new RuntimeException( 'Duplicate account verification.' );
	}
	$wooblocks_state['verified'][] = $wooblocks_width;
	update_option( 'wooblocks_cart_account_fixture', $wooblocks_state );
	WP_CLI::line( wp_json_encode( array( 'width' => $wooblocks_width ) ) );
	return;
}

$wooblocks_orders = wc_get_orders(
	array(
		'limit'  => -1,
		'return' => 'ids',
	)
);
if ( $wooblocks_state['orders'] !== $wooblocks_orders || array( 1280, 390 ) !== $wooblocks_state['verified'] ) {
	throw new RuntimeException( 'Orders changed or account persistence evidence is incomplete.' );
}
WP_CLI::line(
	wp_json_encode(
		array(
			'persistedAccounts' => $wooblocks_state['verified'],
			'ordersCreated'     => 0,
		)
	)
);
