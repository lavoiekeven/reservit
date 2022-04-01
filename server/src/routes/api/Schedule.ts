import { ISchedule } from './../../data/ISchedule';
import { objectIdAndDateReviver } from './../../tools/mongoTool';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';
import { IResource } from '../../data/IResource';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.schedules().findOne({ _id }, (err, schedule) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(schedule);
            });
        }
        else {

            let cursor = db.schedules().find(req.query);
            let schedules = [];

            while (await cursor.hasNext())
                schedules.push(await cursor.next());

            res.json(schedules);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let schedule: ISchedule = req.body.schedule;
    objectIdAndDateReviver(schedule);

    try {
        if (schedule._id) {
            db.schedules().updateOne({ _id: schedule._id }, { $set: schedule }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(schedule);
            });
        }
        else {
            if (schedule._id !== undefined)
                delete schedule._id;
            db.schedules().insertOne(schedule, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                schedule._id = sqlRes.insertedId;
                res.json(schedule);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {

        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.schedules().deleteOne({ _id }, {}, (err, sqlRes) => {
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
