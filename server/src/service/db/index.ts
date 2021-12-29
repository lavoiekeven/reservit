import Datastore from 'nedb';
var userDb = new Datastore({ filename: './db/users.db', autoload: true });
var cardsDb = new Datastore({ filename: './db/cards.db', autoload: true });
var gatesDb = new Datastore({ filename: './db/gates.db', autoload: true });
var reservationsDb = new Datastore({ filename: './db/reservations.db', autoload: true });

export default {
    users: userDb,
    cards: cardsDb,
    gates: gatesDb,
    reservations: reservationsDb
};