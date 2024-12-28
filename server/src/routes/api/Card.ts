import { Card } from '../../types/Card';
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
            let card = await db.cards.findOne({ id: req.params.id }, client);
            if (card)
                res.status(StatusCodes.OK).json(card);
            else
                res.sendStatus(StatusCodes.NOT_FOUND);
        }
        else {
            let cards = await db.cards.find({}, null, client);
            res.status(StatusCodes.OK).json(cards);
        }
        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let card: Card = req.body.card;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (card.id) {
            let sqlRes = await db.cards.update(card, { id: card.id }, client);
            res.status(StatusCodes.CREATED).json(card);
        }
        else {
            if (card.id !== undefined)
                delete card.id;
            const newCard = await db.cards.insert(card, client);
            res.status(StatusCodes.OK).json(newCard);
        }
        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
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
            let sqlRes = await db.cards.delete({ id: req.params.id }, client);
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
