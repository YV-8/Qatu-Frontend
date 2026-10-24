import { Observable } from '../core/observable.js';

// null = visitante. Con login: { id, name, role }
export const session = { user: new Observable(null) };