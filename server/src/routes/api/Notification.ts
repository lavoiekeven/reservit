import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
import { Notification } from '../../types/Notification';

import Templates from '../../service/templates';

const router = Router();

router.get('/template', authenticateJWT, async (req: Request, res: Response) => {
    let templates: Notification[] = [];
    templates.push(Templates.CANCELLATION_TEMPLATE);
    templates.push(Templates.CONFIRMATION_TEMPLATE);
    templates.push(Templates.REMINDER_TEMPLATE);
    templates.push(Templates.INTERNAL_DAILY_NEW_RESERVATIONS_TEMPLATE);
    templates.push(Templates.INTERNAL_LAST_MINUTE_RESERVATION_TEMPLATE);
    res.status(StatusCodes.OK).json(templates);
});

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let notification = await db.notifications.findOne({ id: req.params.id }, client);
            if (notification)
                res.status(StatusCodes.OK).json(notification);
            else
                res.status(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let notifications = await db.notifications.find(req.query, null, client);
            res.status(StatusCodes.OK).json(notifications);
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let notifications: Notification[] = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        for (let notification of notifications) {
            if (notification.id) {
                let sqlRes = await db.notifications.update(notification, { id: notification.id }, client);

            }
            else {
                if (notification.id !== undefined)
                    delete notification.id;
                let newNotification = await db.notifications.insert(notification, client);
            }
        }
        await client.query('COMMIT');

        res.json(notifications);
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let notification = await db.notifications.findOne({ id: req.params.id }, client);
            if (notification) {
                let sqlRes = await db.notifications.delete({ id: req.params.id }, client);
                res.status(StatusCodes.OK).send('Done');
            }
            else
                res.status(StatusCodes.NOT_FOUND).send('Done');
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

export default router;
