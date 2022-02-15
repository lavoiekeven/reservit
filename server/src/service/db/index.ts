import mongodb, { ObjectId } from 'mongodb';
import config from '../../config'
import logger from '../../tools/Logger';

const mongoClient = mongodb.MongoClient;
let client: mongodb.MongoClient | null = null;
let db: mongodb.Db | null = null;
let usersDb: mongodb.Collection | null = null;
let cardsDb: mongodb.Collection | null = null;
let gatesDb: mongodb.Collection | null = null;
let reservationsDb: mongodb.Collection | null = null;
let resourcesDb: mongodb.Collection | null = null;
let resourceTypesDb: mongodb.Collection | null = null;
let schedulesDb: mongodb.Collection | null = null;
let sellingModelDb: mongodb.Collection | null = null;

export const init = (callback: () => void) => {
    // Initialize connection once
    mongoClient.connect(config.db.url, {
        poolSize: 10,
        useUnifiedTopology: true
        // other options can go here
    }, async (err: mongodb.MongoError, database: mongodb.MongoClient) => {
        if (err)
            throw err;

        client = database;
        db = database.db('provisio');

        usersDb = db.collection('users');
        cardsDb = db.collection('cards');
        gatesDb = db.collection('gates');
        reservationsDb = db.collection('reservations');
        resourcesDb = db.collection('resources');
        resourceTypesDb = db.collection('resourceTypes');
        schedulesDb = db.collection('schedules');
        sellingModelDb = db.collection('sellingModels');

        callback();
    });
}

const getCollection = (collection: mongodb.Collection | null): mongodb.Collection => {
    if (collection)
        return collection;

    throw new Error('Not connected to Mongo!');
};

const getSession = (): mongodb.ClientSession => {
    if (client)
        return client.startSession();

    throw new Error('Not connected to Mongo!');
};

const datas = {
    init: (callback: () => void) => init(callback),
    users: () => getCollection(usersDb),
    cards: () => getCollection(cardsDb),
    gates: () => getCollection(gatesDb),
    reservations: () => getCollection(reservationsDb),
    resources: () => getCollection(resourcesDb),
    resourceTypes: () => getCollection(resourceTypesDb),
    schedules: () => getCollection(schedulesDb),
    sellingModels: () => getCollection(sellingModelDb),
    startSession: () => getSession(),
}

export default datas;