import { ResourceType, Resource } from './../../types/Resource';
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
            let resourceType = await db.resourceTypes.findOne({ id: req.params.id }, client);
            if (resourceType)
                res.status(StatusCodes.OK).json(resourceType);
            else
                res.status(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let resourceTypes = await db.resourceTypes.find(req.query, null, client);
            res.status(StatusCodes.OK).json(resourceTypes);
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
    let resourceType: ResourceType = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (resourceType.id) {
            let sqlRes = await db.resourceTypes.update(resourceType, { id: resourceType.id }, client);
            res.json(resourceType);
        }
        else {
            if (resourceType.id !== undefined)
                delete resourceType.id;
            let newResourceType = await db.resourceTypes.insert(resourceType, client);
            res.json(newResourceType);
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
            let resourceType = await db.resourceTypes.findOne({ id: req.params.id }, client);
            if (resourceType) {
                let resource = await db.resources.findOne({ resource_type_id: resourceType.id }, client)
                if (resource) {
                    res.status(StatusCodes.CONFLICT).send('Resource with this type existing');
                }
                else {
                    let sqlRes = await db.resourceTypes.delete({ id: req.params.id }, client);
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
