"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cancellation_1 = require("../../service/templates/cancellation");
const confirmation_1 = require("../../service/templates/confirmation");
const reminder_1 = require("../../service/templates/reminder");
const internal_daily_new_reservations_1 = require("../../service/templates/internal_daily_new_reservations");
const internal_last_minute_reservation_1 = require("../../service/templates/internal_last_minute_reservation");
const db_1 = __importDefault(require("../../db"));
const Logger_1 = __importDefault(require("../../tools/Logger"));
const init = async () => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        let notifications = await db_1.default.notifications.find({}, null, client);
        if (notifications.find(item => item.type === 'cancellation') === undefined)
            await db_1.default.notifications.insert(cancellation_1.CANCELLATION_TEMPLATE, client);
        if (notifications.find(item => item.type === 'confirmation') === undefined)
            await db_1.default.notifications.insert(confirmation_1.CONFIRMATION_TEMPLATE, client);
        if (notifications.find(item => item.type === 'reminder') === undefined)
            await db_1.default.notifications.insert(reminder_1.REMINDER_TEMPLATE, client);
        if (notifications.find(item => item.type === 'internal_daily_new_reservations') === undefined)
            await db_1.default.notifications.insert(internal_daily_new_reservations_1.INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE, client);
        if (notifications.find(item => item.type === 'internal_last_minute_reservation') === undefined)
            await db_1.default.notifications.insert(internal_last_minute_reservation_1.INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE, client);
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
    }
    finally {
        if (client)
            client.release();
    }
};
exports.default = {
    init,
    CANCELLATION_TEMPLATE: cancellation_1.CANCELLATION_TEMPLATE,
    CONFIRMATION_TEMPLATE: confirmation_1.CONFIRMATION_TEMPLATE,
    REMINDER_TEMPLATE: reminder_1.REMINDER_TEMPLATE,
    INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE: internal_daily_new_reservations_1.INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE,
    INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE: internal_last_minute_reservation_1.INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE
};
//# sourceMappingURL=index.js.map