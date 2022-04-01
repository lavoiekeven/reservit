import { IBooleanData, IStringData, IComboBoxData, ILengthData, INumberData } from './../../data/IResource';
import { ISchedule } from './../../data/ISchedule';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { IData, IResource } from '../../data/IResource';
import { objectIdAndDateReviver } from '../../tools/mongoTool';
import moment from 'moment';
import { ISellingModel } from '../../data/ISellingModel';

const combineDateTime = (date: Date, time: Date): Date => {
    let mDate = moment(date);
    let mTime = moment(time);
    return mDate.add(mTime.hours(), 'hours').add(mTime.minutes(), 'minutes').toDate();
}

router.post('/', async (req: Request, res: Response) => {
    let filter: any = req.body;
    objectIdAndDateReviver(filter);

    try {
        if (filter.scheduledDate && filter.duration && filter.resourceType_id) {
            let resources: IResource[] = [];

            let sellingModel: ISellingModel = await db.sellingModels().findOne({ resourceType_ids: filter.ressourceType_id });

            if (sellingModel && sellingModel.type === 'daily') {

                const startDate = moment(filter.scheduledDate).startOf('day').toDate();
                const endDate = moment(filter.scheduledDate).subtract(1, 'days').endOf('day').add(filter.duration, 'days').toDate();

                const startDateTime: Date = combineDateTime(startDate, sellingModel.startTime);
                const endDateTime: Date = combineDateTime(endDate, sellingModel.startTime);

                let cursor = db.schedules().find({
                    resourceType_id: filter.resourceType_id,
                    startDateTime: { $lte: startDateTime },
                    endDateTime: { $gte: endDateTime },
                    allowOnlineReservation: true
                });

                while (await cursor.hasNext()) {
                    let schedule: ISchedule = await cursor.next();

                    let resource: IResource = await db.resources().findOne({ _id: schedule.resource_id });
                    if (resource) {

                        let resourceFits = true;
                        if (filter.datas && Object.keys(filter.datas).length) {
                            Object.keys(filter.datas).forEach(key => {
                                const filterData: any = filter.datas[key];
                                if (filterData.type === 'boolean') {
                                    const resourceData = resource.datas[key] as IBooleanData;
                                    if (filter.datas[key].value !== resourceData.value)
                                        resourceFits = false;
                                }
                                else if (filterData.type === 'string') {
                                    const resourceData = resource.datas[key] as IStringData;
                                }
                                else if (filterData.type === 'number') {
                                    const resourceData = resource.datas[key] as INumberData;
                                }
                                else if (filterData.type === 'length') {
                                    const resourceData = resource.datas[key] as ILengthData;
                                }
                                else if (filterData.type === 'surface') {

                                }
                                else if (filterData.type === 'volume') {

                                }
                                else if (filterData.type === 'combobox') {
                                    const resourceData = resource.datas[key] as IComboBoxData;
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

            res.json({ resources, sellingModel });
        }
        else
            res.sendStatus(StatusCodes.BAD_REQUEST);
    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

export default router;
