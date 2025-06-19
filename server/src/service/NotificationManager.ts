import schedule from 'node-schedule';
import db from '../db';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import logger from '../tools/Logger';
import moment from 'moment';
import { sendMail } from '../tools/MailJet';
import configs from '../config';

const notifyNewReservations = async () => {

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        const reservations = await db.reservations.find({ creation_date: { $gte: moment().subtract(24, 'd').toDate() } }, {}, client);

        let title = `Nouvelles réservations 24 dernières heures (${reservations.length})`;
        let msg = "";
        if (reservations.length === 0)
            msg = "Il n'y a pas de nouvelles réservations dans les 24 dernières heures";
        else {
            msg = "Nouvelles réservations dans les 24 dernières heures:\n";
            for (const reservation of reservations) {
                var dayCount = moment(reservation.end_date).diff(moment(reservation.start_date), 'days');
                dayCount++;
                msg += `    * Nom: ${reservation.customer.first_name} ${reservation.customer.last_name}, Email: ${reservation.customer.email}, Date: ${moment(reservation.start_date).format("YYYY-MM-DD")}, Nombre de jours: ${dayCount}\n`;
            }
        }

        sendMail(configs.fromDb.company.email, title, msg);
    }
    catch (err: any) {
        logger.error(err);
    } finally {
        if (client)
            client.release();
    }

}

export const init = () => {
    schedule.scheduleJob('0 0 8 * *', notifyNewReservations);
}
