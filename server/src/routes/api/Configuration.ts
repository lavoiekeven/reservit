import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import configs from '../../config';
import db from '../../db';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
const router = Router();

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        res.status(StatusCodes.OK).json(configs.fromDb);
    }
    catch (err: any) {
        logger.error(err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {

    let configurations: any = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (configurations) {
            db.sytemConfigurations.delete({}, client);
            db.sytemConfigurations.insert({ value: configurations }, client);
            await client.query('COMMIT');
            db.reloadConfigs();
            res.status(StatusCodes.OK).json(configs.fromDb);
        }
        else
            res.status(StatusCodes.BAD_REQUEST);

    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

export default router;
