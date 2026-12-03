<?php
/**
 * Temporary disposable-site translation probe.
 *
 * @package WooBlocks
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'doing_it_wrong_run',
	static function ( $function ) {
		if ( '_load_textdomain_just_in_time' === $function ) {
			error_log( '[DEBUG-wc-i18n] ' . wp_debug_backtrace_summary() );
		}
	}
);