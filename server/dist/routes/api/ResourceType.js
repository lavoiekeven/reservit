"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const jwtTool_1 = require("../../tools/jwtTool");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const mongodb_1 = require("mongodb");
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.params.id;
        if (id) {
            db_1.default.resourceTypes().findOne({ _id: new mongodb_1.ObjectId(id) }, (err, resourceType) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(resourceType);
            });
        }
        else {
            let cursor = db_1.default.resourceTypes().find(req.query);
            let resourceTypes = [];
            while (yield cursor.hasNext())
                resourceTypes.push(yield cursor.next());
            res.json(resourceTypes);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let resourceType = req.body.resourceType;
    try {
        if (resourceType._id) {
            resourceType._id = new mongodb_1.ObjectId(resourceType._id);
            db_1.default.resourceTypes().updateOne({ _id: resourceType._id }, { $set: resourceType }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(resourceType);
            });
        }
        else {
            if (resourceType._id !== undefined)
                delete resourceType._id;
            db_1.default.resourceTypes().insertOne(resourceType, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                resourceType._id = sqlRes.insertedId;
                res.json(resourceType);
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.delete('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let id = req.params.id;
    try {
        if (id) {
            id = new mongodb_1.ObjectId(id);
            let resourceType = yield db_1.default.resourceTypes().findOne({ _id: id });
            if (resourceType) {
                let resource = yield db_1.default.resources().findOne({ resourceType });
                if (resource) {
                    res.status(http_status_codes_1.StatusCodes.CONFLICT).send('Resource with this type existing');
                }
                else {
                    db_1.default.resourceTypes().deleteOne({ _id: new mongodb_1.ObjectId(id) }, {}, (err, sqlRes) => {
                        if (err)
                            return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                        res.status(http_status_codes_1.StatusCodes.OK).send('Done');
                    });
                }
            }
            else
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
exports.default = router;
