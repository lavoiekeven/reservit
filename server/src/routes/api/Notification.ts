import { PricingModel } from '../../types/PricingModel';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
import { Policy } from '../../types/PricingModel';
import { Notification } from '../../types/Notification';
import client from 'node-mailjet/declarations/client';
import path from 'path';
import configs from '../../config';
import * as fs from 'fs';
const router = Router();

router.get('/template', authenticateJWT, async (req: Request, res: Response) => {
    const htmlFilePath = path.join(configs.workingDirectory, '/template/email_confirmation.html');
    let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');
    res.status(StatusCodes.OK).send(htmlContent);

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
    let notification: Notification = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (notification.id) {
            let sqlRes = await db.notifications.update(notification, { id: notification.id }, client);
            res.json(notification);
        }
        else {
            if (notification.id !== undefined)
                delete notification.id;
            let newNotification = await db.notifications.insert(notification, client);
            res.json(newNotification);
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
