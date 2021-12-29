import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from './jwtTool'
const router = Router();
import db from '../../service/db';
import { cryptPassword, comparePassword } from '../../shared/PasswordTool';
import { IUser } from '../../data/IUser';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;

        if (id) {
            db.users.findOne({ _id: id }, (err, user) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(user);
            });
        }
        else {

            db.users.find(req.query, {}, (err, users) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(users);
            });
        }

    } catch (err) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/changepassword', authenticateJWT, async (req: Request, res: Response) => {
    const { id, oldPassword, newPassword } = req.body;

    try {
        if (id) {
            if (oldPassword) {
                db.users.findOne({ _id: id }, (err, user) => {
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
    } catch (err) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let { user } = req.body;

    try {
        if (user._id) {
            if (user.newPassword) {
                let cryptedPassword = cryptPassword(user.newPassword);
                user.password = cryptedPassword;
                delete user.newPassword;
            }

            db.users.update({ _id: user._id }, user, {}, (err: Error | null, numReplaced: number) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(user);
            });
        }
        else {
            if (user._id !== undefined)
                delete user._id;
            db.users.insert(user, (err, doc) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(doc);
            });
        }

    } catch (err) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { id } = req.params;
    try {

        if (id) {
            db.users.remove({ _id: id }, {}, function (err, numRemoved) {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.status(StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});


export default router;
