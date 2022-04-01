"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.objectIdAndDateReviver = void 0;
const mongodb_1 = require("mongodb");
const dateFormat = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}(?:\.\d*)?)((-(\d{2}):(\d{2})|Z)?)$/;
const objectIdAndDateReviver = (obj) => {
    if (obj && typeof obj === 'object') {
        if (Array.isArray(obj)) {
            for (let item of obj) {
                exports.objectIdAndDateReviver(item);
            }
        }
        else {
            for (let key of Object.keys(obj)) {
                if (obj[key]) {
                    if (key.endsWith('_ids') && obj[key] && Array.isArray(obj[key]))
                        obj[key] = obj[key].map((id) => new mongodb_1.ObjectId(id));
                    else if (key.endsWith('_id'))
                        obj[key] = new mongodb_1.ObjectId(obj[key]);
                    else if (typeof obj[key] === 'object')
                        exports.objectIdAndDateReviver(obj[key]);
                    else if (typeof obj[key] === 'string' && dateFormat.test(obj[key]))
                        obj[key] = new Date(obj[key]);
                }
            }
        }
    }
};
exports.objectIdAndDateReviver = objectIdAndDateReviver;
