import { PricingModel } from '../../types/PricingModel';
import { BooleanData, StringData, ComboBoxData, LengthData, NumberData, Data, Resource } from '../../types/Resource';
import { ScheduleAvailability } from '../../types/ScheduleAvailability';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../db';
import moment from 'moment';
import { PoolClient } from 'pg';
const requestIp = require('request-ip');

router.post('/', async (req: Request, res: Response) => {
    let filter: any = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (filter.scheduled_date && filter.duration && filter.resource_type_id) {
            let resources: Resource[] = [];

            let pricingModel = await db.pricingModels.findOne({ resourceType_ids: filter.ressourceType_id }, client);

            if (pricingModel && pricingModel.type === 'daily') {

                const startDate = moment(filter.scheduled_date).startOf('day').toDate();
                const endDate = moment(filter.scheduled_date).subtract(1, 'days').endOf('day').add(filter.duration, 'days').toDate();

                const startDatetime: Date = startDate;
                const endDatetime: Date = endDate;

                let scheduleAvailabilities = await db.scheduleAvailabilities.find({
                    resource_type_id: filter.resource_type_id,
                    start_datetime: { $lte: startDatetime },
                    end_date: { $gte: endDatetime },
                    allow_online_reservation: true
                }, null, client);

                for (let schedule of scheduleAvailabilities) {
                    if (schedule) {
                        let resource = await db.resources.findOne({ id: schedule.resource_id }, client);
                        if (resource) {
                            let resourceFits = true;
                            if (filter.datas && Object.keys(filter.datas).length) {
                                Object.keys(filter.datas).forEach(key => {
                                    const filterData: any = filter.datas[key];
                                    if (filterData.type === 'boolean') {
                                        const resourceData = resource!.specs[key] as BooleanData;
                                        if (filter.datas[key].value !== resourceData.value)
                                            resourceFits = false;
                                    }
                                    else if (filterData.type === 'string') {
                                        const resourceData = resource!.specs[key] as StringData;
                                    }
                                    else if (filterData.type === 'number') {
                                        const resourceData = resource!.specs[key] as NumberData;
                                    }
                                    else if (filterData.type === 'length') {
                                        const resourceData = resource!.specs[key] as LengthData;
                                        let i = 0;
                                    }
                                    else if (filterData.type === 'surface') {

                                    }
                                    else if (filterData.type === 'volume') {

                                    }
                                    else if (filterData.type === 'combobox') {
                                        const resourceData = resource!.specs[key] as ComboBoxData;
                                        if (filter.datas[key].value !== resourceData.value)
                                            resourceFits = false;
                                    }
                                    else if (filterData.type === 'combobox_multiple') {

                                    }
                                });
                            }

                            if (resourceFits)
                                resources.push(resource);
                        }
                    }
                }
            }

            res.status(StatusCodes.OK).json({ resources, pricingModel });
        }
        else
            res.sendStatus(StatusCodes.BAD_REQUEST);

        await client.query('COMMIT');
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

export default router;
