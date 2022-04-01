"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const mongoTool_1 = require("./../../tools/mongoTool");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const jwtTool_1 = require("../../tools/jwtTool");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const mongodb_1 = require("mongodb");
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        if (req.params.id) {
            const _id = new mongodb_1.ObjectId(req.params.id);
            db_1.default.schedules().findOne({ _id }, (err, schedule) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(schedule);
            });
        }
        else {
            let cursor = db_1.default.schedules().find(req.query);
            let schedules = [];
            while (yield cursor.hasNext())
                schedules.push(yield cursor.next());
            res.json(schedules);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let schedule = req.body.schedule;
    mongoTool_1.objectIdAndDateReviver(schedule);
    try {
        if (schedule._id) {
            db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(schedule);
            });
        }
        else {
            if (schedule._id !== undefined)
                delete schedule._id;
            db_1.default.schedules().insertOne(schedule, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                schedule._id = sqlRes.insertedId;
                res.json(schedule);
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.delete('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        if (req.params.id) {
            const _id = new mongodb_1.ObjectId(req.params.id);
            db_1.default.schedules().deleteOne({ _id }, {}, (err, sqlRes) => {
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
