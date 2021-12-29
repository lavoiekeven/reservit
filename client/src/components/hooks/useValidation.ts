import { useState } from "react";

export default function useValidation(validation: Function) {
    const [errors, setErrors] = useState<any>({});
    const newErrors: any = {};

    const getError = (key: string): string => hasError(key) ? errors[key] : null;

    const hasError = (key: string): boolean => {
        return typeof errors[key] !== 'undefined' && errors[key].length > 0;
    }

    const validate = (object: any) => {
        validation(object, addError);
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const addError = (key: string, error: string) => {
        newErrors[key] = error;
    }

    const hasErrors = () => {
        return Object.keys(errors).length > 0;
    }

    const clear = () => {
        setErrors({});
    }

    return {
        getError,
        hasError,
        validate,
        hasErrors,
        clear,
    }
}