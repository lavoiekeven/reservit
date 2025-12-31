import { ReservationSession } from './../types/Reservation.d';
import moment from "moment";
import { Reservation } from "../types/Reservation";
import { Resource } from "../types/Resource";
import { Info } from '../types/Info';

const emptyLine = '____________________';

export const replacePlaceholders = (sourceText: string, data: {
    reservation?: Reservation,
    reservationSession?: ReservationSession,
    resource?: Resource,
    info: Info
}): string => {
    let newText = sourceText;

    let customerFirstName = '';
    let customerLastName = '';
    let customerName = '';
    let customerEmail = '';
    let customerPhone = '';

    if (data.reservation?.customer) {
        customerName = data.reservation.customer.first_name + " " + data.reservation.customer.last_name;
        customerFirstName = data.reservation.customer.first_name;
        customerLastName = data.reservation.customer.last_name;
        customerEmail = data.reservation.customer.email;
        customerPhone = data.reservation.customer.phone;
    } else if (data.reservationSession?.customer) {
        customerName = data.reservationSession.customer.first_name + " " + data.reservationSession.customer.last_name;
        customerEmail = data.reservationSession.customer.email;
        customerPhone = data.reservationSession.customer.phone;
        customerFirstName = data.reservationSession.customer.first_name;
        customerLastName = data.reservationSession.customer.last_name;
    }

    newText = newText.replaceAll('[customer_name]', customerName ?? emptyLine);
    newText = newText.replaceAll('[customer_first_name]', customerFirstName) ?? emptyLine;
    newText = newText.replaceAll('[customer_last_name]', customerLastName ?? emptyLine);
    newText = newText.replaceAll('[customer_email]', customerEmail ?? emptyLine);
    newText = newText.replaceAll('[customer_phone]', customerPhone ?? emptyLine);

    newText = newText.replaceAll('[company_name]', data.info.companyName ?? emptyLine);
    newText = newText.replaceAll('[company_email]', data.info.companyEmail ?? emptyLine);
    newText = newText.replaceAll('[company_website]', data.info.companyWebsite ?? emptyLine);
    newText = newText.replaceAll('[company_phone]', data.info.companyPhone ?? emptyLine);

    newText = newText.replaceAll('[reservation_ref]', data.reservation?.ref?.toString() ?? emptyLine);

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

    newText = newText.replaceAll('[reservation_start_date]', startDate ?? emptyLine);
    newText = newText.replaceAll('[reservation_end_date]', endDate ?? emptyLine);

    newText = newText.replaceAll('[invoice_number]', data.reservation?.invoice?.short_id?.toString() ?? emptyLine);
    newText = newText.replaceAll('[invoice_url]', data.reservation?.invoice?.hosted_invoice_url ?? emptyLine);

    newText = newText.replaceAll('[resource_name]', data.resource?.name ?? emptyLine);
    newText = newText.replaceAll('[resource_note]', data.resource?.description ?? emptyLine);

    return newText;
}