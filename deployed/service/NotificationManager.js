"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = exports.sendReservationCancelledNotification = exports.sendReservationConfirmedNotification = void 0;
const moment_1 = __importDefault(require("moment"));
const node_schedule_1 = __importDefault(require("node-schedule"));
const db_1 = __importDefault(require("../db"));
const DocumentEditor_1 = require("../tools/DocumentEditor");
const Logger_1 = __importDefault(require("../tools/Logger"));
const Mailer_1 = require("../tools/Mailer");
const notifyNewReservations = async () => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let notification = await db_1.default.notifications.findOne({ type: 'internal_daily_new_reservations', enabled: true }, client);
        if (notification) {
            const reservations = await db_1.default.reservations.find({
                creation_date: { $gte: (0, moment_1.default)().subtract(24, 'd').toDate() },
                status: { $ne: 'canceled' }
            }, {}, client);
            let htmlText = notification.content_html;
            htmlText = (0, DocumentEditor_1.replaceCompanyPlaceholders)(htmlText);
            htmlText = (0, DocumentEditor_1.replaceNewReservationPlaceholders)(htmlText, reservations);
            const subject = notification.subject + ` (${reservations.length})`;
            await (0, Mailer_1.sendHtmlMail)({ emails: notification.to_emails, subject, htmlText });
        }
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    finally {
        if (client)
            client.release();
    }
};
const notifyReminders = async () => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let notification = await db_1.default.notifications.findOne({ type: 'reminder', enabled: true }, client);
        if (notification) {
            const reservations = await db_1.default.reservations.find({
                date_from: { $eq: (0, moment_1.default)().add(notification.reminder_delay_days ?? 1, 'd').startOf('day').toDate() },
                reminder_sent: false,
                status: { $ne: 'canceled' }
            }, {}, client);
            for (let reservation of reservations) {
                const resource = await db_1.default.resources.findOne({ id: reservation.resource_id }, client);
                let htmlText = notification.content_html;
                htmlText = (0, DocumentEditor_1.replacePlaceholders)(htmlText, { reservation: reservation, resource: resource });
                const subject = notification.subject;
                await (0, Mailer_1.sendHtmlMail)({ emails: reservation.customer.email ? [reservation.customer.email] : [], subject, htmlText });
                reservation.reminder_sent = true;
                await db_1.default.reservations.update(reservation, { id: reservation.id }, client);
                if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                    let smsText = notification.sms_content;
                    smsText = (0, DocumentEditor_1.replacePlaceholders)(smsText, { reservation: reservation });
                    await (0, Mailer_1.sendSms)(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
                }
            }
        }
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    finally {
        if (client)
            client.release();
    }
};
const sendReservationConfirmedNotification = async (reservation, resource, client, sendAlert) => {
    let bRet = false;
    try {
        let notification = await db_1.default.notifications.findOne({ type: "confirmation" }, client);
        if (notification && notification.enabled) {
            let subject = notification.subject;
            subject = (0, DocumentEditor_1.replacePlaceholders)(subject, {
                reservation: reservation,
                resource: resource
            });
            let htmlContent = notification.content_html;
            htmlContent = (0, DocumentEditor_1.replacePlaceholders)(htmlContent, {
                reservation: reservation,
                resource: resource
            });
            await (0, Mailer_1.sendHtmlMail)({
                emails: [reservation.customer.email],
                subject: subject,
                htmlText: htmlContent,
                cciEmails: notification.cc_emails ? notification.cc_emails : []
            });
            if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                let smsText = notification.sms_content;
                smsText = (0, DocumentEditor_1.replacePlaceholders)(smsText, { reservation, resource });
                await (0, Mailer_1.sendSms)(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
            }
            bRet = true;
        }
        else
            bRet = false;
    }
    catch (err) {
        Logger_1.default.error(err);
        bRet = false;
    }
    if (sendAlert === true && (0, moment_1.default)(reservation.start_date).isSame((0, moment_1.default)(), 'day')) {
        try {
            let notification = await db_1.default.notifications.findOne({ type: "internal_last_minute_reservation" }, client);
            if (notification && notification.enabled) {
                let subject = notification.subject;
                subject = (0, DocumentEditor_1.replacePlaceholders)(subject, {
                    reservation: reservation,
                    resource: resource
                });
                let htmlContent = notification.content_html;
                htmlContent = (0, DocumentEditor_1.replacePlaceholders)(htmlContent, {
                    reservation: reservation,
                    resource: resource
                });
                await (0, Mailer_1.sendHtmlMail)({
                    emails: notification.to_emails,
                    subject: subject,
                    htmlText: htmlContent,
                    cciEmails: notification.cc_emails ? notification.cc_emails : []
                });
                if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                    let smsText = notification.sms_content;
                    smsText = (0, DocumentEditor_1.replacePlaceholders)(smsText, { reservation, resource });
                    await (0, Mailer_1.sendSms)(notification.sms_to_numbers ?? [], notification.sms_cc_numbers || [], smsText);
                }
            }
        }
        catch (err) {
            Logger_1.default.error(err);
        }
    }
    return bRet;
};
exports.sendReservationConfirmedNotification = sendReservationConfirmedNotification;
const sendReservationCancelledNotification = async (reservation, resource, client, sendAlert) => {
    let bRet = false;
    try {
        let notification = await db_1.default.notifications.findOne({ type: "cancellation" }, client);
        if (notification && notification.enabled) {
            let subject = notification.subject;
            subject = (0, DocumentEditor_1.replacePlaceholders)(subject, {
                reservation: reservation,
                resource: resource
            });
            let htmlContent = notification.content_html;
            htmlContent = (0, DocumentEditor_1.replacePlaceholders)(htmlContent, {
                reservation: reservation,
                resource: resource
            });
            await (0, Mailer_1.sendHtmlMail)({
                emails: [reservation.customer.email],
                subject: subject,
                htmlText: htmlContent,
                cciEmails: notification.cc_emails ? notification.cc_emails : []
            });
            if (notification.send_sms && notification.sms_content && reservation.customer.phone) {
                let smsText = notification.sms_content;
                smsText = (0, DocumentEditor_1.replacePlaceholders)(smsText, { reservation, resource });
                await (0, Mailer_1.sendSms)(reservation.customer.phone, notification.sms_cc_numbers || [], smsText);
            }
            bRet = true;
        }
        else
            bRet = false;
    }
    catch (err) {
        Logger_1.default.error(err);
        bRet = false;
    }
    return bRet;
};
exports.sendReservationCancelledNotification = sendReservationCancelledNotification;
const init = () => {
    node_schedule_1.default.scheduleJob('0 12 * * *', notifyNewReservations);
    node_schedule_1.default.scheduleJob('0 8 * * *', notifyReminders);
};
exports.init = init;
//# sourceMappingURL=NotificationManager.js.map