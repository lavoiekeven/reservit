import { ScheduleAvailability } from './../../types/ScheduleAvailability';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import { PoolClient } from 'pg';
import logger from '../../tools/Logger';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let schedule = await db.scheduleAvailabilities.findOne({ id: req.params.id }, client);
            return res.json(schedule);
        }
        else {
            let schedules = await db.scheduleAvailabilities.find(req.query, null, client);
            res.json(schedules);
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
    let schedule: ScheduleAvailability = req.body.schedule;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (schedule.id) {
            let sqlRes = await db.scheduleAvailabilities.update(schedule, { id: schedule.id }, client);
            res.json(schedule);
        }
        else {
            if (schedule.id !== undefined)
                delete schedule.id;
            let newScheduleAvailability = await db.scheduleAvailabilities.insert(schedule, client);
            res.json(newScheduleAvailability);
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
            let sqlRes = await db.scheduleAvailabilities.delete({ id: req.params.id }, client);
            res.status(StatusCodes.OK).send('Done');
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
