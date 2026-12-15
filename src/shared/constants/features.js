// App-wide switches and limits.

/**
 * Comments under posts (on). New comments wait for the centre's approval in the staff app.
 * The API has its own switch: while it is off, the comment endpoints answer 404 and the comments
 * section hides itself, whatever this says. Set this to false to hide comments in this app
 * only; parents can then just read and react (Helpful / Thank you / Save).
 */
export const PARENT_COMMENTS = true;

/** Longest feed search the top bar accepts; longer ?q= values in the URL are cut to this. */
export const SEARCH_MAX_LENGTH = 100;

/** A session report is marked "New" (feed card and report list) for this many days, today included. */
export const NEW_REPORT_DAYS = 3;

/** A home program goal is marked "Updated" for this many days after the therapist changes it, today included. */
export const GOAL_UPDATED_DAYS = 7;
