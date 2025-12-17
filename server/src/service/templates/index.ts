import { CANCELLATION_TEMPLATE } from '../../service/templates/cancellation';
import { CONFIRMATION_TEMPLATE } from '../../service/templates/confirmation';
import { REMINDER_TEMPLATE } from '../../service/templates/reminder';
import { INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE } from '../../service/templates/internal_daily_new_reservations';
import { INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE } from '../../service/templates/internal_last_minute_reservation';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import logger from '../../tools/Logger';

const init = async () => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        let notifications = await db.notifications.find({}, null, client);

        if (notifications.find(item => item.type === 'cancellation') === undefined)
            await db.notifications.insert(CANCELLATION_TEMPLATE, client);

        if (notifications.find(item => item.type === 'confirmation') === undefined)
            await db.notifications.insert(CONFIRMATION_TEMPLATE, client);

        if (notifications.find(item => item.type === 'reminder') === undefined)
            await db.notifications.insert(REMINDER_TEMPLATE, client);

        if (notifications.find(item => item.type === 'internal_daily_new_reservations') === undefined)
            await db.notifications.insert(INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE, client);

        if (notifications.find(item => item.type === 'internal_last_minute_reservation') === undefined)
            await db.notifications.insert(INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE, client);

        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);
        await client.query('ROLLBACK');
    } finally {
        if (client)
            client.release();
    }
}

export default {
    init,
    CANCELLATION_TEMPLATE,
    CONFIRMATION_TEMPLATE,
    REMINDER_TEMPLATE,
    INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE,
    INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE
};