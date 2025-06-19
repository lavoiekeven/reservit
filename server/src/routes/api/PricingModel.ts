import { Resource } from './../../types/Resource.d';
import { PricingModel } from '../../types/PricingModel';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import moment from 'moment';
import { PoolClient } from 'pg';
import logger from '../../tools/Logger';
import * as ScheduleManager from '../../service/ScheduleManager'

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let pricingModel = await db.pricingModels.findOne({ id: req.params.id }, client);
            if (pricingModel)
                res.json(pricingModel);
            else
                res.status(StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let pricingModels = await db.pricingModels.find(req.query, null, client);
            res.status(StatusCodes.OK).json(pricingModels);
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
    let pricingModel: PricingModel = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (pricingModel.require_weekend_pair_booking == null)
            delete pricingModel.require_weekend_pair_booking;
        if (pricingModel.require_full_weekend_booking == null)
            delete pricingModel.require_full_weekend_booking;
        if (pricingModel.weekend_price == null)
            delete pricingModel.weekend_price;

        if (pricingModel.id) {
            let sqlRes = await db.pricingModels.update(pricingModel, { id: pricingModel.id }, client);

            let resources = await db.resources.find({ pricing_model_ids: { $jsonb_arr_includes: pricingModel.id } }, null, client);

            for (let resource of resources)
                await ScheduleManager.updateResourceSchedules(resource.id, client);

            res.json(pricingModel);
        }
        else {
            if (pricingModel.id !== undefined)
                delete pricingModel.id;
            let newPricingModel = await db.pricingModels.insert(pricingModel, client);
            res.json(newPricingModel);
        }

        //TODO Update resource schedules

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
            let userExists = await db.pricingModels.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db.pricingModels.delete({ id: req.params.id }, client);

                let resources = await db.resources.find({ pricing_model_ids: { $jsonb_arr_includes: req.params.id } }, null, client);
                for (let resource of resources)
                    await ScheduleManager.updateResourceSchedules(resource.id, client);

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