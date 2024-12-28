import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import { cryptPassword, comparePassword } from '../../tools/PasswordTool';
import { User } from '../../types/User';
import { PoolClient } from 'pg';
import logger from '../../tools/Logger';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        if (req.params.id) {
            let user = await db.users.findOne({ id: req.params.id }, client);
            res.status(StatusCodes.OK).json(user);
        }
        else {
            //TODO MUIST BE ADMIN
            let users = await db.users.find(req.query, null, client);
            res.status(StatusCodes.OK).json(users);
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

router.post('/:id(*)/changepassword/', authenticateJWT, async (req: Request, res: Response) => {
    const { oldPassword, newPassword } = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            if (oldPassword) {
                let user = await db.users.findOne({ id: req.params.id }, client);
                if (user) {
                    if (comparePassword(oldPassword, user.password)) {
                        if (newPassword) {
                            await db.users.update({ password: cryptPassword(newPassword) }, { id: req.params.id }, client);
                            res.status(StatusCodes.OK).json({});
                        }
                        else
                            res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing newPassword in body.' });
                    }
                    else
                        res.status(StatusCodes.FORBIDDEN).json({ error: 'oldPassword not corresponding.' });
                }
                else
                    res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
            }
            else
                res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing oldPassword in body.' });
        }
        else
            res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing id in body.' });
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let user: User = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');
        if (user.id) {

            let userExists = await db.users.findOne({ id: user.id }, client);
            if (userExists) {
                //TODO MUIST BE LOGGED USER
                let userWithNewEmail: User | null = null;
                if (user.email && userExists.email !== user.email)
                    userWithNewEmail = await db.users.findOne({ email: userExists.email }, client);

                if (userWithNewEmail)
                    res.status(StatusCodes.FORBIDDEN).json({ error: 'User with this email already exists' });
                else {
                    if (user.newPassword) {
                        let cryptedPassword = cryptPassword(user.newPassword);
                        user.password = cryptedPassword;
                        delete user.newPassword;
                    }
                    await db.users.update(user, { id: user.id }, client);
                    res.status(StatusCodes.OK).json(user);
                }
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found.' });
        }
        else {
            let userExists = await db.users.findOne({ email: user.email }, client);
            if (!userExists)
                userExists = await db.users.findOne({ username: user.username }, client);
            if (userExists) {
                res.status(StatusCodes.FORBIDDEN).json({ error: 'User already exists.' });
            }
            else {

                if (user.id !== undefined)
                    delete user.id;

                user.password = cryptPassword(user.password);

                let newUser = await db.users.insert(user, client);
                res.json(newUser);
            }
            await client.query('COMMIT');
        }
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
            let userExists = await db.users.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db.users.delete({ id: req.params.id }, client);
                res.status(StatusCodes.OK).send('Done');
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'user not found' });
        }
        else
            res.status(StatusCodes.BAD_REQUEST).json({ error: 'missing user id' });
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
