<?php
/**
 * WooBlocks theme setup.
 *
 * @package WooBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register theme features and editor styles.
 */
function wooblocks_setup() {
	load_theme_textdomain( 'wooblocks', get_template_directory() . '/languages' );
	add_theme_support(
		'woocommerce',
		array(
			'gallery_thumbnail_image_width' => 150,
		)
	);
	add_theme_support( 'wc-product-gallery-zoom' );
	add_theme_support( 'wc-product-gallery-lightbox' );
	add_theme_support( 'wc-product-gallery-slider' );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'assets/css/storefront.css' );
	remove_theme_support( 'core-block-patterns' );
}
add_action( 'after_setup_theme', 'wooblocks_setup' );

/**
 * Identify native gallery images during final template image processing.
 *
 * @param array $attributes Native product gallery image attributes.
 * @return array
 */
function wooblocks_gallery_image_attributes( $attributes ) {
	$attributes['class'] = trim( ( $attributes['class'] ?? '' ) . ' wooblocks-gallery-image' );
	return $attributes;
}
add_filter( 'woocommerce_gallery_image_html_attachment_image_params', 'wooblocks_gallery_image_attributes' );

/**
 * Keep gallery source selection independent of transient slider widths.
 *
 * @param string $html Native product gallery image markup.
 * @return string
 */
function wooblocks_gallery_image_sizes( $html ) {
	$processor = new WP_HTML_Tag_Processor( $html );
	if (
		! $processor->next_tag(
			array(
				'tag_name'   => 'IMG',
				'class_name' => 'wooblocks-gallery-image',
			)
		)
	) {
		return $html;
	}

	$sizes = $processor->get_attribute( 'sizes' );
	if ( 'lazy' !== $processor->get_attribute( 'loading' ) || ! is_string( $sizes ) ) {
		return $html;
	}

	$parts = explode( ',', $sizes, 2 );
	if ( 2 !== count( $parts ) || 'auto' !== strtolower( trim( $parts[0] ) ) || '' === trim( $parts[1] ) ) {
		return $html;
	}

	$processor->set_attribute( 'sizes', trim( $parts[1] ) );
	return $processor->get_updated_html();
}
add_filter( 'woocommerce_single_product_image_thumbnail_html', 'wooblocks_gallery_image_sizes' );
add_filter( 'wp_content_img_tag', 'wooblocks_gallery_image_sizes' );

/**
 * Reserve native gallery geometry before carousel initialization.
 *
 * @param string $block_content Rendered block markup.
 * @param array  $block         Parsed block data.
 * @return string
 */
function wooblocks_gallery_layout( $block_content, $block ) {
	if (
		'single-product' !== ( $block['attrs']['template'] ?? '' ) ||
		has_filter( 'woocommerce_single_product_carousel_options' ) ||
		// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Mirror WooCommerce's native enablement contract.
		! apply_filters( 'woocommerce_single_product_flexslider_enabled', get_theme_support( 'wc-product-gallery-slider' ) )
	) {
		return $block_content;
	}

	$query     = array(
		'tag_name'   => 'DIV',
		'class_name' => 'woocommerce-product-gallery',
	);
	$processor = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $processor->next_tag( $query ) || $processor->has_class( 'wooblocks-gallery-layout' ) ) {
		return $block_content;
	}

	if ( ! preg_match( '/(?:^|\s)woocommerce-product-gallery--columns-([1-9][0-9]*)(?:\s|$)/', $processor->get_attribute( 'class' ), $matches ) ) {
		return $block_content;
	}

	$columns = (int) $matches[1];
	$images  = new WP_HTML_Tag_Processor( $block_content );
	$images->next_tag( $query );
	if ( $images->next_tag( $query ) ) {
		return $block_content;
	}

	$images = new WP_HTML_Tag_Processor( $block_content );
	$count  = 0;
	$width  = 0;
	$height = 0;
	while (
		$images->next_tag(
			array(
				'tag_name'   => 'DIV',
				'class_name' => 'woocommerce-product-gallery__image',
			)
		)
	) {
		if ( $images->has_class( 'woocommerce-product-gallery__video' ) ) {
			return $block_content;
		}
		++$count;
		if ( 1 === $count ) {
			if ( ! $images->next_tag( 'IMG' ) || ! $images->has_class( 'wooblocks-gallery-image' ) ) {
				return $block_content;
			}
			$width  = (int) $images->get_attribute( 'width' );
			$height = (int) $images->get_attribute( 'height' );
		}
	}

	$style = $processor->get_attribute( 'style' );
	if ( $count < 2 || $width < 1 || $height < 1 || ( null !== $style && ! is_string( $style ) ) ) {
		return $block_content;
	}

	$style  = rtrim( trim( (string) $style ), ';' );
	$style .= '; --wooblocks-gallery-ratio: ' . sprintf( '%F', $width / $height );
	$style .= '; --wooblocks-gallery-columns: ' . $columns;
	$style .= '; --wooblocks-gallery-rows: 1;';
	$processor->add_class( 'wooblocks-gallery-layout' );
	$processor->set_attribute( 'style', ltrim( $style, '; ' ) );
	return $processor->get_updated_html();
}
add_filter( 'render_block_woocommerce/legacy-template', 'wooblocks_gallery_layout', 10, 2 );

