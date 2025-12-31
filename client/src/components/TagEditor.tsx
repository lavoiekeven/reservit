import { Autocomplete, TextField } from '@mui/material';
import { useState } from 'react';

export type TagType = "string" | "phone" | "email";
export interface TagEditorProps {
    label: string,
    value: string[],
    onChange: (tags: string[]) => void,
    disabled?: boolean,
    type?: TagType
}

export const TagEditor = (props: TagEditorProps) => {
    const [inputValue, setInputValue] = useState('');
    const [errorText, setErrorText] = useState('');

    const showError = (text: string) => {
        setErrorText(text);
        setTimeout(() => setErrorText(''), 3000);

    }

    const handleChange = (values: string[]) => {

        for (let i = values.length - 1; i >= 0; i--) {
            let val = values[i].trim();
            if (val === '') {
                values.splice(i, 1);
                continue;
            }
            if (props.type === "phone") {
                val = val.replace(/\D/g, '');

                if (val.length != 10) {
                    showError('Phone numbers must have exactly 10 digits');
                    values.splice(i, 1);
                }
                else
                    values[i] = val;
            }
            else if (props.type === "email") {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(val))
                    showError('One or more email addresses are invalid');
                values.splice(i, 1);

            }
        }

        props.onChange(values);
    }

    return (
        <Autocomplete
            disabled={props.disabled}

            multiple
            freeSolo
            options={[]}
            value={props.value}
            inputValue={inputValue}
            onInputChange={(_, value) => setInputValue(value)}
            onChange={(_, newValue) => handleChange(newValue)}
            renderInput={(params) => (
                <TextField
                    {...params}
                    error={errorText ? true : false}
                    helperText={errorText}
                    label={props.label}
                    onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === ',') {
                            e.preventDefault();
                            const tags = props.value;
                            tags.push(inputValue);
                            handleChange(tags);
                            setInputValue('');
                        }

                        if (props.type === "phone") {
                            if (!/^\d$/.test(e.key)) {
                                e.preventDefault();
                            }
                        }
                    }}
                />
            )}
        />
    );
};
