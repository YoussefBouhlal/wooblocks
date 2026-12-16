const assert = require( 'node:assert/strict' );

const widths = [ 1280, 390 ];
const profiles = [ 100, 1000 ];
const commerceRoutes = [
	'home',
	'shop',
	'category',
	'search',
	'catalog-page',
	'simple',
	'variable',
	'cart',
	'checkout',
];
const publishingRoutes = [ 'index', 'post', 'page' ];
const resourceTypes = [
	'image',
	'script',
	'stylesheet',
	'font',
	'data',
	'other',
];

function finite( value, minimum = 0 ) {
	assert.ok(
		Number.isFinite( value ) && value >= minimum,
		'Missing or invalid measurement'
	);
	return value;
}

function layoutShiftScore( shifts ) {
	let maximum = 0;
	let sum = 0;
	let first = 0;
	let previous = 0;
	for ( const shift of shifts ) {
		finite( shift.time );
		finite( shift.value );
		assert.ok( shift.time >= previous );
		if ( shift.time - previous >= 1000 || shift.time - first >= 5000 ) {
			sum = 0;
			first = shift.time;
		}
		sum += shift.value;
		maximum = Math.max( maximum, sum );
		previous = shift.time;
	}
	return maximum;
}

function imageSelection( image ) {
	finite( image.renderedWidth, 1 );
	assert.ok(
		Array.isArray( image.candidates ) && image.candidates.length > 0
	);
	for ( const candidate of image.candidates ) {
		finite( candidate.width, 1 );
		finite( candidate.height, 1 );
	}
	const selected = image.candidates.find(
		( candidate ) => candidate.url === image.url
	);
	assert.ok( selected, 'Selected image is absent from inventory' );
	const candidates = image.candidates.filter(
		( candidate ) =>
			Math.abs(
				candidate.width / candidate.height -
					selected.width / selected.height
			) < 0.02
	);
	const largest = Math.max(
		...candidates.map( ( candidate ) => candidate.width )
	);
	const smallestAdequate = Math.min(
		...candidates
			.filter( ( candidate ) => candidate.width >= image.renderedWidth )
			.map( ( candidate ) => candidate.width )
	);
	return {
		selectedWidth: selected.width,
		suitable:
			selected.width >= Math.min( image.renderedWidth, largest ) * 0.8 &&
			selected.width <=
				Math.max(
					image.renderedWidth * 2,
					Number.isFinite( smallestAdequate )
						? smallestAdequate
						: largest
				),
		originalAvoidable:
			image.url === image.original &&
			candidates.some(
				( candidate ) =>
					candidate.width < selected.width &&
					candidate.width >= image.renderedWidth
			),
	};
}

function imageSelections( images ) {
	const decisions = images.map( imageSelection );
	const displayedContent = ( image ) =>
		image.context?.role === 'content' && image.context.height > 0;
	return images.map( ( image, index ) => {
		const decision = decisions[ index ];
		if (
			decision.suitable ||
			decision.originalAvoidable ||
			! displayedContent( image ) ||
			decision.selectedWidth <= image.renderedWidth * 2
		) {
			return decision;
		}
		const selected = image.candidates.find(
			( candidate ) => candidate.url === image.url
		);
		const shared = images.some(
			( peer, peerIndex ) =>
				peer.url === image.url &&
				displayedContent( peer ) &&
				decisions[ peerIndex ].suitable &&
				! decisions[ peerIndex ].originalAvoidable &&
				peer.candidates.some(
					( candidate ) =>
						candidate.url === image.url &&
						candidate.width === selected.width &&
						candidate.height === selected.height
				)
		);
		return { ...decision, suitable: shared };
	} );
}

function assessFixture( fixture, commerce ) {
	assert.equal( fixture.schema, 1 );
	assert.equal( fixture.synthetic, true );
	assert.equal( fixture.products.length, fixture.count );
	assert.equal(
		new Set( fixture.products.map( ( product ) => product.id ) ).size,
		fixture.count
	);
	assert.equal(
		new Set( fixture.products.map( ( product ) => product.image ) ).size,
		fixture.count
	);
	assert.ok( fixture.media.length >= fixture.count + 6 );
	assert.equal(
		new Set( fixture.media.map( ( media ) => media.id ) ).size,
		fixture.media.length
	);
	assert.equal(
		new Set( fixture.media.map( ( media ) => media.original ) ).size,
		fixture.media.length
	);
	for ( const media of fixture.media ) {
		finite( media.originalWidth, 1 );
		finite( media.originalHeight, 1 );
		finite( media.originalBytes, 1 );
		assert.ok( media.candidates.length > 0 );
		for ( const candidate of media.candidates ) {
			finite( candidate.width, 1 );
			finite( candidate.height, 1 );
			finite( candidate.bytes, 1 );
		}
	}
	if ( commerce ) {
		assert.equal(
			fixture.products.filter( ( product ) => product.variable ).length,
			fixture.count / 5
		);
		assert.equal(
			fixture.products.filter( ( product ) => product.variations === 20 )
				.length,
			1
		);
		for ( const product of fixture.products ) {
			assert.ok(
				fixture.media.some( ( media ) => media.id === product.image )
			);
			assert.ok(
				product.variable
					? [ 4, 20 ].includes( product.variations )
					: product.variations === 0
			);
		}
	}
}

