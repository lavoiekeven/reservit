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
            db_1.default.cards().findOne({ _id }, (err, card) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(card);
            });
        }
        else {
            let cards = [];
            let cursor = db_1.default.cards().find();
            while (yield cursor.hasNext()) {
                cards.push(yield cursor.next());
            }
            res.json(cards);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let card = req.body.card;
    mongoTool_1.objectIdAndDateReviver(card);
    try {
        if (card._id) {
            db_1.default.cards().updateOne({ _id: card._id }, { $set: card }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(card);
            });
        }
        else {
            if (card._id !== undefined)
                delete card._id;
            db_1.default.cards().insertOne(card, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                card._id = sqlRes.insertedId;
                res.json(card);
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
            db_1.default.cards().deleteOne({ _id }, {}, function (err, sqlRes) {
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
