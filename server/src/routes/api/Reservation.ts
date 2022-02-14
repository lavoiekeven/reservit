import { ICard } from '../../data/ICard';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { IReservation } from '../../data/IReservation';
import { ObjectId } from 'mongodb';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const token = req.query.token;

        if (id) {
            db.reservations().findOne({ _id: new ObjectId(id) }, (err, reservation) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(reservation);
            });
        }
        else {
            let cursor = db.reservations().find();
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

    try {
        if (reservation._id) {

            reservation._id = new ObjectId(reservation._id);
            db.reservations().updateOne({ _id: reservation._id }, { $set: reservation }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(reservation);
            });
        }
        else {
            if (reservation._id !== undefined)
                delete reservation._id;
            db.cards().insertOne(reservation, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                reservation._id = sqlRes.insertedId;
                res.json(reservation);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { id } = req.params;
    try {

        if (id) {
            db.reservations().deleteOne({ _id: new ObjectId(id) }, {}, function (err, sqlRes) {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.status(StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});


export default router;
