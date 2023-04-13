import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../db';
import { Resource } from '../../types/Resource';
import * as ScheduleManager from '../../service/ScheduleManager'
import { PoolClient } from 'pg';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let resource = await db.resources.findOne({ id: req.params.id }, client);
            return res.json(resource);
        }
        else {
            let resources = await db.resources.find(req.query, null, client);
            res.json(resources);
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let resource: Resource = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (resource.id) {
            let sqlRes = await db.resources.update(resource, { id: resource.id }, client);
            await ScheduleManager.updateResourceSchedules(resource.id, client);
            res.json(resource);
        }
        else {
            if (resource.id !== undefined)
                delete resource.id;
            let newResource = await db.resources.insert(resource, client);
            await ScheduleManager.updateResourceSchedules(newResource.id, client);
            res.json(newResource);
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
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
            let userExists = await db.resources.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db.resources.delete({ id: req.params.id }, client);
                res.status(StatusCodes.OK).send('Done');
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'user not found' });
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});


export default router;