/**
 * Load the shared storefront stylesheet.
 */
function wooblocks_enqueue_styles() {
	$theme = wp_get_theme( get_template() );
	wp_enqueue_style( 'wooblocks-storefront', get_template_directory_uri() . '/assets/css/storefront.css', array(), $theme->get( 'Version' ) );
}
add_action( 'wp_enqueue_scripts', 'wooblocks_enqueue_styles' );

/**
 * Load native WooCommerce accessibility compatibility fixes.
 */
function wooblocks_enqueue_cart_focus() {
	if ( ! class_exists( 'WooCommerce' ) ) {
		return;
	}

	$theme = wp_get_theme( get_template() );
	wp_enqueue_script( 'wooblocks-cart-focus', get_template_directory_uri() . '/assets/js/cart-focus.js', array(), $theme->get( 'Version' ), array( 'in_footer' => true ) );
	if ( is_product() ) {
		wp_enqueue_script( 'wooblocks-quantity-labels', get_template_directory_uri() . '/assets/js/quantity-labels.js', array(), $theme->get( 'Version' ), array( 'in_footer' => true ) );
		wp_enqueue_script( 'wooblocks-gallery-motion', get_template_directory_uri() . '/assets/js/gallery-motion.js', array( 'wc-single-product' ), $theme->get( 'Version' ), array( 'in_footer' => true ) );
	}
	if ( is_checkout() ) {
		wp_enqueue_script( 'wooblocks-payment-accessibility', get_template_directory_uri() . '/assets/js/payment-accessibility.js', array(), $theme->get( 'Version' ), array( 'in_footer' => true ) );
	}
}
add_action( 'wp_enqueue_scripts', 'wooblocks_enqueue_cart_focus' );

/**
 * Make the main landmark focusable by the native skip link.
 *
 * @param string $block_content Rendered block markup.
 * @param array  $block         Parsed block data.
 * @return string
 */
function wooblocks_skip_link_target( $block_content, $block ) {
	$is_main_group = 'core/group' === ( $block['blockName'] ?? '' ) && 'main' === ( $block['attrs']['tagName'] ?? '' );
	$is_product    = 'woocommerce/legacy-template' === ( $block['blockName'] ?? '' ) && 'single-product' === ( $block['attrs']['template'] ?? '' );
	if ( ! $is_main_group && ! $is_product ) {
		return $block_content;
	}

	$processor = new WP_HTML_Tag_Processor( $block_content );
	if ( $processor->next_tag( 'MAIN' ) && null === $processor->get_attribute( 'tabindex' ) ) {
		$processor->set_attribute( 'tabindex', '-1' );
	}

	return $processor->get_updated_html();
}
add_filter( 'render_block_core/group', 'wooblocks_skip_link_target', 10, 2 );
add_filter( 'render_block_woocommerce/legacy-template', 'wooblocks_skip_link_target', 10, 2 );

/**
 * Distinguish the shipped header and content search landmarks.
 *
 * @param string $block_content Rendered block markup.
 * @param array  $block         Parsed block data.
 * @return string
 */
function wooblocks_search_landmark( $block_content, $block ) {
	$classes = preg_split( '/\s+/', $block['attrs']['className'] ?? '' );
	if ( in_array( 'wooblocks-header-search', $classes, true ) ) {
		$label = 'product' === ( $block['attrs']['query']['post_type'] ?? '' ) ? __( 'Header product search', 'wooblocks' ) : __( 'Header site search', 'wooblocks' );
	} elseif ( in_array( 'wooblocks-content-search', $classes, true ) ) {
		$label = __( 'Site search', 'wooblocks' );
	} else {
		return $block_content;
	}

	$processor = new WP_HTML_Tag_Processor( $block_content );
	if ( $processor->next_tag( array( 'class_name' => 'wp-block-search' ) ) && null === $processor->get_attribute( 'aria-label' ) && null === $processor->get_attribute( 'aria-labelledby' ) ) {
		$processor->set_attribute( 'aria-label', $label );
	}

	return $processor->get_updated_html();
}
add_filter( 'render_block_core/search', 'wooblocks_search_landmark', 10, 2 );

