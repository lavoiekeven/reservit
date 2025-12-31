import moment from 'moment';
import schedule from 'node-schedule';
import { PoolClient } from 'pg';
import db from '../db';
import { replaceCompanyPlaceholders, replaceNewReservationPlaceholders, replacePlaceholders } from '../tools/DocumentEditor';
import logger from '../tools/Logger';
import { sendHtmlMail, sendSms } from '../tools/Mailer';
import { Reservation } from '../types/Reservation';
import { Resource } from '../types/Resource';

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

                const resource = await db.resources.findOne({ id: reservation.resource_id }, client);

                let htmlText = notification.content_html;
                htmlText = replacePlaceholders(htmlText, { reservation: reservation, resource: resource! });
                const subject = notification.subject;

                await sendHtmlMail({ emails: reservation.customer.email ? [reservation.customer.email] : [], subject, htmlText });
                reservation.reminder_sent = true;
                await db.reservations.update(reservation, { id: reservation.id }, client);

                if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                    let smsText = notification.sms_content;
                    smsText = replacePlaceholders(smsText, { reservation: reservation });
                    await sendSms(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
                }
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

export const sendReservationConfirmedNotification = async (reservation: Reservation, resource: Resource, client: PoolClient, sendAlert?: boolean) => {
    let bRet = false;
    try {
        let notification = await db.notifications.findOne({ type: "confirmation" }, client);

        if (notification.enabled) {
            let subject = notification.subject;
            subject = replacePlaceholders(subject, {
                reservation: reservation,
                resource: resource
            });

            let htmlContent = notification.content_html;
            htmlContent = replacePlaceholders(htmlContent, {
                reservation: reservation,
                resource: resource
            });

            await sendHtmlMail({
                emails: [reservation.customer.email],
                subject: subject,
                htmlText: htmlContent,
                cciEmails: notification.cc_emails ? notification.cc_emails : []
            });

            if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                let smsText = notification.sms_content;
                smsText = replacePlaceholders(smsText, { reservation, resource });
                await sendSms(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
            }

            bRet = true;
        }
        else
            bRet = false;
    } catch (err) {
        logger.error(err);
        bRet = false;
    }

    if (sendAlert === true && moment(reservation.start_date).isSame(moment(), 'day')) {
        try {
            let notification = await db.notifications.findOne({ type: "internal_last_minute_reservation" }, client);
            if (notification.enabled) {
                let subject = notification.subject;
                subject = replacePlaceholders(subject, {
                    reservation: reservation,
                    resource: resource
                });
                let htmlContent = notification.content_html;
                htmlContent = replacePlaceholders(htmlContent, {
                    reservation: reservation,
                    resource: resource
                });
                await sendHtmlMail({
                    emails: notification.to_emails,
                    subject: subject,
                    htmlText: htmlContent,
                    cciEmails: notification.cc_emails ? notification.cc_emails : []
                });

                if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                    let smsText = notification.sms_content;
                    smsText = replacePlaceholders(smsText, { reservation, resource });
                    await sendSms(notification.sms_to_numbers, notification.sms_cc_numbers || [], smsText);
                }
            }
        } catch (err) {
            logger.error(err);
        }
    }

    return bRet;
}

export const sendReservationCancelledNotification = async (reservation: Reservation, resource: Resource, client: PoolClient, sendAlert?: boolean) => {
    let bRet = false;
    try {
        let notification = await db.notifications.findOne({ type: "cancellation" }, client);

        if (notification.enabled) {
            let subject = notification.subject;
            subject = replacePlaceholders(subject, {
                reservation: reservation,
                resource: resource
            });

            let htmlContent = notification.content_html;
            htmlContent = replacePlaceholders(htmlContent, {
                reservation: reservation,
                resource: resource
            });

            await sendHtmlMail({
                emails: [reservation.customer.email],
                subject: subject,
                htmlText: htmlContent,
                cciEmails: notification.cc_emails ? notification.cc_emails : []
            });

            if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                let smsText = notification.sms_content;
                smsText = replacePlaceholders(smsText, { reservation, resource });
                await sendSms(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
            }
            bRet = true;
        }
        else
            bRet = false;
    } catch (err) {
        logger.error(err);
        bRet = false;
    }

    return bRet;
}

export const init = () => {
    schedule.scheduleJob('0 12 * * *', notifyNewReservations);
    schedule.scheduleJob('0 8 * * *', notifyReminders);
}
