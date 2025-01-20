import { PricingModel } from './../../types/PricingModel.d';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
import { Policy } from '../../types/PricingModel';
const router = Router();

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let policy = await db.policies.findOne({ id: req.params.id }, client);
            if (policy)
                res.status(StatusCodes.OK).json(policy);
            else
                res.status(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let policies = await db.policies.find(req.query, null, client);
            res.status(StatusCodes.OK).json(policies);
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
    let policy: Policy = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (policy.id) {
            let sqlRes = await db.policies.update(policy, { id: policy.id }, client);
            res.json(policy);
        }
        else {
            if (policy.id !== undefined)
                delete policy.id;
            let newPolicy = await db.policies.insert(policy, client);
            res.json(newPolicy);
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
            let policy = await db.policies.findOne({ id: req.params.id }, client);
            if (policy) {
                let resource = await db.pricingModels.findOne({ policy_id: policy.id }, client)
                if (resource) {
                    res.status(StatusCodes.CONFLICT).send('PricingModel with this type existing');
                }
                else {
                    let sqlRes = await db.policies.delete({ id: req.params.id }, client);
                    res.status(StatusCodes.OK).send('Done');
                }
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
