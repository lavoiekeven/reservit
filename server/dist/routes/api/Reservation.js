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
const ScheduleManager = tslib_1.__importStar(require("../../service/ScheduleManager"));
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        if (req.params.id) {
            const _id = new mongodb_1.ObjectId(req.params.id);
            db_1.default.reservations().findOne({ _id }, (err, reservation) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(reservation);
            });
        }
        else {
            let cursor = db_1.default.reservations().find();
            let reservations = [];
            while (yield cursor.hasNext())
                reservations.push(yield cursor.next());
            res.json(reservations);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let reservation = req.body.reservation;
    mongoTool_1.objectIdAndDateReviver(reservation);
    try {
        if (reservation._id) {
            db_1.default.reservations().updateOne({ _id: reservation._id }, { $set: reservation }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else
                    ScheduleManager.updateReservation(reservation);
                res.json(reservation);
            });
        }
        else {
            if (reservation._id !== undefined)
                delete reservation._id;
            db_1.default.reservations().insertOne(reservation, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else {
                    ScheduleManager.addReservation(reservation, null, null);
                    reservation._id = sqlRes.insertedId;
                }
                res.json(reservation);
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
            const reservation = yield db_1.default.reservations().findOne({ _id });
            db_1.default.reservations().deleteOne({ _id }, {}, function (err, sqlRes) {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else {
                    ScheduleManager.addReservation(reservation, null, null);
                }
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
exports.default = router;
