export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

export const SEARCH_STATUS = Object.freeze({
    EMPTY: 'empty',
    TOO_SHORT: 'too-short',
    TOO_LONG: 'too-long',
    VALID: 'valid',
});

/**
 * Validates a raw search text against the backend rules (2..100 chars after trim).
 * An empty text is valid on purpose: it means "clear the search".
 *
 * @param {string} raw Text typed by the user.
 * @returns {{status: string, query: string, message?: string}}
 */
export function validateSearch(raw) {
    const query = String(raw ?? '').trim();

    if (query.length === 0) {
        return { status: SEARCH_STATUS.EMPTY, query: '' };
    }
    if (query.length < SEARCH_MIN_LENGTH) {
        return {
            status: SEARCH_STATUS.TOO_SHORT,
            query,
            message: `Type at least ${SEARCH_MIN_LENGTH} characters to search.`,
        };
    }
    if (query.length > SEARCH_MAX_LENGTH) {
        return {
            status: SEARCH_STATUS.TOO_LONG,
            query,
            message: `Use at most ${SEARCH_MAX_LENGTH} characters.`,
        };
    }
    return { status: SEARCH_STATUS.VALID, query };
}

/** True when the text must NOT be sent to the API. */
export function isSearchRejected(result) {
    return (
        result.status === SEARCH_STATUS.TOO_SHORT ||
        result.status === SEARCH_STATUS.TOO_LONG
    );
}