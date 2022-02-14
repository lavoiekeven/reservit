"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = void 0;
const tslib_1 = require("tslib");
const mongodb_1 = tslib_1.__importDefault(require("mongodb"));
const config_1 = tslib_1.__importDefault(require("../../config"));
const MongoClient = mongodb_1.default.MongoClient;
let db;
let usersDb;
let cardsDb;
let gatesDb;
let reservationsDb;
let resourcesDb;
let resourceTypesDb;
let schedulesDb;
let sellingModelDb;
const init = (callback) => {
    MongoClient.connect(config_1.default.db.url, {
        poolSize: 10,
        useUnifiedTopology: true
    }, (err, database) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
        if (err)
            throw err;
        db = database.db('provisio');
        usersDb = db.collection('users');
        cardsDb = db.collection('cards');
        gatesDb = db.collection('gates');
        reservationsDb = db.collection('reservations');
        resourcesDb = db.collection('resources');
        resourceTypesDb = db.collection('resourceTypes');
        schedulesDb = db.collection('schedules');
        sellingModelDb = db.collection('schedules');
        callback();
    }));
};
exports.init = init;
const getCollection = (collection) => {
    if (collection)
        return collection;
    throw new Error('Not connected to Mongo!');
};
const datas = {
    init: (callback) => exports.init(callback),
    users: () => getCollection(usersDb),
    cards: () => getCollection(cardsDb),
    gates: () => getCollection(gatesDb),
    reservations: () => getCollection(reservationsDb),
    resources: () => getCollection(resourcesDb),
    resourceTypes: () => getCollection(resourceTypesDb),
    schedules: () => getCollection(schedulesDb),
    sellingModels: () => getCollection(sellingModelDb)
};
exports.default = datas;
