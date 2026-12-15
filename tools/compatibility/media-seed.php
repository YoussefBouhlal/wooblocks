<?php
/**
 * Disposable media and catalog screening fixtures.
 *
 * @package WooBlocks
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'true' !== getenv( 'GITHUB_ACTIONS' ) || ! getenv( 'SCREEN_SITE' ) || untrailingslashit( ABSPATH ) !== getenv( 'SCREEN_SITE' ) || 'Screening' !== get_option( 'blogname' ) || 'http://127.0.0.1:8088' !== home_url() || 'wooblocks' !== get_stylesheet() ) {
	throw new RuntimeException( 'Only run in the disposable screening installation.' );
}
$wooblocks_commerce = 'none' !== getenv( 'WC_VERSION' );
if ( get_bloginfo( 'version' ) !== getenv( 'WP_VERSION' ) || ! in_array( get_bloginfo( 'version' ), array( '6.8', '7.1.5' ), true ) || ! preg_match( '/^(7\.4|8\.3)\.\d+$/', PHP_VERSION ) || '' !== get_option( 'permalink_structure' ) || ( $wooblocks_commerce ? ( ! defined( 'WC_VERSION' ) || WC_VERSION !== getenv( 'WC_VERSION' ) || ! in_array( WC_VERSION, array( '11.0.2', '11.3.2' ), true ) || '7.1.5' !== get_bloginfo( 'version' ) || 0 !== strpos( PHP_VERSION, '8.3.' ) ) : (bool) get_option( 'active_plugins' ) ) ) {
	throw new RuntimeException( 'Unexpected media screening platform.' );
}
$wooblocks_profile = (int) getenv( 'SCREEN_MEDIA_PROFILE' );
$wooblocks_state   = get_option( 'wooblocks_media_fixture' );
if ( ! in_array( $wooblocks_profile, $wooblocks_commerce ? array( 100, 1000 ) : array( 0 ), true ) || ( $wooblocks_state ? ( 1000 !== $wooblocks_profile || 100 !== $wooblocks_state['count'] ) : 1000 === $wooblocks_profile ) ) {
	throw new RuntimeException( 'Invalid or repeated media fixture phase.' );
}
require_once ABSPATH . 'wp-admin/includes/image.php';
if ( ! function_exists( 'imagecreatetruecolor' ) ) {
	throw new RuntimeException( 'GD is required for deterministic fixtures.' );
}

/**
 * Generate and register one disposable raster fixture.
 *
 * @param string $label Unique fixture label.
 * @param int    $variant Raster variant index.
 * @return array Attachment inventory.
 * @throws RuntimeException When fixture media cannot be registered.
 */
function wooblocks_media_attachment( $label, $variant ) {
	$dimensions             = array( array( 1600, 1600 ), array( 1200, 1800 ), array( 1800, 1200 ), array( 320, 240 ), array( 3200, 2400 ), array( 900, 1200 ) );
	list( $width, $height ) = $dimensions[ $variant % 6 ];
	$image                  = imagecreatetruecolor( $width, $height );
	imagealphablending( $image, false );
	imagesavealpha( $image, true );
	imagefill( $image, 0, 0, imagecolorallocatealpha( $image, 220, 235, 230, 5 === $variant % 6 ? 100 : 0 ) );
	for ( $stripe = 0; $stripe < 24; ++$stripe ) {
		$color = imagecolorallocatealpha( $image, ( $stripe * 37 ) % 220, ( $stripe * 53 ) % 220, ( $stripe * 71 ) % 220, 0 );
		imagefilledrectangle( $image, (int) ( $stripe * $width / 24 ), (int) ( $height / 4 ), (int) ( ( $stripe + 1 ) * $width / 24 ), (int) ( $height * 3 / 4 ), $color );
	}
	imagestring( $image, 5, 20, 20, $label, imagecolorallocate( $image, 10, 20, 30 ) );
	ob_start();
	if ( 5 === $variant % 6 ) {
		imagepng( $image );
	} else {
		imagejpeg( $image, null, 85 );
	}
	$bytes = ob_get_clean();
	unset( $image );
	$upload = wp_upload_bits( $label . ( 5 === $variant % 6 ? '.png' : '.jpg' ), null, $bytes );
	if ( $upload['error'] ) {
		throw new RuntimeException( 'Cannot upload disposable raster fixture.' );
	}
	$attachment = wp_insert_attachment(
		array(
			'post_title'     => $label,
			'post_mime_type' => 5 === $variant % 6 ? 'image/png' : 'image/jpeg',
			'post_status'    => 'inherit',
		),
		$upload['file'],
		0,
		true
	);
	if ( is_wp_error( $attachment ) ) {
		throw new RuntimeException( 'Cannot create disposable attachment.' );
	}
	$metadata = wp_generate_attachment_metadata( $attachment, $upload['file'] );
	if ( empty( $metadata['width'] ) || empty( $metadata['height'] ) ) {
		throw new RuntimeException( 'Missing generated image metadata.' );
	}
	wp_update_attachment_metadata( $attachment, $metadata );
	update_post_meta( $attachment, '_wp_attachment_image_alt', $label );
	$directory  = trailingslashit( dirname( wp_get_attachment_url( $attachment ) ) );
	$candidates = array(
		array(
			'url'    => wp_get_attachment_url( $attachment ),
			'width'  => $metadata['width'],
			'height' => $metadata['height'],
			'bytes'  => wp_filesize( get_attached_file( $attachment ) ),
		),
	);
	foreach ( $metadata['sizes'] ?? array() as $size ) {
		$candidates[] = array(
			'url'    => $directory . $size['file'],
			'width'  => $size['width'],
			'height' => $size['height'],
			'bytes'  => $size['filesize'] ?? wp_filesize( trailingslashit( dirname( get_attached_file( $attachment ) ) ) . $size['file'] ),
		);
	}
	if ( wp_get_original_image_url( $attachment ) !== wp_get_attachment_url( $attachment ) ) {
		$candidates[] = array(
			'url'    => wp_get_original_image_url( $attachment ),
			'width'  => $width,
			'height' => $height,
			'bytes'  => strlen( $bytes ),
		);
	}
	return array(
		'id'             => $attachment,
		'original'       => wp_get_original_image_url( $attachment ),
		'originalWidth'  => $width,
		'originalHeight' => $height,
		'originalBytes'  => strlen( $bytes ),
		'candidates'     => $candidates,
	);
}

