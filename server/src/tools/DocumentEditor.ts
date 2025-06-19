import { ReservationSession } from './../types/Reservation.d';
import moment from "moment";
import configs from "../config";
import { Reservation } from "../types/Reservation";
import { Resource } from "../types/Resource";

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

    newText = newText.replaceAll('[company_name]', configs.fromDb.company.name);
    newText = newText.replaceAll('[company_email]', configs.fromDb.company.email);
    newText = newText.replaceAll('[company_website]', configs.fromDb.company.website);
    newText = newText.replaceAll('[company_phone]', configs.fromDb.company.phone);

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