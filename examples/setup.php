<?php
/**
 * Runs a live blog behind the examples that have one, on the throwaway site that renders them.
 */

add_action(
	'site_example',
	static function ( $markup ) {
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
			'post_content' => wp_slash( $markup ),
			'post_author'  => 1,
		)
	);
	wp_set_current_user( 1 );
	$now = strtotime( '2026-12-20 15:07:00' );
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