/**
 * Assign fixture media without changing the shipped Cover layout.
 *
 * @param array $blocks Parsed shipped blocks.
 * @param array $media Attachment inventory entry.
 * @return array Populated blocks.
 */
function wooblocks_media_populate_covers( $blocks, $media ) {
	foreach ( $blocks as &$block ) {
		if ( 'core/cover' === $block['blockName'] && empty( $block['attrs']['url'] ) ) {
			$url                      = wp_get_attachment_url( $media['id'] );
			$block['attrs']['id']     = $media['id'];
			$block['attrs']['url']    = $url;
			$block['attrs']['alt']    = 'Generated editorial fixture';
			$markup                   = wp_get_attachment_image(
				$media['id'],
				'full',
				false,
				array(
					'class'           => 'wp-block-cover__image-background',
					'alt'             => '',
					'data-object-fit' => 'cover',
				)
			);
			$block['innerContent'][0] = preg_replace( '/(<div\b[^>]*>)/', '$1' . $markup, $block['innerContent'][0], 1 );
		}
		$block['innerBlocks'] = wooblocks_media_populate_covers( $block['innerBlocks'], $media );
	}
	return $blocks;
}

if ( ! $wooblocks_state ) {
	if ( get_posts(
		array(
			'post_type'      => array( 'product', 'wp_template', 'wp_template_part', 'wp_global_styles' ),
			'posts_per_page' => 1,
		)
	) ) {
		throw new RuntimeException( 'Clean disposable layouts and catalog required.' );
	}
	$wooblocks_state = array(
		'schema'    => 1,
		'synthetic' => true,
		'count'     => 0,
		'media'     => array(),
		'products'  => array(),
		'routes'    => array(),
	);
	for ( $wooblocks_index = 0; $wooblocks_index < 6; ++$wooblocks_index ) {
		$wooblocks_state['media'][] = wooblocks_media_attachment( 'media-gallery-' . $wooblocks_index, $wooblocks_index );
	}
	$wooblocks_gallery_ids = array_column( $wooblocks_state['media'], 'id' );
	$wooblocks_fault_url   = trailingslashit( wp_upload_dir()['baseurl'] ) . 'media-deliberately-unreachable.jpg?error=404';
	$wooblocks_missing_id  = wp_insert_attachment(
		array(
			'post_title'     => 'Disposable deleted attachment',
			'post_mime_type' => 'image/jpeg',
		)
	);
	wp_delete_attachment( $wooblocks_missing_id, true );
	$wooblocks_fault_html = '<div data-screen-missing="true"><p>Missing attachment fixture</p>' . wp_get_attachment_image( $wooblocks_missing_id, 'large' ) . '</div><figure><img data-screen-unreachable="true" src="' . esc_url( $wooblocks_fault_url ) . '" alt="Deliberately unavailable fixture" width="1600" height="1200" style="display:block;width:100%;max-width:1600px;height:auto;aspect-ratio:4/3" /></figure>';
	$wooblocks_content    = '';
	foreach ( $wooblocks_gallery_ids as $wooblocks_image_id ) {
		$wooblocks_content .= '<!-- wp:image {"id":' . (int) $wooblocks_image_id . ',"sizeSlug":"large"} --><figure class="wp-block-image size-large">' . wp_get_attachment_image( $wooblocks_image_id, 'large' ) . '</figure><!-- /wp:image -->';
	}
	$wooblocks_content .= '<!-- wp:html -->' . $wooblocks_fault_html . '<!-- /wp:html -->';
	foreach ( array( 'post', 'page' ) as $wooblocks_type ) {
		$wooblocks_id = wp_insert_post(
			array(
				'post_type'    => $wooblocks_type,
				'post_status'  => 'publish',
				'post_title'   => 'Media screening ' . $wooblocks_type,
				'post_content' => $wooblocks_content,
			),
			true
		);
		if ( is_wp_error( $wooblocks_id ) ) {
			throw new RuntimeException( 'Cannot create publishing fixture.' );
		}
		set_post_thumbnail( $wooblocks_id, $wooblocks_gallery_ids[0] );
		$wooblocks_state['routes'][ $wooblocks_type ] = get_permalink( $wooblocks_id );
	}
	$wooblocks_index_page = wp_insert_post(
		array(
			'post_type'   => 'page',
			'post_status' => 'publish',
			'post_title'  => 'Media journal',
		),
		true
	);
	if ( is_wp_error( $wooblocks_index_page ) ) {
		throw new RuntimeException( 'Cannot create publishing index.' );
	}
	update_option( 'page_for_posts', $wooblocks_index_page );
	$wooblocks_home_page = wp_insert_post(
		array(
			'post_type'   => 'page',
			'post_status' => 'publish',
			'post_title'  => 'Media storefront',
		),
		true
	);
	if ( is_wp_error( $wooblocks_home_page ) ) {
		throw new RuntimeException( 'Cannot create static front page.' );
	}
	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', $wooblocks_home_page );
	$wooblocks_state['routes']['index'] = get_permalink( $wooblocks_index_page );
	$wooblocks_front                    = get_block_template( 'wooblocks//front-page', 'wp_template' );
	if ( ! $wooblocks_front ) {
		throw new RuntimeException( 'Missing shipped front-page template.' );
	}
	$wooblocks_front_blocks = wooblocks_media_populate_covers( resolve_pattern_blocks( parse_blocks( $wooblocks_front->content ) ), $wooblocks_state['media'][2] );
	$wooblocks_front_id     = wp_insert_post(
		array(
			'post_type'    => 'wp_template',
			'post_status'  => 'publish',
			'post_name'    => 'front-page',
			'post_title'   => 'Media-populated front page',
			'post_content' => serialize_blocks( $wooblocks_front_blocks ),
			'tax_input'    => array( 'wp_theme' => array( 'wooblocks' ) ),
		),
		true
	);
	if ( is_wp_error( $wooblocks_front_id ) ) {
		throw new RuntimeException( 'Cannot assign editorial fixture.' );
	}
	wp_set_object_terms( $wooblocks_front_id, 'wooblocks', 'wp_theme' );
	$wooblocks_state['faultUrl']       = $wooblocks_fault_url;
	$wooblocks_state['faultHtml']      = $wooblocks_fault_html;
	$wooblocks_state['routes']['home'] = home_url( '/' );
	if ( $wooblocks_commerce ) {
		WC_Install::create_pages();
		foreach ( array( 'cart', 'checkout' ) as $wooblocks_page ) {
			update_post_meta( wc_get_page_id( $wooblocks_page ), '_wp_page_template', 'commerce' );
			$wooblocks_state['routes'][ $wooblocks_page ] = wc_get_page_permalink( $wooblocks_page );
		}
		update_option( 'woocommerce_coming_soon', 'no' );
		update_option( 'woocommerce_default_catalog_orderby', 'menu_order' );
		update_option( 'woocommerce_enable_guest_checkout', 'yes' );
		$wooblocks_category = wp_insert_term( 'Media catalog', 'product_cat', array( 'slug' => 'media-catalog' ) );
		if ( is_wp_error( $wooblocks_category ) ) {
			throw new RuntimeException( 'Cannot create fixture category.' );
		}
		$wooblocks_state['category']         = $wooblocks_category['term_id'];
		$wooblocks_state['detailCategories'] = array();
		foreach ( array( 0, 4 ) as $wooblocks_detail_index ) {
			$wooblocks_detail_category = wp_insert_term( 'Media detail ' . $wooblocks_detail_index, 'product_cat' );
			if ( is_wp_error( $wooblocks_detail_category ) ) {
				throw new RuntimeException( 'Cannot create stable detail category.' );
			}
			$wooblocks_state['detailCategories'][ $wooblocks_detail_index ] = $wooblocks_detail_category['term_id'];
		}
		$wooblocks_state['routes']['category']     = get_term_link( $wooblocks_category['term_id'], 'product_cat' );
		$wooblocks_state['routes']['shop']         = get_post_type_archive_link( 'product' );
		$wooblocks_state['routes']['search']       = add_query_arg(
			array(
				's'         => 'Media item',
				'post_type' => 'product',
				'orderby'   => 'menu_order',
			),
			home_url( '/' )
		);
		$wooblocks_state['routes']['catalog-page'] = add_query_arg( 'paged', 2, get_post_type_archive_link( 'product' ) );
	}
}

