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
