import configs from "../../config";
import { Notification } from "../../types/Notification";
import path from 'path';
import * as fs from 'fs';

const htmlFilePath = path.join(configs.workingDirectory, 'service', 'templates', '/cancellation.html');
let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

export const CANCELLATION_TEMPLATE: Notification = {
    "id": "cancellation",
    "enabled": false,
    "type": "cancellation",
    "subject": "[company_name] – Annulation de votre réservation / Your Reservation Cancellation",
    "content_html": htmlContent,
    "cc_emails": [],
    "to_emails": []
}