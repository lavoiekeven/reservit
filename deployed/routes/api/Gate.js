"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const JwtTool_1 = require("../../tools/JwtTool");
const router = (0, express_1.Router)();
const db_1 = __importDefault(require("../../db"));
const axios_1 = __importDefault(require("axios"));
const config_1 = __importDefault(require("../../config"));
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let gate = await db_1.default.gates.findOne({ id: req.params.id }, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(gate);
        }
        else {
            let gates = await db_1.default.gates.find({}, null, client);
            for (let gate of gates) {
                if (gate && gate.url) {
                    try {
                        let res = await axios_1.default.post(gate.url + '/api/gate', { action: 'STATUS', password: config_1.default.devices.password });
                        gate.status = res.data.status;
                    }
                    catch (err) {
                        gate.status = 'UNKNOWN';
                    }
                }
            }
            res.status(http_status_codes_1.StatusCodes.OK).json(gates);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    const { id } = req.params;
    let gate = req.body.gate;
    let action = req.body.action;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (id && (action === 'OPEN' || action === 'CLOSE')) {
            let gate = await db_1.default.gates.findOne({ id }, client);
            if (gate != null && gate.url) {
                if (action === 'OPEN') {
                    await axios_1.default.post(gate.url + '/api/gate', { action: 'OPEN', password: config_1.default.devices.password }).then((res1) => {
                        res.sendStatus(http_status_codes_1.StatusCodes.OK);
                    }).catch((err) => {
                        res.status(http_status_codes_1.StatusCodes.OK).json({ error: err.message });
                    });
                }
                else {
                    await axios_1.default.post(gate.url + '/api/gate', { action: 'CLOSE', password: config_1.default.devices.password }).then((res1) => {
                        res.sendStatus(http_status_codes_1.StatusCodes.OK);
                    }).catch((err) => {
                        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                    });
                }
            }
            else
                res.sendStatus(http_status_codes_1.StatusCodes.NOT_FOUND);
        }
        else if (gate.id) {
            let sqlRes = await db_1.default.gates.update(gate, { id: gate.id }, client);
            res.json(gate);
        }
        else {
            if (gate.id !== undefined)
                delete gate.id;
            let newGate = await db_1.default.gates.insert(gate, client);
            res.json(newGate);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let sqlRes = await db_1.default.gates.delete({ id: req.params.id }, client);
            res.status(http_status_codes_1.StatusCodes.OK).send('Done');
        }
        await client.query('COMMIT');
    }
    catch (err) {
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Gate.js.map