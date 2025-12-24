import { Resource } from './../../types/Resource.d';
import { PricingModel } from './../../types/PricingModel.d';
import { ScheduleAvailability } from './../../types/ScheduleAvailability.d';

import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import * as ScheduleManager from '../../service/ScheduleManager'
import { PoolClient } from 'pg';
import logger from '../../tools/Logger';
import moment from 'moment';
import { Reservation } from '../../types/Reservation';

interface SearchResourceResult {
    resources: Resource[],
    scheduleAvailabilities: ScheduleAvailability[],
    pricingModels: PricingModel[],
    reservations: Reservation[]
};


router.get('/search', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    let result: SearchResourceResult = { resources: [], scheduleAvailabilities: [], pricingModels: [], reservations: [] };

    const { schedule_start_date, duration, resource_type_id } = req.query;

    try {
        const startDate = moment(schedule_start_date as string).startOf('day').toDate();
        const endDate = moment(schedule_start_date as string).subtract(1, 'days').endOf('day').add(parseInt(duration as string), 'days').toDate();

        client = await db.getConnection();

        result.resources = await db.resources.find({ resource_type_id }, { name: 1 }, client);

        result.scheduleAvailabilities = await db.scheduleAvailabilities.find({
            resource_type_id,
            start_date: { $lte: startDate },
            end_date: { $gte: endDate }
        }, null, client);

        result.pricingModels = await db.pricingModels.find({}, null, client);

        result.pricingModels.filter((pricingModel) => {
            for (let resource of result.resources) {
                if (resource.pricing_model_ids.includes(pricingModel.id))
                    return true;
            }
            return false;
        });

        result.reservations = await db.reservations.find({
            resource_type_id,
            start_date: { $lte: endDate },
            end_date: { $gte: startDate },
            status: { $ne: 'canceled' }
        }, null, client);

        res.json(result);
    }
    catch (err: any) {
        logger.error(err);

        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        if (req.params.id) {
            let resource = await db.resources.findOne({ id: req.params.id }, client);
            return res.json(resource);
        }
        else {
            let resources = await db.resources.find(req.query, null, client);
            res.json(resources);
        }
    }
    catch (err: any) {
        logger.error(err);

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
            let userExists = await db.resources.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db.resources.delete({ id: req.params.id }, client);
                await ScheduleManager.updateResourceSchedules(req.params.id, client);

                res.status(StatusCodes.OK).send('Done');
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'user not found' });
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
