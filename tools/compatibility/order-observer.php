<?php
/**
 * Disposable sandbox webhook evidence; never distributed with the theme.
 *
 * @package WooBlocks
 */

if ( 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) ) {
	return;
}

add_action(
	'wc_stripe_webhook_received',
	function ( $type, $notification ) {
		if ( 'payment_intent.succeeded' !== $type || false !== ( $notification->livemode ?? null ) || ! preg_match( '/^evt_[a-zA-Z0-9]+$/', $notification->id ?? '' ) || ! preg_match( '/^pi_[a-zA-Z0-9]+$/', $notification->data->object->id ?? '' ) ) {
			return;
		}
		update_option( 'wooblocks_order_event_' . $notification->data->object->id, $notification->id, false );
	},
	10,
	2
);
