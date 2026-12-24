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
const Logger_1 = __importDefault(require("../../tools/Logger"));
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let schedule = await db_1.default.scheduleAvailabilities.findOne({ id: req.params.id }, client);
            return res.json(schedule);
        }
        else {
            let schedules = await db_1.default.scheduleAvailabilities.find(req.query, null, client);
            res.json(schedules);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let schedule = req.body.schedule;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (schedule.id) {
            let sqlRes = await db_1.default.scheduleAvailabilities.update(schedule, { id: schedule.id }, client);
            res.json(schedule);
        }
        else {
            if (schedule.id !== undefined)
                delete schedule.id;
            let newScheduleAvailability = await db_1.default.scheduleAvailabilities.insert(schedule, client);
            res.json(newScheduleAvailability);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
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
            let sqlRes = await db_1.default.scheduleAvailabilities.delete({ id: req.params.id }, client);
            res.status(http_status_codes_1.StatusCodes.OK).send('Done');
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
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
//# sourceMappingURL=Schedule.js.map