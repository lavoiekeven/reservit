"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const jwtTool_1 = require("../../tools/jwtTool");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const mongodb_1 = require("mongodb");
const compare_1 = require("../../tools/compare");
const ScheduleManager = tslib_1.__importStar(require("../../service/ScheduleManager"));
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.params.id;
        if (id) {
            db_1.default.resources().findOne({ _id: new mongodb_1.ObjectId(id) }, (err, resource) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(resource);
            });
        }
        else {
            let cursor = db_1.default.resources().find(req.query);
            let resources = [];
            while (yield cursor.hasNext())
                resources.push(yield cursor.next());
            res.json(resources);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let resource = req.body.resource;
    try {
        if (resource._id) {
            resource._id = new mongodb_1.ObjectId(resource._id);
            let oldResource = yield db_1.default.resources().findOne({ _id: resource._id });
            let cmpArr = compare_1.compareStringArray(resource.sellingModel_ids, oldResource.sellingModel_ids);
            db_1.default.resources().updateOne({ _id: resource._id }, { $set: resource }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                if (cmpArr.changed)
                    ScheduleManager.createOrUpdateSchedules(resource._id);
                res.json(resource);
            });
        }
        else {
            if (resource._id !== undefined)
                delete resource._id;
            db_1.default.resources().insertOne(resource, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                resource._id = sqlRes.insertedId;
                res.json(resource);
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.delete('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        if (id) {
            db_1.default.resources().deleteOne({ _id: new mongodb_1.ObjectId(id) }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
exports.default = router;
