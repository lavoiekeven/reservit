import config from '../config'
import axios, { AxiosInstance } from "axios";

let instance: AxiosInstance = axios.create({
    timeout: 10000
});

if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
    instance = axios.create({
        baseURL: config.api.URL,
        timeout: 10000
    });
}

export const setToken = (token: string) => {
    instance = axios.create({
        timeout: 10000,
        headers: { Authorization: 'Bearer ' + token }
    });

    if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
        instance = axios.create({
            baseURL: config.api.URL,
            timeout: 10000,
            headers: { Authorization: 'Bearer ' + token }
        });
    }
}

const checkToken = () => {
    const token = localStorage.getItem('token');
    if (token) {
        setToken(token);
    }
}
checkToken();

const Instance = () => {
    return instance;
}

export default Instance;