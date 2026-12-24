"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.replacePlaceholders = exports.replaceNewReservationPlaceholders = exports.replaceCompanyPlaceholders = void 0;
const moment_1 = __importDefault(require("moment"));
const config_1 = __importDefault(require("../config"));
const replaceCompanyPlaceholders = (sourceText) => {
    let newText = sourceText;
    newText = newText.replaceAll('[company_name]', config_1.default.fromDb.company.name);
    newText = newText.replaceAll('[company_email]', config_1.default.fromDb.company.email);
    newText = newText.replaceAll('[company_website]', config_1.default.fromDb.company.website);
    newText = newText.replaceAll('[company_phone]', config_1.default.fromDb.company.phone);
    return newText;
};
exports.replaceCompanyPlaceholders = replaceCompanyPlaceholders;
const replaceNewReservationPlaceholders = (sourceText, reservations) => {
    let newText = sourceText;
    let msg = "";
    for (const reservation of reservations) {
        var dayCount = (0, moment_1.default)(reservation.end_date).diff((0, moment_1.default)(reservation.start_date), 'days');
        dayCount++;
        msg += `    * Name/Nom: ${reservation.customer.first_name} ${reservation.customer.last_name}, Email: ${reservation.customer.email}, Date: ${(0, moment_1.default)(reservation.start_date).format("YYYY-MM-DD")}, Nbr/Qty: ${dayCount}\n`;
    }
    newText = newText.replaceAll('[new_reservations]', msg);
    return newText;
};
exports.replaceNewReservationPlaceholders = replaceNewReservationPlaceholders;
const replacePlaceholders = (sourceText, data) => {
    let newText = sourceText;
    let customerName = '';
    if (data.reservation?.customer)
        customerName = data.reservation.customer.first_name + " " + data.reservation.customer.last_name;
    newText = newText.replaceAll('[customer_name]', customerName);
    newText = (0, exports.replaceCompanyPlaceholders)(newText);
    newText = newText.replaceAll('[reservation_ref]', data.reservation?.ref?.toString() ?? "");
    let startDate = '';
    let endDate = '';
    if (data.reservation) {
        startDate = (0, moment_1.default)(data.reservation.start_date).format("YYYY-MM-DD");
        endDate = (0, moment_1.default)(data.reservation.end_date).add(1, 'days').format("YYYY-MM-DD");
    }
    else if (data.reservationSession) {
        startDate = (0, moment_1.default)(data.reservationSession.start_date).format("YYYY-MM-DD");
        endDate = (0, moment_1.default)(data.reservationSession.end_date).add(1, 'days').format("YYYY-MM-DD");
    }
    newText = newText.replaceAll('[reservation_start_date]', startDate);
    newText = newText.replaceAll('[reservation_end_date]', endDate);
    newText = newText.replaceAll('[invoice_number]', data.reservation?.invoice?.short_id?.toString() ?? '');
    let invoiceUrl = config_1.default.fromDb.reservation.baseUrl.replace(/\/+$/, '') + '/invoice?invoiceId=' + (data.reservation?.invoice?.id ?? '');
    newText = newText.replaceAll('[invoice_url]', invoiceUrl);
    newText = newText.replaceAll('[resource_name]', data.resource?.name ?? '');
    newText = newText.replaceAll('[resource_note]', data.resource?.description ?? '');
    return newText;
};
exports.replacePlaceholders = replacePlaceholders;
//# sourceMappingURL=DocumentEditor.js.map