/**
 * Render account shortcodes introduced after template shortcode processing.
 *
 * @param string $block_content Rendered block markup.
 * @param array  $block         Parsed block data.
 * @return string
 */
function wooblocks_render_account_shortcode( $block_content, $block ) {
	if ( '[woocommerce_my_account]' !== trim( $block['innerHTML'] ?? '' ) ) {
		return $block_content;
	}

	if ( ! shortcode_exists( 'woocommerce_my_account' ) ) {
		return wooblocks_shopping_unavailable();
	}

	return do_shortcode( '[woocommerce_my_account]' );
}
add_filter( 'render_block_core/shortcode', 'wooblocks_render_account_shortcode', 10, 2 );

/**
 * Use publishing layouts for shipped templates without WooCommerce.
 *
 * @param WP_Block_Template|null $template      Resolved block template.
 * @param string                 $id            Template identifier.
 * @param string                 $template_type Template post type.
 * @return WP_Block_Template|null
 */
function wooblocks_fallback_template( $template, $id = '', $template_type = 'wp_template' ) {
	if ( class_exists( 'WooCommerce' ) || 'wp_template' !== $template_type || ! $template || 'theme' !== $template->source ) {
		return $template;
	}

	if ( 'front-page' === $template->slug ) {
		$fallback_slug = 'page' === get_option( 'show_on_front' ) ? 'page' : 'index';
	} elseif ( 'account' === $template->slug ) {
		$fallback_slug = 'page';
	} else {
		return $template;
	}

	$fallback = get_block_template( get_stylesheet() . '//' . $fallback_slug, 'wp_template' );
	if ( $fallback ) {
		$template          = clone $template;
		$template->content = $fallback->content;
	}

	return $template;
}
add_filter( 'get_block_template', 'wooblocks_fallback_template', 10, 3 );
add_filter( 'get_block_file_template', 'wooblocks_fallback_template', 10, 3 );

/**
 * Apply the fallback during template hierarchy resolution as well as lookups.
 *
 * @param WP_Block_Template[] $templates     Matching templates.
 * @param array               $query         Template query.
 * @param string              $template_type Template post type.
 * @return WP_Block_Template[]
 */
function wooblocks_fallback_templates( $templates, $query, $template_type ) {
	if ( 'wp_template' !== $template_type ) {
		return $templates;
	}
	return array_map( 'wooblocks_fallback_template', $templates );
}
add_filter( 'get_block_templates', 'wooblocks_fallback_templates', 10, 3 );

/**
 * Explain unavailable shopping without linking the homepage to itself.
 *
 * @return string
 */
function wooblocks_shopping_unavailable() {
	$message = '<span class="wooblocks-shopping-unavailable">' . esc_html__( 'Shopping is currently unavailable.', 'wooblocks' );
	if ( ! is_front_page() ) {
		$message .= ' <a href="' . esc_url( home_url( '/' ) ) . '">' . esc_html__( 'Return to homepage', 'wooblocks' ) . '</a>';
	}
	return $message . '</span>';
}

/**
 * Stop unavailable commerce roots before their saved children render.
 *
 * @param string|null $pre_render Existing render override.
 * @param array       $block      Parsed block data.
 * @return string|null
 */
function wooblocks_fallback_block( $pre_render, $block ) {
	if ( null !== $pre_render || class_exists( 'WooCommerce' ) || is_admin() ) {
		return $pre_render;
	}

	$name = $block['blockName'] ?? '';
	if ( 0 !== strpos( $name, 'woocommerce/' ) ) {
		return $pre_render;
	}

	if ( in_array( $name, array( 'woocommerce/cart', 'woocommerce/checkout', 'woocommerce/my-account' ), true ) ) {
		return wooblocks_shopping_unavailable();
	}
	if ( 'woocommerce/classic-shortcode' === $name && in_array( $block['attrs']['shortcode'] ?? 'cart', array( 'cart', 'checkout', 'my_account' ), true ) ) {
		return wooblocks_shopping_unavailable();
	}

	return '';
}
add_filter( 'pre_render_block', 'wooblocks_fallback_block', 10, 2 );

/**
 * Replace known legacy commerce shortcodes without touching other content.
 *
 * @param string $content Content containing legacy shortcodes.
 * @return string
 */
