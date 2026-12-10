<?php
/**
 * Temporary dashboard ownership probe for disposable CI only.
 *
 * @package WooBlocks
 */

if ( 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) ) {
	return;
}

add_action(
	'wp_footer',
	static function () {
		global $wp;
		if ( 'Screening' !== get_option( 'blogname' ) || ! is_user_logged_in() || ! function_exists( 'is_account_page' ) || ! is_account_page() ) {
			return;
		}
		$wooblocks_query = array_intersect_key( $wp->query_vars, array_flip( array( 'page_id', 'page', 'pagename', 'orders', 'downloads', 'edit-account', 'edit-address' ) ) );
		printf(
			'<script type="application/json" id="wooblocks-dashboard-probe">%s</script>',
			wp_json_encode(
				array(
					'theme'           => get_stylesheet(),
					'query'           => $wooblocks_query,
					'queryKeys'       => array_keys( $wp->query_vars ),
					'dashboardActive' => wc_is_current_account_menu_item( 'dashboard' ),
					'woocommerce'     => WC_VERSION,
					'permalink'       => get_option( 'permalink_structure' ),
				),
				JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
			)
		);
	}
);
