import { ReservationSession } from './../types/Reservation.d';
import moment from "moment";
import configs from "../config";
import { Reservation } from "../types/Reservation";
import { Resource } from "../types/Resource";

export const replaceCompanyPlaceholders = (sourceText: string): string => {
    let newText = sourceText;
    newText = newText.replaceAll('[company_name]', configs.fromDb.company.name);
    newText = newText.replaceAll('[company_email]', configs.fromDb.company.email);
    newText = newText.replaceAll('[company_website]', configs.fromDb.company.website);
    newText = newText.replaceAll('[company_phone]', configs.fromDb.company.phone);
    return newText;
}

export const replaceNewReservationPlaceholders = (sourceText: string, reservations: Reservation[]): string => {
    let newText = sourceText;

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

    newText = newText.replaceAll('[new_reservations]', msg);
    return newText;
}

export const replacePlaceholders = (sourceText: string, data: {
    reservation?: Reservation,
    reservationSession?: ReservationSession,
    resource?: Resource
}): string => {
    let newText = sourceText;

    let customerName = '';
    if (data.reservation?.customer)
        customerName = data.reservation.customer.first_name + " " + data.reservation.customer.last_name;

    newText = newText.replaceAll('[customer_name]', customerName);

    newText = replaceCompanyPlaceholders(newText);

    newText = newText.replaceAll('[reservation_ref]', data.reservation?.ref?.toString() ?? "");

    let startDate = '';
    let endDate = '';
    if (data.reservation) {
        startDate = moment(data.reservation.start_date).format("YYYY-MM-DD");
        endDate = moment(data.reservation.end_date).add(1, 'days').format("YYYY-MM-DD");
    }
    else if (data.reservationSession) {
        startDate = moment(data.reservationSession.start_date).format("YYYY-MM-DD");
        endDate = moment(data.reservationSession.end_date).add(1, 'days').format("YYYY-MM-DD");
    }

    newText = newText.replaceAll('[reservation_start_date]', startDate);
    newText = newText.replaceAll('[reservation_end_date]', endDate);

    newText = newText.replaceAll('[invoice_number]', data.reservation?.invoice?.number ?? '');
    newText = newText.replaceAll('[invoice_url]', data.reservation?.invoice?.hosted_invoice_url ?? '');

    newText = newText.replaceAll('[resource_name]', data.resource?.name ?? '');
    newText = newText.replaceAll('[resource_note]', data.resource?.description ?? '');

    return newText;
}