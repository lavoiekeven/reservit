import { ICard } from '../../data/ICard';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from './jwtTool'
const router = Router();
import db from '../../service/db';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const token = req.query.token;

        if (id) {
            db.cards.findOne({ _id: id }, (err, card) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(card);
            });
        }
        else {


            db.cards.find({}, {}, (err, cards) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(cards);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let card: ICard = req.body.card;

    try {
        if (card._id) {

            db.cards.update({ _id: card._id }, card, {}, (err: Error | null, numReplaced: number) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(card);
            });
        }
        else {
            if (card._id !== undefined)
                delete card._id;
            db.cards.insert(card, (err, doc) => {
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
            db.cards.remove({ _id: id }, {}, function (err, numRemoved) {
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
