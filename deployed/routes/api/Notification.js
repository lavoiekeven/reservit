"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const db_1 = __importDefault(require("../../db"));
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const templates_1 = __importDefault(require("../../service/templates"));
const NotificationManager_1 = require("../../service/NotificationManager");
const router = (0, express_1.Router)();
var templates = [];
templates.push(templates_1.default.CANCELLATION_TEMPLATE);
templates.push(templates_1.default.CONFIRMATION_TEMPLATE);
templates.push(templates_1.default.REMINDER_TEMPLATE);
templates.push(templates_1.default.INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE);
templates.push(templates_1.default.INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE);
router.get('/template', JwtTool_1.authenticateJWT, async (req, res) => {
    res.status(http_status_codes_1.StatusCodes.OK).json(templates);
});
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let notification = await db_1.default.notifications.findOne({ id: req.params.id }, client);
            if (notification)
                res.status(http_status_codes_1.StatusCodes.OK).json(notification);
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let notifications = await db_1.default.notifications.find(req.query, null, client);
            for (var template of templates) {
                let found = notifications.find(n => n.type === template.type);
                if (!found)
                    notifications.push(template);
            }
            res.status(http_status_codes_1.StatusCodes.OK).json(notifications);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/send', JwtTool_1.authenticateJWT, async (req, res) => {
    let type = req.body.type;
    let reservationId = req.body.reservationId;
    let forcedEmail = req.body.forcedEmail;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let reservation = null;
        let resource = null;
        if (reservationId) {
            reservation = await db_1.default.reservations.findOne({ id: reservationId }, client);
            if (reservation?.resource_id)
                resource = await db_1.default.resources.findOne({ id: reservation.resource_id }, client);
        }
        let success = false;
        if (reservation && resource) {
            if (type === "confirmation")
                success = await (0, NotificationManager_1.sendReservationConfirmedNotification)(reservation, resource, client, false);
            else if (type === "cancellation")
                success = await (0, NotificationManager_1.sendReservationCancelledNotification)(reservation, resource, client, false);
        }
        res.json({ success: success });
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let notifications = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        for (let notification of notifications) {
            if (notification.id) {
                let sqlRes = await db_1.default.notifications.update(notification, { id: notification.id }, client);
            }
            else {
                if (notification.id !== undefined)
                    delete notification.id;
                let newNotification = await db_1.default.notifications.insert(notification, client);
            }
        }
        await client.query('COMMIT');
        res.json(notifications);
    }
    catch (err) {
        Logger_1.default.error(err);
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
            let notification = await db_1.default.notifications.findOne({ id: req.params.id }, client);
            if (notification) {
                let sqlRes = await db_1.default.notifications.delete({ id: req.params.id }, client);
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send('Done');
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Notification.js.map