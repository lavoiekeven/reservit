import configs from "../../config";
import { Notification } from "../../types/Notification";
import path from 'path';
import * as fs from 'fs';

const htmlFilePath = path.join(configs.workingDirectory, 'service', 'templates', '/confirmation.html');
let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

export const CONFIRMATION_TEMPLATE: Notification = {
    "id": "confirmation",
    "enabled": true,
    "type": "confirmation",
    "subject": "[company_name] – Confirmation de votre réservation / Your Reservation Confirmation",
    "content_html": htmlContent,
    "cc_emails": [],
    "to_emails": []
}