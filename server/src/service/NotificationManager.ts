import schedule from 'node-schedule';
import db from '../db';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import logger from '../tools/Logger';
import moment from 'moment';
import { sendHtmlMail } from '../tools/MailJet';
import configs from '../config';
import { replaceCompanyPlaceholders, replaceNewReservationPlaceholders } from '../tools/DocumentEditor';

const notifyNewReservations = async () => {

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        let notification = await db.notifications.findOne({ type: 'internal_daily_new_reservations', enabled: true }, client);

        if (notification) {
            const reservations = await db.reservations.find({
                creation_date: { $gte: moment().subtract(24, 'd').toDate() },
                status: { $ne: 'canceled' }
            }, {}, client);

            let htmlText = notification.content_html;

            htmlText = replaceCompanyPlaceholders(htmlText);
            htmlText = replaceNewReservationPlaceholders(htmlText, reservations);

            const subject = notification.subject + ` (${reservations.length})`;


            await sendHtmlMail({ emails: notification.to_emails, subject, htmlText });
        }
    }
    catch (err: any) {
        logger.error(err);
    } finally {
        if (client)
            client.release();
    }
}

const notifyReminders = async () => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        let notification = await db.notifications.findOne({ type: 'reminder', enabled: true }, client);
        if (notification) {
            const reservations = await db.reservations.find({
                date_from: { $eq: moment().add(notification.reminder_delay_days ?? 1, 'd').startOf('day').toDate() },
                reminder_sent: false,
                status: { $ne: 'canceled' }
            }, {}, client);

            for (let reservation of reservations) {
                let htmlText = notification.content_html;
                htmlText = replaceCompanyPlaceholders(htmlText);
                htmlText = replaceNewReservationPlaceholders(htmlText, [reservation]);
                const subject = notification.subject;

                await sendHtmlMail({ emails: reservation.customer.email ? [reservation.customer.email] : [], subject, htmlText });
                reservation.reminder_sent = true;
                await db.reservations.update(reservation, { id: reservation.id }, client);
            }
        }
    }
    catch (err: any) {
        logger.error(err);
    } finally {
        if (client)
            client.release();
    }
}

export const init = () => {
    schedule.scheduleJob('0 12 * * *', notifyNewReservations);
    schedule.scheduleJob('0 8 * * *', notifyReminders);
}
