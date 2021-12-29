"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const jwtTool_1 = require("./jwtTool");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const axios_1 = tslib_1.__importDefault(require("axios"));
const config_1 = tslib_1.__importDefault(require("../../config"));
router.get('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.params.id;
        const token = req.query.token;
        if (id) {
            db_1.default.gates.findOne({ _id: id }, (err, gate) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(gate);
            });
        }
        else {
            db_1.default.gates.find({}, {}, (err, gates) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                for (let gate of gates) {
                    if (gate.url) {
                        try {
                            let res = yield axios_1.default.post(gate.url + '/api/gate', { action: 'STATUS', password: config_1.default.devices.password });
                            gate.status = res.data.status;
                        }
                        catch (err) {
                            gate.status = 'N/D';
                        }
                    }
                }
                res.json(gates);
            }));
        }
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
router.post('/:id(*)', jwtTool_1.authenticateJWT, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    let gate = req.body.gate;
    let action = req.body.action;
    try {
        if (id && (action === 'OPEN' || action === 'CLOSE')) {
            db_1.default.gates.findOne({ _id: id }, (err, gate) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                if (gate && gate.url) {
                    if (action === 'OPEN') {
                        axios_1.default.post(gate.url + '/api/gate', { action: 'OPEN', password: config_1.default.devices.password }).then((res1) => {
                            return res.sendStatus(http_status_codes_1.StatusCodes.OK);
                        }).catch((err) => {
                            return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                        });
                    }
                    else {
                        axios_1.default.post(gate.url + '/api/gate', { action: 'CLOSE', password: config_1.default.devices.password }).then((res1) => {
                            return res.sendStatus(http_status_codes_1.StatusCodes.OK);
                        }).catch((err) => {
                            return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                        });
                    }
                }
                else
                    return res.sendStatus(http_status_codes_1.StatusCodes.NOT_FOUND);
            });
        }
        else if (gate._id) {
            db_1.default.gates.update({ _id: gate._id }, gate, {}, (err, numReplaced) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(gate);
            });
        }
        else {
            if (gate._id !== undefined)
                delete gate._id;
            db_1.default.gates.insert(gate, (err, doc) => {
                if (err)
                    return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                res.json(doc);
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
            db_1.default.gates.remove({ _id: id }, {}, function (err, numRemoved) {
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