function expectedVisits( commerce ) {
	return ( commerce ? profiles : [ 0 ] ).flatMap( ( profile ) =>
		widths.flatMap( ( width ) =>
			( commerce ? commerceRoutes : publishingRoutes ).map(
				( route ) => ( { profile, width, route } )
			)
		)
	);
}

function assessScreenshot( bytes, width, minimumHeight = 900 ) {
	assert.ok( bytes.length >= 45, 'Missing screenshot data' );
	assert.equal(
		bytes.subarray( 0, 8 ).toString( 'hex' ),
		'89504e470d0a1a0a',
		'Screenshot is not PNG'
	);
	assert.equal( bytes.subarray( 12, 16 ).toString( 'ascii' ), 'IHDR' );
	assert.equal( bytes.readUInt32BE( 16 ), width );
	assert.ok( bytes.readUInt32BE( 20 ) >= minimumHeight );
	assert.equal( bytes.subarray( -8, -4 ).toString( 'ascii' ), 'IEND' );
}

function resourceSummary( resources ) {
	assert.ok(
		Array.isArray( resources ) && resources.length > 0,
		'Missing resource evidence'
	);
	const result = Object.fromEntries(
		resourceTypes.map( ( type ) => [ type, { requests: 0, bytes: 0 } ] )
	);
	for ( const resource of resources ) {
		assert.ok( resourceTypes.includes( resource.type ) );
		assert.equal( typeof resource.url, 'string' );
		assert.ok( resource.url.length > 0 );
		const protocol = new URL( resource.url ).protocol;
		const local = [ 'blob:', 'data:' ].includes( protocol );
		assert.ok( local || [ 'http:', 'https:' ].includes( protocol ) );
		assert.equal( resource.local === true, local );
		finite( resource.bytes );
		if ( local ) {
			assert.equal( resource.bytes, 0 );
		}
		assert.equal( resource.failed, false, 'Unexpected resource failure' );
		result[ resource.type ].requests++;
		result[ resource.type ].bytes += resource.bytes;
	}
	result.total = {
		requests: resources.length,
		bytes: resources.reduce( ( sum, resource ) => sum + resource.bytes, 0 ),
	};
	assert.ok( result.total.bytes > 0, 'Missing transferred bytes' );
	return result;
}

