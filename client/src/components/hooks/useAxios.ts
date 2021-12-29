import { useEffect, useState } from 'react';
import request from '../../helpers/myAxios';

export default function useAxios(method: "get" | "post" | "put" | "delete" = "get", path = "", body?: any, wait = false) {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState<any>(null);

    const reload = () => {
        load(path, body);
    }

    const load = (path: any, body?: any) => {
        setLoading(true);
        let req = request().get(path);
        switch (method) {
            case "post":
                req = request().post(path, body);
                break;
            case "put":
                req = request().put(path, body);
                break;
            case "delete":
                req = request().delete(path, body);
                break;
        }
        req.then((res) => {
            setData(res.data);
            setError(null);
            setLoading(false);
        }).catch((err) => {
            setData(null);
            setError(err);
            setLoading(false);
        });
    }

    useEffect(() => {
        if (!wait && path.length > 0) {
            reload();
        } else {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return {
        loading,
        data,
        error,
        reload,
        load,
    }
}