if ( $wooblocks_commerce ) {
	for ( $wooblocks_index = $wooblocks_state['count']; $wooblocks_index < $wooblocks_profile; ++$wooblocks_index ) {
		$wooblocks_media            = wooblocks_media_attachment( sprintf( 'media-product-%04d', $wooblocks_index ), $wooblocks_index );
		$wooblocks_state['media'][] = $wooblocks_media;
		$wooblocks_variable         = 4 === $wooblocks_index % 5;
		$wooblocks_product          = $wooblocks_variable ? new WC_Product_Variable() : new WC_Product_Simple();
		$wooblocks_product->set_name( sprintf( 'Media item %04d', $wooblocks_index ) );
		$wooblocks_product->set_status( 'publish' );
		$wooblocks_product->set_menu_order( $wooblocks_index );
		$wooblocks_product->set_date_created( strtotime( '2020-01-01 12:00:00 UTC' ) - $wooblocks_index * DAY_IN_SECONDS );
		$wooblocks_product->set_virtual( true );
		$wooblocks_product->set_category_ids( array( $wooblocks_state['detailCategories'][ $wooblocks_index ] ?? $wooblocks_state['category'] ) );
		$wooblocks_product->set_image_id( $wooblocks_media['id'] );
		if ( 0 === $wooblocks_index || 4 === $wooblocks_index ) {
			$wooblocks_product->set_gallery_image_ids( array_slice( array_column( $wooblocks_state['media'], 'id' ), 0, 5 ) );
			$wooblocks_product->set_description( $wooblocks_state['faultHtml'] );
		}
		$wooblocks_options = array();
		if ( $wooblocks_variable ) {
			$wooblocks_options   = range( 1, 4 === $wooblocks_index ? 20 : 4 );
			$wooblocks_attribute = new WC_Product_Attribute();
			$wooblocks_attribute->set_name( 'Style' );
			$wooblocks_attribute->set_options( array_map( 'strval', $wooblocks_options ) );
			$wooblocks_attribute->set_visible( true );
			$wooblocks_attribute->set_variation( true );
			$wooblocks_product->set_attributes( array( $wooblocks_attribute ) );
		} else {
			$wooblocks_product->set_regular_price( '25' );
		}
		$wooblocks_product->save();
		if ( $wooblocks_variable ) {
			foreach ( $wooblocks_options as $wooblocks_option ) {
				$wooblocks_variation = new WC_Product_Variation();
				$wooblocks_variation->set_parent_id( $wooblocks_product->get_id() );
				$wooblocks_variation->set_attributes( array( 'style' => (string) $wooblocks_option ) );
				$wooblocks_variation->set_regular_price( '25' );
				$wooblocks_variation->set_virtual( true );
				$wooblocks_variation->set_image_id( $wooblocks_state['media'][ $wooblocks_option % 6 ]['id'] );
				$wooblocks_variation->save();
			}
			WC_Product_Variable::sync( $wooblocks_product->get_id() );
		}
		$wooblocks_state['products'][] = array(
			'id'         => $wooblocks_product->get_id(),
			'image'      => $wooblocks_media['id'],
			'variable'   => $wooblocks_variable,
			'variations' => $wooblocks_variable ? count( $wooblocks_options ) : 0,
		);
		if ( 0 === $wooblocks_index || 4 === $wooblocks_index ) {
			$wooblocks_route                               = $wooblocks_variable ? 'variable' : 'simple';
			$wooblocks_state['routes'][ $wooblocks_route ] = get_permalink( $wooblocks_product->get_id() );
		}
	}
}
$wooblocks_state['count'] = $wooblocks_profile;
update_option( 'wooblocks_media_fixture', $wooblocks_state, false );
$wooblocks_state['profiles'] = $wooblocks_commerce ? array( 100, 1000 ) : array( 0 );
$wooblocks_state['platform'] = array(
	'revision'    => getenv( 'GITHUB_SHA' ),
	'wordpress'   => get_bloginfo( 'version' ),
	'php'         => PHP_VERSION,
	'woocommerce' => $wooblocks_commerce ? constant( 'WC_VERSION' ) : null,
);
unset( $wooblocks_state['faultHtml'] );
WP_CLI::line( wp_json_encode( $wooblocks_state ) );
