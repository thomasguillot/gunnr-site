<?php
/**
 * Runs a live blog and a competition behind the examples that have them, on the throwaway site that renders them.
 */

// The league with a live blog, and the one that is typed only. With one, a live blog of an earlier page would feed the typed match.
const EXAMPLE_COMPETITION = 900001;
const EXAMPLE_TYPED       = 900002;

add_action(
	'site_example',
	static function ( $markup ) {
		if ( str_contains( $markup, '"competition":' . EXAMPLE_COMPETITION ) ) {
			example_competition( EXAMPLE_COMPETITION );
		} elseif ( str_contains( $markup, '"competition":' . EXAMPLE_TYPED ) ) {
			example_competition( EXAMPLE_TYPED );
		}
		if ( ! str_contains( $markup, '"liveblogId"' ) ) {
			return;
		}
		$post_id         = example_live_blog( $markup );
		$GLOBALS['post'] = get_post( $post_id );
		setup_postdata( $GLOBALS['post'] );
		query_posts( array( 'p' => $post_id, 'post_type' => 'post' ) );
		the_post();
	}
);

function example_live_blog( $markup ) {
	$data    = json_decode( file_get_contents( WP_CONTENT_DIR . '/examples/live-match.json' ), true );
	$post_id = wp_insert_post(
		array(
			'post_title'   => $data['title'],
			'post_status'  => 'publish',
			'post_content' => wp_slash( str_replace( '"awayTeam":"port-ellery"', '"awayTeam":"port-ellery","kickoff":' . ( time() - 82 * MINUTE_IN_SECONDS ), $markup ) ),
			'post_author'  => 1,
		)
	);
	wp_set_current_user( 1 );
	// The scores of a competition depend on the time of the matches, so its live blog is from now.
	$now = str_contains( $markup, '"homeTeam"' ) ? time() : strtotime( '2026-12-27 16:22:00' );
	$GLOBALS['example_now'] = $now;
	// The block prints the latest change as "Updated", which would be the time of this run.
	add_filter(
		'wp_insert_post_data',
		static function ( $data ) {
			if ( 'gaffr_entry' === $data['post_type'] ) {
				$data['post_modified']     = $data['post_date'];
				$data['post_modified_gmt'] = $data['post_date_gmt'];
			}
			return $data;
		}
	);
	foreach ( $data['entries'] as $entry ) {
		$entry['date'] = $now - $entry['ago'] * MINUTE_IN_SECONDS;
		unset( $entry['ago'] );
		gaffr_save_entry( $post_id, $data['liveblog'], $entry );
	}
	gaffr_update_state( $post_id, $data['liveblog'], array( 'status' => 'live' ) );
	return $post_id;
}

// A live blog from now shows the times of this run. The others are all from one afternoon.
add_filter(
	'render_block_gaffr/liveblog',
	static function ( $html ) {
		return preg_replace_callback(
			'#(<time[^>]* datetime=")([^"]+)(">)([^<]*)#',
			static function ( $parts ) {
				$time = strtotime( $parts[2] );
				if ( abs( time() - $time ) < 3 * HOUR_IN_SECONDS ) {
					$time    += strtotime( '2026-12-27 16:22:00' ) - $GLOBALS['example_now'];
					$text     = str_contains( $parts[4], ',' ) ? 'F j, Y, g:i a' : 'g:i a';
					$parts[4] = str_ends_with( $parts[4], 'm' ) ? gmdate( $text, $time ) : $parts[4];
				}
				return $parts[1] . gmdate( 'c', $time ) . $parts[3] . $parts[4];
			},
			$html
		);
	}
);

/**
 * Creates the league of the examples, with matchday 18 on.
 *
 * @param int $id Post ID of the league. The live blog adds its own match to EXAMPLE_COMPETITION.
 */
function example_competition( $id ) {
	wp_set_current_user( 1 );
	foreach ( get_posts( array( 'post_type' => 'gaffr_match', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids' ) ) as $match ) {
		wp_delete_post( $match, true );
	}
	wp_delete_post( $id, true );
	$teams = array();
	foreach ( array(
		array( 'Port Ellery', 17, 11, 4, 2, 36, 18, 37 ),
		array( 'Lakemont Athletic', 17, 10, 4, 3, 30, 15, 34 ),
		array( 'Fort Adeline', 17, 10, 2, 5, 31, 20, 32 ),
		array( 'Bell River', 17, 7, 5, 5, 24, 18, 26 ),
		array( 'Quarry Town', 17, 6, 5, 6, 22, 20, 23 ),
		array( 'Three Pines', 17, 4, 6, 7, 17, 20, 18 ),
		array( 'Saltmarsh', 17, 3, 4, 10, 13, 27, 13 ),
		array( 'Ashgrove', 17, 1, 2, 14, 8, 43, 5 ),
	) as $row ) {
		$name    = array_shift( $row );
		$teams[] = array(
			'id'    => sanitize_title( $name ),
			'name'  => $name,
			'crest' => array( 'url' => plugins_url( 'gaffr/demo/crests/' . sanitize_title( $name ) . '.svg' ), 'alt' => '' ),
			'start' => array_combine( array( 'played', 'won', 'drawn', 'lost', 'for', 'against', 'points' ), $row ),
		);
	}
	$zones = array();
	foreach ( array( array( 'Champions', 1, 1 ), array( 'Coast Cup', 2, 3 ), array( 'Relegation', 7, 8 ) ) as $zone ) {
		$zones[] = array_combine( array( 'label', 'from', 'to' ), $zone );
	}
	wp_insert_post(
		array(
			'import_id'    => $id,
			'post_type'    => 'gaffr_competition',
			'post_status'  => 'publish',
			'post_title'   => 'Seaboard League',
			'post_content' => wp_slash( '<!-- wp:gaffr/competition ' . wp_json_encode( compact( 'teams', 'zones' ), JSON_UNESCAPED_SLASHES ) . ' /-->' ),
		)
	);
	$matches = array(
		array( 'fort-adeline', 'bell-river', 240, array( 'status' => 'full-time', 'home' => array( 'score' => 1 ), 'away' => array( 'score' => 0 ) ) ),
		array( 'three-pines', 'ashgrove', 82, array( 'status' => 'postponed', 'note' => 'Flooded field. New date to come.' ) ),
		array( 'saltmarsh', 'quarry-town', 82, array( 'status' => 'live', 'home' => array( 'score' => 1 ), 'away' => array( 'score' => 1 ) ) ),
	);
	if ( EXAMPLE_TYPED === $id ) {
		$matches[] = array( 'lakemont-athletic', 'port-ellery', 82, array( 'status' => 'live', 'home' => array( 'score' => 1 ), 'away' => array( 'score' => 2 ) ) );
	}
	foreach ( $matches as list( $home, $away, $ago, $result ) ) {
		$match = gaffr_create_match( $id, array( 'home' => $home, 'away' => $away, 'kickoff' => time() - $ago * MINUTE_IN_SECONDS, 'round' => 18 ) );
		if ( is_wp_error( $match ) ) {
			wp_die( esc_html( $match->get_error_message() ), '', 500 );
		}
		gaffr_update_match( $id, $match['id'], $result );
	}
}
