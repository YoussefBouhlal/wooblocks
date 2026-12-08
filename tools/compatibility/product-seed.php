<?php
/**
 * Product acceptance fixtures and persisted review assertions for disposable CI.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}
if ( ! defined( 'WC_VERSION' ) || WC_VERSION !== getenv( 'WC_VERSION' ) || ! in_array( WC_VERSION, array( '11.0.0', '11.3.1' ), true ) ) {
	throw new RuntimeException( 'An approved loaded WooCommerce version is required.' );
}

$wooblocks_phase    = getenv( 'SCREEN_PRODUCT_PHASE' );
$wooblocks_customer = get_user_by( 'login', 'screen-customer' );
if ( ! $wooblocks_customer ) {
	throw new RuntimeException( 'Missing disposable customer.' );
}
$wooblocks_shirt  = get_page_by_path( 'screening-shirt', OBJECT, 'product' );
$wooblocks_jacket = get_page_by_path( 'screening-jacket', OBJECT, 'product' );
if ( ! $wooblocks_shirt || ! $wooblocks_jacket ) {
	throw new RuntimeException( 'Missing base screening products.' );
}

if ( 'verified' === $wooblocks_phase ) {
	update_option( 'woocommerce_review_rating_verification_required', 'yes' );
	WP_CLI::line( wp_json_encode( array( 'verifiedOnly' => true ) ) );
	return;
}
if ( 'open' === $wooblocks_phase ) {
	update_option( 'woocommerce_review_rating_verification_required', 'no' );
	WP_CLI::line( wp_json_encode( array( 'verifiedOnly' => false ) ) );
	return;
}
if ( 'verify' === $wooblocks_phase ) {
	$wooblocks_verified = array();
	foreach ( array( 1280, 390 ) as $wooblocks_width ) {
		foreach ( array( 'guest', 'customer', 'owner' ) as $wooblocks_actor ) {
			$wooblocks_marker   = 'Acceptance ' . $wooblocks_actor . ' ' . $wooblocks_width;
			$wooblocks_post_id  = 'customer' === $wooblocks_actor ? $wooblocks_jacket->ID : $wooblocks_shirt->ID;
			$wooblocks_comments = get_comments(
				array(
					'post_id' => $wooblocks_post_id,
					'status'  => 'all',
					'search'  => $wooblocks_marker,
				)
			);
			if ( 1 !== count( $wooblocks_comments ) ) {
				throw new RuntimeException( 'Missing or duplicate submitted review: ' . esc_html( $wooblocks_marker ) );
			}
			$wooblocks_comment = $wooblocks_comments[0];
			$wooblocks_user_id = 'guest' === $wooblocks_actor ? 0 : $wooblocks_customer->ID;
			if ( $wooblocks_marker !== $wooblocks_comment->comment_content || '0' !== $wooblocks_comment->comment_approved || $wooblocks_user_id !== (int) $wooblocks_comment->user_id || '5' !== get_comment_meta( $wooblocks_comment->comment_ID, 'rating', true ) || ( 'owner' === $wooblocks_actor ) !== (bool) get_comment_meta( $wooblocks_comment->comment_ID, 'verified', true ) ) {
				throw new RuntimeException( 'Incorrect persisted review state: ' . esc_html( $wooblocks_marker ) );
			}
			$wooblocks_verified[] = $wooblocks_marker;
		}
	}
	foreach ( array( 'Rejected rating', 'Rejected owner' ) as $wooblocks_rejected ) {
		if ( get_comments(
			array(
				'post_type' => 'product',
				'status'    => 'all',
				'search'    => $wooblocks_rejected,
			)
		) ) {
			throw new RuntimeException( 'A rejected review was stored.' );
		}
	}
	update_option( 'woocommerce_review_rating_verification_required', 'no' );
	WP_CLI::line( wp_json_encode( array( 'persistedReviews' => $wooblocks_verified ) ) );
	return;
}
if ( 'prepare' !== $wooblocks_phase || get_option( 'wooblocks_product_acceptance_seeded' ) ) {
	throw new RuntimeException( 'Invalid phase or already seeded acceptance installation.' );
}
update_option( 'wooblocks_product_acceptance_seeded', true );
update_option( 'woocommerce_manage_stock', 'yes' );
update_option( 'woocommerce_stock_format', '' );
update_option( 'woocommerce_hide_out_of_stock_items', 'no' );
update_option( 'woocommerce_enable_reviews', 'yes' );
update_option( 'woocommerce_enable_review_rating', 'yes' );
update_option( 'woocommerce_review_rating_required', 'yes' );
update_option( 'woocommerce_review_rating_verification_label', 'yes' );
update_option( 'woocommerce_review_rating_verification_required', 'no' );
update_option( 'comment_registration', 0 );
update_option( 'require_name_email', 1 );
update_option( 'comment_moderation', 1 );
update_option( 'comment_previously_approved', 0 );
update_option( 'page_comments', 0 );
update_option( 'comment_order', 'asc' );

$wooblocks_products = array( wc_get_product( $wooblocks_shirt->ID ), wc_get_product( $wooblocks_jacket->ID ) );
$wooblocks_cases    = array();
foreach ( array( 'managed', 'unavailable', 'backorder' ) as $wooblocks_index => $wooblocks_case ) {
	$wooblocks_product = new WC_Product_Simple();
	$wooblocks_product->set_name( 'Acceptance ' . $wooblocks_case );
	$wooblocks_product->set_status( 'publish' );
	$wooblocks_product->set_virtual( true );
	$wooblocks_product->set_regular_price( (string) ( 71 + $wooblocks_index ) );
	$wooblocks_product->set_manage_stock( true );
	$wooblocks_product->set_stock_quantity( 'managed' === $wooblocks_case ? 3 : 0 );
	$wooblocks_product->set_backorders( 'backorder' === $wooblocks_case ? 'notify' : 'no' );
	$wooblocks_product->save();
	$wooblocks_cases[ $wooblocks_case ] = $wooblocks_product;
	$wooblocks_products[]               = $wooblocks_product;
}
$wooblocks_attribute = new WC_Product_Attribute();
$wooblocks_attribute->set_name( 'Availability' );
$wooblocks_attribute->set_options( array( 'Available', 'Sold out', 'Backorder' ) );
$wooblocks_attribute->set_visible( true );
$wooblocks_attribute->set_variation( true );
$wooblocks_variable = new WC_Product_Variable();
$wooblocks_variable->set_name( 'Acceptance mixed availability' );
$wooblocks_variable->set_status( 'publish' );
$wooblocks_variable->set_attributes( array( $wooblocks_attribute ) );
$wooblocks_variable->save();
foreach ( array( 'Available', 'Sold out', 'Backorder' ) as $wooblocks_index => $wooblocks_availability ) {
	$wooblocks_variation = new WC_Product_Variation();
	$wooblocks_variation->set_parent_id( $wooblocks_variable->get_id() );
	$wooblocks_variation->set_attributes( array( 'availability' => $wooblocks_availability ) );
	$wooblocks_variation->set_regular_price( (string) ( 61 + $wooblocks_index ) );
	$wooblocks_variation->set_virtual( true );
	$wooblocks_variation->set_manage_stock( true );
	$wooblocks_variation->set_stock_quantity( 'Available' === $wooblocks_availability ? 3 : 0 );
	$wooblocks_variation->set_backorders( 'Backorder' === $wooblocks_availability ? 'notify' : 'no' );
	$wooblocks_variation->save();
}
WC_Product_Variable::sync( $wooblocks_variable->get_id() );
$wooblocks_products[] = wc_get_product( $wooblocks_variable->get_id() );
for ( $wooblocks_index = 0; $wooblocks_index < 20; ++$wooblocks_index ) {
	$wooblocks_product = new WC_Product_Simple();
	$wooblocks_product->set_name( sprintf( 'Acceptance item %02d', $wooblocks_index ) );
	$wooblocks_product->set_status( 'publish' );
	$wooblocks_product->set_virtual( true );
	$wooblocks_product->set_regular_price( (string) ( 100 + $wooblocks_index ) );
	$wooblocks_product->save();
	$wooblocks_products[] = $wooblocks_product;
}
$wooblocks_order = wc_create_order( array( 'customer_id' => $wooblocks_customer->ID ) );
if ( is_wp_error( $wooblocks_order ) ) {
	throw new RuntimeException( 'Could not create disposable purchaser evidence.' );
}
$wooblocks_order->set_billing_email( $wooblocks_customer->user_email );
$wooblocks_order->add_product( $wooblocks_products[0], 1 );
$wooblocks_order->calculate_totals();
$wooblocks_order->update_status( 'completed' );
if ( ! wc_customer_bought_product( '', $wooblocks_customer->ID, $wooblocks_shirt->ID ) || wc_customer_bought_product( '', $wooblocks_customer->ID, $wooblocks_jacket->ID ) ) {
	throw new RuntimeException( 'Purchaser eligibility fixture is incorrect.' );
}
$wooblocks_records = array();
foreach ( $wooblocks_products as $wooblocks_index => $wooblocks_product ) {
	$wooblocks_product->set_menu_order( $wooblocks_index );
	$wooblocks_product->set_date_created( strtotime( '2020-01-01 12:00:00 UTC' ) + $wooblocks_index * DAY_IN_SECONDS );
	$wooblocks_product->set_total_sales( $wooblocks_index + 1 );
	$wooblocks_product->set_reviews_allowed( true );
	$wooblocks_product->save();
	for ( $wooblocks_review = 0; $wooblocks_review < 25; ++$wooblocks_review ) {
		$wooblocks_comment_id = wp_insert_comment(
			array(
				'comment_post_ID'  => $wooblocks_product->get_id(),
				'comment_author'   => 'Fixture reviewer',
				'comment_content'  => 'Seeded product review ' . $wooblocks_review,
				'comment_type'     => 'review',
				'comment_approved' => 1,
			)
		);
		if ( ! $wooblocks_comment_id ) {
			throw new RuntimeException( 'Could not create seeded product review.' );
		}
		add_comment_meta( $wooblocks_comment_id, 'rating', $wooblocks_review < $wooblocks_index ? 2 : 1, true );
	}
	WC_Comments::clear_transients( $wooblocks_product->get_id() );
	$wooblocks_records[] = array(
		'id'        => $wooblocks_product->get_id(),
		'name'      => $wooblocks_product->get_name(),
		'url'       => get_permalink( $wooblocks_product->get_id() ),
		'price'     => (float) $wooblocks_product->get_price(),
		'menuOrder' => $wooblocks_index,
		'sales'     => $wooblocks_index + 1,
		'rating'    => (float) wc_get_product( $wooblocks_product->get_id() )->get_average_rating(),
	);
}
WP_CLI::line(
	wp_json_encode(
		array(
			'woocommerce' => WC_VERSION,
			'perPage'     => wc_get_default_products_per_row() * wc_get_default_product_rows_per_page(),
			'products'    => $wooblocks_records,
			'shop'        => wc_get_page_permalink( 'shop' ),
			'account'     => wc_get_page_permalink( 'myaccount' ),
			'home'        => home_url( '/' ),
			'simple'      => get_permalink( $wooblocks_shirt->ID ),
			'variable'    => get_permalink( $wooblocks_variable->get_id() ),
			'nonOwner'    => get_permalink( $wooblocks_jacket->ID ),
			'simpleId'    => $wooblocks_shirt->ID,
			'nonOwnerId'  => $wooblocks_jacket->ID,
			'cases'       => array_map(
				static function ( $product ) {
					return get_permalink( $product->get_id() ); },
				$wooblocks_cases
			),
		)
	)
);