function assessMediaAcceptance( evidence, expected ) {
	assert.match( expected.revision, /^[a-f0-9]{40}$/ );
	assert.deepEqual( evidence.platform, expected );
	const commerce = expected.woocommerce !== null;
	assert.ok(
		commerce
			? [ '11.0.2', '11.3.2' ].includes( expected.woocommerce ) &&
					expected.wordpress === '7.1.5' &&
					/^8\.3\.\d+$/.test( expected.php )
			: [ '6.8', '7.1.5' ].includes( expected.wordpress ) &&
					/^(7\.4|8\.3)\.\d+$/.test( expected.php )
	);
	assert.deepEqual( evidence.errors, [] );
	assert.equal( evidence.success, true );
	assert.equal( evidence.fixture.schema, 1 );
	assert.equal( evidence.fixture.synthetic, true );
	assert.deepEqual( evidence.fixture.profiles, commerce ? profiles : [ 0 ] );
	assert.deepEqual(
		evidence.fixtures.map( ( fixture ) => fixture.count ),
		commerce ? profiles : [ 0 ]
	);
	for ( const fixture of evidence.fixtures ) {
		assert.deepEqual( fixture.platform, expected );
		assessFixture( fixture, commerce );
	}
	assert.deepEqual(
		evidence.visits.map( ( { profile, width, route } ) => ( {
			profile,
			width,
			route,
		} ) ),
		expectedVisits( commerce )
	);
	const summaries = [];
	for ( const visit of evidence.visits ) {
		assert.equal( visit.status, 200 );
		assert.equal( visit.actualWidth, visit.width );
		assert.equal( visit.deviceScaleFactor, 1 );
		assert.equal( visit.settled, true );
		assert.ok( finite( visit.observedMs, 10000 ) <= 30000 );
		assert.ok( finite( visit.cls ) <= 0.1, 'Initial CLS exceeds 0.10' );
		assert.equal( visit.cls, layoutShiftScore( visit.shifts ) );
		assert.ok(
			finite( visit.overflow ) <= 1,
			'Horizontal overflow exceeds one pixel'
		);
		assert.ok( Array.isArray( visit.anchors ) && visit.anchors.length > 0 );
		for ( const anchor of visit.anchors ) {
			assert.ok(
				anchor.name && finite( anchor.delta ) <= 2,
				'Surrounding content moved'
			);
		}
		const actions = [
			'scroll',
			...( [ 'simple', 'variable' ].includes( visit.route )
				? [ 'gallery' ]
				: [] ),
			...( visit.route === 'variable' ? [ 'variation' ] : [] ),
		];
		assert.deepEqual( visit.actions, actions );
		assert.ok(
			Array.isArray( visit.images ) && visit.images.length > 0,
			'No image-selection evidence'
		);
		const imageDecisions = imageSelections( visit.images );
		for ( const [ index, image ] of visit.images.entries() ) {
			const decision = imageDecisions[ index ];
			assert.equal( image.suitable, decision.suitable );
			assert.equal( image.originalAvoidable, decision.originalAvoidable );
			assert.equal( image.selectedWidth, decision.selectedWidth );
			assert.ok(
				visit.resources.some(
					( resource ) =>
						resource.type === 'image' && resource.url === image.url
				),
				'Selected image has no request evidence'
			);
			assert.equal(
				image.unrelated,
				false,
				'Unrelated catalog image fetched'
			);
			assert.equal(
				image.originalAvoidable,
				false,
				'Avoidable original downloaded'
			);
			assert.equal(
				image.suitable,
				true,
				'Unsuitable responsive candidate'
			);
			assert.ok( image.url && finite( image.renderedWidth, 1 ) > 0 );
			finite( image.selectedWidth, 1 );
		}
		assert.deepEqual( visit.unexpectedFailures, [] );
		assert.deepEqual( visit.unrelatedImages, [] );
		assert.ok( Array.isArray( visit.content ) );
		if (
			[ 'shop', 'category', 'search', 'catalog-page' ].includes(
				visit.route
			)
		) {
			assert.ok(
				visit.content.length > 0,
				'Missing catalog listing contents'
			);
		}
		if ( visit.route === 'catalog-page' ) {
			const shop = evidence.visits.find(
				( entry ) =>
					entry.profile === visit.profile &&
					entry.width === visit.width &&
					entry.route === 'shop'
			);
			assert.ok(
				visit.content.every(
					( title ) => ! shop.content.includes( title )
				),
				'Page two repeats first-page products'
			);
		}
		assert.ok( Array.isArray( visit.faults ) );
		assert.equal(
			visit.screenshot,
			`media-${ visit.profile }-${ visit.width }-${ visit.route }.png`
		);
		summaries.push( {
			profile: visit.profile,
			width: visit.width,
			route: visit.route,
			...resourceSummary( visit.resources ),
		} );
	}
	for ( const profile of commerce ? profiles : [ 0 ] ) {
		for ( const width of widths ) {
			for ( const fault of [ 'missing', 'unreachable' ] ) {
				assert.ok(
					evidence.visits.some(
						( visit ) =>
							visit.profile === profile &&
							visit.width === width &&
							visit.faults.some(
								( entry ) =>
									entry.kind === fault &&
									entry.verified === true
							)
					),
					`Missing ${ fault } evidence`
				);
			}
		}
	}
	if ( commerce ) {
		for ( const baseline of summaries.filter(
			( entry ) => entry.profile === 100
		) ) {
			const stress = summaries.find(
				( entry ) =>
					entry.profile === 1000 &&
					entry.width === baseline.width &&
					entry.route === baseline.route
			);
			const baseVisit = evidence.visits.find(
				( visit ) =>
					visit.profile === 100 &&
					visit.width === baseline.width &&
					visit.route === baseline.route
			);
			const stressVisit = evidence.visits.find(
				( visit ) =>
					visit.profile === 1000 &&
					visit.width === baseline.width &&
					visit.route === baseline.route
			);
			assert.deepEqual(
				stressVisit.content,
				baseVisit.content,
				'Compared listing contents differ'
			);
			assert.ok(
				stress.total.requests - baseline.total.requests <=
					Math.max( 2, baseline.total.requests * 0.05 ),
				'Catalog request growth exceeds budget'
			);
			assert.ok(
				stress.total.bytes - baseline.total.bytes <=
					Math.max( 32768, baseline.total.bytes * 0.05 ),
				'Catalog byte growth exceeds budget'
			);
		}
	}
	return { success: true, platform: expected, summaries };
}

module.exports = {
	widths,
	profiles,
	commerceRoutes,
	publishingRoutes,
	expectedVisits,
	resourceSummary,
	layoutShiftScore,
	imageSelection,
	imageSelections,
	assessFixture,
	assessMediaAcceptance,
	assessScreenshot,
};

if ( require.main === module ) {
	const { readFileSync } = require( 'node:fs' );
	const evidence = JSON.parse( readFileSync( process.argv[ 2 ], 'utf8' ) );
	const expected = JSON.parse( readFileSync( process.argv[ 3 ], 'utf8' ) );
	process.stdout.write(
		JSON.stringify( assessMediaAcceptance( evidence, expected ), null, 2 ) +
			'\n'
	);
}
