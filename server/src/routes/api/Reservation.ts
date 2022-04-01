import { addReservation } from './../../service/ScheduleManager';
import { objectIdAndDateReviver } from './../../tools/mongoTool';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { IReservation } from '../../data/IReservation';
import { ObjectId } from 'mongodb';
import * as ScheduleManager from '../../service/ScheduleManager'


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.reservations().findOne({ _id }, (err, reservation) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(reservation);
            });
        }
        else {
            objectIdAndDateReviver(req.query);
            let cursor = db.reservations().find(req.query);
            let reservations = [];
            while (await cursor.hasNext())
                reservations.push(await cursor.next());

            res.json(reservations);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let reservation: IReservation = req.body.reservation;
    objectIdAndDateReviver(reservation);
    try {
        if (reservation._id) {
            db.reservations().updateOne({ _id: reservation._id }, { $set: reservation }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else
                    ScheduleManager.updateReservation(reservation);
                res.json(reservation);
            });
        }
        else {
            if (reservation._id !== undefined)
                delete reservation._id;
            db.reservations().insertOne(reservation, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else {
                    ScheduleManager.addReservation(reservation, null, null);
                    reservation._id = sqlRes.insertedId;
                }
                res.json(reservation);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {

        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            const reservation = await db.reservations().findOne({ _id });

            db.reservations().deleteOne({ _id }, {}, function (err, sqlRes) {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                else {
                    ScheduleManager.removeReservation(reservation);
                }

                res.status(StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});


export default router;
