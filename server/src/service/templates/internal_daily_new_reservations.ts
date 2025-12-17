import configs from "../../config";
import { Notification } from "../../types/Notification";
import path from 'path';
import * as fs from 'fs';

const htmlFilePath = path.join(configs.workingDirectory, 'service', 'templates', '/internal_daily_new_reservations.html');
let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

export const INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE: Notification = {
    "id": "internal_daily_new_reservations",
    "enabled": true,
    "type": "internal_daily_new_reservations",
    "subject": "[company_name] – Nouvelles réservations",
    "content_html": htmlContent,
    "cc_emails": [],
    "to_emails": []
}