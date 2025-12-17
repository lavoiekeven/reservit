import configs from "../../config";
import { Notification } from "../../types/Notification";
import path from 'path';
import * as fs from 'fs';

const htmlFilePath = path.join(configs.workingDirectory, 'service', 'templates', '/internal_last_minute_reservation.html');
let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

export const INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE: Notification = {
    "id": "internal_last_minute_reservation",
    "enabled": true,
    "type": "internal_last_minute_reservation",
    "subject": "[company_name] – Réservation de dernière minute",
    "content_html": htmlContent,
    "cc_emails": [],
    "to_emails": []
}