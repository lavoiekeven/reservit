import configs from "../../config";
import { Notification } from "../../types/Notification";
import path from 'path';
import * as fs from 'fs';

const htmlFilePath = path.join(configs.workingDirectory, 'service', 'templates', '/reminder.html');
let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

export const REMINDER_TEMPLATE: Notification = {
    "id": "reminder",
    "enabled": false,
    "type": "reminder",
    "subject": "[company_name] – Rappel de votre réservation / Your Reservation Reminder",
    "content_html": htmlContent,
    "cc_emails": [],
    "to_emails": []
}