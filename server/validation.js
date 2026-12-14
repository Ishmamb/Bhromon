export class RequestValidationError extends Error {}
const fail = message => { throw new RequestValidationError(message); };

function object(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Expected a JSON object.');
    return body;
}

function text(value, label, max) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
        fail(label + ' is invalid.');
    return value.trim();
}

function email(value) {
    const normalized = text(value, 'Email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) fail('Enter a valid email address.');
    return normalized;
}

function password(value, registering) {
    // bcrypt only uses the first 72 bytes. New accounts must not silently
    // discard trailing bytes; older accounts may still log in with their
    // original longer password.
    if (typeof value !== 'string' || !value || value.length > 1024)
        fail('Password is invalid.');
    if (registering && (value.length < 6 || Buffer.byteLength(value, 'utf8') > 72))
        fail('Password must be at least 6 characters and at most 72 UTF-8 bytes.');
    return value;
}

export function validateRegistration(body) {
    object(body);
    return { email: email(body.email), name: text(body.name, 'Name', 180), password: password(body.password, true) };
}

export function validateLogin(body) {
    object(body);
    // Preserve the ability of pre-existing accounts to log in even if their
    // stored email does not meet today's registration validation.
    return { email: text(body.email, 'Email', 254).toLowerCase(), password: password(body.password, false) };
}

export function validateProfile(body) {
    object(body);
    const fields = {};
    if (body.name !== undefined && body.name !== '') fields.name = text(body.name, 'Name', 180);
    if (body.preferredLang !== undefined) {
        if (!['en', 'bn'].includes(body.preferredLang)) fail('Invalid language.');
        fields.preferredLang = body.preferredLang;
    }
    return fields;
}

function integer(value, fallback, label, min, max) {
    const n = value === undefined ? fallback : value;
    if (!Number.isSafeInteger(n) || n < min || n > max) fail(label + ' is invalid.');
    return n;
}
function choice(value, fallback, label, options) {
    const selected = value === undefined ? fallback : value;
    if (!options.includes(selected)) fail(label + ' is invalid.');
    return selected;
}

export function validateTrip(body, destinations) {
    object(body);
    const ids = body.destinationIds ?? [];
    const published = new Set(destinations.filter(d => d.published).map(d => d.id));
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > published.size ||
        new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !published.has(id)))
        fail('Select valid, unique published destinations.');
    return {
        title: text(body.title, 'Trip title', 180),
        startLocation: text(body.startLocation, 'Start location', 180),
        days: integer(body.days, 3, 'Days', 1, 15),
        people: integer(body.people, 2, 'Travelers', 1, 20),
        budgetBdt: integer(body.budgetBdt, 20000, 'Budget', 0, 2147483647),
        travelStyle: choice(body.travelStyle, 'Standard', 'Travel style', ['Budget', 'Standard', 'Comfortable']),
        transportMode: choice(body.transportMode, 'Train', 'Transport mode', ['Train', 'Bus', 'Car', 'Mixed']),
        totalEstimatedBdt: integer(body.totalEstimatedBdt, 0, 'Estimated total', 0, 2147483647),
        destinationIds: [...ids],
    };
}
