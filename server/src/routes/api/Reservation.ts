import { ICard } from '../../data/ICard';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from './jwtTool'
const router = Router();
import db from '../../service/db';
import { IReservation } from '../../data/IReservation';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const token = req.query.token;

        if (id) {
            db.reservations.findOne({ _id: id }, (err, reservation) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(reservation);
            });
        }
        else {


            db.reservations.find({}, {}, (err, reservations) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(reservations);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let reservation: IReservation = req.body.reservation;

    try {
        if (reservation._id) {

            db.reservations.update({ _id: reservation._id }, reservation, {}, (err: Error | null, numReplaced: number) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(reservation);
            });
        }
        else {
            if (reservation._id !== undefined)
                delete reservation._id;
            db.cards.insert(reservation, (err, doc) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(doc);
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
            db.reservations.remove({ _id: id }, {}, function (err, numRemoved) {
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
