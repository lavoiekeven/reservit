import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import { Reservation } from '../../types/Reservation';
import * as ScheduleManager from '../../service/ScheduleManager'
import { PoolClient } from 'pg';
import { equalDateTime } from '../../tools/CompareHelper';
import logger from '../../tools/Logger';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            let reservation = await db.reservations.findOne({ id: req.params.id }, client);
            return res.json(reservation);
        }
        else {
            let reservations = await db.reservations.find(req.query, null, client);
            res.json(reservations);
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
    let reservation: Reservation = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (reservation.id) {
            let oldReservation = await db.reservations.findOne({ id: reservation.id }, client);
            if (oldReservation) {
                let sqlRes = await db.reservations.update(reservation, { id: reservation.id }, client);

                if (!equalDateTime(oldReservation.start_date, reservation.start_date) || !equalDateTime(oldReservation.end_date, reservation.end_date)) {
                    ScheduleManager.updateResourceSchedules(reservation.resource_id, client);

                    if (oldReservation.resource_id != reservation.resource_id)
                        ScheduleManager.updateResourceSchedules(oldReservation.resource_id, client);
                }

                res.json(reservation);
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'Reservation not found' });
        }
        else {
            if (reservation.id !== undefined)
                delete reservation.id;
            let newReservation = await db.reservations.insert(reservation, client);
            ScheduleManager.addReservationToSchedule(newReservation, client);
            res.json(newReservation);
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
            const reservation = await db.reservations.findOne({ id: req.params.id }, client);

            let sqlRes = await db.reservations.delete({ id: req.params.id }, client);
            if (reservation)
                await ScheduleManager.removeReservationFromSchedule(reservation, client);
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
