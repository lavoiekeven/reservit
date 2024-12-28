import axios from "axios";

var instance = axios.create({
    timeout: 10000
});

export const setToken = (token: string) => {
    instance = axios.create({
        timeout: 10000,
        headers: { Authorization: 'Bearer ' + token }
    });
}

const checkToken = () => {
    let token = localStorage.getItem('token');
    if (token) {
        setToken(token);
    }
}
checkToken();

const Instance = () => {
    return instance;
}

export default Instance;