<?php
/**
 * Title: Customer account
 * Slug: wooblocks/account
 * Categories: wooblocks
 * Inserter: no
 *
 * @package WooBlocks
 */

defined( 'ABSPATH' ) || exit;
?>
<?php if ( class_exists( 'WooCommerce' ) ) : ?>
<!-- wp:shortcode -->[woocommerce_my_account]<!-- /wp:shortcode -->
<?php else : ?>
<!-- wp:html -->
	<?php echo wooblocks_shopping_unavailable(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Helper escapes the complete message and URL. ?>
<!-- /wp:html -->
<?php endif; ?>
