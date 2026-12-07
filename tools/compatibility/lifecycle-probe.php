<?php
/**
 * Temporary observe-only disposable CI probe.
 *
 * @package WooBlocks
 */

if ( 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) ) {
	return;
}

add_action(
	'doing_it_wrong_run',
	static function ( $function_name ) {
		if ( '_load_textdomain_just_in_time' !== $function_name ) {
			return;
		}
		$frames = array();
		foreach ( debug_backtrace( DEBUG_BACKTRACE_IGNORE_ARGS ) as $frame ) {
			$frames[] = array_intersect_key( $frame, array_flip( array( 'class', 'function', 'file', 'line' ) ) );
		}
		error_log(
			'[DEBUG-lifecycle] ' . wp_json_encode(
				array(
					'kind'   => 'translation',
					'init'   => did_action( 'init' ),
					'frames' => $frames,
				)
			) . "\n",
			3,
			getenv( 'SCREEN_OUTPUT' ) . '/lifecycle-probe.log'
		);
	}
);

add_filter(
	'template_include',
	static function ( $template ) {
		global $wp, $wp_query;
		if ( 'merchant-shop' !== trim( $wp->request, '/' ) ) {
			return $template;
		}
		$record = array(
			'kind'          => 'route',
			'active'        => class_exists( 'WooCommerce' ),
			'rule'          => $wp->matched_rule,
			'matched_query' => $wp->matched_query,
			'vars'          => array_intersect_key( $wp->query_vars, array_flip( array( 'post_type', 'pagename', 'page_id', 'name' ) ) ),
			'home'          => $wp_query->is_home(),
			'page'          => $wp_query->is_page(),
			'queried_id'    => get_queried_object_id(),
			'assigned_id'   => get_option( 'woocommerce_shop_page_id' ),
			'template'      => $template,
		);
		error_log( '[DEBUG-lifecycle] ' . wp_json_encode( $record ) . "\n", 3, getenv( 'SCREEN_OUTPUT' ) . '/lifecycle-probe.log' );
		return $template;
	},
	PHP_INT_MAX
);