function wooblocks_fallback_shortcodes( $content ) {
	if ( class_exists( 'WooCommerce' ) || is_admin() ) {
		return $content;
	}

	$shortcodes = array(
		'product',
		'product_page',
		'product_category',
		'product_categories',
		'add_to_cart',
		'add_to_cart_url',
		'products',
		'recent_products',
		'sale_products',
		'best_selling_products',
		'top_rated_products',
		'featured_products',
		'product_attribute',
		'related_products',
		'shop_messages',
		'woocommerce_messages',
		'woocommerce_order_tracking',
		'woocommerce_cart',
		'woocommerce_checkout',
		'woocommerce_my_account',
	);

	return preg_replace_callback(
		'/' . get_shortcode_regex( $shortcodes ) . '/s',
		function ( $matches ) {
			if ( '[' === $matches[1] && ']' === $matches[6] ) {
				return $matches[0];
			}
			return in_array( $matches[2], array( 'woocommerce_cart', 'woocommerce_checkout', 'woocommerce_my_account', 'woocommerce_order_tracking' ), true ) ? wooblocks_shopping_unavailable() : '';
		},
		$content
	);
}
add_filter( 'the_content', 'wooblocks_fallback_shortcodes', 12 );
add_filter( 'render_block_core/shortcode', 'wooblocks_fallback_shortcodes', 20 );

/**
 * Recover the assigned shop page from a retained inactive product archive rule.
 *
 * @param WP $request Parsed WordPress request.
 */
function wooblocks_fallback_shop_request( $request ) {
	if ( class_exists( 'WooCommerce' ) || is_admin() || array() !== $request->query_vars || 'post_type=product' !== $request->matched_query ) {
		return;
	}

	$page_id = absint( get_option( 'woocommerce_shop_page_id' ) );
	$page    = $page_id ? get_post( $page_id ) : null;
	if ( ! $page || 'page' !== $page->post_type || ! is_post_publicly_viewable( $page ) ) {
		return;
	}

	$path = get_page_uri( $page );
	if ( $path && rawurldecode( trim( $request->request, '/' ) ) === rawurldecode( trim( $path, '/' ) ) ) {
		$request->query_vars['page_id'] = $page_id;
	}
}
add_action( 'parse_request', 'wooblocks_fallback_shop_request' );

/**
 * Keep assigned store pages understandable even when their content is empty.
 *
 * @param string $content Rendered page content.
 * @return string
 */
function wooblocks_fallback_store_page( $content ) {
	if ( class_exists( 'WooCommerce' ) || is_admin() || ! is_singular( 'page' ) || get_the_ID() !== get_queried_object_id() ) {
		return $content;
	}

	$page_id   = get_queried_object_id();
	$store_ids = array_map( 'absint', array( get_option( 'woocommerce_shop_page_id' ), get_option( 'woocommerce_cart_page_id' ), get_option( 'woocommerce_checkout_page_id' ), get_option( 'woocommerce_myaccount_page_id' ) ) );
	$is_store  = in_array( $page_id, $store_ids, true ) || 'account' === get_page_template_slug( $page_id );
	if ( 0 < $page_id && $is_store && false === strpos( $content, 'wooblocks-shopping-unavailable' ) ) {
		$content .= wooblocks_shopping_unavailable();
	}

	return $content;
}
add_filter( 'the_content', 'wooblocks_fallback_store_page', 13 );

/**
 * Group the editable storefront patterns.
 */
function wooblocks_register_pattern_category() {
	register_block_pattern_category( 'wooblocks', array( 'label' => __( 'WooBlocks storefront', 'wooblocks' ) ) );
}
add_action( 'init', 'wooblocks_register_pattern_category' );

/**
 * Resolve a publicly available assigned store page.
 *
 * @param string $page WooCommerce page name.
 * @return string Page URL, or an empty string when unavailable.
 */
function wooblocks_store_page_url( $page ) {
	if ( ! function_exists( 'wc_get_page_id' ) ) {
		return '';
	}
	$page_id = wc_get_page_id( $page );
	$post    = 0 < $page_id ? get_post( $page_id ) : null;
	if ( ! $post || 'page' !== $post->post_type || ! is_post_publicly_viewable( $post ) || '' !== $post->post_password ) {
		return '';
	}
	$url = get_permalink( $post );
	return $url ? $url : '';
}

/**
 * Resolve the configured shop without assuming a permalink structure.
 *
 * @return string Shop URL, or an empty string before store setup.
 */
function wooblocks_shop_url() {
	return wooblocks_store_page_url( 'shop' );
}

/**
 * Resolve an existing category, falling back to the configured shop.
 *
 * @param string $slug Product category slug.
 * @return string Category or shop URL, or an empty string when unavailable.
 */
function wooblocks_category_url( $slug ) {
	if ( taxonomy_exists( 'product_cat' ) ) {
		$term = get_term_by( 'slug', $slug, 'product_cat' );
		if ( $term ) {
			$url = get_term_link( $term );
			if ( ! is_wp_error( $url ) ) {
				return $url;
			}
		}
	}
	return wooblocks_shop_url();
}
