import React, { KeyboardEvent } from 'react'
import { Paper, Grid, TextField, Button, Typography } from '@mui/material';
import { Person, Lock } from '@mui/icons-material'
import request from '../../helpers/myAxios';
import { Navigate, useNavigate } from 'react-router-dom';
import { ReactCookieProps, withCookies } from 'react-cookie';
import { AxiosError, AxiosResponse } from 'axios';
import { isUserLoggedIn } from '../../helpers/session'

import background from '../../images/background.png'; // Import using relative path

import { Trans } from 'react-i18next';
import i18next from '../../i18n';
import { makeStyles } from '../hooks/makeStyles';

const useStyles = makeStyles()(theme => ({
    margin: {
        width: '400px',
        margin: 'auto',
        padding: '40px',
        borderRadius: theme.shape.borderRadius
    },
    padding: {
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)'
    },
    view: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        backgroundImage: `url(${background})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat'
    }
}));

interface LoginProps extends ReactCookieProps {
    onLogin: (user: any, token: string, expiresIn: number) => void
}

const Login = (props: LoginProps) => {
    let usernameInput: any = null;
    const { classes } = useStyles();

    const [username, setUsername] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [errorMsg, setErrorMsg] = React.useState("");

    const navigate = useNavigate();

    const handleLogin = () => {
        if (username && password) {
            const req = request();
            req.post('/auth', { username: username, password: password }).then((res: AxiosResponse) => {
                setUsername("");
                setPassword("");
                props.onLogin(res.data.user, res.data.token, res.data.expiresIn);
                navigate('/');
            }).catch((err: AxiosError) => {
                usernameInput?.focus();
                setErrorMsg(err.response?.data.message);
            });
        }
        else {
            setErrorMsg(i18next.t('Login.msgNoUserOrPassword'));
            usernameInput?.focus();
        }
    }

    const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === 'Enter')
            handleLogin();
    }

    if (isUserLoggedIn())
        return <Navigate to="/reservations" />;

    return (
        <div className={classes.view}>
            <div className={classes.padding}>
                <Paper className={classes.margin}>
                    <Grid container spacing={8} alignItems="flex-end">
                        <Grid item>
                            <Person />
                        </Grid>
                        <Grid item md={true} sm={true} xs={true}>
                            <TextField id="username" label={i18next.t('Login.username')} type="text" fullWidth autoFocus required value={username}
                                onChange={e => setUsername(e.target.value)} inputRef={input => usernameInput = input} />
                        </Grid>
                    </Grid>
                    <Grid container spacing={8} alignItems="flex-end">
                        <Grid item>
                            <Lock />
                        </Grid>
                        <Grid item md={true} sm={true} xs={true}>
                            <TextField id="password" label={i18next.t('Login.password')} type="password" fullWidth required value={password}
                                onChange={e => setPassword(e.target.value)} onKeyDown={handleKeyPress} />
                        </Grid>
                    </Grid>
                    <Grid container justifyContent="center" style={{ marginTop: '10px' }}>
                        <Typography variant='caption' color='error'>{errorMsg}</Typography>
                    </Grid>
                    <Grid container justifyContent="center" style={{ marginTop: '10px' }}>
                        <Button variant="contained" color="primary" style={{ textTransform: "none" }} onClick={handleLogin} ><Trans i18nKey='Login.login' /></Button>
                    </Grid>
                </Paper>
            </div >
        </div>
    )
}

export default withCookies(Login);

