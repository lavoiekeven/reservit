import { Lock, Person } from '@mui/icons-material';
import { Box, Button, Paper, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import { AxiosResponse } from 'axios';
import React, { KeyboardEvent, use } from 'react';
import { ReactCookieProps, withCookies } from 'react-cookie';
import { Navigate, useNavigate } from 'react-router-dom';
import request from '../../../helpers/myAxios';
import { isUserLoggedIn } from '../../../helpers/session';
import { Trans } from 'react-i18next';
import i18next from 'i18next';
import useAppSettings from '../../hooks/AppSettingsProvider';

interface LoginProps extends ReactCookieProps {
    onLogin: (user: any, token: string, expiresIn: number) => void
}

const Login = (props: LoginProps) => {
    const { appSettings } = useAppSettings();
    let usernameInput: any = null;

    const [username, setUsername] = React.useState<string>("");
    const [password, setPassword] = React.useState<string>("");
    const [errorMsg, setErrorMsg] = React.useState<string>("");

    const navigate = useNavigate();

    const handleLogin = () => {
        if (username && password) {
            request().post('/api/auth', { username: username, password: password }).then((res: AxiosResponse) => {
                setUsername("");
                setPassword("");
                props.onLogin(res.data.user, res.data.token, res.data.expiresIn);
                navigate('/admin/reservations');
            }).catch((err) => {
                usernameInput?.focus();
                setErrorMsg(err.response.data.message);
            });
        }
        else {
            setErrorMsg(i18next.t('Login.msgNoUserOrPassword') as string);
            usernameInput?.focus();
        }
    }

    const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === 'Enter')
            handleLogin();
    }

    if (isUserLoggedIn())
        return <Navigate to="/admin/reservations" />;

    return (
        <Box sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            backgroundImage: `url('/api/images/${appSettings.reservationBackgroundImageUid}')`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat'
        }}>
            <Box sx={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)'
            }}>
                <Paper sx={{
                    width: '400px',
                    margin: 'auto',
                    padding: '40px',
                    borderRadius: 1
                }}>
                    <Grid container spacing={1}>
                        <Grid size={3}>
                            <Person />
                        </Grid>
                        <Grid size={9}>
                            <TextField id="username" label={i18next.t('Login.username')} type="text" size='small' fullWidth autoFocus required value={username}
                                onChange={e => setUsername(e.target.value)} inputRef={input => usernameInput = input} />
                        </Grid>
                        <Grid size={3}>
                            <Lock />
                        </Grid>
                        <Grid size={9}>
                            <TextField id="password" label={i18next.t('Login.password')} type="password" size='small' fullWidth required value={password}
                                onChange={e => setPassword(e.target.value)} onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid sx={{ marginTop: '10px' }} size={12}>
                            <Typography variant='caption' color='error' >{errorMsg}</Typography>
                        </Grid>
                        <Grid sx={{ marginTop: '10px' }} size={12}>
                            <Button variant="contained" color="primary" style={{ textTransform: "none" }} onClick={handleLogin} ><Trans i18nKey='Login.login' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box >
        </Box>
    )
}

export default withCookies(Login);

