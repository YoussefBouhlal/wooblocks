<?php
/**
 * Title: Storefront header
 * Slug: wooblocks/header
 * Categories: wooblocks
 * Block Types: core/template-part/header
 * Inserter: no
 *
 * @package WooBlocks
 */

defined( 'ABSPATH' ) || exit;

$wooblocks_categories  = taxonomy_exists( 'product_cat' ) ? get_terms(
	array(
		'taxonomy'   => 'product_cat',
		'parent'     => 0,
		'hide_empty' => true,
		'number'     => 6,
	)
) : array();
$wooblocks_shop_url    = wooblocks_shop_url();
$wooblocks_account_url = wooblocks_store_page_url( 'myaccount' );
$wooblocks_categories  = is_wp_error( $wooblocks_categories ) ? array() : $wooblocks_categories;
$wooblocks_categories  = array_filter(
	$wooblocks_categories,
	function ( $category ) {
		return '' !== wooblocks_category_url( $category->slug );
	}
);
?>
<!-- wp:group {"align":"full","className":"wooblocks-header","backgroundColor":"peach","textColor":"midnight","layout":{"type":"constrained"}} -->
<div class="wp-block-group alignfull wooblocks-header has-midnight-color has-peach-background-color has-text-color has-background">
	<!-- wp:group {"align":"wide","className":"wooblocks-header-row","layout":{"type":"flex","flexWrap":"wrap","justifyContent":"space-between"}} -->
	<div class="wp-block-group alignwide wooblocks-header-row">
		<!-- wp:group {"layout":{"type":"flex","flexWrap":"nowrap"}} -->
		<div class="wp-block-group">
			<!-- wp:site-logo {"width":48,"shouldSyncIcon":false} /-->
			<!-- wp:site-title {"level":0,"className":"wooblocks-wordmark","style":{"typography":{"fontSize":"2.5rem"}},"fontFamily":"display"} /-->
		</div>
		<!-- /wp:group -->
		<!-- wp:navigation
		<?php
		echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
			array(
				'overlayMenu'         => 'mobile',
				'openSubmenusOnClick' => true,
				'ariaLabel'           => __( 'Main navigation', 'wooblocks' ),
				'layout'              => array(
					'type'           => 'flex',
					'justifyContent' => 'center',
				),
			)
		);
		?>
		-->
			<!-- wp:navigation-link
			<?php
			echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
				array(
					'label' => __( 'Home', 'wooblocks' ),
					'url'   => home_url( '/' ),
					'kind'  => 'custom',
				)
			);
			?>
			/-->
			<?php if ( class_exists( 'WooCommerce' ) ) : ?>
				<?php if ( $wooblocks_shop_url || $wooblocks_categories ) : ?>
			<!-- wp:navigation-submenu
					<?php
					echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
						array(
							'label' => __( 'Shop', 'wooblocks' ),
							'url'   => $wooblocks_shop_url,
							'kind'  => 'custom',
						)
					);
					?>
										-->
					<?php if ( $wooblocks_shop_url ) : ?>
				<!-- wp:navigation-link
						<?php
						echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
							array(
								'label' => __( 'Shop all', 'wooblocks' ),
								'url'   => $wooblocks_shop_url,
								'kind'  => 'custom',
							)
						);
						?>
										/-->
					<?php endif; ?>
					<?php if ( ! is_wp_error( $wooblocks_categories ) ) : ?>
						<?php foreach ( $wooblocks_categories as $wooblocks_category ) : ?>
						<!-- wp:navigation-link
							<?php
							echo wp_json_encode(
								array(
									'label' => $wooblocks_category->name,
									'url'   => wooblocks_category_url( $wooblocks_category->slug ),
									'kind'  => 'taxonomy',
									'type'  => 'product_cat',
									'id'    => $wooblocks_category->term_id,
								),
								JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
							);
							?>
												/-->
					<?php endforeach; ?>
				<?php endif; ?>
			<!-- /wp:navigation-submenu -->
				<?php endif; ?>
				<?php if ( $wooblocks_account_url ) : ?>
			<!-- wp:navigation-link
					<?php
					echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
						array(
							'label' => __( 'My account', 'wooblocks' ),
							'url'   => $wooblocks_account_url,
							'kind'  => 'custom',
						)
					);
					?>
									/-->
				<?php endif; ?>
			<?php endif; ?>
		<!-- /wp:navigation -->
		<!-- wp:group {"className":"wooblocks-header-actions","layout":{"type":"flex","flexWrap":"nowrap"}} -->
		<div class="wp-block-group wooblocks-header-actions">
			<!-- wp:search
			<?php
			echo serialize_block_attributes( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core serializer escapes JSON for block comments.
				array(
					'label'          => __( 'Search', 'wooblocks' ),
					'className'      => 'wooblocks-header-search',
					'showLabel'      => true,
					'placeholder'    => __( 'Search', 'wooblocks' ),
					'buttonText'     => __( 'Search', 'wooblocks' ),
					'buttonUseIcon'  => true,
					'buttonPosition' => 'button-inside',
					'query'          => class_exists( 'WooCommerce' ) ? array( 'post_type' => 'product' ) : new stdClass(),
				)
			);
			?>
			/-->
			<?php if ( class_exists( 'WooCommerce' ) ) : ?>
			<!-- wp:woocommerce/mini-cart {"miniCartIcon":"bag","addToCartBehaviour":"open_drawer"} /-->
			<?php endif; ?>
		</div>
		<!-- /wp:group -->
	</div>
	<!-- /wp:group -->
</div>
<!-- /wp:group -->
