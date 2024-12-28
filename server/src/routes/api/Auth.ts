import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import config from '../../config';
import db from '../../db';
import jwt from 'jsonwebtoken';
import { comparePassword } from '../../tools/PasswordTool';
import logger from '../../tools/Logger';
import { User } from '../../types/User'
import { PoolClient } from 'pg';

// Init shared
const router = Router();

router.post('/', async (req: Request, res: Response) => {
    const { username, password } = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        const returnSuccess = (expiresIn: number, user: User) => {
            res.status(StatusCodes.OK).json({
                token: jwt.sign({ user }, config.jwt.secret, { expiresIn }),
                expiresIn,
                user
            });
        }

        if (username === config.superUser.username && password === config.superUser.password) {
            returnSuccess(config.jwt.expires_in, {
                id: '0',
                first_name: 'admin',
                last_name: 'admin',
                username: 'admin',
                email: ''
            });
        }
        else {
            const user = await db.users.findOne({}, client);

            if (user && comparePassword(password, user.password)) {
                delete user.password;
                logger.info('user logged in: ' + JSON.stringify(user));
                returnSuccess(config.jwt.expires_in, user);
            }
            else
                res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Invalid user or password!' });
        }

        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }


});

export default router;
