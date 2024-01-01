import { useTheme } from '@mui/material/styles';
import { Checkbox, FormControlLabel, Grid, MenuItem, TextField, Paper, Typography, FormControl, InputLabel, ListItemText, OutlinedInput, Select, SelectChangeEvent } from '@mui/material';
import i18next from 'i18next';
import React, { ChangeEventHandler } from 'react'
import { BooleanData, ComboBoxData, ComboBoxMultipleData, Data, DataModel, LengthData, NumberData, StringData, SurfaceData, VolumeData } from '../../../types/Resource';
const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];

const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];

interface Props {
    id: string,
    dataModel: DataModel,
    data: Data,
    onChange: (key: string, newData: Data) => void
}

const BooleanDataEditor = (props: Props) => {
    const data = props.data as BooleanData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, value: e.target.checked };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <FormControlLabel control={<Checkbox checked={data.value ? true : false} onChange={handleChange} size='small' />} label={props.dataModel.name} />
            </Paper>
        </Grid>
    )
}

const StringDataEditor = (props: Props) => {

    const data = props.data as StringData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, value: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <TextField id={props.id} fullWidth label={props.dataModel.name} size='small'
                    value={data.value} onChange={handleChange} />
            </Paper>
        </Grid>
    )
}

const NumberDataEditor = (props: Props) => {
    const data = props.data as NumberData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, value: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <TextField id={props.id} fullWidth label={props.dataModel.name} size='small'
                    value={data.value} onChange={handleChange} />
            </Paper>
        </Grid>
    )
}

const LengthDataEditor = (props: Props) => {

    const theme = useTheme();
    const data = props.data as LengthData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, value: e.target.value };
        props.onChange(props.id, newData);
    }

    const handleUnitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, unit: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <Grid container>
                    <Grid item xs={8}>
                        <TextField id={props.id} fullWidth label={props.dataModel.name} size='small'
                            value={data.value} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="default_unit" fullWidth size='small'
                            value={data.unit}
                            onChange={handleUnitChange} select>
                            {UNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>
        </Grid>
    )
}

const SurfaceDataEditor = (props: Props) => {
    const theme = useTheme();
    const data = props.data as SurfaceData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, [e.target.id]: e.target.value };
        props.onChange(props.id, newData);
    }

    const handleUnitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, unit: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ paddingX: 1, pb: 1 }}>
                <Grid container>
                    <Grid item xs={12} sx={{ pl: 1 }}>
                        <Typography variant='caption' color={theme.palette.text.disabled}>{props.dataModel.name}</Typography>
                    </Grid>
                    <Grid item xs={4}>
                        <TextField id='length' fullWidth label={i18next.t('UnitType.length')} size='small'
                            value={data.value.length} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={4}>
                        <TextField id='width' fullWidth label={i18next.t('UnitType.width')} size='small'
                            value={data.value.width} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="default_unit" fullWidth size='small'
                            value={data.unit}
                            onChange={handleUnitChange} select>
                            {UNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>
        </Grid>
    )
}

const VolumeDataEditor = (props: Props) => {
    const theme = useTheme();
    const data = props.data as VolumeData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, [e.target.id]: e.target.value };
        props.onChange(props.id, newData);
    }

    const handleUnitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, unit: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ paddingX: 1, pb: 1 }}>
                <Grid container>
                    <Grid item xs={12} sx={{ pl: 1 }}>
                        <Typography variant='caption' color={theme.palette.text.disabled}>{props.dataModel?.name}</Typography>
                    </Grid>
                    <Grid item xs={3} >
                        <TextField id='length' fullWidth label={i18next.t('UnitType.length')} size='small'
                            value={data.value.length} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={3}>
                        <TextField id='width' fullWidth label={i18next.t('UnitType.width')} size='small'
                            value={data.value.width} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={3}>
                        <TextField id='height' fullWidth label={i18next.t('UnitType.height')} size='small'
                            value={data.value.height} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={3}>
                        <TextField name="default_unit" fullWidth size='small'
                            value={data.unit}
                            onChange={handleUnitChange} select>
                            {UNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>
        </Grid>
    )
}

const ComboBoxDataEditor = (props: Props) => {
    const data = props.data as ComboBoxData;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newData = { ...props.data, value: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <TextField id={props.id} fullWidth label={props.dataModel?.name} size='small'
                    value={data.value} onChange={handleChange} select>
                    {props.dataModel.values?.map(item => {
                        return <MenuItem value={item}>{item}</MenuItem>;
                    })}
                </TextField>
            </Paper>
        </Grid>
    )
}

const ComboBoxMultipleDataEditor = (props: Props) => {
    const ITEM_HEIGHT = 48;
    const ITEM_PADDING_TOP = 8;
    const MenuProps = {
        PaperProps: {
            style: {
                maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
                width: 250,
            },
        },
    };

    const data = props.data as ComboBoxMultipleData;

    const handleChange = (e: SelectChangeEvent<string[]>) => {
        const newData = { ...props.data, value: e.target.value };
        props.onChange(props.id, newData);
    }

    return (
        <Grid item xs={6}>
            <Paper sx={{ padding: 1 }}>
                <FormControl fullWidth size='small'>
                    <InputLabel id='cbm'>{props.dataModel?.name}</InputLabel>
                    <Select size='small' fullWidth labelId='cbm' id={props.id} multiple value={data.value ? data.value : []} onChange={handleChange}
                        input={<OutlinedInput label={props.dataModel?.name} />} renderValue={(selected) => selected.join(', ')} MenuProps={MenuProps}>
                        {props.dataModel.values?.map((item) => (
                            <MenuItem key={item} value={item}>
                                <Checkbox checked={data.value?.includes(item)} />
                                <ListItemText primary={item} />
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Paper>
        </Grid>
    )
}

export const DataEditor = (props: Props) => {
    switch (props.data.type) {
        case "boolean":
            return BooleanDataEditor(props);
        case "string":
            return StringDataEditor(props);
        case "number":
            return NumberDataEditor(props);
        case "length":
            return LengthDataEditor(props);
        case "surface":
            return SurfaceDataEditor(props);
        case "volume":
            return VolumeDataEditor(props);
        case "combobox":
            return ComboBoxDataEditor(props);
        case "combobox_multiple":
            return ComboBoxMultipleDataEditor(props);
    }
}
