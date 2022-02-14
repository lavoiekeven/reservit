import { ICard } from '../../data/ICard';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const token = req.query.token;

        if (id) {
            db.cards().findOne({ _id: new ObjectId(id) }, (err, card) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                return res.json(card);
            });
        }
        else {

            let cards = [];
            let cursor = db.cards().find();
            while (await cursor.hasNext()) {
                cards.push(await cursor.next());
            }

            res.json(cards);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let card: ICard = req.body.card;

    try {
        if (card._id) {
            card._id = new ObjectId(card._id);
            db.cards().updateOne({ _id: card._id }, { $set: card }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(card);
            });
        }
        else {
            if (card._id !== undefined)
                delete card._id;
            db.cards().insertOne(card, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                card._id = sqlRes.insertedId;
                res.json(card);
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
            db.cards().deleteOne({ _id: new ObjectId(id) }, {}, function (err, sqlRes) {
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
