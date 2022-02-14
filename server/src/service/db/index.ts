import mongodb, { ObjectId } from 'mongodb';
import config from '../../config'
import logger from '../../tools/Logger';

const MongoClient: any = mongodb.MongoClient;
let db: mongodb.Db | undefined;
let usersDb: mongodb.Collection | undefined;
let cardsDb: mongodb.Collection | undefined;
let gatesDb: mongodb.Collection | undefined;
let reservationsDb: mongodb.Collection | undefined;
let resourcesDb: mongodb.Collection | undefined;
let resourceTypesDb: mongodb.Collection | undefined;
let schedulesDb: mongodb.Collection | undefined;
let sellingModelDb: mongodb.Collection | undefined;

export const init = (callback: () => void) => {
    // Initialize connection once
    MongoClient.connect(config.db.url, {
        poolSize: 10,
        useUnifiedTopology: true
        // other options can go here
    }, async (err: mongodb.MongoError, database: mongodb.MongoClient) => {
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
        sellingModelDb = db.collection('sellingModels');

        callback();
    });
}

const getCollection = (collection: mongodb.Collection | undefined): mongodb.Collection => {
    if (collection)
        return collection;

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
    sellingModels: () => getCollection(sellingModelDb)
}

export default datas;