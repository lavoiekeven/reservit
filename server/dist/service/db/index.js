"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const nedb_1 = tslib_1.__importDefault(require("nedb"));
var userDb = new nedb_1.default({ filename: './db/users.db', autoload: true });
var cardsDb = new nedb_1.default({ filename: './db/cards.db', autoload: true });
var gatesDb = new nedb_1.default({ filename: './db/gates.db', autoload: true });
exports.default = {
    users: userDb,
    cards: cardsDb,
    gates: gatesDb
};
