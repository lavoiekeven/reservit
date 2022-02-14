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
            let sellingModel = yield db_1.default.sellingModels().findOne({ _id: new mongodb_1.ObjectId(id) });
            return res.json(sellingModel);
        }
        else {
            let cursor = db_1.default.sellingModels().find(req.query);
            let sellingModels = [];
            while (yield cursor.hasNext()) {
                let sellingModel = yield cursor.next();
                sellingModels.push(sellingModel);
            }
            res.json(sellingModels);
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let sellingModel = req.body.sellingModel;
    try {
        if (sellingModel._id) {
            sellingModel._id = new mongodb_1.ObjectId(sellingModel._id);
            db_1.default.sellingModels().updateOne({ _id: sellingModel._id }, { $set: sellingModel }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(sellingModel);
            });
        }
        else {
            if (sellingModel._id !== undefined)
                delete sellingModel._id;
            db_1.default.sellingModels().insertOne(sellingModel, (err, sqlRes) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                sellingModel._id = sqlRes.insertedId;
                res.json(sellingModel);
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
            db_1.default.sellingModels().deleteOne({ _id: new mongodb_1.ObjectId(id) }, {}, (err, sqlRes) => {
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
