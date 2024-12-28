import moment from 'moment';
import { User } from "../types/User";
import { setToken } from './myAxios';

export const setUserSession = (user: User, token: string, expiresIn: number) => {
    if (expiresIn > 0)
        localStorage.setItem('token_expiresAt', moment().add(expiresIn, 'ms').toISOString());
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
}

export const isUserLoggedIn = () => {
    const expiresAt = localStorage.getItem('token_expiresAt');
    if (expiresAt) {
        if (moment().isAfter(expiresAt)) {
            sessionClear();
            return false;
        }
    }

    return localStorage.getItem('token') ? true : false;
}

export const getUserToken = () => {
    return localStorage.getItem('token');
}

export const getLoggedUser = (): User | null => {
    let user = null;
    let userText = localStorage.getItem('user');
    if (userText) {
        try {
            user = JSON.parse(userText);
        } catch (err) { }
    }
    return user;
}

export const sessionClear = () => {
    localStorage.removeItem('token_expiresAt');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
}

export const getThemeType = (): 'dark' | 'light' => {
    const type = localStorage.getItem('Theme_type');
    if (type === 'light')
        return 'light';
    return 'dark'
}

export const setThemeType = (type: 'dark' | 'light') => {
    localStorage.setItem('Theme_type', type);
}