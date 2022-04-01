import { objectIdAndDateReviver } from './../../tools/mongoTool';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { cryptPassword, comparePassword } from '../../tools/PasswordTool';
import { IUser } from '../../data/IUser';
import { ObjectId } from 'mongodb';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.users().findOne({ _id }, (err, user) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(user);
            });
        }
        else {

            let cursor = db.users().find(req.query);
            let users = [];
            while (await cursor.hasNext())
                users.push(await cursor.next());

            res.json(users);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/changepassword', authenticateJWT, async (req: Request, res: Response) => {
    const { id, oldPassword, newPassword } = req.body;

    try {
        if (id) {
            if (oldPassword) {
                db.users().findOne({ _id: new ObjectId(id) }, (err, user) => {
                    if (err)
                        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                    if (user) {

                        if (comparePassword(oldPassword, user.password)) {

                            if (newPassword) {
                            }
                            else
                                return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing newPassword in body.' });
                        }
                        else
                            return res.status(StatusCodes.FORBIDDEN).json({ error: 'oldPassword not corresponding.' });
                    }
                    else
                        return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
                });
            }
            else
                return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing oldPassword in body.' });
        }
        else
            return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing id in body.' });
    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let user: IUser = req.body.user;
    objectIdAndDateReviver(user);

    try {
        if (user._id) {
            if (user.newPassword) {
                let cryptedPassword = cryptPassword(user.newPassword);
                user.password = cryptedPassword;
                delete user.newPassword;
            }
            db.users().updateOne({ _id: user._id }, { $set: user }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(user);
            });
        }
        else {
            if (user._id !== undefined)
                delete user._id;
            db.users().insertOne(user, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                user._id = sqlRes.insertedId;
                res.json(user);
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
            db.users().deleteOne({ _id }, {}, function (err, sqlRes) {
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
